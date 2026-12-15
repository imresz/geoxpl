import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createStore} from '../server/store.js';
import {runTerrainPilot} from '../server/terrain-reasoning.js';
import {drainageFingerprint} from '../server/valley-floor.js';
import {elevationPlan,vicmapDemSource} from '../server/vicmap-dem.js';
import {deriveDemCatchment,catchmentVersion,loddonCatchmentScope} from '../server/dem-catchment.js';
import {mappingLineage} from '../server/provenance.js';

const polygon={type:'Polygon',coordinates:[[[143.9,-36.7],[144,-36.7],[144,-36.6],[143.9,-36.6],[143.9,-36.7]]]};
const edges={estimatedEdges:{type:'FeatureCollection',features:[]},studyCuts:{type:'FeatureCollection',features:[]}};
function seed(){
  const store=createStore(':memory:'),sourceId=store.addSource(vicmapDemSource);store.decideSource(sourceId,'approved',vicmapDemSource);
  const riverJob=store.request('Loddon River','river');
  const river=store.saveFeature(riverJob,{geometry:{type:'LineString',coordinates:[[144,-36.7],[144,-36.6]]},status:'resolved',method:'geofabric_directed_main_stem',algorithmVersion:'test',
    mouth:{coordinates:[144,-36.6],receivingRiver:'Synthetic outlet'},evidence:[{sourceId,role:'route_segment'}],warnings:[]});
  const job=store.request('Loddon Valley','valley'),config={pilotId:'loddon',sourceId,drainageFeatureId:river.id,drainageChecksum:drainageFingerprint(river),catchment:true};
  store.setFeatureSettings(job.id,{aliases:[],preferredSourceId:null,terrainReasoning:config});
  const result={geometry:polygon,bbox:[143.9,-36.7,144,-36.6],areaKm2:10,status:'partially_resolved',method:'drainage_constrained_multiscale_terrain',algorithmVersion:'test',
    valleyFloor:{geometry:polygon,areaKm2:1},warnings:[],evidence:[],principalDrainage:{featureId:river.id,checksum:config.drainageChecksum},
    terrainReasoning:{inputFingerprint:'unchanged-valley',stableCore:{areaKm2:8},outerEnvelope:{areaKm2:12}}};
  const old=store.saveFeature(job,result);
  return{store,sourceId,river,job,config,result,old};
}
const syntheticCatchment={geometry:polygon,bbox:[143.9,-36.7,144,-36.6],areaKm2:20,inputFingerprint:'new-catchment',version:catchmentVersion,
  boundaryEvidence:edges,riverGeometry:{type:'LineString',coordinates:[[144,-36.7],[144,-36.6]]},evidence:{role:'catchment_elevation'}};

test('catchment has an explicit bounded lower-resolution profile without widening normal valley requests',()=>{
  assert.throws(()=>elevationPlan(loddonCatchmentScope));
  const plan=elevationPlan(loddonCatchmentScope,0,'catchment');assert.equal(plan.level,11);assert.ok(plan.count>0&&plan.count<1200);
  assert.throws(()=>elevationPlan([141,-39,149,-34],0,'catchment'));
  assert.throws(()=>elevationPlan(loddonCatchmentScope,0,'unknown'));
  assert.throws(()=>elevationPlan([144,-37.1,144.1,-37],100));
});

test('catchment publication preserves valley geometry and old revisions; repeated cached work is idempotent',async()=>{
  const {store,job,result,old}=seed();
  try{
    const options={terrainReasoner:async()=>structuredClone(result),catchmentReasoner:async()=>structuredClone(syntheticCatchment)};
    await runTerrainPilot(store,job,options);
    const current=store.jobFeatures(job.id)[0];assert.equal(current.id,old.id);assert.deepEqual(current.geometry,old.geometry);assert.deepEqual(current.valleyFloor,old.valleyFloor);
    assert.equal(current.catchment.areaKm2,20);assert.equal(store.featureRevisions(old.id).length,2);
    const prior=store.featureRevision(old.id,store.featureRevisions(old.id)[1].id);assert.equal(prior.catchment,undefined);
    await runTerrainPilot(store,job,options);assert.equal(store.featureRevisions(old.id).length,2);
    const lineage=mappingLineage(current);assert.equal(lineage.catchment.geometry,undefined);assert.equal(lineage.catchment.riverGeometry,undefined);
    assert.equal(lineage.catchment.boundaryEvidence,undefined);assert.equal(lineage.catchment.areaKm2,20);
  }finally{store.close();}
});

test('changed approvals during catchment processing cannot publish a result',async()=>{
  const {store,sourceId,job,result,old}=seed();
  try{
    await assert.rejects(runTerrainPilot(store,job,{terrainReasoner:async()=>structuredClone(result),catchmentReasoner:async()=>{
      store.decideSource(sourceId,'rejected',vicmapDemSource);return structuredClone(syntheticCatchment);
    }}),/changed/);
    assert.equal(store.featureRevisions(old.id).length,1);assert.equal(store.feature(old.id).catchment,undefined);
  }finally{store.close();}
});

test('catchment calculations reuse checksummed outputs and require explicit diagnostics',async()=>{
  const root=await mkdtemp(join(tmpdir(),'geoxpl-catchment-test-')),{store,river,config}=seed();let calls=0;
  const output={algorithmVersion:catchmentVersion,validation:'Shapely-GEOS projected and WGS84 topology',geometry:polygon,boundaryEvidence:edges,
    diagnostics:{analysisCellMetres:120,touchesCoverageLimit:false,mappedCellMatchShare:.8},limitations:['Synthetic estimate only.']};
  const options={python:process.execPath,retain:async(_source,_scope,options)=>{assert.equal(options.profile,'catchment');return{root,checksum:'synthetic',manifestPath:'synthetic',manifest:{entries:[],plan:{level:11,resolution:76},sourceEpoch:'test'}};},
    run:async()=>{calls++;return structuredClone(output);},validate:geometry=>({geometry,areaKm2:20,bbox:[143.9,-36.7,144,-36.6]})};
  try{
    const first=await deriveDemCatchment({},river,config,options),second=await deriveDemCatchment({},river,config,options);
    assert.equal(calls,1);assert.equal(first.inputFingerprint,second.inputFingerprint);assert.equal(first.extentEstimate.kind,'drainage_catchment');
    await assert.rejects(deriveDemCatchment({},river,{...config,pilotId:'yarra'},options),/Loddon/);
    await assert.rejects(deriveDemCatchment({},river,{...config,drainageChecksum:'other'},{...options,run:async()=>({...output,diagnostics:{...output.diagnostics,mappedCellMatchShare:.1}})}),/validation/);
  }finally{store.close();await rm(root,{recursive:true,force:true});}
});

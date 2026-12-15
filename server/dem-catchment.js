import {access,readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {retainVicmapElevation,sha} from './vicmap-dem.js';

export const catchmentVersion='dem-river-catchment/1.0.1';
export const loddonCatchmentScope=[143.1,-37.8,144.85,-35.25];

export async function deriveDemCatchment(source,drainage,config,options={}) {
  if(config.pilotId!=='loddon'||drainage.name.trim().toLowerCase()!=='loddon river'||!drainage.mouth?.coordinates)throw Error('Catchment display currently requires the saved Loddon pilot river and mouth.');
  const scope=loddonCatchmentScope;
  await access(options.python);
  const dem=await(options.retain||retainVicmapElevation)(source,scope,{runtimeDir:options.runtimeDir,profile:'catchment',bufferKm:0,
    progress:p=>options.progress?.(`Retaining wider catchment elevation tiles ${p.completed}/${p.total}`)});
  const fingerprint=sha({version:catchmentVersion,scope,cell:120,dem:dem.checksum,river:config.drainageChecksum,mouth:drainage.mouth});
  const cache=join(dem.root,`${fingerprint}.catchment.json`);let calculated,computed=false;
  try{const saved=JSON.parse(await readFile(cache,'utf8'));if(saved.fingerprint===fingerprint&&saved.checksum===sha(saved.result))calculated=saved.result;}catch{}
  if(!calculated){
    const input=join(dem.root,`${randomUUID()}.catchment-input.json`);
    try{
      await writeFile(input,JSON.stringify({scope,analysisCellMetres:120,riverGeometry:drainage.geometry,mouth:drainage.mouth.coordinates,mouthLabel:drainage.mouth.receivingRiver||drainage.mouth.classification}));
      calculated=await options.run(options.python,dem.manifestPath,input,{script:'catchment.py',progress:options.progress});computed=true;
    }finally{await unlink(input).catch(()=>{});}
  }
  const d=calculated.diagnostics;
  if(calculated.algorithmVersion!==catchmentVersion||calculated.validation!=='Shapely-GEOS projected and WGS84 topology'||d?.analysisCellMetres!==120||
    typeof d.touchesCoverageLimit!=='boolean'||!Number.isFinite(d.mappedCellMatchShare)||d.mappedCellMatchShare<.65||d.mappedCellMatchShare>1||
    !Array.isArray(calculated.limitations)||!calculated.limitations.length)throw Error('Catchment output omitted required validation or uncertainty.');
  const outline=options.validate(calculated.geometry,{scope});
  if(!calculated.boundaryEvidence?.estimatedEdges||!calculated.boundaryEvidence?.studyCuts)throw Error('Catchment output omitted coverage edges.');
  if(computed){const temporary=`${cache}.${randomUUID()}.tmp`;await writeFile(temporary,JSON.stringify({fingerprint,result:calculated,checksum:sha(calculated)}));await rename(temporary,cache);}
  const m=dem.manifest,raster={manifest:`${dem.checksum}.manifest.json`,checksum:dem.checksum,tileCount:m.entries.length,
    nominalSourceMetres:10,analysisCellMetres:120,cacheLevel:m.plan.level,cacheResolutionWebMercatorMetres:m.plan.resolution,
    retrievedAt:m.retrievedAt,sourceEpoch:m.sourceEpoch,verticalDatum:m.verticalDatum,verticalRmseMetres:m.verticalRmseMetres};
  const importId=options.saveImport?.(dem.checksum,{type:'RasterTileSnapshot',manifest:raster.manifest,checksum:dem.checksum},raster)||null;
  return {...outline,boundaryEvidence:calculated.boundaryEvidence,inputFingerprint:fingerprint,version:catchmentVersion,scope,raster,diagnostics:d,
    coverage:d.touchesCoverageLimit?'partial':'bounded_estimate',limitations:calculated.limitations,
    referenceComparison:{publishedAreaKm2:15000,estimateRatio:outline.areaKm2/15000,
      sourceTitle:'North Central CMA Loddon River System Environmental Water Management Plan',
      sourceUrl:'https://www.water.vic.gov.au/__data/assets/pdf_file/0024/675213/north-central-cma-region-loddon-river-system-environmental-water-management-plan.pdf',
      note:'The published context gives approximately 15,000 km2. The DEM estimate uses different drainage rules and has not been reconciled with that basin. This is a scale check, not boundary validation.'},
    riverGeometry:drainage.geometry,principalDrainage:{featureId:drainage.id,checksum:config.drainageChecksum},
    extentEstimate:{kind:'drainage_catchment',label:'DEM-derived Loddon catchment estimate',coverage:'partial',
      scopeNote:'Contributing land draining to supported saved Loddon river reaches. Includes tributary basins and hills, not just the valley. Not an official or fully validated catchment.',
      evidenceUrl:'https://www.nccma.vic.gov.au/projects/rivers-and-wetlands/loddon-river/',
      sourceScale:'Vicmap nominal 10 m source via level-11 numeric elevation cache; 120 m regional drainage analysis.'},
    evidence:{sourceId:source.id,sourceName:source.name,sourceUrl:source.url,licence:source.licence,attribution:source.attribution,
      sourceVersion:source.version,objectId:`Catchment DEM: ${m.entries.length} level-${m.plan.level} tiles`,importId,checksum:dem.checksum,role:'catchment_elevation'}};
}

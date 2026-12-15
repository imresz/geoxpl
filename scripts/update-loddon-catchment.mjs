import {createStore} from '../server/store.js';
import {drainageFingerprint} from '../server/valley-floor.js';

const store=createStore(process.env.GEOXPL_DB||'runtime/geoxpl.sqlite');
try{
  const jobs=store.jobs().filter(j=>j.type==='valley'&&j.normalized==='loddon valley'&&!j.superseded_by);
  if(jobs.length!==1)throw Error('Expected one existing Loddon Valley pilot request.');
  const job=jobs[0],settings=store.featureSettings(job.id),config=settings.terrainReasoning;
  if(config?.pilotId!=='loddon')throw Error('Configure the Loddon terrain pilot first.');
  const river=store.feature(config.drainageFeatureId);
  if(!river||drainageFingerprint(river)!==config.drainageChecksum||!river.mouth?.coordinates)throw Error('Review the saved Loddon river revision and mouth first.');
  const active=store.jobFeatures(job.id);
  if(active[0]?.catchment&&config.catchment&&!process.argv.includes('--retry'))console.log('Loddon catchment already retained; use --retry for an explicit repeat.');
  else{
    if(['processing','importing','researching'].includes(job.phase))throw Error('Wait for active Loddon processing to finish.');
    store.setFeatureSettings(job.id,{...settings,terrainReasoning:{...config,catchment:true}});
    store.setProcessingPolicy(job.id,{allowResearch:false});store.retry(job.id);
    console.log(`Queued restart-safe Loddon catchment: ${job.id}`);
  }
}finally{store.close();}

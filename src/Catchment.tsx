import type {ExtentEstimate,Feature} from './api';
import type {ValleyBoundary} from './ValleyEvidence';

export type CatchmentSummary={
  version:string;inputFingerprint:string;areaKm2:number;coverage:'partial'|'bounded_estimate';scope:number[];
  raster:{nominalSourceMetres:number;analysisCellMetres:number;cacheResolutionWebMercatorMetres:number;tileCount:number;sourceEpoch:string;verticalDatum:string;checksum:string};
  diagnostics:{mappedCellMatchShare:number;mappedCellsWithinCatchmentShare:number;medianSnapMetres:number;anchorCount:number;
    gridAreaKm2:number;touchesCoverageLimit:boolean;validElevationShare:number;routing:string;anchorRule:string;
    savedMouth:{coordinates:number[];label:string;contributingAreaKm2:number|null;snapMetres?:number}};
  limitations:string[];
  referenceComparison:{publishedAreaKm2:number;estimateRatio:number;sourceTitle:string;sourceUrl:string;note:string};
};
export type DemCatchment=CatchmentSummary&{geometry:GeoJSON.Geometry;bbox:[number,number,number,number];boundaryEvidence:ValleyBoundary;
  riverGeometry:GeoJSON.Geometry;extentEstimate:ExtentEstimate;evidence:Feature['evidence'][number]};
export function catchmentOf(value:unknown):DemCatchment|undefined{return (value as {catchment?:DemCatchment}|null)?.catchment;}

export function CatchmentNotes({data}:{data:CatchmentSummary}){
  const d=data.diagnostics;
  return <section className="detail-section" aria-label="DEM catchment reasoning"><h3>DEM-derived catchment</h3>
    <p className="small">Land whose modelled surface drainage reaches supported sections of the saved Loddon River. This includes tributary valleys and hills; it is not the Loddon Valley boundary.</p>
    <dl><dt>Estimated contributing area</dt><dd>{data.areaKm2.toLocaleString('en-AU',{maximumFractionDigits:0})} km²</dd>
      <dt>Analysis grid</dt><dd>{data.raster.analysisCellMetres} m</dd>
      <dt>Mapped river matched to drainage</dt><dd>{Math.round(d.mappedCellMatchShare*100)}%</dd>
      <dt>Median downstream adjustment</dt><dd>{d.medianSnapMetres.toFixed(0)} m</dd>
      <dt>Coverage limit reached</dt><dd>{d.touchesCoverageLimit?'Yes: incomplete catchment':'No detected study-edge cutoff'}</dd>
      <dt>Saved river mouth</dt><dd>{d.savedMouth.label}</dd>
      <dt>Mouth-only drainage estimate</dt><dd>{d.savedMouth.contributingAreaKm2==null?'No supported DEM outlet match':`${d.savedMouth.contributingAreaKm2.toLocaleString('en-AU',{maximumFractionDigits:0})} km²`}</dd>
    </dl>
    <p className="small">The displayed estimate combines contributing areas along supported river reaches. The mouth-only result is a diagnostic, not a substitute for those reaches or a verified official basin.</p>
    <h3>Published catchment comparison</h3><p className="small">Published context: approximately {data.referenceComparison.publishedAreaKm2.toLocaleString('en-AU')} km². This estimate is {Math.round(data.referenceComparison.estimateRatio*100)}% of that area; the difference remains unverified.</p>
    <p className="small">{data.referenceComparison.note}</p><a className="source-link" href={data.referenceComparison.sourceUrl} target="_blank" rel="noreferrer">{data.referenceComparison.sourceTitle}</a>
    <h3>Catchment limitations</h3><ul className="small">{data.limitations.map(note=><li key={note}>{note}</li>)}</ul>
    <details><summary>Drainage method and elevation snapshot</summary><p className="small">{d.routing}</p><p className="small">{d.anchorRule}</p>
      <p className="small">{data.raster.tileCount} elevation tiles; {data.raster.cacheResolutionWebMercatorMetres.toFixed(1)} projected m cache spacing; {data.raster.sourceEpoch}; {data.raster.verticalDatum} heights.</p>
      <pre>{data.raster.checksum}</pre><p className="small">Processor {data.version}</p></details>
  </section>;
}

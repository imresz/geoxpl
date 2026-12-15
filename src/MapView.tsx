import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { featureLabel, type Feature, type Interpolation } from './api';
import { LocateFixed, Maximize, MapPin, RefreshCw } from 'lucide-react';
import { CONTOUR_SOURCE, CONTOUR_PREFERENCE, contourSource, contourLayer, contourCoverage } from './contours';
import 'maplibre-gl/dist/maplibre-gl.css';
import {valleyBoundaryOf,floodMappingOf} from './ValleyEvidence';
import {catchmentOf} from './Catchment';

const INITIAL: [number, number, number, number] = [137.5, -40.8, 151.2, -32.5];
const FEATURE_PADDING = { top: 70, right: 60, bottom: 110, left: 55 };
const padding = (map: maplibregl.Map) => map.getContainer().clientHeight < 330 ? { top: 35, right: 45, bottom: 50, left: 45 } : FEATURE_PADDING;
export function MapView({ feature, focus, reviewFocus }: { feature: Feature | null; focus?: Interpolation | null; reviewFocus?: [number, number] | null }) {
  const element = useRef<HTMLDivElement>(null), map = useRef<maplibregl.Map | null>(null);
  const [loaded, setLoaded] = useState(false), [error, setError] = useState(''), [center, setCenter] = useState('37.10 S, 144.35 E');
  const [showEstimates, setShowEstimates] = useState(true);
  const [showFlood,setShowFlood]=useState(true);
  const [layerControlsOpen,setLayerControlsOpen]=useState(()=>!window.matchMedia('(max-width:620px)').matches);
  const boundary=valleyBoundaryOf(feature),flood=floodMappingOf(feature);
  const catchment=feature?.extentEstimate?.kind==='drainage_catchment'?catchmentOf(feature):undefined;
  const [showContours, setShowContours] = useState(() => { try { return localStorage.getItem(CONTOUR_PREFERENCE) === 'true'; } catch { return false; } });
  const [contourLoading, setContourLoading] = useState(false), [contourError, setContourError] = useState(false), [contourAttempt, setContourAttempt] = useState(0);
  const [contourAvailability, setContourAvailability] = useState<string | null>('Contours hidden at overview scale');
  const bounds = feature?.displayBbox || feature?.bbox || INITIAL;
  const plmExtent=feature?.statePark||feature?.forest;
  const estimates = feature?.interpolations?.features || [];
  const attribution = [...new Set(feature?.evidence.map(e => e.attribution).filter(Boolean) || [])].join(' · ');
  useEffect(() => { setShowEstimates(true); setShowFlood(true); setLayerControlsOpen(!window.matchMedia('(max-width:620px)').matches); }, [feature?.id]);
  useEffect(() => {
    if (!element.current) return;
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({ container: element.current, bounds: INITIAL, fitBoundsOptions: { padding: 40 }, attributionControl: false, maxZoom: 18,
        style: { version: 8, sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap contributors</a>' } }, layers: [{ id: 'basemap', type: 'raster', source: 'osm', paint: { 'raster-saturation': -0.45, 'raster-opacity': 0.9 } }] }
      });
    } catch { setError('This browser could not start the map. WebGL is required.'); return; }
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    m.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
    m.addControl(new maplibregl.AttributionControl({}), 'bottom-right');
    m.on('load', () => {
      m.addSource('victoria', { type: 'geojson', data: '/victoria.geojson', attribution: '<a href="https://www.geoboundaries.org/" target="_blank">geoBoundaries (CC BY 4.0)</a>' });
      m.addLayer({ id: 'victoria-outline', type: 'line', source: 'victoria', paint: { 'line-color': '#186454', 'line-width': 1.8, 'line-opacity': 0.65, 'line-dasharray': [4, 3] } });
      m.addSource('selected', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'valley-fill', type: 'fill', source: 'selected', filter: ['==', '$type', 'Polygon'], paint: { 'fill-color': '#188a75', 'fill-opacity': 0.18 } });
      m.addLayer({ id: 'feature-halo', type: 'line', source: 'selected', paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.9 } });
      m.addLayer({ id: 'feature-line', type: 'line', source: 'selected', paint: { 'line-color': '#126fcb', 'line-width': 3.5 } });
      m.addSource('estimated-extent', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'estimated-extent-fill', type: 'fill', source: 'estimated-extent', paint: { 'fill-color': '#a33f71', 'fill-opacity': 0.15 } });
      m.addLayer({ id: 'estimated-extent-halo', type: 'line', source: 'estimated-extent', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 6, 'line-dasharray': [0.1, 1.6] } });
      m.addLayer({ id: 'estimated-extent-line', type: 'line', source: 'estimated-extent', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#a33f71', 'line-width': 3, 'line-dasharray': [0.1, 3.2] } });
      m.addSource('estimated-natural-edges',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      m.addLayer({id:'estimated-natural-halo',type:'line',source:'estimated-natural-edges',layout:{'line-cap':'round'},paint:{'line-color':'#ffffff','line-width':6,'line-dasharray':[.1,1.6]}});
      m.addLayer({id:'estimated-natural-line',type:'line',source:'estimated-natural-edges',layout:{'line-cap':'round'},paint:{'line-color':'#a33f71','line-width':3,'line-dasharray':[.1,3.2]}});
      m.addSource('study-cut-edges',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      m.addLayer({id:'study-cut-halo',type:'line',source:'study-cut-edges',paint:{'line-color':'#ffffff','line-width':5,'line-dasharray':[4,2]}});
      m.addLayer({id:'study-cut-line',type:'line',source:'study-cut-edges',paint:{'line-color':'#56666d','line-width':2,'line-dasharray':[6,3]}});
      m.addSource('catchment-river',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      m.addLayer({id:'catchment-river-halo',type:'line',source:'catchment-river',paint:{'line-color':'#ffffff','line-width':5}});
      m.addLayer({id:'catchment-river-line',type:'line',source:'catchment-river',paint:{'line-color':'#126fcb','line-width':2.5}});
      m.addSource('published-flood-support',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      m.addLayer({id:'published-flood-fill',type:'fill',source:'published-flood-support',paint:{'fill-color':'#2279bb','fill-opacity':.25}});
      m.addLayer({id:'published-flood-line',type:'line',source:'published-flood-support',paint:{'line-color':'#2279bb','line-width':1.2}});
      m.addSource('interpolated', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'interpolated-halo', type: 'line', source: 'interpolated', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 6, 'line-dasharray': [0.1, 1.6] } });
      m.addLayer({ id: 'interpolated-line', type: 'line', source: 'interpolated', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#a33f71', 'line-width': 3, 'line-dasharray': [0.1, 3.2] } });
      m.addSource('endpoints', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'endpoint-points', type: 'circle', source: 'endpoints', paint: { 'circle-radius': 6, 'circle-color': ['match', ['get', 'kind'], 'review', '#a97016', 'source', '#186454', '#b84e36'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
      setLoaded(true);
    });
    const updateView = () => {
      const c = m.getCenter(); setCenter(`${Math.abs(c.lat).toFixed(2)} ${c.lat < 0 ? 'S' : 'N'}, ${Math.abs(c.lng).toFixed(2)} ${c.lng < 0 ? 'W' : 'E'}`);
      const b = m.getBounds(); setContourAvailability(contourCoverage([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], m.getZoom()));
    };
    m.on('moveend', updateView); m.on('load', updateView);
    m.on('error', e => { if (('sourceId' in e && e.sourceId === CONTOUR_SOURCE) || e.error?.message?.includes('victoria')) return; setError('Some map tiles are unavailable. Check your internet connection.'); });
    return () => { m.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    try { localStorage.setItem(CONTOUR_PREFERENCE, String(showContours)); } catch { /* Storage may be disabled; the overlay still works for this visit. */ }
    if (!loaded || !map.current || !showContours) return;
    const m = map.current;
    setContourError(false); setContourLoading(true);
    const loading = (event: maplibregl.MapSourceDataEvent) => { if (event.sourceId === CONTOUR_SOURCE) setContourLoading(true); };
    const loadedSource = (event: maplibregl.MapSourceDataEvent) => { if (event.sourceId === CONTOUR_SOURCE && event.isSourceLoaded) setContourLoading(false); };
    const failed = (event: maplibregl.ErrorEvent) => { if ('sourceId' in event && event.sourceId === CONTOUR_SOURCE) { setContourError(true); setContourLoading(false); } };
    m.on('sourcedataloading', loading); m.on('sourcedata', loadedSource); m.on('error', failed);
    m.addSource(CONTOUR_SOURCE, contourSource());
    m.addLayer(contourLayer(), 'victoria-outline');
    return () => {
      m.off('sourcedataloading', loading); m.off('sourcedata', loadedSource); m.off('error', failed);
      if (map.current !== m) return;
      if (m.getLayer(CONTOUR_SOURCE)) m.removeLayer(CONTOUR_SOURCE);
      if (m.getSource(CONTOUR_SOURCE)) m.removeSource(CONTOUR_SOURCE);
    };
  }, [loaded, showContours, contourAttempt]);
  useEffect(() => {
    if (!loaded || !map.current) return;
    map.current.setPaintProperty('feature-line','line-color',feature?.type==='road_route'?'#984465':feature?.type==='state_park'?'#267f85':feature?.type==='state_forest'?'#697b2b':feature?.type==='national_park'?'#26743c':'#126fcb');
    map.current.setPaintProperty('feature-line', 'line-dasharray', (feature?.roadRoute?.review || feature?.roadRoute?.contribution) ? [2, 1.5] : null);
    map.current.setPaintProperty('valley-fill','fill-color',feature?.type==='state_park'?'#57a89a':feature?.type==='state_forest'?'#adba65':feature?.type==='national_park'?'#4c9a54':'#188a75');
    (map.current.getSource('selected') as maplibregl.GeoJSONSource).setData(feature && !feature.extentEstimate ? { type: 'Feature', properties: {}, geometry: feature.geometry } : { type: 'FeatureCollection', features: [] });
    (map.current.getSource('estimated-extent') as maplibregl.GeoJSONSource).setData(feature?.extentEstimate ? { type: 'Feature', properties: {}, geometry: feature.geometry } : { type: 'FeatureCollection', features: [] });
    (map.current.getSource('estimated-natural-edges') as maplibregl.GeoJSONSource).setData(boundary?.estimatedEdges||{type:'FeatureCollection',features:[]});
    (map.current.getSource('study-cut-edges') as maplibregl.GeoJSONSource).setData(boundary?.studyCuts||{type:'FeatureCollection',features:[]});
    (map.current.getSource('catchment-river') as maplibregl.GeoJSONSource).setData(catchment?{type:'Feature',properties:{},geometry:catchment.riverGeometry}:{type:'FeatureCollection',features:[]});
    (map.current.getSource('published-flood-support') as maplibregl.GeoJSONSource).setData(flood?.geometry?{type:'Feature',properties:{},geometry:flood.geometry}:{type:'FeatureCollection',features:[]});
    for(const layer of ['estimated-extent-halo','estimated-extent-line'])map.current.setPaintProperty(layer,'line-opacity',boundary?0:layer==='estimated-extent-halo'?.9:1);
    (map.current.getSource('interpolated') as maplibregl.GeoJSONSource).setData(feature?.interpolations || { type: 'FeatureCollection', features: [] });
    const points = (['source', 'mouth'] as const).flatMap(kind => feature?.[kind] ? [{ kind, coordinates: feature[kind]!.coordinates }] : []);
    (map.current.getSource('endpoints') as maplibregl.GeoJSONSource).setData({
      type: 'FeatureCollection',
      features: [...points, ...(feature?.roadRoute?.review?.checks || []).map(check => ({ kind: 'review', coordinates: check.coordinates }))]
        .map(({ kind, coordinates }) => ({ type: 'Feature', properties: { kind }, geometry: { type: 'Point', coordinates } }))
    });
    if (feature) map.current.fitBounds(bounds, { padding: padding(map.current), maxZoom: 13, duration: 900 });
    const resize = new ResizeObserver(() => {
      map.current?.resize();
      if (map.current) map.current.fitBounds(bounds, { padding: feature ? padding(map.current) : 35, maxZoom: 13, duration: 0 });
    });
    if (element.current) resize.observe(element.current);
    return () => resize.disconnect();
  }, [feature, loaded]);
  useEffect(() => {
    if (!loaded || !map.current) return;
    for (const layer of ['interpolated-line', 'interpolated-halo', 'estimated-extent-fill', 'estimated-extent-halo', 'estimated-extent-line','estimated-natural-halo','estimated-natural-line','study-cut-halo','study-cut-line']) map.current.setLayoutProperty(layer, 'visibility', showEstimates ? 'visible' : 'none');
  }, [showEstimates, loaded]);
  useEffect(()=>{if(loaded&&map.current)for(const layer of ['published-flood-fill','published-flood-line'])map.current.setLayoutProperty(layer,'visibility',showFlood?'visible':'none');},[loaded,showFlood]);
  useEffect(() => {
    if (!loaded || !map.current || !focus) return;
    setShowEstimates(true);
    const box = new maplibregl.LngLatBounds();
    focus.geometry.coordinates.forEach(p => box.extend([p[0], p[1]]));
    map.current.fitBounds(box, { padding: padding(map.current), maxZoom: 14, duration: 650 });
  }, [focus, loaded]);
  useEffect(() => {
    if (loaded && reviewFocus) map.current?.easeTo({ center: reviewFocus, zoom: 15, duration: 650 });
  }, [reviewFocus, loaded]);
  return <section className="map-region" aria-label="Interactive geographical map">
    <div className="map-canvas" ref={element} />
    <div className="map-summary"><div className="map-location"><MapPin size={14}/><span>{feature ? featureLabel(feature) : 'Southeastern Australia'}</span></div>
    {flood&&boundary?(<section className="map-legend" aria-label="Map legend"><strong>Map legend</strong>
      <span className="flood-key-line"><i className="legend-interpolated"/>{feature?.extentEstimate?.kind==='valley_floor'?'Estimated floor edge':'Estimated terrain edge'}</span>
      <span className="flood-key-line"><i className="legend-study-cut"/>Study limit, not a valley edge</span>
      <span className="flood-key-line" style={{opacity:showFlood?1:.55}}><i className="legend-flood-support"/>Archived 1% AEP flood evidence{!showFlood?' (hidden)':''}</span>
      <details className="layer-controls" open={layerControlsOpen} onToggle={e=>setLayerControlsOpen(e.currentTarget.open)}><summary>Layers and flood details</summary><div>
        <label><input type="checkbox" aria-label="Show contours" checked={showContours} disabled={!loaded} onChange={e=>setShowContours(e.target.checked)}/>Contours (Victoria)</label>
        <label><input type="checkbox" aria-label="Show valley interpretation" checked={showEstimates} onChange={e=>setShowEstimates(e.target.checked)}/>Valley interpretation</label>
        <label><input type="checkbox" aria-label="Show published flood evidence" checked={showFlood} onChange={e=>setShowFlood(e.target.checked)}/>Published flood evidence</label>
        <span>Archive: {flood?.archiveDate.slice(0,10)}</span><span>Not current flooding; coverage is partial</span>
        {showContours&&<span>{contourAvailability||(contourError?'Some contour tiles unavailable':contourLoading?'Loading contours':'Elevations in metres')}</span>}
      </div></details>
    </section>):(<section className="map-legend" aria-label="Map legend"><strong>Map legend</strong>
      <label className="contour-toggle"><input type="checkbox" aria-label="Show contours" checked={showContours} disabled={!loaded} onChange={e => setShowContours(e.target.checked)}/><i className="legend-contour"/>Contours (Victoria)</label>
      {showContours && <span className="contour-status" role="status">{contourAvailability || (contourError ? 'Some contour tiles unavailable' : contourLoading ? 'Loading contours' : 'Elevations in metres')}{contourError && !contourAvailability && <button className="contour-retry" title="Retry contours" aria-label="Retry contours" onClick={() => setContourAttempt(n => n + 1)}><RefreshCw size={14}/></button>}</span>}
      {catchment?<><label><input type="checkbox" aria-label="Show catchment estimate" checked={showEstimates} onChange={e=>setShowEstimates(e.target.checked)}/><i className="legend-interpolated"/>DEM-estimated drainage divide</label><span><i className="legend-recorded"/>Saved Loddon river path</span><span>Catchment estimate, not a valley</span>{catchment.diagnostics.touchesCoverageLimit&&<span>Incomplete at coverage limits</span>}</>:feature && (feature.type === 'road_route' ? feature.roadRoute?.contribution ? <span><i className="legend-recorded" style={{borderColor:'#984465',borderTopStyle:'dashed'}}/>Community-supported candidate</span> : feature.roadRoute?.review ? <><span><i className="legend-recorded" style={{borderColor:'#984465',borderTopStyle:'dashed'}}/>Matched alignment, signing unverified</span><span><i className="endpoint-dot review-point"/>Junctions to verify</span></> : <span><i className="legend-recorded" style={{borderColor:'#984465'}}/>Published route segments</span> : ['national_park','state_forest','state_park'].includes(feature.type)?<><span><i className="legend-recorded" style={{borderColor:feature.type==='state_park'?'#267f85':feature.type==='state_forest'?'#697b2b':'#26743c'}}/>{feature.type==='state_park'?'Published state-park parcels':feature.type==='state_forest'?'Published state-forest parcels':'Published park boundary'}</span><span>{feature.type!=='national_park'?`PLM25 record version: ${plmExtent?.sourceVersionDates.at(-1)?.slice(0,10)||'Not supplied'}`:`CAPAD snapshot: ${feature.park?.boundaryDate}`}</span></>:feature.extentEstimate ? <><label><input type="checkbox" aria-label={`Show ${feature.extentEstimate.label.toLowerCase()}`} checked={showEstimates} onChange={e => setShowEstimates(e.target.checked)}/><i className="legend-interpolated"/>{boundary?(feature.extentEstimate.kind==='valley_floor'?'Estimated floor edge':'Estimated terrain edge'):feature.extentEstimate.label}</label><span>Partial; boundary unverified</span></> : <><span><i className="legend-recorded"/>Recorded geometry</span><label><input type="checkbox" aria-label="Show interpolated connections" checked={showEstimates} disabled={!estimates.length} onChange={e => setShowEstimates(e.target.checked)}/><i className="legend-interpolated"/>Interpolated (unverified)</label></>)}
    {boundary&&(!catchment||boundary.studyCuts.features.length>0)&&<span><i className="legend-study-cut"/>{catchment?'Study limit, not a drainage divide':'Study limit, not a valley edge'}</span>}
    {flood&&<><label><input type="checkbox" aria-label="Show published flood evidence" checked={showFlood} onChange={e=>setShowFlood(e.target.checked)}/><i className="legend-flood-support"/>Published flood evidence · 1% AEP</label><span>Archive: {flood.archiveDate.slice(0,10)}</span><span>Not current flooding; coverage is partial</span></>}
    </section>)}

    {error && <div className="map-error" role="status">{error}<button aria-label="Dismiss map message" onClick={() => setError('')}>×</button></div>}</div>
    <div className="map-tools">
      <button title="Fit selected feature" aria-label="Fit selected feature" onClick={() => { if (map.current) map.current.fitBounds(bounds, { padding: feature ? padding(map.current) : 50 }); }}><Maximize size={18}/></button>
      <button title="Return to Victoria" aria-label="Return to Victoria" onClick={() => map.current?.fitBounds(INITIAL, { padding: 40 })}><LocateFixed size={18}/></button>
    </div>
    <span className="map-coordinates">{center}</span>
    {feature && <div className={`overlay-attribution${feature.extentEstimate ? ' estimated-attribution' : ''}`} title={attribution}>{attribution}</div>}
  </section>;
}

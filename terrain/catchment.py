"""DEM contributing-area estimate, separate from a geomorphological valley."""
import json
import sys
from pathlib import Path
from importlib.metadata import version

import numpy as np
import pyflwdir
import rasterio
from rasterio.features import rasterize, shapes
from rasterio.warp import calculate_default_transform, reproject, transform_geom, Resampling
from scipy import ndimage as ndi
from shapely.geometry import shape, mapping, box, Point
from shapely.ops import unary_union
from reasoning import mosaic, progress, MAX_CELLS
from flood_valley import outlined

ALGORITHM = 'dem-river-catchment/1.0.1'
CELL = 120


def contributing_area(elevation, river, transform, valid=None, cell=CELL):
    if elevation.ndim != 2 or elevation.shape != river.shape or elevation.size > MAX_CELLS:
        raise ValueError('Unsupported catchment grid dimensions.')
    valid = np.isfinite(elevation) if valid is None else valid & np.isfinite(elevation)
    if not river.any() or (river & ~valid).any():
        raise ValueError('The saved river has missing elevation coverage.')
    progress('routing surface drainage across the wider DEM')
    flow = pyflwdir.from_dem(np.where(valid, elevation, -9999).astype('float32'),
                            nodata=-9999, transform=transform, latlon=False, max_depth=-1)
    accumulation = flow.upstream_area(unit='km2')
    channels = valid & (accumulation >= 5)
    seeds = np.flatnonzero(river)
    snapped, offsets = flow.snap(idxs=seeds, mask=channels, max_length=360, unit='m')
    accepted = (snapped >= 0) & (snapped < elevation.size) & (offsets <= 360)
    accepted[accepted] &= channels.ravel()[snapped[accepted]]
    if accepted.mean() < .65:
        raise ValueError('The saved river and DEM drainage agree too weakly for a catchment estimate.')
    anchors = np.unique(snapped[accepted])
    # The union includes tributaries reaching any supported saved river reach, not only
    # one fragile outlet on the modified, low-relief northern floodplain.
    mask = (flow.basins(idxs=anchors) > 0) & valid
    edge = np.zeros_like(valid)
    edge[[0, -1], :] = True
    edge[:, [0, -1]] = True
    coverage_edge = valid & ndi.binary_dilation(~valid)
    truncated = bool((mask & (edge | coverage_edge)).any())
    supported = ndi.binary_dilation(mask, iterations=3)
    diagnostics = {
        'analysisCellMetres': cell, 'routing': 'D8, depression filling to spill points; no river burning',
        'anchorRule': 'Saved river cells routed downstream at most 360 m to DEM channels with at least 5 km2 contributing area. Union of their upstream contributing areas.',
        'mappedCellMatchShare': float(accepted.mean()), 'mappedCellsWithinCatchmentShare': float(supported[river].mean()),
        'medianSnapMetres': float(np.median(offsets[accepted])), 'anchorCount': int(anchors.size),
        'gridAreaKm2': float(mask.sum()*cell**2/1e6), 'touchesCoverageLimit': truncated,
        'validElevationShare': float(valid.mean()),
    }
    return mask, diagnostics, flow, accumulation


def derive(manifest_path, request):
    if request.get('analysisCellMetres') != CELL:
        raise ValueError('Unsupported catchment analysis resolution.')
    manifest = json.loads(Path(manifest_path).read_text())
    raw, source_transform = mosaic(manifest, allow_nodata=True)
    bounds = rasterio.transform.array_bounds(*raw.shape, source_transform)
    transform, width, height = calculate_default_transform('EPSG:3857', 'EPSG:3577', raw.shape[1], raw.shape[0], *bounds, resolution=CELL)
    if width*height > MAX_CELLS:
        raise ValueError('Catchment exceeds the five-million-cell processing limit.')
    grid = np.full((height, width), np.nan, dtype='float32')
    reproject(raw, grid, src_transform=source_transform, src_crs='EPSG:3857', dst_transform=transform,
              dst_crs='EPSG:3577', src_nodata=np.nan, dst_nodata=np.nan, resampling=Resampling.bilinear)
    del raw
    domain = shape(transform_geom('EPSG:4326', 'EPSG:3577', mapping(box(*request['scope']))))
    river = shape(transform_geom('EPSG:4326', 'EPSG:3577', request['riverGeometry']))
    if not domain.contains(river):
        raise ValueError('The complete saved river must lie inside the catchment DEM domain.')
    raster = lambda geom: rasterize([(mapping(geom), 1)], out_shape=grid.shape, transform=transform, dtype='uint8').astype(bool)
    study = raster(domain)
    valid = np.isfinite(grid) & study
    mask, diagnostics, flow, accumulation = contributing_area(grid, raster(river), transform, valid)
    progress('validating contributing-area polygon and coverage limits')
    parts = [shape(g) for g, value in shapes(mask.astype('uint8'), mask=mask, transform=transform) if value == 1]
    polygon = unary_union(parts).intersection(domain)
    if not polygon.is_valid:
        raise ValueError('Catchment polygon topology is invalid; no automatic repair.')
    coverage_parts = [shape(g) for g, value in shapes(valid.astype('uint8'), mask=valid, transform=transform) if value == 1]
    coverage = unary_union(coverage_parts).intersection(domain)
    outline = outlined(polygon, coverage, cell=CELL)
    outline['boundaryEvidence']['meaning'] = 'Dotted edges are DEM-estimated drainage divides, not valley edges. Dashed edges are analysis limits.'
    # Report outlet agreement without silently selecting the largest neighbouring basin.
    mouth = shape(transform_geom('EPSG:4326', 'EPSG:3577', mapping(Point(request['mouth']))))
    row, col = rasterio.transform.rowcol(transform, mouth.x, mouth.y)
    mouth_diagnostics = {'coordinates': request['mouth'], 'label': request['mouthLabel'], 'contributingAreaKm2': None}
    if 0 <= row < height and 0 <= col < width and valid[row, col]:
        index = row*width+col
        snapped, distance = flow.snap(idxs=np.array([index]), mask=accumulation >= 5, max_length=360, unit='m')
        if 0 <= snapped[0] < grid.size and distance[0] <= 360 and accumulation.ravel()[snapped[0]] >= 5:
            mouth_diagnostics.update(contributingAreaKm2=float(accumulation.ravel()[snapped[0]]), snapMetres=float(distance[0]))
    diagnostics['savedMouth'] = mouth_diagnostics
    diagnostics['versions'] = {lib: version(lib) for lib in ['numpy', 'rasterio', 'shapely', 'pyflwdir', 'numba', 'lerc']}
    limitations = [
        'An experimental surface-drainage estimate, not the valley, a flood extent or an official catchment boundary.',
        'Union of upstream areas reaching supported mapped Loddon reaches. It is not a single validated mouth-outlet watershed.',
        '120 m analysis smooths small ridges and channels. The nominal 10 m source does not imply 10 m catchment accuracy.',
        'Depression filling assumes surface spill connections. Groundwater, culverts, irrigation transfers, levees and distributary flow are not modelled.',
        'Flat northern terrain can route differently from the mapped river; one D8 direction per cell cannot represent divided flows.',
    ]
    if diagnostics['touchesCoverageLimit']:
        limitations.append('Contributing land reaches the DEM study or missing-data limit. The displayed catchment is incomplete; grey dashed edges are artificial cutoffs.')
    return {'algorithmVersion': ALGORITHM, 'validation': 'Shapely-GEOS projected and WGS84 topology',
            **outline, 'diagnostics': diagnostics, 'limitations': limitations}


if __name__ == '__main__':
    try:
        print(json.dumps(derive(sys.argv[1], json.loads(Path(sys.argv[2]).read_text())), allow_nan=False))
    except Exception as error:
        print(json.dumps({'error': str(error)}), file=sys.stderr)
        sys.exit(1)

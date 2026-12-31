"""Public French observations in one local metric CRS, with a disk cache."""
import json
import math
import time
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache

import numpy as np
from pyproj import Transformer
import rasterio
import requests
from scipy.ndimage import map_coordinates

from extract import CACHE, ORIGIN

CRS = f"+proj=aeqd +lon_0={ORIGIN[0]} +lat_0={ORIGIN[1]} +datum=WGS84 +units=m"
xy = Transformer.from_crs(4326, CRS, always_xy=True).transform
gps = Transformer.from_crs(CRS, 4326, always_xy=True).transform
lambert = Transformer.from_crs(CRS, 2154, always_xy=True).transform
FINE = (-5888, -6144, 6144, 6656)
REGION = (-7500, -7600, 8000, 8200)
CANOPY = (-6200, -6400, 6500, 6900)


def fetch(key, url, **params):
    path = CACHE / key
    if path.exists():
        return path
    path.parent.mkdir(parents=True, exist_ok=True)
    for n in range(5):
        try:
            r = requests.get(url, params=params, timeout=60)
            r.raise_for_status()
            if key.endswith('.bil') and len(r.content) != 4 * 256**2:
                raise ValueError(f'Bad tile {key}, {r.content[:128]}')
            if key.endswith('.json'):
                r.json()
            part = path.with_suffix('.partial')
            part.write_bytes(r.content)
            part.replace(path)
            return path
        except (ValueError, requests.RequestException):
            if n == 4:
                raise
            time.sleep(2**n)


def ign(bounds=REGION, surface=False):
    """Sample IGN RGE ALTI or MNS on their WGS84 geographic pyramid."""
    level = 15 if surface else 14

    def pixels(e, n):
        lon, lat = gps(e, n)
        k = 2 ** level / 180
        return (180 + lon) * k, (90 - lat) * k

    w, s, e, n = bounds
    cols, rows = pixels(np.array([w, w, e, e]), np.array([s, n, s, n]))
    x0, y0 = math.floor(cols.min()), math.floor(rows.min())
    width, height = math.ceil(cols.max()) - x0, math.ceil(rows.max()) - y0

    def read(cell):
        x, y = cell
        path = fetch(f'ign/{level}-{x}-{y}.bil', 'https://data.geopf.fr/wmts',
                     service='WMTS', version='1.0.0', request='GetTile', style='normal',
                     layer='ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES' + ('.MNS' if surface else ''),
                     tilematrixset='WGS84G_4_17' if surface else 'WGS84G_6_14', tilematrix=level,
                     tilecol=x, tilerow=y, format='image/x-bil;bits=32')
        return np.fromfile(path, dtype='<f4').reshape(256, 256)

    with ThreadPoolExecutor(4) as pool:
        tiles = list(pool.map(read, ((x0 + x, y0 + y) for y in range(height) for x in range(width))))
    arr = np.block([tiles[i:i + width] for i in range(0, len(tiles), width)])

    def sample(e, n):
        x, y = pixels(e, n)
        return map_coordinates(arr, [(y - y0) * 256 - .5, (x - x0) * 256 - .5], order=1, mode='nearest')
    return sample


@lru_cache(maxsize=6)
def dsm(x, y):
    name = f'Copernicus_DSM_COG_10_N{y:02d}_00_E{x:03d}_00_DEM'
    path = fetch(f'glo/{name}.tif', f'https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif')
    with rasterio.open(path) as tile:
        return ~tile.transform, tile.read(1)


def horizon(e, n):
    lon, lat = gps(e, n)
    result = np.empty(lon.shape, dtype=np.float32)
    for x in range(math.floor(lon.min()), math.floor(lon.max()) + 1):
        for y in range(math.floor(lat.min()), math.floor(lat.max()) + 1):
            mask = (np.floor(lon) == x) & (np.floor(lat) == y)
            if mask.any():
                transform, data = dsm(x, y)
                col, row = transform * (lon[mask], lat[mask])
                result[mask] = map_coordinates(data, [row - .5, col - .5], order=1, mode='nearest')
    return result


def topo(layer, box=REGION):
    """BD TOPO by Lambert-93 bounding box. Keep WFS pagination explicit."""
    w, s, e, n = box
    x, y = lambert([w, w, e, e], [s, n, s, n])
    bbox = ','.join(str(round(v)) for v in (min(x), min(y), max(x), max(y)))
    offset = 0
    while True:
        path = fetch(f'topo/{layer}-{bbox}-{offset}.json', 'https://data.geopf.fr/wfs/ows',
                     SERVICE='WFS', VERSION='2.0.0', REQUEST='GetFeature', TYPENAMES='BDTOPO_V3:' + layer,
                     SRSNAME='EPSG:4326', OUTPUTFORMAT='application/json', COUNT=5000, STARTINDEX=offset,
                     BBOX=bbox + ',EPSG:2154')
        data = json.loads(path.read_bytes())
        for row in data['features']:
            yield row['properties'], row['geometry']['coordinates']
        if not data['features']:
            assert offset == int(data['numberMatched'])
        offset += len(data['features'])
        if offset == int(data['numberMatched']):
            break


if __name__ == '__main__':
    for box, mns in [(REGION, False), (CANOPY, True)]:
        print('MNS' if mns else 'RGE ALTI', box, flush=True)
        print(ign(box, mns)(np.array([0]), np.array([0])), flush=True)
    print('Horizon', horizon(*np.mgrid[-42000:42001:5000, -42000:42001:5000]).max())

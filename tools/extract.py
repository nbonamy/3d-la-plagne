"""Freeze nearby OpenSkiMap features for the site survey. No global files are written."""
import gzip
import json
from pathlib import Path
import sys

AREA = 'f47f7e05cc676b25b6a00f77f0b86a897f03018c'
ORIGIN = (6.70, 45.505)
CACHE = Path('.check/source')
ROOT = Path('public/la-plagne')


def extract(root, kind):
    own = AREA.encode()
    with gzip.open(root / f'{kind}.geojson.gz') as stream, (CACHE / f'{kind}.jsonl').open('wb') as out:
        count = assigned = 0
        for line in stream:
            if own not in line and b'45.5' not in line and b'45.4' not in line:
                continue
            row = line.rstrip().rstrip(b',')
            geom = json.loads(row)['geometry']
            if geom['type'] not in ('LineString', 'Polygon'):
                continue
            points = geom['coordinates'] if geom['type'] == 'LineString' else geom['coordinates'][0]
            if own not in line and not any(6.582 < p[0] < 6.796 and 45.447 < p[1] < 45.577 for p in points):
                continue
            count += 1
            assigned += own in line
            out.write(row + b'\n')
        print(kind, count, 'nearby including', assigned, 'assigned to La Plagne', flush=True)


if __name__ == '__main__':
    CACHE.mkdir(parents=True, exist_ok=True)
    for layer in ('lifts', 'runs'):
        extract(Path(sys.argv[1]) if len(sys.argv) > 1 else CACHE, layer)

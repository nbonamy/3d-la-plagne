"""Projection, catalogue identities and source provenance shared by the data builders."""
import importlib
import json
from pathlib import Path
import re
import unicodedata

from extract import AREA, ORIGIN, CACHE, ROOT
from inventory import SECTORS, items

BOOKS = {s: importlib.import_module('sectors.' + s) for s in SECTORS}
TYPES = {
    'SURFACE_LIFT': 'platter', 'CHAIRLIFT': 'chair_lift', 'DETACHABLE_CHAIRLIFT': 'chair_lift',
    'FUNITEL': 'gondola', 'GONDOLA': 'gondola', 'TRAM': 'cable_car',
    'ROPE_TOW': 'rope_tow', 'MAGIC_CARPET': 'magic_carpet',
}
CABINS = {
    'belle-plagne': 'egg', 'funiplagne': 'red', 'telebus': 'white', 'telemetro': 'red',
    'glaciers-1': 'graphite', 'glaciers-2': 'graphite', 'roche-de-mio-1': 'graphite',
    'roche-de-mio-2': 'graphite', 'champagny': 'red', 'coches': 'egg',
    'telebuffette': 'white', 'montalbert': 'red', 'lac-noir': 'blue',
    'vanoise-express': 'white', 'vanoise-peisey': 'white',
}


def slug(name):
    key = unicodedata.normalize('NFKD', name.lower()).encode('ascii', 'ignore').decode()
    return re.sub('[^a-z0-9]+', '-', key).strip('-')


def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False)


def save(path, data, check):
    """Emit one JSON record per line for reviewable survey and network changes."""
    def rows(value):
        if not value:
            return encode(value)
        if isinstance(value, dict):
            return '{\n    ' + ',\n    '.join(encode(k) + ': ' + encode(v) for k, v in value.items()) + '\n  }'
        if isinstance(value, list) and isinstance(value[0], dict):
            return '[\n    ' + ',\n    '.join(map(encode, value)) + '\n  ]'
        return encode(value)

    result = '{\n  ' + ',\n  '.join(encode(k) + ': ' + rows(v) for k, v in data.items()) + '\n}\n'
    if check:
        if result != path.read_text():
            raise SystemExit('Rebuild ' + str(path))
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(result)


def sources(kind):
    from geo import xy
    records = {}
    for raw in (CACHE / f'{kind}.jsonl').read_text().splitlines():
        obj = json.loads(raw)
        g, p = obj['geometry'], obj['properties']
        if g['type'] != 'LineString' or p['status'] != 'operating':
            continue
        key = p['id'][:6]
        assert key not in records
        coords = g['coordinates']
        rec = dict(id=p['id'], name=p['name'], osm=[s['id'] for s in p['sources'] if s['type'] == 'openstreetmap'],
                   points=[[round(v, 1) for v in xy(x, y)] for x, y, z in coords],
                   elevations=[z for x, y, z in coords])
        if kind == 'lifts':
            rec.update(surveyType=p['liftType'], seats=p['occupancy'])
        else:
            rec.update(difficulty=p['difficulty'], uses=p['uses'])
        records[key] = rec
    return records


# Indiens is belt #74 between Funiplagne (#30) and Colorado (#38).
# The two tows differ from the OSM axes by 56–60 m at the terminals.
# IGN agrees with the loading buildings and the published dimensions.
IGN_LIFTS = {
    'carpet': ('TRANCABL0000002292259258', 'Indiens', 'magic_carpet'),
    'dromadaire': ('TRANCABL0000000012537693', 'Dromadaire', 'platter'),
    'ecureuils': ('TRANCABL0000002011523826', 'Écureuils', 'platter'),
}


def french_lifts():
    from geo import topo, xy
    features = {row['cleabs']: (row, axis) for row, axis in topo('transport_par_cable')}
    for key, (ref, name, kind) in IGN_LIFTS.items():
        row, axis = features[ref]
        assert row['nature'].startswith('Tapis roulant' if kind == 'magic_carpet' else 'Téléski')
        assert row['etat_de_l_objet'] == 'En service' and axis[0][2] < axis[-1][2]
        yield key, dict(id=ref, name=name, source='IGN BD TOPO transport_par_cable',
                        points=[[round(v, 1) for v in xy(x, y)] for x, y, z in axis],
                        elevations=[z for x, y, z in axis], surveyType=kind)


def vertex(lines, ref):
    if not isinstance(ref, str):
        return list(ref)
    key, index = ref.split(':')
    return lines[key]['points'][int(index)]


def collect(refresh=False):
    if refresh:
        runs, lifts = sources('runs'), sources('lifts')
        lifts.update(french_lifts())
    else:
        data = json.loads((ROOT / 'survey.json').read_text())
        assert data['area'] == AREA and data['origin'] == list(ORIGIN)
        runs, lifts = data['lines'], data['lifts']
    catalogue = dict(sectors={k: label for k, (_, label) in SECTORS.items()}, pistes={}, mapPistes={}, lifts={})
    survey = dict(area=AREA, origin=ORIGIN, lines={}, lifts={})
    official = items()
    used = set()
    for sector, book in BOOKS.items():
        for key, (source, points) in book.extra.items():
            assert key not in runs or runs[key].get('approximate')
            runs[key] = dict(approximate=True, source=source, points=[vertex(runs, p) for p in points])
        for number, (sid, title, source) in book.services.items():
            row = official[number]
            assert row['sector'] == sector and row['kind'] == 'LIFT'
            lift = lifts[source].copy()
            lift['type'] = TYPES[row['grade']]
            if sid == 'glaciers-1' and refresh:
                # The outbound leg from Roche de Mio descends to the intermediate stop.
                for field in ('points', 'elevations'):
                    lift[field] = lift[field][::-1]
            survey['lifts'][source] = lift
            entry = dict(name=title, start=sid, source=source, bulletin=[number])
            if number == 12837:
                entry['bulletin'].append(12864)
            if lift['type'] == 'chair_lift':
                entry.update(seats=lift['seats'], detachable=row['grade'] == 'DETACHABLE_CHAIRLIFT')
            if sid in CABINS:
                entry['cabin'] = CABINS[sid]
            catalogue['lifts'][sector+'/rm-'+sid] = entry
        for number, (name, paths, *activity) in book.trails.items():
            row = official[number]
            assert row['sector'] == sector and (row['kind'] == 'DOWNHILL_SKIING') == (not activity), row
            entry = dict(name=name, colour=activity[0] if activity else row['grade'].lower(), bulletin=[number])
            if row['kind'] == 'UNDEF':
                entry['training'] = True
            catalogue['mapPistes' if activity else 'pistes'][sector+'/'+slug(name)] = entry
            used.update(p.split(':')[0] for p in paths.split())
        used.update(p.split(':')[0] for p in book.links.split())
    survey['lines'] = {key: runs[key] for key in sorted(used)}
    assert len(catalogue['lifts']) == len(survey['lifts']) == 76
    assert len(catalogue['pistes']) == 139 and len(catalogue['mapPistes']) == 17
    return catalogue, survey

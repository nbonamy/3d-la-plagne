"""Reconcile the seven Alpine sector tables using the IDs behind the public openings page."""
import argparse
import csv
from collections import Counter
import json
from pathlib import Path
from extract import CACHE

SECTORS = {
    'centre': ('498', 'Plagne Centre'),
    'bellecote': ('500', 'Plagne Bellecôte'),
    'aime': ('3796', 'Plagne Aime 2000'),
    'live': ('501', 'Live 3000'),
    'champagny': ('502', 'Champagny-en-Vanoise'),
    'montchavin': ('503', 'Montchavin – Les Coches'),
    'montalbert': ('504', 'Plagne Montalbert'),
}
FILE = Path(__file__).with_name('winter.tsv')


def items():
    with FILE.open() as stream:
        return {int(row['id']): row for row in csv.DictReader(stream, delimiter='\t')}


def snapshot(remote=False):
    def data(key):
        if remote:
            import requests
            response = requests.get(f'https://ouvertures.la-plagne.com/datas_{key}.json', timeout=30)
            response.raise_for_status()
            return response.json()
        return json.loads((CACHE / f'{key}.json').read_text())

    static, live = [
        {s['id']: s for s in data(key)['poi']}
        for key in ('statics', 'dynamics')
    ]
    assert {s['id'] for s in static.values() if s['lifts'] or any(t['trailType'] == 'DOWNHILL_SKIING'
            for t in s['trails'])} == {v[0] for v in SECTORS.values()}, 'Check sector list'
    for sector, (code, _) in SECTORS.items():
        for group in ('lifts', 'trails'):
            status = {x['id']: x for x in live[code][group]}
            dates = {x['id']: x for x in static[code][group]}
            assert status.keys() == dates.keys(), (sector, 'check active rows', set(status) ^ set(dates))
            for key, row in sorted(dates.items(), key=lambda x: int(x[0])):
                yield dict(id=key, sector=sector, name=row['name'].strip().rstrip('.'),
                           kind=row.get('trailType', 'LIFT'),
                           grade=row.get('liftType', row.get('trailLevel', '')), start=row['departureAltitude'],
                           end=row['arrivalAltitude'], length=row['length'], operating=int(status[key]['operating']),
                           status=status[key]['openingStatus'])


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    action = args.add_mutually_exclusive_group()
    action.add_argument('--record', action='store_true', help='Save the reviewed local bulletin as winter.tsv')
    action.add_argument('--live', action='store_true', help='Compare today’s roster online without writing any files')
    options = args.parse_args()
    rows = list(snapshot(options.live))
    if options.record:
        with FILE.open('w') as stream:
            out = csv.DictWriter(stream, fieldnames=rows[0], delimiter='\t', lineterminator='\n')
            out.writeheader()
            out.writerows(rows)
    frozen = items()
    fields = ['sector', 'name', 'kind', 'grade', 'start', 'end', 'length', 'operating']
    visited = set()
    changed = 0
    for current in rows:
        i = int(current['id'])
        assert i not in visited, ('duplicate bulletin ID', i)
        visited.add(i)
        if i not in frozen or any(str(current[k]) != frozen[i][k] for k in fields):
            raise SystemExit(f'Check {i} {current} against {frozen.get(i)}')
        changed += current['status'] != frozen[i]['status']
    assert set(frozen) == visited, ('Check missing IDs', set(frozen) - visited)
    print(len(frozen), 'rows', Counter(row['kind'] for row in frozen.values()))
    print(Counter(row['grade'] for row in frozen.values() if row['kind'] == 'DOWNHILL_SKIING'))
    for kind in ('DOWNHILL_SKIING', 'LIFT'):
        print(kind, Counter(row['status'] for row in rows if row['kind'] == kind))
    print(changed, 'opening statuses differ from the snapshot')

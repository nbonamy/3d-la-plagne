"""Track and school equipment beside the pistes. Keep the linework in the sector pack."""
import argparse
import json
import math
from geo import topo, xy
from survey import sources, save, ROOT


def sections(model, ident, line):
    # Short sections keep the ice and the barriers in the visible stream tiles.
    chain = [line[0]]
    length = 0
    for i, point in enumerate(line[1:], 1):
        a = chain[-1]
        d = math.dist(a, point)
        if d < .1:
            continue
        steps = math.ceil(d/9)
        for j in range(1, steps+1):
            chain.append([round(p+(q-p)*j/steps, 1) for p, q in zip(a, point)])
        length += d
        if length >= 58 or i == len(line)-1:
            yield dict(model=model, at=chain[len(chain)//2], clearance=6 if model == 'iceTrack' else 0,
                       source=ident, path=chain)
            chain = [point]
            length = 0


def bobsleigh():
    for item, coords in topo('construction_lineaire', (-2350, 800, -1350, 2350)):
        if item.get('nature_detaillee') == 'Piste de bobsleigh':
            line = [[round(q, 1) for q in xy(*p[:2])] for p in coords]
            yield from sections('iceTrack', item['cleabs'], line)


def colorado():
    runs = sources('runs')
    # End the flags before the common walk back to the chair (650d0c).
    # The return apron cuts across the green Indiens practice lane.
    for key in ['91f075', '0bf744', '6f1254', '4f5fb0']:
        run = runs[key]
        assert run['uses'] == ['sled'] and run['name'] == 'Colorado Park'
        yield from sections('colorado', run['id'], run['points'])


def cover():
    lift = json.loads((ROOT / 'survey.json').read_text())['lifts']['carpet']
    a, b = lift['points']
    mid = [round((p+q)/2, 1) for p, q in zip(a, b)]
    return dict(model='canopy', at=mid, clearance=0, source=lift['id'], path=lift['points'])


def belts(sector):
    schools = {'centre': ['08d930', '26400b', 'ce81bc'], 'bellecote': ['0992ea'],
               'montchavin': ['8b72ad'], 'montalbert': ['9cd6e3']}
    lifts = sources('lifts')
    for key in schools[sector]:
        lift = lifts[key]
        assert lift['surveyType'] == 'magic_carpet'
        a, b = lift['points']
        mid = [round((p+q)/2, 1) for p, q in zip(a, b)]
        yield dict(model='schoolBelt', at=mid, clearance=0, source=lift['id'], path=lift['points'],
                   name='Ange' if key == '0992ea' else 'École de ski')


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--check', action='store_true')
    options = args.parse_args()
    for sector, rows in [('centre', [*colorado(), cover(), *belts('centre')]), ('aime', bobsleigh()),
                         ('bellecote', belts('bellecote')), ('montchavin', belts('montchavin')),
                         ('montalbert', belts('montalbert'))]:
        file = ROOT / 'sectors' / sector / 'scenery.json'
        pack = json.loads(file.read_text())
        fixed = [s for s in pack['features'] if s['model'] not in ('iceTrack', 'colorado', 'schoolBelt', 'canopy')]
        pack['features'] = [*fixed, *rows]
        assert len(pack['features']) > len(fixed)
        print(sector, len(pack['features'])-len(fixed), 'track sections')
        save(file, pack, options.check)

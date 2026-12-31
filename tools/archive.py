"""Audit the wider selection against every OpenSkiMap feature assigned to La Plagne."""
from collections import Counter
import json

import shapely
from shapely import LineString, Point, Polygon, STRtree

from extract import AREA, CACHE
from geo import xy
from network import Network
from survey import sources


def assigned(kind):
    rows, areas = {}, {}
    for raw in (CACHE / f'{kind}.jsonl').read_text().splitlines():
        if AREA not in raw:
            continue
        item = json.loads(raw)
        props, shape = item['properties'], item['geometry']
        key = props['id'][:6]
        assert props['status'] == 'operating' and key not in rows and key not in areas
        if shape['type'] == 'Polygon':
            areas[key] = (props, shape['coordinates'][0])
        else:
            assert shape['type'] == 'LineString'
            rows[key] = props
    return rows, areas


def lifts(net):
    known, polygons = assigned('lifts')
    used = net.survey['lifts'].keys() & sources('lifts').keys()
    assert not polygons and len(known) == 75
    # Two axes replaced by IGN, two extra school belts and two
    # installations outside the public service timetable.
    assert known.keys() - used == {'893995', 'f0ab33', '08d930', 'ce81bc', '5434c7', '6d6ae7'}
    assert used - known.keys() == {'f9ecf9', '888a21', '2f0676', 'a23ad1'}
    print(len(used & known.keys()), 'assigned lifts plus', len(used - known.keys()), 'nearby axes and 3 IGN axes')


def tracks(net):
    rows, areas = assigned('runs')
    raw = sources('runs')
    used = net.lines.keys() & raw.keys()
    assert len(areas) + len(rows) == 344
    assert Counter(tuple(s['uses']) for s, _ in areas.values()) == {('downhill',): 59, ('sled',): 2}
    assert len(used & rows.keys()) == 244 and len(used - rows.keys()) == 74
    unused = rows.keys() - used
    other = {key for key in unused if 'downhill' not in rows[key]['uses']}
    assert other == {
        '520aaf',  # Nordic
        '91f075', '0bf744', '6f1254', '4f5fb0', '650d0c',  # Colorado Luge
        '2d6222', '940ebc', 'ff6415',  # short connections at Replat, Oursons and Borseliers
    }
    freeride = {k for k in unused if rows[k]['difficulty'] == 'freeride'}
    assert freeride == {'3544d4', 'c419f7', '3db77a', '566679'}
    # Some archive fragments trace the two sides of the same approach
    # or cross a station apron. Check how close they are to playable snow.
    paths = [LineString([net.xy(v) for v in pts]) for _, pts in net.chains()]
    tree = STRtree(paths)
    contacts = unused - other - freeride
    assert len(contacts) == 26
    for key in contacts:
        line = LineString(raw[key]['points'])
        points = shapely.points(shapely.get_coordinates(shapely.segmentize(line, 5)))
        distances = shapely.distance(points, tree.geometries[tree.nearest(points)])
        # The long curve between Trieuse and Ourson goes around the
        # Bellecôte meeting area. Use the actual lift forecourts here.
        assert max(distances) < (48 if key == 'a79109' else 24), key
        if key not in ('a79109', 'a5257b'):
            assert line.length < 72, key

    # The resort lists this meeting point at the Dahu finish hut.
    # It falls inside the large Belle Plagne polygon on the survey.
    finish = Point(*xy(6.706231, 45.503279))
    def distance(key):
        return Polygon([xy(*pt[:2]) for pt in areas[key][1]]).distance(finish)
    assert distance('19664f') == 0 and round(distance('0f3f1b'), 1) == 371.4
    print(len(rows), 'assigned trails and', len(areas), 'polygons checked,',
          len(used), 'archive lines in the game including', len(used - rows.keys()), 'nearby lines')


if __name__ == '__main__':
    network = Network()
    lifts(network)
    tracks(network)

"""Cross-check the winter services with operating IGN BD TOPO lines."""
from statistics import median
from shapely import LineString

from geo import topo, xy
from survey import collect, IGN_LIFTS


def compare():
    game, survey = collect()
    axes = {}
    for item, coords in topo('transport_par_cable'):
        if item['etat_de_l_objet'] != 'En service':
            continue
        shape = LineString([xy(*p[:2]) for p in coords])
        # Include both trams. Stop before the neighbouring Peisey ski lifts.
        e, n = shape.centroid.coords[0]
        if -5580 < e < 6000 and -6000 < n < 6250 and not (e >= 4500 and n > 0):
            axes[item['cleabs']] = shape
    pairs, gaps, skip = {}, [], set()
    for service in game['lifts'].values():
        key = service['source']
        lift = survey['lifts'][key]
        line = LineString(lift['points'])
        diff, source = min((line.hausdorff_distance(shape), i) for i, shape in axes.items())
        if diff > 70:
            skip.add(service['start'])
            continue
        assert source not in pairs, (service['name'], pairs.get(source))
        if key in IGN_LIFTS:
            assert lift['id'] == source and diff < .1
        gaps.append(diff)
        pairs[source] = service['name']
        if diff > 30:
            print(service['name'], source, round(diff, 1), 'm')
    assert set(axes) == set(pairs), ('Check additional cable equipment', axes.keys() - pairs.keys())
    assert skip == {'sucette', 'solu', 'replat', 'plateau-de-carella', 'patinoire', 'france'}, skip
    print(len(pairs), 'distinct IGN matches, median', round(median(gaps), 1), 'm, maximum', round(max(gaps), 1), 'm')
    print('OpenSkiMap-only services', ', '.join(sorted(skip)))


if __name__ == '__main__':
    compare()

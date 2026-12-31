"""Compile directed piste sections, sharing exactly one node at each snow junction."""
import argparse
from collections import defaultdict
from math import dist
from extract import ROOT
from survey import BOOKS, collect, save, slug, vertex
import stations

WIDTH = {'green': 23, 'blue': 28, 'red': 31, 'black': 26}


def compress(vertices):
    result = []
    for p in vertices:
        if result and p[0] == result[-1][0] and isinstance(p[0], str):
            prev = result[-1]
            step = p[1] - prev[-1]
            if abs(step) == 1 and (len(prev) == 2 or (prev[-1]-prev[1])*step > 0):
                result[-1] = [p[0], prev[1], p[1]]
                continue
        result.append(p)
    return result


class Network:
    def __init__(self, refresh=False):
        self.catalog, self.survey = collect(refresh)
        self.lines = self.survey['lines']
        self.pistes = {**self.catalog['pistes'], **self.catalog['mapPistes']}
        self.pieces = {}
        self.names = {}
        self.refs = {}
        self.pads = {}
        self.owners = defaultdict(set)
        self.moves = {}
        self.nodes = {}
        self.edges = {}
        self.packs = {s: dict(nodes={}, edges=[], lifts=[]) for s in ['hub', *BOOKS]}
        for key, rec in self.lines.items():
            for i, p in enumerate(rec['points']):
                self.refs.setdefault(tuple(p), [key, i])
        for sector, book in BOOKS.items():
            for name, paths, *_ in book.trails.values():
                self.add(sector, slug(name), paths)
            self.add(sector, None, book.links)
        for id, item in self.catalog['lifts'].items():
            sid = item['start']
            if sid not in stations.PADS:
                continue
            for role, point in zip(('base', 'top'), stations.PADS[sid]):
                p = self.at(point)
                self.pads[sid+'.'+role] = p
                self.names.setdefault(p, sid+'-'+role)
                self.owners[p].add(id.split('/')[0])
        for ref, point in stations.MOVE.items():
            self.moves[self.at(ref)] = tuple(point)
        for name, ref in stations.JUNCTIONS.items():
            self.names[self.at(ref)] = name
        for sector, links in stations.ACCESS.items():
            for name, route in links.items():
                points = [self.at(p) for p in route]
                for i, pair in enumerate(zip(points, points[1:])):
                    self.insert(pair, (sector, None, name, i))

    def insert(self, pair, spec):
        if pair[0] == pair[1]:
            return
        if pair in self.pieces:
            raise ValueError(f'Two labels for the same snow at {pair}: {self.pieces[pair]} and {spec}')
        self.pieces[pair] = spec

    def add(self, sector, label, tokens):
        for token in tokens.split():
            key, *part = token.split(':')
            line = self.lines[key]['points']
            indices = list(range(len(line)))
            a, b = [indices[int(i)] for i in part] if part else (0, len(line)-1)
            step = 1 if a < b else -1

            def endpoint(j):
                if j == b and token in stations.ENDS:
                    return self.at(stations.ENDS[token])
                ref = stations.SNAP.get(f'{key}:{j}')
                return self.at(ref) if ref else tuple(line[j])

            for i in range(a, b, step):
                via = stations.VIA.get(f'{key}:{i}')
                points = [endpoint(i), endpoint(i+step)]
                if via:
                    points.insert(1, self.at(via))
                for pair in zip(points, points[1:]):
                    self.insert(pair, (sector, label, key, i))

    def at(self, point):
        if isinstance(point, str) and '.' in point:
            return self.pads[point]
        return tuple(vertex(self.lines, point))

    def xy(self, p):
        return self.moves.get(p, p)

    def ref(self, p):
        return list(self.moves.get(p, self.refs.get(p, p)))

    def chains(self):
        forward, back = defaultdict(list), defaultdict(list)
        for a, b in self.pieces:
            forward[a].append(b)
            back[b].append(a)
        junctions = set(self.names)
        for p in forward.keys() | back.keys():
            if len(back[p]) != 1 or len(forward[p]) != 1:
                junctions.add(p)
            else:
                before = self.pieces[back[p][0], p]
                after = self.pieces[p, forward[p][0]]
                if before[:2] != after[:2]:
                    junctions.add(p)
        paths = []
        for (p, q), spec in self.pieces.items():
            if p not in junctions:
                continue
            axis = [p, q]
            while axis[-1] not in junctions:
                axis.append(forward[axis[-1]][0])
            self.owners[p].add(spec[0])
            self.owners[axis[-1]].add(spec[0])
            paths.append((spec, axis))
        assert sum(len(axis)-1 for _, axis in paths) == len(self.pieces)
        return paths

    def build(self):
        paths = self.chains()
        for p, owners in self.owners.items():
            sector = next(iter(owners)) if len(owners) == 1 else 'hub'
            key = self.names.get(p)
            if not key:
                key = '-'.join(map(str, self.refs[p]))
            node = sector + '/' + key
            assert node not in self.packs[sector]['nodes'], node
            self.nodes[p] = node
            self.packs[sector]['nodes'][node] = self.ref(p)
        choices = defaultdict(dict)
        lengths = defaultdict(float)
        for (sector, label, key, i), axis in paths:
            src, dst = axis[0], axis[-1]
            piste = sector + '/' + label if label else None
            name = f'{label or "link"}-{key}-{i}'
            id = sector + '/' + name
            assert id not in self.edges, id
            width = WIDTH[self.pistes[piste]['colour']] if label else 17
            width = stations.WIDTH.get(id, stations.WIDTH.get(piste, width))
            row = {'id': id, 'from': self.nodes[src], 'to': self.nodes[dst], 'piste': piste, 'width': width}
            if len(axis) > 2:
                row['path'] = compress([self.ref(p) for p in axis[1:-1]])
            size = sum(dist(self.xy(p), self.xy(q)) for p, q in zip(axis, axis[1:]))
            if size < 1:
                raise ValueError(f'Tiny section {id} ({size})')
            lengths[piste] = max(lengths[piste], size)
            self.packs[sector]['edges'].append(row)
            self.edges[id] = row
            choices[src][name] = id
        for id, record in self.pistes.items():
            if lengths[id] < 135:
                record['visitMetres'] = int(lengths[id] * .7)
        for id, item in self.catalog['lifts'].items():
            sid = item['start']
            base, top = self.pads[sid+'.base'], self.pads[sid+'.top']

            def depart(node, selector):
                options = choices[node]
                if not selector and len(options) == 1:
                    return next(iter(options.values()))
                matches = [eid for name, eid in options.items() if selector and name.startswith(selector)]
                if len(matches) != 1:
                    raise ValueError(f'Choose a departure for {sid} at {node} {selector} {list(options)}')
                return matches[0]

            row = {'id': id, 'from': self.nodes[base], 'to': self.nodes[top],
                   'exit': depart(top, stations.EXITS.get(sid))}
            if sid in stations.RETURN:
                row['returnExit'] = depart(base, stations.RETURN[sid])
            self.packs[id.split('/')[0]]['lifts'].append(row)

    def write(self, check):
        save(ROOT / 'survey.json', self.survey, check)
        save(ROOT / 'catalog.json', self.catalog, check)
        for key, data in self.packs.items():
            directory = ROOT if key == 'hub' else ROOT / 'sectors' / key
            save(directory / ('foundation.json' if key == 'hub' else 'network.json'), data, check)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--check', action='store_true')
    args.add_argument('--refresh', action='store_true')
    opts = args.parse_args()
    network = Network(opts.refresh)
    network.build()
    network.write(opts.check)
    print(len(network.nodes), 'junctions,', len(network.edges), 'ski sections,',
          len(network.catalog['lifts']) + len(stations.RETURN), 'boarding points')

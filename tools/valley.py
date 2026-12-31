"""IGN settlement footprints, village streets and named waterways at 2 m resolution."""
import gzip
import json
import math
import struct
import numpy as np
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy.ndimage import gaussian_filter
from shapely.geometry import LineString, Polygon
from extract import ROOT
from geo import FINE, topo, xy

WEST, SOUTH, EAST, NORTH = FINE


def features(layer):
    seen = set()
    for x0, x1 in ((WEST, 0), (0, EAST)):
        for y0, y1 in ((SOUTH, 1800), (1800, NORTH)):
            for attrs, coords in topo(layer, (x0, y0, x1, y1)):
                if attrs['etat_de_l_objet'] != 'En service' or attrs['cleabs'] in seen:
                    continue
                seen.add(attrs['cleabs'])
                yield attrs, coords


def buildings():
    for item, shapes in features('batiment'):
        ground = item['altitude_minimale_sol']
        height = item['hauteur']
        if item['construction_legere'] or not ground or ground > 2250 or not height or height < 3.2:
            continue
        for shell, *_ in shapes:
            plan = Polygon([xy(*point[:2]) for point in shell])
            if plan.area < 70:
                continue
            hull = plan.minimum_rotated_rectangle
            x, y = hull.centroid.coords[0]
            if not (WEST+60 < x < EAST-60 and SOUTH+60 < y < NORTH-60):
                continue
            corners = hull.exterior.coords
            a, b = max(zip(corners, corners[1:]), key=lambda side: math.dist(*side))
            # Fit one block with the footprint area and measured roof height.
            length = math.dist(a, b) * math.sqrt(plan.area / hull.area)
            width = plan.area / length
            angle = math.degrees(math.atan2(b[1]-a[1], b[0]-a[0])) % 180
            if width >= 4 and length < 112:
                yield [round(float(t), 1) for t in (x, y, angle, length, width, height, ground+height)]


def paths():
    for layer in ('troncon_hydrographique', 'troncon_de_route'):
        for data, line in features(layer):
            if str(data['position_par_rapport_au_sol']) != '0':
                continue
            if layer == 'troncon_de_route':
                if data['nature'] not in ('Route à 1 chaussée', 'Route à 2 chaussées', 'Rond-point', 'Bretelle'):
                    continue
                radius, tone = max(1.7, (data['largeur_de_chaussee'] or 4) * .5), 87
            elif (data['nature'] == 'Ecoulement naturel' and not data['fictif']
                  and data['cpx_toponyme_de_cours_d_eau']):
                radius, tone = 1.6, -104
            else:
                continue
            yield LineString([xy(*point[:2]) for point in line]).buffer(radius), tone


def floor():
    shape = ((NORTH - SOUTH) // 2, (EAST - WEST) // 2)
    raster = rasterize(paths(), shape, transform=from_origin(WEST, NORTH, 2, 2), dtype='int16')
    field = np.rint(gaussian_filter(raster.astype('f'), .57))[::-1].astype('i2')
    assert field.min() < 0 < field.max()
    tiles = bytearray()
    for row in range(0, shape[0], 64):
        for col in range(0, shape[1], 64):
            patch = field[row:row+64, col:col+64]
            if not patch.any():
                continue
            tiles.extend(struct.pack('<hh', WEST//128 + col//64, SOUTH//128 + row//64))
            tiles.extend(np.where(patch < 0, 128 - patch, patch).astype('u1').tobytes())
    return tiles


if __name__ == '__main__':
    houses = sorted(buildings())
    print(len(houses), 'buildings', flush=True)
    (ROOT / 'valley.json').write_text('[\n' + ',\n'.join(json.dumps(b, separators=(',', ':')) for b in houses) + '\n]\n')
    data = floor()
    print(len(data) // 4100, 'street and stream tiles')
    (ROOT / 'valley-floor.bin').write_bytes(gzip.compress(data, mtime=0))

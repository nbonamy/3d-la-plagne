"""One continuous snow surface, from the Champagny return to the Ponturin crossing."""
import gzip
import json
from pathlib import Path
import struct
import numpy as np
from scipy.ndimage import gaussian_filter
from geo import REGION, CANOPY, FINE, ign, horizon
from extract import ROOT, ORIGIN
from grading import grade

TILE = 64
SUN = [-.67, .5, .55]
MAP = [0, 256, 18432, 6200, 3200]
TREELINE = 2195


def sat(v):
    return np.clip(v, 0, 1)


def edge(e, n, box):
    w, s, r, t = box
    return np.minimum(np.minimum(e-w, r-e), np.minimum(n-s, t-n))


class Surface:
    def __init__(self):
        self.bare = ign()
        self.crown = ign(CANOPY, True)

    def heights(self, e, n):
        """Feather the French survey into the wider Alpine horizon."""
        weight = sat(edge(e, n, REGION) / 650)
        result = horizon(e, n)
        mask = weight > 0
        result[mask] += weight[mask] * (self.bare(e[mask], n[mask]) - result[mask])
        return result

    def cover(self, e, n, z):
        natural = sat((TREELINE - z) / 350)
        weight = sat(edge(e, n, CANOPY) / 230)
        mask = weight > 0
        metres = self.crown(e[mask], n[mask]) - z[mask]
        measured = sat((metres - 2.8) / 11)
        natural[mask] += weight[mask] * (measured - natural[mask])
        return natural


def pack(col, row, scale, h, cover):
    if not np.isfinite(h).all() or h.min() < 0 or h.max() > 4900:
        raise ValueError(f'Bad elevations in {col}, {row}')
    base = int(h.min())
    u = np.rint((h - base) * scale).astype('i4')
    assert u.max() < 65536
    yield struct.pack('<hhhH', col, row, base, scale)
    yield np.diff(u, axis=1, prepend=0).astype('<u2').tobytes()
    yield np.rint(63 * cover).astype('i1').tobytes()


def bake():
    area = Surface()
    peaks = json.loads(Path('src/peaks.json').read_text())
    meta = dict(id='la-plagne', tile=TILE, bounds=FINE, origin=ORIGIN, levels=[], treeline=TREELINE,
                sun=SUN, sight=45200, forest=1, map=MAP, resolution=4096)
    body = bytearray()
    for step, box, scale in [(4, FINE, 32), (32, (-18432, -18432, 18432, 18432), 8),
                             (128, (-57344, -57344, 57344, 57344), 4)]:
        span = TILE * step
        w, s, e, n = (v // span for v in box)
        cells = {(x, y) for y in range(s, n) for x in range(w, e)}
        if step == 4:
            # Protect summit profiles even when a far ridge falls between coarse samples.
            cells.update((p['at'][0] // span, p['at'][1] // span) for p in peaks)
        meta['levels'].append(dict(step=step, count=len(cells)))
        print(step, 'metre sampling,', len(cells), 'tiles', flush=True)
        margin = 4 if step == 4 else 0
        j, i = np.mgrid[-margin:TILE+margin+1, -margin:TILE+margin+1]
        for x, y in sorted(cells):
            east, north = x * span + step * i, y * span + step * j
            if margin:
                if edge(east, north, REGION).min() >= 0:
                    sample = area.bare
                elif north.max() > 36000 and east.min() > 12000:
                    sample = horizon  # cross-border Mont Blanc cap
                else:
                    sample = ign((east.min()-30, north.min()-30, east.max()+30, north.max()+30))
                raw = sample(east, north)
                inner = np.s_[margin:-margin, margin:-margin]
                wood = gaussian_filter(area.cover(east, north, raw), .9)[inner]
                h = grade(east[inner], north[inner], gaussian_filter(raw, .7)[inner])
            else:
                h = area.heights(east, north)
                wood = area.cover(east, north, h)
            for record in pack(x, y, scale, h, wood):
                body.extend(record)
    header = json.dumps(meta, separators=(',', ':')).encode()
    with (ROOT / 'terrain.bin').open('wb') as stream, gzip.GzipFile(
            filename='', mode='wb', fileobj=stream, compresslevel=8, mtime=0) as out:
        out.write(struct.pack('<I', len(header)))
        out.write(header)
        out.write(body)


if __name__ == '__main__':
    bake()

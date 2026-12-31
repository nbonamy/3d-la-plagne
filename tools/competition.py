"""Bake the compact race texture using the classic renderer's own UV transform."""
import gzip
import json
import struct
import numpy as np
from extract import ROOT
from relief import Surface, shade_texture


if __name__ == '__main__':
    with gzip.open(ROOT / 'cretier.bin') as r:
        header = json.loads(r.read(struct.unpack('<I', r.read(4))[0]))
    e, n, span, focus = header['map']
    width = header['resolution']
    u = (np.arange(width, dtype='f')+.5) / width - .5
    axis = span * focus * u / (1 - 2 * (1 - focus) * abs(u))
    shade_texture(Surface(), axis, e, n, ROOT/'cretier.webp')

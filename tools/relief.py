"""Generate the distant snow texture and a registered illustration for the map overlay."""
import json
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
from terrain import MAP, Surface, sat
from extract import ROOT

RNG = np.random.default_rng(20261230)


def samples(surface, width, height, coordinates):
    z = np.empty((height, width), dtype='f')
    cover = np.empty_like(z)
    for n in range(0, height, 192):
        band = slice(n, n+192)
        x, y = coordinates(band)
        z[band] = surface.heights(x, y)
        cover[band] = surface.cover(x, y, z[band])
    return z, cover


def lightmap(surface):
    # Inverse of textureAxis in Snow Sim. Beyond the plateau the outer
    # 16% of each side holds the rest of the 45 km Alpine skyline.
    size = 4096
    x0, y0, span, limit, curve = MAP
    axis = ((np.arange(size, dtype='f')+.5) / size - .5) * span
    shift = np.maximum(0, abs(axis)-limit)
    axis += np.sign(axis) * shift**2 / (curve-shift)
    shade_texture(surface, axis, x0, y0, 'src/relief.webp')


def shade_texture(surface, axis, x0, y0, path):
    size = len(axis)
    h, trees = samples(surface, size, size, lambda band: np.meshgrid(axis+x0, y0-axis[band]))
    south, east = np.gradient(h, axis, axis)
    tilt = np.hypot(south, east)
    grain = RNG.standard_normal(h.shape, dtype='f')
    fissures = (h-gaussian_filter(h, 1.8)) / np.sqrt(np.gradient(axis)[:, None]*np.gradient(axis))
    granite = sat(5*(tilt - .57 + .22*fissures + .055*grain))
    evergreen = sat((1.14*trees + .9*gaussian_filter(trees, 1.3)) * (1+.2*grain)) * sat((1.12-tilt)*3)
    direct = sat((.62+.72*east-.58*south)/np.hypot(1, tilt))
    # Ambient occlusion from neighbouring slopes, and shadows of the forest.
    skyline = h + 13*evergreen
    shade = np.zeros_like(h)
    for d in [2, 4, 8, 15, 25, 45, 80, 120, 200, 320, 500]:
        v = round(.82*d)
        dx, dy = axis[d:]-axis[:-d], axis[v:]-axis[:-v]
        horizon = (skyline[v:, :-d]-skyline[:-v, d:])/np.hypot(dx, dy[:, None])
        field = shade[:-v, d:]
        np.maximum(field, sat((horizon-.46)*4), out=field)
    rgb = np.empty((*h.shape, 3), dtype='u1')
    snow = (.69+.47*direct+.044*grain)*(1-.9*granite)
    for c, (tint, dark, pine) in enumerate([(1, .53, .042), (.993, .35, .092), (.99, .15, .12)]):
        tone = ((1-evergreen)*tint*snow+evergreen*pine*(.78+.21*grain))*(1-dark*shade)
        rgb[:, :, c] = (sat(tone)**(1/2.2)*255).astype('u1')
    Image.fromarray(rgb).save(path, quality=89)


def paper(surface):
    # Project actual ridges and villages along the exact axes of src/projection.js.
    w, h = 3072, 2048
    u = np.tan(((np.arange(w)+.5)/w-.51)*1.81)*5750
    v = np.arange(-9900, 11500, 5, dtype='f')
    def coords(rows):
        depth = v[rows, None]
        return (-u+.12*depth)/1.0144, (depth+.12*u)/1.0144
    z, woods = samples(surface, w, len(v), coords)
    y = (.47+np.arctan((v[:, None]-.65*(z-2100))/6200)/1.96)*h
    back, across = np.gradient(z, 5, u)
    tilt = np.hypot(back, across)
    grain = RNG.standard_normal(tilt.shape, dtype='f')
    sun = sat((.58-.88*across+.38*back)/np.hypot(1, tilt))
    crags = sat((tilt-.51+.07*grain)*4.8)
    wood = sat((woods+.75*gaussian_filter(woods, 2))*(1.12+.32*grain))*sat(2.5*(1.15-tilt))
    occlusion = sat((gaussian_filter(z, 14)-z)/35)
    shadow = np.zeros_like(z)
    for d in [2, 5, 10, 20, 36, 64, 112, 176, 285, 460]:
        shift = round(d*.51)
        dh = z[:-shift, :-d]-z[shift:, d:]
        fall = np.hypot(u[d:]-u[:-d], shift*5)
        zone = shadow[shift:, d:]
        np.maximum(zone, sat((dh/fall-.42)*2.5), out=zone)
    light = sat(1.34*sun+.085*grain-.37*shadow-.18*occlusion)
    # A nearby ridge can hide a face. Project the closest visible profile per column.
    exposed = np.diff(np.maximum.accumulate(y, axis=0), axis=0, prepend=-100) > 0
    canvas = np.zeros((h, w, 3), dtype='u1')
    for ch, (shade, gold, rock, green) in enumerate([
        (113, 255, 54, 18), (170, 249, 87, 67), (220, 231, 125, 86),
    ]):
        colour = shade + (gold-shade)*light
        colour += crags*(rock+118*light + 8*grain-colour)
        colour += wood*(green+69*light+24*grain-colour)
        colour = np.clip(colour, 0, 255)
        for i in range(w):
            mask = exposed[:, i]
            canvas[:, i, ch] = np.interp(np.arange(h), y[mask, i], colour[mask, i])
    image = Image.fromarray(canvas)
    pen = ImageDraw.Draw(image)
    # Raised miniature roofs with a sunny and shaded pitch on village sites.
    for e, n, a, length, width, height, alt in sorted(json.loads((ROOT/'valley.json').read_text()), key=lambda b: b[1]):
        p = (.51+np.arctan((-e+.12*n)/5750)/1.81)*w
        q = (.47+np.arctan((n+.12*e-.65*(alt-2100))/6200)/1.96)*h
        size = min(18, max(2, length*.21))
        side = min(8, max(1.3, width*.15))
        roof = min(8, max(1, height*.14))
        pen.polygon([(p-size,q),(p+size,q-side),(p+size,q+roof),(p-size,q+side+roof)], '#643c36')
        pen.polygon([(p-size,q),(p-size+side,q-side),(p+size-side,q-2*side),(p+size,q-side)], '#fff7dd')
        pen.polygon([(p-size,q),(p-size+side,q+side),(p+size-side,q),(p+size,q-side)], '#cb7553')
    image.save(ROOT/'panorama.webp', quality=91)
    image.thumbnail((1200, 800))
    image.save('.check/map-preview.png')


if __name__ == '__main__':
    data = Surface()
    if 'map' not in sys.argv:
        lightmap(data)
    if 'texture' not in sys.argv:
        paper(data)

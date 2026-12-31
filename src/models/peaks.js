import { oval, pad, plaque, sides, snow, lamp, chalk, steel, shadow, marine, granite, slate, brass, timber,
  larch, red, glass, honey } from './kit.js'

export function relay(b, site, sign, night, floor) {
  const y = pad(b, floor, 0, 0, 7.5, 6)
  b.box(0, y + 1.94, 0, 7.6, 3.9, 6.1, granite)
  b.box(0, y + 3.11, 0, 7.68, .87, 6.19, night ? lamp : glass)
  b.box(0, y + 4.1, 0, 8.44, .54, 7.03, slate)
  b.box(0, y + 4.57, 0, 8.46, .42, 7.07, snow)
  plaque(b, sign, 0, y + 2.08, 3.24, 6.5, 1.55)
  for (const k of sides) {
    for (const j of sides) {
      b.rod([k * 1.5, y + 4, j * 1.5], [k * .36, y + 21, j * .36], .16, steel, .08, 6)
      for (let i = 0; i < 7; i++) {
        const a = 1.5 - i * .16, z = y + 4 + 2.4 * i, colour = i % 2 ? red : chalk
        if (j === 1) b.rod([k * a, z, a], [k * (a - .16), z + 2.42, -a + .16], .086, colour, .081, 5)
        else b.rod([a, z, k * a], [-a + .16, z + 2.42, k * (a - .16)], .086, colour, .081, 5)
      }
    }
    for (const h of [12, 17.4]) {
      b.box(0, y + h, 0, 4.1, .31, 4.1, steel)
      b.cyl(k * 1.45, y + h + 1.4, 0, .97, .68, chalk, .82, [0, 0, -k * 1.57], 12)
    }
  }
  b.cyl(0, y + 22, 0, .24, 7.8, red, .13, null, 7)
  b.cyl(0, y + 26, 0, .23, .42, [2.4, .017, .014, 29], .21, null, 8)
}

export function cairn(b, site, sign) {
  for (let i = 0; i < 6; i++) {
    const radius = 1.81 - i * .24
    b.cyl(.16 * Math.sin(i), .35 * i, 0, radius, .54, i % 2 ? granite : slate, radius - .2, [0, i, 0], 7)
  }
  b.cyl(0, 3.21, 0, .105, 4.2, timber, .089, null, 8)
  b.box(.74, 4.71, 0, 1.46, .86, .08, red, 0, [.08, .11, -.07])
  if (site.name) plaque(b, sign, 0, 3, .24, 4.64, 1.1)
}

// Live 3000 has a wide red steel observation frame. The opening faces
// the skier leaving Glaciers 2 and frames the Tarentaise to the north.
export function lookout(b, site, sign, night, floor) {
  const rise = site.photo.aim[1] - 5.16
  for (let i = 0; i < 4; i++) {
    b.box(0, rise + .64 - .17 * i, 5.14 + i * .38, 6.6, .33, .42, larch)
  }
  b.group(0, rise, 0, 0, () => deck(b, sign, night, (x, z) => floor(x, z) - rise))
}

function deck(b, sign, night, ground) {
  b.box(0, .59, 0, 15, .55, 10.1, slate)
  for (let i = -10; i <= 10; i++) b.box(i * .683, .89, 0, .64, .11, 9.87, i % 2 ? larch : honey)
  for (const k of sides) {
    for (const z of [-4.3, 0, 4.3]) {
      const bottom = Math.min(-1, ground(k * 6.5, z) - 1)
      b.cyl(k * 6.5, (bottom + .61) / 2, z, .29, .61 - bottom, steel, .25, null, 7)
    }
    for (let i = -4; i <= 4; i++) b.cyl(k * 7.2, 1.55, i * 1.1, .058, 1.31, steel, .056, null, 5)
    b.box(k * 7.2, 2.2, 0, .14, .14, 9.16, red)
    b.box(k * 4.77, 3.13, 4.08, .93, 4.78, 1.17, red, 0, [0, 0, k * .115])
    b.box(k * 4.68, 3, 4.688, .13, 3.99, .14, night ? lamp : snow, 0, [0, 0, k * .115])
  }
  b.box(0, 5.41, 4, 9.85, .89, 1.3, red)
  b.box(0, 5.98, 4, 9.98, .28, 1.31, snow)
  b.box(0, 2.19, -4.7, 14.66, .16, .15, red)
  for (let i = -5; i <= 5; i++) b.box(i * 1.43, 1.46, -4.7, .07, 1.47, .12, steel)
  plaque(b, sign, 0, 5.16, 4.78, 6.45, 1.61, red)
  b.cyl(0, 1.6, -2.44, .36, 1.31, granite, .3, null, 12)
  b.cyl(0, 2.3, -2.44, 1.27, .117, brass, 1.27, null, 32)
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8
    b.box(Math.sin(a), 2.37, Math.cos(a) - 2.44, .05, .02, i % 4 ? .17 : .44, shadow, 0, [0, a, 0])
  }
}

export function bridge(b, site, sign, night, floor) {
  // The surface drops sharply over the eastern edge of the summit.
  // Keep the walk level and carry the outer span on cross-braced piers.
  const bays = Array.from({ length: 11 }, (_, i) => (i - 5) * 2.84)
  const y = Math.max(...bays.flatMap(z => [-1.9, 0, 1.9].map(x => floor(x, z)))) + .41
  for (const z of bays) {
    b.box(0, y, z, 3.86, .29, 2.84, larch)
    for (const k of sides) {
      const h = floor(k * 1.8, z) - 1.8
      b.box(k * 1.8, (h + y + 1.3) / 2, z, .21, y - h + 1.3, .21, steel)
      if (z < -3) {
        b.rod([k * 1.8, h, z], [k * 1.8, y - .3, z + 2.84], .13, slate, .13, 6)
        b.rod([k * 1.8, h, z], [-k * 1.8, y - .3, z], .11, steel, .11, 6)
      }
    }
  }
  for (const k of sides) {
    b.box(k * 1.65, y - .33, 0, .34, .48, 31.3, slate)
    b.box(k * 1.8, y + 1.31, 0, .16, .16, 29, red)
    b.box(k * 1.8, y + .72, 0, .08, .08, 29, steel)
    b.box(k * 1.8, y + 1.8, 14.15, .15, 3.6, .22, red)
  }
  for (let i = 0; i < 8; i++) b.box(0, y - .15 - .17 * i, 15.8 + .35 * i, 3.7, .28, .36, timber)
  b.box(0, y + 1.31, -14.2, 3.86, .16, .16, red)
  b.box(0, y + .72, -14.2, 3.86, .08, .08, steel)
  plaque(b, sign, 0, y + 3.65, 14.2, 5.37, 1.34, red)
}

export function crystals(b, site, sign, night, floor) {
  const cyan = [.23, .77, 1.38, 9]
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, x = i * .42 * Math.cos(a), z = i * .31 * Math.sin(a)
    const h = 2.23 + 1.64 * Math.cos(i * 3.2)
    b.cyl(x, floor(x, z) + h / 2 - .8, z, 1.3, h + 2.54, i % 4 ? cyan : snow, .1, [0, a, .31 * Math.sin(a)], 5)
  }
  const y = floor(0, 4.08)
  b.box(0, y + .9, 4.08, .26, 4.44, .26, steel)
  plaque(b, sign, 0, y + 2.6, 4.32, 6.12, 1.34, marine)
}

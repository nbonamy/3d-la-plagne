import { oval, plaque, sides, granite, timber, larch, honey, snow, lamp, glass, marine, steel,
  red, slate, gold, copper, shadow, teal, chalk } from './kit.js'

export function fort(b, site, sign, night, floor) {
  for (let i = -5; i <= 5; i++) {
    const x = i * .76, y = floor(x, 0)
    b.cyl(x, y + 1.1, 0, .39, 3.9, i % 2 ? timber : larch, .36, null, 8)
    b.cyl(x, y + 3.1, 0, .36, .51, snow, .06, null, 8)
  }
  for (const k of sides) {
    b.cyl(k * 3.87, 2.67, .24, .45, 7.6, timber, .38, null, 8)
    b.cyl(k * 3.87, 6.61, .24, .58, .48, honey, .09, null, 8)
    b.box(k * 3.2, 5.85, .3, 1.29, .73, .09, red)
  }
  b.box(0, 3.34, .45, 8.53, .68, .68, timber)
  plaque(b, sign, 0, 3.79, 1, 6.3, 1.48)
}

export function bison(b) {
  for (const x of [-1.22, 1.22])
    for (const k of sides) b.rod([x, -.59, k * .5], [x, 1.9, k * .39], .17, timber, .3)
  oval(b, 0, 1.79, 0, 2.36, 1.16, 1, larch, -.15)
  oval(b, -1.32, 2.24, 0, 1.32, 1.41, 1.16, timber)
  oval(b, -2.29, 1.82, .22, .82, 1.03, .86, copper)
  oval(b, -2.83, 1.51, .38, .56, .42, .61, shadow)
  for (const k of sides) {
    b.rod([-2.14, 2.39, .21 + k * .52], [-2.18, 2.72, k * 1.36], .2, chalk, .13)
    b.rod([-2.18, 2.72, k * 1.36], [-2.21, 3.24, k * 1.41], .13, chalk, .023)
    oval(b, -2.53, 2.11, .26 + k * .79, .092, .125, .092, shadow)
  }
}

export function mushrooms(b) {
  for (const [x, z, h] of [[-1.6, .2, 1.75], [.28, -.33, 2.68], [1.32, 1.51, 1.07]]) {
    b.cyl(x, .12, z, h * .22, h * 1.72, chalk, .28, null, 9)
    b.cyl(x, h, z, .67 * h, h * .6, red, .24 * h, null, 10)
    oval(b, x, h * 1.24, z, h * .46, .22, h * .48, snow)
    for (let i = 0; i < 7; i++) oval(b, x + Math.cos(i * .9) * h * .53, h * .91, z + Math.sin(i * .9) * h * .53, .13, .14, .13, chalk)
  }
}

export function spinner(b, site, sign) {
  b.box(0, 1.34, 0, .34, 4.93, .38, slate)
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7
    oval(b, 1.24 * Math.sin(a), 3.28 + 1.24 * Math.cos(a), .41, .47, 1.2, .14, [teal, gold, red][i % 3], -a)
  }
  b.cyl(0, 3.28, .63, .73, .33, gold, .68, [1.57, 0, 0], 14)
  for (const k of sides) oval(b, k * .23, 3.49, .81, .085, .137, .076, shadow)
  if (site.name) plaque(b, sign, 0, 1.11, .54, 4.31, .99, marine)
}

// A striped tunnel just after the Fun Slope spiral, on its straight runout.
// Each rib meets the snow on both sides of the traverse.
export function snail(b, site, sign, night, floor) {
  for (let i = -3; i <= 3; i++) {
    const z = i * 2.45
    const top = floor(0, z) + 7.8
    const paint = [teal, marine, red, gold][Math.abs(i)]
    const pitch = -Math.atan((floor(0, z + 1) - floor(0, z - 1)) / 2)
    b.box(0, top, z, 11.6, .88, 2.61, paint, 0, [pitch, 0, 0])
    b.box(0, top - .5, z, 11.4, .14, .16, lamp)
    for (const k of sides) {
      const base = floor(k * 8, z) - 1.1
      b.box(k * 8, (top - 2.21 + base) / 2, z, .82, top - 1.85 - base, 2.59, paint)
      b.box(k * 6.87, top - 1.11, z, 3.64, .89, 2.59, paint, 0, [pitch, 0, -k * Math.PI / 4])
      b.box(k * 7.49, top - 3.9, z, .25, 1.34, 1.45, i % 2 ? snow : gold)
    }
  }
  const y = floor(0, 8.5) + 8.13
  oval(b, 0, y, 8.6, 5.84, .83, 1.11, gold)
  oval(b, -1.32, y + 1.84, 8.5, 2.73, 2.57, 1.33, red)
  const spiral = a => [-1.32 + .176 * a * Math.cos(a), y + 1.84 + .176 * a * Math.sin(a), 9.91 - .0064 * a * a]
  for (let i = 0; i < 36; i++) b.rod(spiral(i / 3), spiral((i + 1) / 3), .16, chalk, .16, 7)
  oval(b, 3.22, y + 1.09, 8.62, 1.31, 1.54, 1.13, gold)
  for (const k of sides) {
    const x = 3.22 + k * .76
    b.rod([3.22 + .48 * k, y + 2, 8.7], [x, y + 3.32, 8.9], .16, gold)
    oval(b, x, y + 3.32, 8.93, .53, .58, .54, snow)
    oval(b, x, y + 3.24, 9.39, .23, .29, .21, shadow)
    b.rod([3.22, y + .88, 9.73], [3.22 + k * .53, y + 1.14, 9.66], .083, shadow)
  }
}

export function clock(b, site, sign, night) {
  b.box(0, 1.29, 0, .31, 5.62, .31, steel)
  b.cyl(0, 3.81, .12, 1.32, .36, marine, 1.32, [1.57, 0, 0], 20)
  b.cyl(0, 3.81, .32, 1.14, .06, night ? lamp : snow, 1.14, [1.57, 0, 0], 20)
  b.rod([0, 3.81, .39], [.71, 4.33, .39], .055, red)
  b.rod([0, 3.81, .39], [-.42, 4.22, .39], .087, shadow)
  if (site.name) plaque(b, sign, 0, 1.88, .37, 4.67, 1.08, red)
}

export function banner(b, site, sign) {
  const accent = site.owner === 'montchavin' ? teal : red
  b.box(0, 2.48, 0, .11, 6.74, .11, slate)
  b.box(-1.04, 3.79, .11, 2.16, 4, .11, accent, 0, [0, -.18, .04])
  for (let i = 0; i < 3; i++)
    b.box(-1.01, 2.52 + .72 * i, .27, 2.09, .37, .1, snow, 0, [0, -.18, -.35])
  if (site.name) plaque(b, sign, 0, 1.23, .56, 4.8, 1.23, marine)
}

export function rail(b, site, sign, night, floor) {
  for (const x of [-5, -2, 2, 5]) {
    const h = floor(x, 0)
    b.box(x, h, 0, .17, 2.35, .63, slate)
  }
  const h = floor(0, 0)
  for (const k of sides) {
    const p = [0, h + 1.56, 0], q = [k * 5, floor(k * 5, 0) + 1.02, 0]
    b.rod(p, q, .31, teal, .31, 6)
    b.rod([0, h + 1.92, 0], [k * 5, q[1] + .36, 0], .074, steel, .074, 7)
  }
}

export function sledge(b, site, sign) {
  for (const x of [-2.3, 0, 2.3]) {
    b.box(x, 1.52, -.29, .21, 5.12, .23, timber)
    b.box(x, 1.76, 0, 1.13, 2.54, .23, x ? red : gold, 0, [.13, 0, .11])
    oval(b, x + .137, 2.96, .14, .56, .51, .17, x ? red : gold)
    b.box(x, 1.52, .21, .71, .86, .22, glass)
  }
  plaque(b, sign, 0, 4.09, -.12, 5.87, 1.33)
}

// Bobsleigh is a raised ice trough. Colorado's low flags run alongside
// the sled descent and leave the ski connections across the hill open.
export function sliding(b, site, sign, night, floor) {
  const { at: [x, n], path } = site
  let last
  for (const [i, [e, s]] of path.entries()) {
    const u = e - x, v = n - s, h = floor(u, v)
    if (i) {
      const [a, y, c] = last
      const length = Math.hypot(u - a, v - c), yaw = Math.atan2(u - a, v - c)
      if (site.model === 'iceTrack') {
        b.group((u + a) / 2, (h + y) / 2, (v + c) / 2, yaw, () => {
          const grade = [-Math.atan2(h - y, length), 0, 0]
          const d = Math.hypot(length, h - y) + .36
          b.box(0, .89, 0, 3.76, .9, d, granite, 0, grade)
          b.box(0, 1.38, 0, 3, .19, d, [.57, .81, 1.09, 9], 0, grade)
          for (const k of sides) {
            b.box(k * 1.75, 1.78, 0, .52, 1.49, d, slate, 0, grade)
            b.box(k * 1.75, 2.59, 0, .63, .22, d, snow, 0, grade)
          }
          b.box(0, -.36, 0, 1.66, 2.31, .72, granite)
        })
      } else {
        const side = i % 2 ? -1 : 1
        const dx = u + side * 4.8 * Math.cos(yaw), dz = v - side * 4.8 * Math.sin(yaw)
        const y = floor(dx, dz)
        b.box(dx, y + .33, dz, .092, 2.01, .092, slate)
        b.box(dx, y + 1.14, dz, .74, .46, .073, side === 1 ? red : gold, 0, [0, yaw, 0])
      }
    }
    last = [u, h, v]
  }
}

import { oval, sides, snow, slate, stone, granite, larch, chalk, marine, copper, timber, honey,
  red, brass, glass, shadow, gold, steel } from './kit.js'

// Local wood and bronze carvings are game discoveries. Their broad
// silhouettes distinguish the seven photo stops even in a small viewfinder.
export function animal(b, site) {
  const ibex = site.model === 'ibex'
  const hide = ibex ? [.26, .119, .052, 9] : larch
  const head = ibex ? brass : honey
  b.cyl(0, -.45, 0, 2.25, 2.1, granite, 1.56, [0, .48, .06], 8)
  b.cyl(0, .58, 0, 1.63, .18, snow, 1.58, null, 8)
  for (const k of sides) {
    // Hind legs, forelegs and cloven hooves on the plinth.
    for (const j of sides) {
      const x = j * .76, z = k * .26, bend = j * .65 + .16
      b.rod([x * .81, 2.19, z], [bend, 1.39, z], .235, hide, .114, 7)
      b.rod([bend, 1.39, z], [x, .75, z + k * .1], .105, hide, .083, 7)
      b.box(x + .044, .735, z + k * .1, .26, .17, .2, shadow)
    }
  }
  oval(b, 0, 2.01, 0, 1.24, .69, .56, hide, .08)
  oval(b, .88, 2.55, 0, .43, .81, .4, hide, -.43)
  oval(b, 1.25, 3.14, .07, .51, .38, .36, head, -.22)
  oval(b, 1.61, 2.97, .18, .29, .21, .29, hide)
  oval(b, 1.8, 3, .21, .124, .106, .184, shadow)
  b.rod([-.93, 2.19, 0], [-1.34, 2.56, -.09], .18, head, .06)
  for (const k of sides) {
    oval(b, 1.31, 3.23, .061 + k * .341, .067, .067, .055, shadow)
    oval(b, .91, 3.32, k * .34, .276, .105, .13, head, -.39)
    let p = [1.22, 3.37, k * .17]
    const path = ibex
      ? [[1.14, 3.87], [.87, 4.3], [.36, 4.64], [-.28, 4.74], [-.87, 4.54], [-1.21, 4.17]]
      : [[1.25, 3.88], [1.19, 4.15], [.96, 4.24], [.81, 4.05]]
    for (const [i, [x, y]] of path.entries()) {
      const q = [x, y, k * (.23 + i * .068)], r = ibex ? .14 : .074
      b.rod(p, q, r * (1 - i / path.length), ibex ? brass : timber, r * (1 - (i + .83) / path.length), 9)
      p = q
    }
  }
}

export function gnome(b, { blue }) {
  const paint = blue ? marine : red
  b.cyl(0, -.4, 0, 1.51, 2.05, timber, 1.32, null, 10)
  b.cyl(0, .68, 0, 1.33, .18, snow, 1.26, null, 10)
  oval(b, 0, 1.59, 0, .95, .96, .77, blue ? copper : marine)
  oval(b, 0, 2.59, 0, .78, .74, .74, honey)
  for (const k of sides) {
    oval(b, k * .47, .96, .55, .4, .31, .48, timber)
    oval(b, k * .28, 2.66, .69, .085, .11, .073, shadow)
    b.rod([k * .66, 2.1, 0], [k * 1.06, 1.64 + k * .88, .33], .31, paint, .22)
    oval(b, k * 1.06, 1.64 + k * .88, .33, .27, .33, .31, gold)
  }
  b.cyl(0, 1.88, .57, .04, 1.31, chalk, .66, [.11, .08, .06], 10)
  oval(b, 0, 2.43, .81, .28, .23, .24, copper)
  b.cyl(-.13, 3.87, 0, 1.054, 2.17, paint, .053, [.08, 0, .17], 12)
  b.cyl(0, 2.89, 0, 1.09, .2, paint, 1.05, null, 12)
  oval(b, -.32, 4.93, .12, .23, .23, .23, snow)
}

export function squirrel(b) {
  b.cyl(0, -.82, 0, 1.49, 3.25, timber, 1.09, null, 9)
  b.cyl(0, .84, 0, 1.15, .19, snow, 1.1, null, 9)
  oval(b, -.94, 2.12, -.37, .82, 1.86, .73, copper, .41)
  oval(b, -1.03, 3.35, -.34, 1.07, .67, .72, copper, -.58)
  oval(b, 0, 1.87, .04, .74, 1.05, .78, copper)
  oval(b, .14, 1.85, .51, .49, .85, .38, honey)
  oval(b, .35, 2.97, .37, .84, .73, .71, copper)
  b.cyl(.36, 2.99, 1.13, .15, .21, shadow, .11, [1.57, 0, 0], 8)
  for (const k of sides) {
    const x = .35 + k * .46
    b.cyl(x, 3.77, .31, .215, .72, copper, .01, [0, 0, -.23 * k], 7)
    oval(b, .35 + k * .34, 3.17, 1.003, .088, .11, .078, shadow)
    oval(b, .13 + k * .48, 1.23, .37, .33, .38, .61, larch)
    oval(b, .13 + k * .44, 2.04, .85, .16, .33, .26, copper, -.38 * k)
  }
  oval(b, .13, 2.03, 1.01, .37, .48, .34, honey)
  b.cyl(.13, 2.34, 1.01, .4, .16, timber, .33, null, 9)
}

export function cabin(b) {
  b.cyl(0, -.78, 0, 1.91, 2.67, stone, 1.8, null, 14)
  b.cyl(0, .59, 0, 1.86, .14, snow, 1.83, null, 14)
  b.cyl(0, 1.19, 0, 1.17, 1.09, red, 1.42, null, 12)
  b.cyl(0, 2.34, 0, 1.44, 1.24, glass, 1.24, null, 12)
  b.cyl(0, 3.11, 0, 1.31, .34, red, .97, null, 12)
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * (i + .5) / 5
    b.rod([1.414 * Math.sin(a), 1.68, 1.414 * Math.cos(a)], [1.215 * Math.sin(a), 3, 1.215 * Math.cos(a)], .037, chalk)
  }
  b.cyl(0, 1.66, 0, 1.46, .14, snow, 1.45, null, 12)
  for (const k of sides) b.rod([k * .7, 3.11, 0], [0, 4.21, 0], .072, steel)
  b.box(0, 4.26, 0, .31, .24, 1.41, slate)
  b.rod([0, 4.45, -.7], [0, 4.45, .7], .061, steel)
}

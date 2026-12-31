import { ExtrudeGeometry, Shape } from 'three'
import { sides, oval, pad, plaque, red, marine, steel, shadow, brass, snow, lamp } from './kit.js'

// Two summit photo frames. Riveted metal on a short stone plinth, with a
// wide opening so the skier or the ridge can be framed inside the outline.
function plinth(b, floor, sign) {
  const y = pad(b, floor, 0, 0, 6, 2.45)
  b.box(0, y + .11, 0, 6.1, .22, 2.5, snow)
  plaque(b, sign, 0, y + .61, .91, 4.7, .77, marine)
  for (const k of sides) {
    b.cyl(k * 2.04, y + .43, .73, .09, .78, steel)
    b.box(k * 2.26, y + .28, 0, .6, .14, .88, shadow)
  }
  return y + .35
}

export function heart(b, site, sign, night, floor) {
  const y = plinth(b, floor, sign)
  for (const k of sides) {
    let last = [0, y + 3.78, 0]
    for (let i = 1; i <= 32; i++) {
      const t = i * Math.PI / 32
      const x = 2.7 * Math.sin(t) ** 3
      const z = 13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t)
      const point = [k * x, y + .26 + .16 * (17 + z), 0]
      b.rod(last, point, .19, red, .19, 9)
      oval(b, ...point, .191, .191, .191, red)
      if (i % 3 === 0) oval(b, point[0], point[1], .189, .05, .05, .04, night ? lamp : brass)
      last = point
    }
    b.rod([k * 2.26, y, 0], [k * 2.26, y + 2.26, 0], .085, steel)
  }
}

function feather(b, points, z, colour) {
  const path = new Shape()
  for (const [i, [x, y]] of points.entries()) {
    if (i) path.lineTo(x, y)
    else path.moveTo(x, y)
  }
  path.closePath()
  const form = new ExtrudeGeometry(path, {
    depth: .075, bevelThickness: .022, bevelSize: .024, bevelSegments: 1,
  })
  b.emit(form.translate(0, 0, z), colour)
}

export function wings(b, site, sign, night, floor) {
  const y = plinth(b, floor, sign)
  const silver = [.63, .76, .93, 9]
  for (const k of sides) {
    b.rod([k * 2.26, y, 0], [k * 1.22, y + 2.17, 0], .094, steel, .059)
    b.rod([k * .72, y + 1.9, -.1], [k * 4.5, y + 4.45, -.1], .096, steel, .05)
    for (let i = 0; i < 7; i++) {
      const angle = 1.1 - i * .235
      const l = 4.52 - i * .27
      const point = (r, a) => [k * (.46 + r * Math.cos(a)), y + 1.93 + r * Math.sin(a)]
      const base = point(.25, angle - .6)
      const shoulder = point(.64 * l, angle + .048)
      const tip = point(l, angle + .09)
      const back = point(.79 * l, angle - .106)
      const z = i * .068
      feather(b, [base, shoulder, tip, back, point(.4 * l, angle - .27)], z, i % 2 ? silver : steel)
      feather(b, [base, shoulder, tip, point(.66 * l, angle - .036)], z + .11, i % 2 ? snow : silver)
      b.rod([base[0], base[1], z + .16], [...back, z + .16], .056, i === 3 ? red : marine, .02)
    }
    for (let j = 0; j < 3; j++) {
      oval(b, k * (.72 + j * .24), y + 1.93 + .25 * j, .59, .25, .75, .15, j === 0 ? red : brass, -k * .37)
    }
  }
  for (let i = 0; i < 20; i++) {
    const point = t => [.76 * Math.cos(t * Math.PI / 10), y + 3.86 + .24 * Math.sin(t * Math.PI / 10), 0]
    b.rod(point(i), point(i + 1), .079, night ? lamp : brass)
  }
}

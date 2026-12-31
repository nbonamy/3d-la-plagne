import { pad, roof, plaque, sides, snow, chalk, slate, granite, stone, timber, larch, honey,
  copper, red, glass, marine, steel, brass, lamp, shadow } from './kit.js'

function balconies(b, x, base, face, w, floors, colour, night, bays, both = false) {
  const span = (w - .5) / bays
  for (const side of both ? sides : [1]) {
    const z = face * side
    for (let i = 0; i < floors; i++) {
      const y = base + 2.83 * i
      b.box(x, y + 1.31, z, w - .45, 1.94, .08, night && (i + bays) % 4 === 1 ? lamp : glass)
      b.box(x, y + .96, z + side * .83, w, .71, .16, colour)
      b.box(x, y + .11, z + side * .46, w, .19, 1.16, chalk)
      b.box(x, y + 1.355, z + side * .83, w, .093, .18, snow)
    }
    for (let i = 0; i <= bays; i++)
      b.box(x + span * (i - bays / 2), base + floors * 1.415, z + side * .34, .21, floors * 2.83, 1.04, timber)
  }
}

export function residence(b, site, sign, night, floor) {
  const { w, d, floors, style } = site
  const gable = style === 'gable' || style === 'hamlet'
  const n = Math.round(w / (gable ? 13 : 19)), section = w / n
  for (let i = 0; i < n; i++) {
    const x = section * (i - (n - 1) / 2)
    const levels = floors - Number(n > 2 && (i === 0 || i === n - 1))
    const base = pad(b, floor, x, 0, section, d, .55)
    const h = levels * 2.83
    const paint = style === 'copper' ? copper : gable ? timber : granite
    b.box(x, base + h / 2, 0, section - .015, h, d, gable ? stone : chalk)
    balconies(b, x, base, d / 2, section - .2, levels, paint, night, Math.round(section / 3.65), true)
    if (gable) {
      roof(b, x, base + h, 0, section + .58, d + 2.46, style === 'hamlet' ? .49 : .38)
      b.box(x - 2.5, base + h + 1.45, 0, .74, 4.8, .91, granite)
    } else {
      b.box(x, base + h, 0, section, .53, d + 2.5, slate)
      b.box(x, base + h + .44, 0, section, .44, d + 2.44, snow)
      b.box(x, base + h + 1, -2, section * .43, 2.1, 4.2, paint)
      b.box(x, base + h + 2.14, -2, section * .44, .19, 4.4, snow)
    }
    if (i === Math.floor((n - 1) / 2) && site.name)
      plaque(b, sign, x, base + 2.92, d / 2 + 1.19, Math.min(section - .5, 9), 1.96, paint)
  }
}

// The Télémetro apron sits below the apartment floors. Face the shop
// windows into the passage, clear of the cabin ropes at its north end.
function arcade(b, floor, night) {
  for (const [side, x] of [[1, -73], [-1, -37]]) {
    for (const j of [-1, 0, 1]) {
      const z = j * 6.4
      const base = floor(x, z) - .55
      const foot = Math.min(...sides.flatMap(k => sides.map(s => floor(x + k * 3, z + s * 3.2)))) - .5
      const tint = [copper, marine, larch][1 + j]
      b.box(x, (15.4 + foot) / 2, z, 6, 15.4 - foot, 6.4, granite)
      b.box(x + side * 3, base + 2.26, z, .13, 3.8, 6.25, timber)
      for (let k = -1; k <= 1; k++) {
        b.box(x + side * 3.1, base + 2.4, z + k * 1.99, .1, 3.14, 1.83, night && !k ? lamp : glass)
      }
      b.box(x + side * 3.52, base + 4.18, z, 1.7, .33, 6.38, tint)
      b.box(x + side * 4.35, base + 4.09, z, .19, .45, 6.37, tint)
      b.box(x + side * 3.4, base + 3.96, z, .16, .08, 5.62, lamp)
      b.box(x + side * 3.24, 11.74, z, .48, 6.93, .69, stone)
      b.box(x + side * 3.21, 14.54, z, 1.41, 1.23, 6.4, slate)
    }
    for (const z of [-9.7, -3.2, 3.2, 9.7]) {
      const y = floor(x + side * 4.6, z) - .5
      b.box(x + side * 4.6, (15 + y) / 2, z, .8, 15 - y, .8, chalk)
      b.box(x + side * 4.6, y + 1.73, z, .88, .52, .88, red)
    }
  }
  for (const z of [-5, 0, 5]) {
    b.box(-55, 14.59, z, 30, .67, .82, steel)
    b.box(-55, 14.19, z, 6.1, .14, .26, lamp)
  }
}

// The 200 m Paquebot rises in a sequence of prow-shaped towers. Leave a
// ski gallery under the northwest wing, all the way through to Télémetro.
export function paquebot(b, { w, d }, sign, night, floor) {
  const tiers = [5, 9, 12, 14, 11, 7, 9, 15, 13, 11, 6, 8, 12, 9, 5]
  const bay = w / tiers.length
  for (const [i, levels] of tiers.entries()) {
    const x = bay * (i - 7)
    const passage = i >= 1 && i <= 4
    const base = passage ? 15.4 : pad(b, floor, x, 0, bay, d, 1.25, granite)
    const top = 7 + levels * 2.86, h = top - base
    const radius = d / 2 - (i % 3) * .74
    b.box(x, base + h / 2, 0, bay, h, radius * 2, stone)
    b.box(x, base, 0, bay, .68, radius * 2 + 2.3, slate)
    if (passage) for (const k of sides)
      b.box(x, base - .48, k * 7.7, bay - .4, .24, .32, lamp)
    const floors = Math.floor(h / 2.83)
    balconies(b, x, top - floors * 2.83, radius, bay - .15, floors, i % 3 ? larch : copper, night, 4, true)
    b.box(x, top + .23, 0, bay, .67, radius * 2 + 2.7, slate)
    b.box(x, top + .82, 0, bay, .64, radius * 2 + 2.67, snow)
    for (const k of sides) {
      const u = x + k * (bay / 2 - .22)
      b.box(u, base + h / 2, 0, .41, h + 1.52, radius * 2 + 2.62, chalk)
      b.box(u, top + 1.15, 0, .54, .38, radius * 2 + 2.73, snow)
    }
    if (levels > 11) {
      b.box(x, top + 2.26, 0, 4.95, 4.49, 7, copper)
      b.box(x, top + 4.63, 0, 5, .47, 7.3, snow)
      b.cyl(x, top + 5.86, .4, .39, 3.1, steel, .28, null, 8)
    }
  }
  arcade(b, floor, night)
  plaque(b, sign, -51, 17.65, 14.56, 16, 3.26, marine)
}

export function snowfront(b, { w, d }, sign, night, floor) {
  // The Bellecôte snow front faces the departure fan in one long arc.
  for (let i = -3; i <= 3; i++) {
    const x = i * w / 7, z = i * i * .68
    const n = [7, 8, 9, 9, 8, 9, 8][i + 3], bay = w / 7
    const base = pad(b, floor, x, z, bay + .64, d)
    b.group(x, base, z, -i * .065, () => {
      b.box(0, 1.75, 0, bay, 3.5, d, granite)
      b.box(0, 1.59, d / 2, bay - 1, 2.77, .12, night ? lamp : glass)
      b.box(0, 3.37, d / 2 + 1, bay, .41, 3, i % 2 ? red : marine)
      for (let j = 0; j < 3; j++) {
        const levels = j === 2 ? n - 6 : 3
        const base = 3.5 + j * 8.49, depth = d - j * 2.8
        b.box(0, base + levels * 1.415, 0, bay + .24, levels * 2.83, depth, stone)
        balconies(b, 0, base, depth / 2, bay, levels, slate, night, 4)
      }
      b.box(0, 3.79 + 2.83 * n, 0, bay + .7, .6, d - 2.8, snow)
      if (!i) plaque(b, sign, 0, 5.1, d / 2 + 1.43, 12, 2.45, marine)
    })
  }
}

export function church(b, site, sign, night, floor) {
  const large = site.model === 'church'
  const w = large ? 12 : 5.6, d = large ? 22 : 8, h = large ? 9.5 : 4.6
  const y = pad(b, floor, 0, 0, w, d)
  b.box(0, y + h / 2, 0, w, h, d, chalk)
  roof(b, 0, y + h, 0, w + 1.4, d + 1.4, .57)
  b.box(0, y + 1.29, d / 2, 1.69, 2.67, .15, timber)
  b.cyl(0, y + h - .74, d / 2 + .06, w * .12, .12, night ? lamp : glass, w * .12, [Math.PI / 2, 0, 0], 14)
  const x = w * .4, z = d * .26, r = large ? 2.31 : .82, top = y + h * 2.08
  b.box(x, (top + y) / 2, z, r * 2, top - y, r * 2, stone)
  b.box(x, top - .8 * r, z, r * 1.2, r, r * 2.03, shadow)
  b.cyl(x, top - r, z, .37 * r, .69 * r, brass, .18 * r, null, 9)
  b.cyl(x, top + r * .8, z, 1.79 * r, r * 1.6, slate, r * .59, [0, Math.PI / 4, 0], 4)
  b.cyl(x, top + r * 1.87, z, r * .71, r * .62, copper, r * .65, null, 8)
  b.cyl(x, top + r * 3.15, z, r * .85, r * 2.1, slate, .065, null, 8)
  b.box(x, top + r * 4.3 + .53, z, .1, 1.77, .1, brass)
  b.box(x, top + r * 4.3 + .76, z, 1.04, .11, .1, brass)
  if (site.name) plaque(b, sign, 0, y + 1.01, d / 2 + 1.17, 4.7, 1.12)
}

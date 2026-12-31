import { restaurant } from '../activities.js'
import { bench, pad, plaque, roof, sides, granite, timber, larch, snow, lamp, glass,
  red, brass, honey, slate, chalk } from './kit.js'

function sunshade(b, x, y, z) {
  b.cyl(x, y + 1.49, z, .057, 3.2, brass, .054, null, 7)
  b.cyl(x, y + 2.85, z, 2.34, .68, red, .14, null, 10)
  b.cyl(x, y + 2.44, z, 2.34, .18, red, 2.34, null, 10)
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5
    b.rod([x, y + 3.2, z], [x + 2.34 * Math.sin(a), y + 2.5, z + 2.34 * Math.cos(a)], .025, chalk, .028, 4)
  }
}

function chalet(b, site, sign, night, floor) {
  const terrace = site.model === 'terrace'
  const w = terrace ? 15.6 : 11.6, d = terrace ? 10 : 8.6
  const y = pad(b, floor, 0, 0, w, d)
  const h = terrace ? 5.32 : 4.29
  b.box(0, y + 1.63, 0, w + .2, 3.35, d + .21, granite)
  b.box(0, y + h / 2 + 1.3, 0, w, h - 2.4, d, larch)
  b.box(0, y + 1.36, d / 2 + .16, 1.89, 2.77, .12, timber)
  for (const k of sides) {
    for (let i = 0; i < 2; i++) {
      const x = w * (.197 + i * .184) * k
      b.box(x, y + 1.75, d / 2 + .153, w * .171, 1.91, .13, timber)
      b.box(x, y + 1.75, d / 2 + .246, w * .151, 1.62, .08, night ? lamp : glass)
      b.box(x, y + 1.75, d / 2 + .3, .11, 1.78, .08, honey)
    }
    b.box(k * (w / 2 - .24), y + h / 2, d / 2 + .22, .39, h, .45, timber)
    if (terrace) bench(b, k * 3.4, floor(k * 3.4, 7.59), 7.59)
  }
  roof(b, 0, y + h, 0, w + 1.73, d + 2.24, .38)
  b.box(-w / 4, y + h + 1.27, -1.52, .94, 4.18, 1.14, granite)
  plaque(b, sign, 0, y + h - .64, d / 2 + .46, w * .47, 1.43)
}

function picnic(b, site, sign, night, floor) {
  for (const k of sides) bench(b, k * 3, floor(k * 3, 0), 0)
  b.cyl(0, 1.2, 0, .13, 4.41, timber, .12, null, 7)
  plaque(b, sign, 0, 2.64, .13, 4.25, 1.02)
}

const width = 21.6, depth = 11.8
const seat = [-4.3, 4.9]
function deck(floor) {
  // Both the boards and the seated viewpoint use the same floor datum.
  return Math.max(...[-10, 0, 10].flatMap(x => [1, 4.9, 8.9].map(z => floor(x, z)))) + .24
}

export function tableView(course, camera) {
  const { at: [e, n], front } = restaurant
  const yaw = (180 - front) * Math.PI / 180
  const dx = Math.cos(yaw), dz = Math.sin(yaw)
  const east = (x, z) => e + dx * x + dz * z
  const north = (x, z) => n + dz * x - dx * z
  const level = deck((x, z) => course.ground(east(x, z), north(x, z)))
  camera.position.set(east(...seat), level + 1.42, -north(...seat))
  camera.rotation.set(-.26, Math.PI + yaw, 0, 'YXZ')
}

function bergerie(b, site, sign, night, floor) {
  const y = deck(floor)
  // Two timber storeys over a fieldstone lower floor, facing Mira.
  b.box(0, y - 2.83, -5, width, 8.4, depth, granite)
  b.box(0, y + 3.57, -5, width, 4.65, depth, larch)
  for (let i = -4; i <= 4; i++) {
    for (const row of [0, 1]) {
      const x = i * 2.25, top = y + row * 2.73
      b.box(x, top + 1.54, 1, 2.08, 2.11, .26, timber)
      b.box(x, top + 1.54, 1.16, 1.87, 1.88, .18, night ? lamp : glass)
      b.box(x, top + 1.54, 1.28, .085, 1.85, .09, larch)
    }
  }
  b.box(0, y + 1.38, 1.48, 2.19, 2.89, .26, timber)
  b.box(0, y + 1.86, 1.63, 1.65, 1.52, .12, night ? lamp : glass)
  b.box(0, y + 2.99, 1.52, width + .38, .34, 2.04, timber)
  b.box(0, y + 3.79, 2.4, width + .26, .74, .11, larch)
  for (let i = -16; i <= 16; i++) b.box(i * .65, y + 3.69, 2.56, .12, 1.21, .19, timber)
  b.box(0, y + 4.29, 2.47, 21.39, .14, .26, snow)
  roof(b, 0, y + 5.91, -5, 23.82, 15.14, .34, slate)
  plaque(b, sign, 0, y + 6.97, 2.19, 8.61, 2.13)
  // The terrace stands on piles. Leave the tables nearest the slope open.
  b.box(0, y - .38, 5, 23, .62, 8.65, timber)
  for (let i = 0; i < 29; i++) b.box(0, y - .05, .886 + i * .292, 23, .096, .28, i % 3 ? larch : honey)
  for (let i = -5; i <= 5; i++) {
    const x = i * 2.19
    b.box(x, y - 1.8, 9.16, .21, 5.65, .21, timber)
    b.box(x, y + .97, 9.16, .23, .14, .24, night ? lamp : snow)
    if (Math.abs(i) > 1) b.box(x - Math.sign(i) * 1.1, y + .83, 9.16, 2.19, .16, .17, timber)
  }
  for (const k of sides) {
    b.box(k * 6.64, y + 6.33, -7, .93, 5.32, 1.08, granite)
    b.box(k * 6.64, y + 9.06, -7, 1.16, .18, 1.31, slate)
    for (const x of [4.3, 8.58]) {
      bench(b, x * k, y, seat[1] + .82)
      bench(b, x * k, y, 3.12)
    }
    sunshade(b, k * 8.58, y, 5.72)
    b.box(k * 10.74, y + 1.53, 2.31, .26, 3.12, .26, timber)
  }
  for (let i = 0; i < 8; i++) b.box(0, y - i * .18 - .14, 9.48 + i * .35, 3.9, .28, .39, timber)
}

export const refuges = { chalet, hut: chalet, terrace: chalet, picnic, bergerie }

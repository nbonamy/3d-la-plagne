import { groundLift } from '@nbonamy/3d-snow-sim/explore/ground-lifts.js'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { plaque, sides, snow, chalk, slate, granite, red, steel, glass, marine, lamp, shadow } from './kit.js'

// Local +z faces the village. The two surveyed ropes run out through the
// opposite face. Keep the centre of each bay clear of the moving cabin.
export function vanoise(b, { peisey }, sign, night, floor) {
  const pitch = peisey ? 3.74 : 4.81
  const head = peisey ? 10.7 : 11.1
  const width = 2 * pitch + 11
  // The lines approach at different pitches. Leave space beneath both
  // suspended cabins and above the grip on the higher rope.
  const apron = peisey ? 1.21 : 1.82
  const accent = peisey ? marine : red
  b.box(0, apron - 4.1, 0, width, 8, 24, granite)
  b.box(0, apron - .17, 0, width + .5, .47, 24.7, steel)
  b.box(0, head + 1.57, 0, width + .9, 1.86, 27.1, slate)
  b.box(0, head + 2.71, 0, width + 1.1, .53, 27.3, snow)
  b.box(0, head + 3.41, 5, width * .54, 2.23, 8.92, steel)
  b.box(0, head + 4.71, 5, width * .55, .4, 9.16, snow)
  for (const k of sides) {
    const x = k * (width / 2 - .7)
    b.box(x, head / 2, 0, 1.36, head + 2, 23.8, chalk)
    b.box(x + k * .73, head - 3.45, 0, .13, 3.5, 23.5, night ? lamp : glass)
    for (let z = -11; z < 12; z += 3.75)
      b.box(x + k * .87, head / 2, z, .47, head + 3, .56, steel)
    for (const j of sides) {
      b.rod([x + k * .84, .1, j * 2], [x + k * 1.64, head + .94, j * 12], .29, chalk, .45, 6)
      b.rod([x + k * 1.32, .1, j * 12], [x + k * 1.64, head + .94, j * 2], .31, chalk, .48, 6)
      b.box(0, head + .95, j * 13.55, width + 1.8, 1.28, .52, accent)
      b.box(0, head + .17, j * 13.6, width + 1.76, .12, .47, lamp)
    }
    b.box(k * pitch, head + .33, .3, 1.18, .63, 24, steel)
    b.box(k * pitch, apron + .062, .3, 4.2, .15, 23, shadow)
    b.box(k * (pitch - 2.2), apron + .17, .3, .14, .16, 23.3, red)
    for (let j = 0; j < 5; j++) b.cyl(k * pitch, head + .4, j * 1.16 + 4.3, .53, .9, slate, .53, [0, 0, Math.PI / 2], 9)
  }
  b.box(0, head / 2, 2, 1.15, head + 1.53, 20, chalk)
  // Two storeys of waiting galleries, with a red stripe at platform level.
  for (const y of [apron + 1.43, apron + 4.39]) {
    b.box(0, y, 10.84, width - .53, 2.84, 1.62, night ? lamp : glass)
    b.box(0, y - 1.15, 11.74, width, .62, .2, accent)
    for (let i = -4; i <= 4; i++)
      b.box(i * (width - 1.7) / 8, y, 11.72, .15, 2.82, .22, steel)
  }
  for (const k of sides) {
    // Both entrance banks rise towards the village. Set the thresholds
    // above the actual snow on each side of the double-deck station.
    const x = pitch * k
    const threshold = Math.max(floor(x - 1.8, 14), floor(x + 1.8, 14)) + .15
    b.box(x, threshold - .61, 13, 4.06, 1.21, 2.73, granite)
    b.box(x, threshold + 1.37, 12.26, 3.91, 2.78, 1.01, slate)
    for (const j of sides) {
      const u = x + j * .88
      b.box(u, threshold + 1.29, 12.81, 1.67, 2.41, .12, night ? lamp : glass)
      b.box(u, threshold + .94, 12.91, 1.67, .16, .1, snow)
      b.box(x + j * .19, threshold + 1.2, 13, .065, .82, .09, steel)
    }
    b.box(x, threshold + 2.85, 13.41, 4.49, .27, 3.51, accent)
    b.box(x, threshold + 3.03, 13.41, 4.52, .14, 3.53, snow)
    b.box(x, threshold + 2.68, 14.62, 3.89, .085, .13, lamp)
  }
  plaque(b, sign, 0, head + .64, 13.98, 11.85, 2.43, marine)
}

const ice = [.09, 1.8, 2.48, 29]
const electric = [.07, .35, 2.7, 29]
const pink = [2.41, .02, .38, 29]
const violet = [.68, .035, 2.55, 29]

// Bridge the DEM cut with a second skin. The shared collision surface is
// the ski floor, and the untouched flanks supply the missing crest above it.
function crest(b, floor) {
  const pos = [], triangles = []
  const rows = 30, cols = 12
  for (let j = 0; j <= rows; j++) {
    const z = 69.5 - j * 139 / rows
    const a = floor(-28, z), c = floor(28, z)
    for (let i = 0; i <= cols; i++) {
      const u = i/cols, x = 56 * u - 28
      const bridge = Math.max(floor(0, z) + 8.8, a + u * (c - a) + 1.7 * Math.sin(Math.PI * u))
      const weight = Math.min(1, (28 - Math.abs(x)) / 17)
      const y = floor(x, z) - .4
      pos.push(x, y + (bridge - y) * weight, z)
      if (j === rows || i === cols) continue
      const k = j * (cols + 1) + i
      triangles.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setIndex(triangles)
  b.emit(geo, snow)
}

export function tunnel(b, site, sign, night, floor) {
  crest(b, floor)
  const span = 139.84, bays = 28, depth = span / bays
  const palette = [ice, electric, violet, pink, violet, electric]
  for (let i = 0; i < bays; i++) {
    const z = span / 2 - (i + .5) * depth
    const y = floor(0, z)
    const neon = palette[Math.floor(i/2) % palette.length]
    const tint = i % 2 ? [.015, .048, .09, 8] : [.028, .071, .123, 8]
    // A wide, faceted vault. Continuous light strips call out both edges.
    b.box(0, y + 7.49, z, 15.9, .87, depth + .08, tint, 0, [-.029, 0, 0])
    b.box(0, y + 6.99, z, 15.72, .13, .23, neon)
    for (const k of sides) {
      b.box(k * 10.98, y + .97, z, .89, 7.3, depth + .08, tint, 0, [-.029, 0, 0])
      b.box(k * 9.45, y + 5.97, z, 4.41, .8, depth + .08, tint, 0, [-.029, 0, -k * Math.PI / 4])
      b.rod([k * 7.76, y + 7, z], [k * 10.4, y + 4.36, z], .086, neon, .086, 5)
      b.box(k * 10.42, y + 2.36, z, .12, 4.11, .16, neon)
      b.box(k * 10.34, y + .52, z, .12, .22, depth + .06, ice, 0, [-.029, 0, 0])
      // An equalizer on each wall, visible even in the Basic renderer.
      for (let j = 0; j < 6; j++) {
        const height = 1.65 + 1.36 * Math.sin(i * 3.7 + j * 1.08)
        b.box(k * 10.47, y + .95 + height / 2, z + (j - 2.5) * .75, .08, height, .39, j % 3 ? neon : ice)
      }
    }
  }
  for (const k of sides) {
    const z = span / 2 * k, y = floor(0, z)
    for (const j of sides) {
      b.box(j * 12.13, y + 2.1, z, 3.46, 11.25, 1.33, slate)
      b.box(j * 10.46, y + 1.97, z + k * .69, .24, 5.12, .25, ice)
      b.box(j * 12.16, y + 4.57, z, 3.79, 6.22, 1.45, marine)
    }
    b.box(0, y + 7.87, z, 28.27, 1.62, 1.17, slate)
    b.box(0, y + 8.85, z, 28.38, .49, 1.35, snow)
    b.box(0, y + 7.15, z + k * .63, 20.88, .16, .15, ice)
  }
  plaque(b, sign, 0, 9.58, 70.52, 9.6, 2.04, marine)
}

// The second lane at Ange and the little fenced school belts use the
// simulator's own ground following geometry in the streamed site's frame.
export function schoolBelt(b, { name, path, at }, sign, night, floor) {
  const points = path.map(([e, n]) => ({
    e: e - at[0], n: n - at[1], z: floor(e - at[0], at[1] - n),
  }))
  groundLift(b, { type: 'magic_carpet', points, name }, (x, n) => floor(x, -n),
    (builder, label, ...face) => sign(...face))
}

// Indiens is a covered conveyor. Each hoop and the roof between them
// follow the belt's terrain profile. Leave the boarding gantry exposed.
export function canopy(b, { path: [[x, y], [e, n]], at }, sign, night, floor) {
  const d = Math.hypot(e - x, n - y)
  const sin = (e - x) / d, cos = (n - y) / d
  const bays = Math.ceil((d - 4) / 3.8)
  const pitch = (d - 4) / bays
  const ground = s => floor(x - at[0] + sin * s, at[1] - y - cos * s)
  const shell = [.36, .57, .69, 9]
  b.group(x - at[0], 0, at[1] - y, -Math.atan2(sin, cos), () => {
    for (let j = 0; j <= bays; j++) {
      const s = 2 + j * pitch, z = -s, h = ground(s)
      const frame = j % 4 === 0 || j === bays ? red : steel
      for (const k of sides) {
        b.box(k * 1.27, h + .85, z, .13, 2.45, .19, frame)
        b.rod([k * 1.27, h + 2, z], [k * .85, h + 2.61, z], .077, frame)
        b.rod([k * .85, h + 2.61, z], [0, h + 2.86, z], .077, frame)
      }
      if (j === bays) continue
      const end = ground(s + pitch)
      const angle = Math.atan2(end - h, pitch)
      const depth = Math.hypot(end - h, pitch) + .04
      const middle = (h + end) / 2
      for (const k of sides) {
        const panel = (u, a, w, tilt, colour) =>
          b.box(k * u, middle + a, z - pitch / 2, w, .09, depth, colour, 0, [angle, 0, -k * tilt])
        panel(.43, 2.73, .92, .284, snow)
        panel(1.05, 2.31, .76, .969, shell)
        panel(1.27, 1.97, .16, 0, night ? lamp : marine)
        panel(1.27, .61, .15, 0, marine)
      }
    }
  })
}

import { SphereGeometry } from 'three'

// Linear daylight pigments. Illuminated lettering and windows keep their
// colour through the dusk pass, snow caps take the same light as the pistes.
export const snow = [.97, 1.03, 1.13, 23]
export const chalk = [.89, .85, .75, 8]
export const slate = [.045, .06, .084, 8]
export const shadow = [.013, .021, .034, 8]
export const granite = [.36, .34, .32, 8]
export const stone = [.58, .50, .40, 8]
export const timber = [.19, .069, .026, 8]
export const larch = [.51, .224, .068, 8]
export const honey = [.79, .442, .139, 8]
export const copper = [.53, .114, .048, 8]
export const red = [1.01, .022, .017, 8]
export const marine = [.012, .075, .19, 8]
export const glass = [.037, .127, .212, 9]
export const teal = [.006, .415, .405, 8]
export const steel = [.33, .408, .49, 9]
export const brass = [.7, .337, .079, 9]
export const gold = [1.26, .56, .025, 8]
export const lamp = [1.67, .82, .29, 29]
export const sides = [-1, 1]

// The streamed scenery builder accepts arbitrary geometry through emit().
export function oval(b, x, y, z, w, h, d, colour, roll = 0, pitch = 0) {
  const shape = new SphereGeometry(1, 10, 7).scale(w, h, d)
  if (pitch) shape.rotateX(pitch)
  if (roll) shape.rotateZ(roll)
  b.emit(shape.translate(x, y, z), colour)
}

export function pad(b, floor, x, z, w, d, extra = .18, colour = granite) {
  const corners = sides.flatMap(a => sides.map(k => floor(x + a * w / 2, z + k * d / 2)))
  const bottom = Math.min(floor(x, z), ...corners) - 1.7
  const top = Math.max(floor(x, z), ...corners) + extra
  b.box(x, (top + bottom) / 2, z, w, top - bottom, d, colour)
  return top
}

export function roof(b, x, eaves, z, width, depth, pitch = .4, colour = slate) {
  const dx = width / 4
  const dy = dx * Math.tan(pitch)
  const span = 2 * dx / Math.cos(pitch) + .09
  for (const k of sides) {
    const tilt = [0, 0, -k * pitch]
    b.box(x + k * dx, eaves + dy, z, span, .39, depth, colour, 0, tilt)
    b.box(x + k * dx, eaves + dy + .31, z, span + .12, .31, depth + .12, snow, 0, tilt)
  }
  for (let i = 0; i < 5; i++)
    b.box(x, eaves + dy * (i * .4 + .1), z, width * (.94 - i * .2), dy * .4 + .01, depth - 1.38, timber)
}

export function bench(b, x, y, z, timberColour = larch) {
  b.box(x, y + .81, z, 2.45, .11, .83, timberColour)
  for (const k of sides) {
    b.box(x, y + .43, z + k * .76, 2.45, .11, .39, timberColour)
    b.box(x + k * .88, y + .31, z, .14, .96, .62, timber)
    b.box(x + k * .88, y + .28, z, .13, .15, 1.83, timber)
  }
}

export function plaque(b, sign, x, y, z, w, h, finish = timber) {
  b.box(x, y, z, w + .22, h + .22, .21, finish)
  b.box(x, y + h / 2 + .12, z, w + .26, .09, .27, snow)
  sign(x, y, z + .114, w, h)
}

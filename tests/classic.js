import '../src/setup.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, buildTour } from '@nbonamy/3d-snow-sim/tour/course.js'
import { stadium } from '../src/stadium.js'

export const data = decode(gunzipSync(readFileSync('public/' + stadium.terrain)))
export const classic = mode => buildTour(data, mode, stadium)

// Look ahead on a rounded line between gates. The same driver must cope
// with ordinary keyboard hold times on the track and in the browser.
export function racer(course) {
  const targets = [
    { s: 0, x: 0 },
    ...course.gates,
    ...course.jumps.filter(j => j.rise),
    { s: course.finish, x: 0 },
  ]
  function aim(s) {
    const i = targets.findIndex(p => p.s > s)
    if (i < 1) return 0
    const a = targets[i-1], b = targets[i]
    const t = (s - a.s) / (b.s - a.s)
    return a.x + .5 * (1 - Math.cos(Math.PI * t)) * (b.x - a.x)
  }
  return r => {
    if (r.air) return { grab: course.park && r.air < .78 }
    if (course.park && targets.some(j => j.rise && j.s >= r.s && j.s - r.s < 5)) return {}
    const distance = Math.max(6, r.speed * .51)
    const s = r.s + distance
    const heading = Math.atan2(aim(s) - r.x, distance) + course.yaw(s) - course.yaw(r.s)
    const error = heading - r.heading - .14 * r.turn
    const brake = course.gates.length && r.speed > 20
    return { brake, turn: Math.abs(error) < .032 ? 0 : Math.sign(error) }
  }
}

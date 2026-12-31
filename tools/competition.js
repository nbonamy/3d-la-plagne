import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { graph, terrain } from './mountain.js'
import { pin } from '../src/projection.js'
import { stadium } from '../src/stadium.js'

const edge = graph.edges.get('aime/stade-jean-luc-cretier-3d0dfa-0')
const limit = stadium.finish + 116
const precise = n => Number(n.toFixed(5))

// Average a short stretch of measured snow at each control. Keep the end
// tangents past the start and through the deceleration lane below the arch.
function route(s) {
  const d = Math.min(edge.length, Math.max(0, s))
  const { e, n, bearing } = edge.at(d)
  return [e + (s - d) * Math.sin(bearing), n + (s - d) * Math.cos(bearing)]
}

function position(s) {
  let e = 0, n = 0, total = 0
  for (let d = -42; d <= 42; d += 2) {
    const [x, y] = route(s + d)
    const w = 1 + Math.cos(Math.PI * d / 44)
    e += x * w
    n += y * w
    total += w
  }
  return [e / total, n / total]
}

const stations = []
for (let s = 0; s <= limit; s += 4) {
  const [e, n] = position(s)
  const [x, y] = position(s - 4)
  const [u, v] = position(s + 4)
  const bearing = Math.atan2(u - x, v - y)
  // Narrow upper ridge, 31 m piste, broad finishing wall.
  const half = edge.width / 2 + Math.min(0, (s - 80) / 25) + Math.max(0, Math.min(4, (s - 650) / 50))
  stations.push([e, n, bearing, 0, half].map(precise))
}
assert.equal(stations.length, 269)
assert.equal(Math.round(terrain.sample(...stations[0].slice(0, 2))), stadium.altitude)
assert.equal(Math.round(terrain.sample(...stations[stadium.finish / 4].slice(0, 2))), 1995)

export const overview = stations.slice(0, stadium.finish / 4 + 1).map(([e, n]) => pin(e, n, terrain.sample(e, n)))
assert.deepEqual(overview[0], stadium.at)

// Copy complete tile records. This keeps the race's height field identical
// to the same part of the continuous domain, down to the last quantised bit.
function subset() {
  const bytes = gunzipSync(readFileSync('public/la-plagne/terrain.bin'))
  const bounds = [-4608, -2048, -512, 1792]
  const { tile, origin, sun, treeline } = terrain
  const levels = [], chunks = []
  const stride = 8 + (tile + 1) ** 2 * 3
  let cursor = 4 + bytes.readUInt32LE(0)
  for (const { step, count } of terrain.levels) {
    const span = tile * step
    const before = chunks.length
    const [w, s, e, n] = step === 4 ? bounds : [-16384, -16384, 16384, 16384]
    for (let i = 0; i < count; i++, cursor += stride) {
      const x = bytes.readInt16LE(cursor) * span
      const y = bytes.readInt16LE(cursor + 2) * span
      if (x >= w && x < e && y >= s && y < n) chunks.push(bytes.subarray(cursor, cursor + stride))
    }
    levels.push({ step, count: chunks.length - before })
  }
  assert.equal(cursor, bytes.length)
  const lifts = []
  for (const line of graph.lifts.values()) {
    if (!['becoin', 'cretes', 'funiplagne', 'lovatiere', 'colorado', 'boulevard',
      'aime-la-plagne', 'stade', 'golf', 'telemetro', 'plagne-1800'].includes(line.id.split('/rm-')[1])) continue
    const { id, name, type, points } = line
    lifts.push({ id, name, type, points })
  }
  const header = Buffer.from(JSON.stringify({
    id: stadium.id, tile, origin, sun, treeline, levels, bounds,
    sight: 11600, map: [-2496, -160, 28672, .12], resolution: 2048,
    stations, finish: stadium.finish, runout: limit - stadium.finish, lifts, village: graph.villages,
  }))
  const size = Buffer.alloc(4)
  size.writeUInt32LE(header.length)
  return Buffer.concat([size, header, ...chunks])
}

export function competition(check) {
  const path = 'public/' + stadium.terrain
  const packed = subset()
  if (check) assert.ok(packed.equals(gunzipSync(readFileSync(path))), 'Run npm run map to update ' + path)
  else writeFileSync(path, gzipSync(packed, { level: 8 }))
}

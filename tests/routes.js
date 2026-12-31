import assert from 'node:assert/strict'
import { graph, catalog, course } from '../tools/mountain.js'
import { search, itinerary } from '@nbonamy/3d-snow-sim/explore/routing.js'
import { treasures } from '@nbonamy/3d-snow-sim/explore/adventure/trail.js'
import { trainingLines } from '@nbonamy/3d-snow-sim/explore/stadium.js'
import { resort } from '@nbonamy/3d-snow-sim'

export const short = lift => (lift.direction === 'downhill' ? '~' : '') + catalog.lifts[lift.id].start
export function queue(id) {
  const match = graph.queues.find(l => short(l) === id)
  assert.ok(match, 'Unknown boarding ' + id)
  return match
}

// Each leg starts where the previous lift unloaded and ends at the next
// loading area. Never allow the router to slip another lift into a ski leg.
export function leg(from, to, through = []) {
  const begin = queue(from)
  const end = queue(to)
  const edges = []
  let current = begin.to
  for (const id of [...through, null]) {
    const next = id ? graph.edges.get(id) : end
    assert.ok(next, id)
    edges.push(...itinerary(current, next.from))
    if (id) edges.push(next)
    current = next.to
  }
  assert.ok(edges.every(e => e.segments), from + ' → ' + to + ' needs a lift')
  return { begin, edges, end }
}

export const tour = [
  'funiplagne', 'champagny', 'verdons-sud', 'becoin', 'montalbert', 'envers', 'funiplagne',
  'roche-de-mio-2', 'glaciers-1', 'glaciers-2', 'chalet-de-bellecote', '~glaciers-1', 'arpette',
  'vanoise-express', 'vanoise-peisey', 'montchavin', 'pierres-blanches', 'plan-leschaux',
  'salla', 'colosses', 'funiplagne',
]

// Close the circuit the other way via Dérochoir. Include both
// Roche de Mio stages, the valley chair at La Roche
// and the Montchavin side of the Inversens basin.
export const traverseTour = [
  'glaciers-2', 'bauches', 'crozats', 'inversens', 'bauches', 'crozats', 'colosses', 'lovatiere',
  'verdons-sud', 'telemetro', 'envers', '~telemetro', 'plagne-1800', 'envers', 'montalbert', 'roche',
  'boulevard', 'bergerie', 'dou-du-praz', 'solu', 'bergerie', 'arpette', 'roche-de-mio-1', 'roche-de-mio-2',
  'champagny', 'borseliers-3', 'rossa',
  'carella', 'glaciers-1', 'glaciers-2',
]

const interchanges = [...graph.nodes.values()].filter(n => n.id.startsWith('hub/'))
export function hubs(plan) {
  const pending = new Set([plan.begin.to, ...plan.edges.map(e => e.to)].filter(n => n.id.startsWith('hub/')))
  const visited = []
  function observe({ x, s }) {
    for (const n of pending) {
      if (Math.hypot(n.point[0] - x, n.point[1] - s) < (n === plan.end.from ? 16 : 9)) {
        visited.push(n.id)
        pending.delete(n)
      }
    }
  }
  return { visited, observe }
}
export function checkHubs(legs) {
  const visited = new Set(legs.flatMap(leg => leg.hubs))
  assert.deepEqual(interchanges.filter(n => !visited.has(n.id)).map(n => n.id), [])
  return visited.size
}

export function crossing(i) {
  const to = traverseTour[i]
  const via = {
    champagny: ['bellecote/mio-7c9d68-1'],
    montalbert: ['montalbert/link-b6010b-4'],
  }
  return leg(traverseTour[i-1], to, via[to])
}

const onSnow = section => section.segments ? section.length : Infinity
const approaches = new Map()
// One backwards walk from a target finds the cheapest ways in from real exits.
export function approach(target) {
  if (approaches.has(target)) return approaches.get(target)
  const head = target.from
  const cost = new Map([[head, 0]])
  const onward = new Map()
  const pending = new Set([head])
  let best, least = Infinity
  while (pending.size) {
    let at
    for (const n of pending) if (!at || cost.get(n) < cost.get(at)) at = n
    pending.delete(at)
    const metres = cost.get(at)
    if (metres >= least) break
    const next = onward.get(at) ?? target
    for (const begin of graph.queues) {
      if (begin.to !== at || begin.direction === 'downhill') continue
      const angle = begin.exit.at(0).bearing - (next.segments ? next : begin.exit).at(0).bearing
      const candidate = metres + (begin.exit === next ? 0 : 160 + (1 - Math.cos(angle)) * 360)
      if (candidate < least) {
        least = candidate
        const edges = []
        for (let point = at; point !== head; point = onward.get(point).to) edges.push(onward.get(point))
        best = { begin, edges }
      }
    }
    for (const edge of at.in) {
      const d = metres + edge.length
      if (cost.has(edge.from) && cost.get(edge.from) <= d) continue
      cost.set(edge.from, d)
      onward.set(edge.from, edge)
      pending.add(edge.from)
    }
  }
  assert.ok(best, 'No approach for ' + target.id)
  approaches.set(target, best)
  return best
}

export function through(id) {
  const edge = graph.edges.get(id)
  assert.ok(edge, id)
  const { begin, edges } = approach(edge)
  const exit = search(edge.to, at => at.lifts.length > 0, onSnow)
  assert.ok(exit, 'Dead end at ' + edge.id)
  return { begin, edges: [...edges, edge, ...exit.route], end: exit.destination.lifts[0] }
}

export function gateLine(id = resort.stadium.edge) {
  const edge = graph.edges.get(id)
  const parts = through(id).edges.filter(e => e.piste === edge.piste)
  const flags = trainingLines(graph, course.ground, parts)
  const slalom = new Map(parts.map(part => {
    const targets = flags.filter(g => g.edge === part).map(g => [g.s, (g.posts[0].offset + g.posts[1].offset) / 2])
    return [part, [[0, 0], ...targets, [part.length, 0]]]
  }))
  return { edge, flags, slalom, speed: id === resort.stadium.edge ? 15 : 12 }
}

// Measure crossings from the two actual posts, independently of the
// Passport scorer. This also covers practice runs without a counter.
export function gateTrace(flags) {
  const margins = []
  let previous
  function observe({ x, s }) {
    const gate = flags[margins.length]
    if (!gate) return
    const last = previous
    previous = { x, s }
    if (!last || Math.hypot(x - gate.e, s - gate.n) > gate.edge.width / 2) return
    const [a, b] = gate.posts
    const dx = b.e - a.e, dy = b.n - a.n
    const side = p => (p.x - a.e) * dy - (p.s - a.n) * dx
    const before = side(last), after = side(previous)
    if (before * after > 0 || before === after) return
    const f = before / (before - after)
    const u = last.x + f * (x - last.x), v = last.s + f * (s - last.s)
    const width = Math.hypot(dx, dy)
    const d = ((u - a.e) * dx + (v - a.n) * dy) / width
    margins.push(Math.min(d, width - d))
  }
  return { observe, margins }
}

export function bankLine(site) {
  const edge = graph.edges.get(site.edge)
  const off = (site.side === 'left' ? -1 : 1) * (edge.width / 2 + 7)
  const targets = [[site.at - 76, 0], [site.at - 14, off], [site.at + 25, 0]]
  return { edge, speed: 15, targets }
}

export const powder = [
  'centre/capella-988d6e-0', 'centre/ramy-ba6c35-3', 'centre/rochette-9edf5d-0',
  'bellecote/belle-plagne-fd7fcc-31', 'bellecote/inversens-6a2cce-0', 'bellecote/laines-7cd548-0',
  'bellecote/levasset-haut-01ae69-34', 'bellecote/lognan-d1ca28-0', 'bellecote/sources-71a90b-0',
]
export function powderLine(id) {
  const edge = graph.edges.get(id)
  const targets = [[0, 0], [130, -29], [Math.min(750, edge.length - 124), -29], [Math.min(866, edge.length - 12), 0]]
  return { edge, speed: 14, targets }
}

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const ease = t => .5 - .5 * Math.cos(Math.min(1, Math.max(0, t)) * Math.PI)
function waypoints(line, s) {
  if (!line) return 0
  const i = line.findIndex(([d]) => d >= s)
  if (i < 1) return 0
  const [a, u] = line[i - 1], [b, v] = line[i]
  return u + (v - u) * ease((s - a) / (b - a))
}

// A keyboard pilot for tests. The only output is steering, brake, tuck
// and jump. The runtime alone integrates speed, position and heading.
export function pilot({ edges, end }, options = {}) {
  const points = []
  const jumps = []
  let previous
  const finds = options.collect ? treasures(graph).all : []
  for (const edge of edges) {
    if (previous) assert.equal(previous.to.id, edge.from.id)
    previous = edge
    const local = finds.filter(t => t.edge === edge)
    const count = Math.ceil(edge.length)
    for (let j = 0; j < count; j++) {
      const s = j * edge.length / count
      const p = edge.at(s)
      let off = waypoints(options.slalom?.get(edge) ?? (options.edge === edge ? options.targets : null), s)
      for (const t of local) {
        const radius = t.secret ? 80 : 42
        const side = t.offset - (t.secret ? 5 * Math.sign(t.offset) : 0)
        off += side * ease(1 - Math.abs(s - t.metre) / radius)
      }
      points.push({ x: p.e + off * Math.cos(p.bearing), y: p.n - off * Math.sin(p.bearing), edge })
    }
    for (const t of local.filter(t => t.jump)) jumps.push(t)
  }
  const [x, y] = end ? end.from.point : previous.to.point
  points.push({ x, y, edge: previous })
  const last = points.length - 1
  let index = 0
  const point = delta => points[Math.min(last, index + Math.round(delta))]
  const bearing = (a, b) => Math.atan2(b.x - a.x, b.y - a.y)
  return r => {
    let next = index, error = Infinity
    for (let i = Math.max(index - 2, 0); i <= Math.min(last, index + 20); i++) {
      const point = points[i]
      const d = Math.hypot(point.x - r.x, point.y - r.s)
      if (d < error) {
        error = d
        next = i
      }
    }
    index = Math.max(next, index)
    const left = last - index
    const aim = point(Math.max(6, r.speed * .72))
    const diff = wrap(Math.atan2(aim.x - r.x, aim.y - r.s) - r.heading)
    const correction = diff - r.turn * .16
    const turn = r.air || Math.abs(correction) < .055 ? 0 : Math.sign(correction)
    let max = options.edge === aim.edge || options.slalom?.has(aim.edge) ? options.speed ?? 23 : options.cruise ?? 25
    for (const offset of [2, 10, 22, 38]) {
      if (offset >= left) continue
      const bend = Math.abs(wrap(bearing(point(offset), point(offset + 8)) - r.heading))
      if (bend > .15) max = Math.min(max, 7 + offset * .28 + 4 / bend)
    }
    const limit = Math.max(5, Math.min(max, 6.5 / Math.abs(diff), 8 + left / 5))
    const brake = r.speed > limit
    const door = graph.restaurant?.from.point
    const near = door && Math.hypot(door[0] - r.x, door[1] - r.s) < 25
    const tuck = !brake && left > Math.min(6, (options.boardAt ?? 12) - 1) && (near || !!graph.boarding(r.x, r.s) || r.speed < 6)
    const jump = !r.air && jumps.some(t => r.line === t.edge.id && Math.hypot(t.x - r.x, t.s - r.s) < r.speed * .55)
    return { index, left, error, input: { turn, brake, tuck, jump }, edge: point(0).edge }
  }
}

// A learner tour sticks to blue and green slopes plus unsigned aprons.
// The default fastest-path recommendations can include steeper shortcuts.
export const lessons = [
  ['indiens', 'indiens', 'colorado', 'indiens', 'bergerie', 'france', 'bergerie', 'chevrette', 'biquet', 'biquet'],
  ['dou-du-praz', 'solu', 'solu', 'bergerie'],
  ['telemetro', 'stade', 'stade', 'praconduit', 'praconduit', 'plagne-1800'],
  ['arpette', 'ange', 'ange', 'tapis-belle-plagne', 'tapis-belle-plagne', 'ourson', 'ourson', 'arpette'],
  ['champagny', 'aiglon', 'aiglon', 'eterlou', '~champagny', 'champagny'],
  ['montalbert', 'adrets', 'gentil', 'gentil', 'tk-montalbert', 'tk-montalbert', 'montalbert'],
  ['lac-noir', 'petits-loups', 'petits-loups', 'ecureuils', 'petit-sauget', 'petit-sauget', 'patinoire',
    'patinoire', 'sucette', 'sucette', 'coches', 'lac-noir'],
]
export function gentle(from, to) {
  const begin = queue(from), end = queue(to)
  const easy = edge => !edge.training && (!edge.sign || ['green', 'blue'].includes(edge.sign[2]))
  const snow = search(begin.to, n => n === end.from, edge => easy(edge) ? onSnow(edge) : Infinity)
  assert.ok(snow, 'Missing easy transfer from ' + from + ' to ' + to)
  return { begin, edges: snow.route, end }
}

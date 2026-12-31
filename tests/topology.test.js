import { start as startRun, advance } from '@nbonamy/3d-snow-sim/run.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, graph, course } from '../tools/mountain.js'
import { loadingSigns, liftTypes } from '@nbonamy/3d-snow-sim/explore/lift-signs.js'
import { itinerary, pisteGoals } from '@nbonamy/3d-snow-sim/explore/routing.js'

const { lifts, nodes, edges, queues } = graph
const start = lifts.get('centre/rm-funiplagne').to

test('every junction connects to Grande Rochette in both directions', () => {
  for (const forward of [true, false]) {
    const seen = new Set([start])
    for (const at of seen) {
      for (const section of forward ? at.out : at.in) seen.add(forward ? section.to : section.from)
      for (const lift of queues) {
        if (at === (forward ? lift.from : lift.to)) seen.add(forward ? lift.to : lift.from)
      }
    }
    assert.deepEqual([...nodes.values()].filter(n => !seen.has(n)).map(n => n.id), [])
  }
  for (const id of Object.keys(catalog.pistes)) {
    const goal = pisteGoals(graph).find(g => g.id === id)
    assert.ok(goal, id)
    if (goal.from !== start) assert.equal(itinerary(start, goal.from).at(-1)?.to.id, goal.from.id, id)
  }
})

test('all queues have a signed approach and a valid unload, including valley returns', () => {
  const signs = loadingSigns(graph, course.ground)
  assert.equal(queues.length, lifts.size + 13)
  assert.equal(new Set(signs.map(s => s.lift)).size, queues.length)
  for (const q of queues) {
    assert.ok(liftTypes[q.type], q.id)
    assert.equal(graph.boarding(...q.from.point, q.id), q, q.id)
    assert.equal(q.exit.from.id, q.to.id)
    assert.ok(q.from.in.length || q.from.arrivals.length, q.id)
    const s = signs.find(s => s.lift === q)
    assert.ok(graph.locate(s.e, s.n).distance >= 5, q.id)
    assert.ok(Number.isFinite(s.h), q.id)
  }
})

function rise(edge) {
  let min = Infinity, rise = 0
  for (let d = 0; d < edge.length + 2; d += 2) {
    const { e, n } = edge.at(d)
    const h = course.ground(e, n)
    assert.ok(h > 1100 && h < 3150, edge.id)
    min = Math.min(min, h)
    rise = Math.max(rise, h - min)
  }
  return rise
}

test('the tunnel glides through the ridge and groomed lines avoid uphill walls', () => {
  const passage = edges.get('bellecote/tunnel-342768-0')
  assert.ok(passage.drop > 1 && rise(passage) < .3)
  const climbs = [...edges.values()]
    .filter(e => e.sign && rise(e) > 4)
    .map(e => [e.id, rise(e).toFixed(1)])
  assert.deepEqual(climbs, [])
})

test('village crossings and the Roche de Mio interchange never require another lift', () => {
  for (const [source, target] of [
    ['colosses', 'becoin'], ['funiplagne', 'colorado'], ['colorado', 'becoin'],
    ['~glaciers-1', 'arpette'], ['glaciers-2', '~glaciers-1'], ['glaciers-2', 'chalet-de-bellecote'],
    ['champagny', 'verdons-sud'], ['montalbert', 'envers'], ['arpette', 'vanoise-express'],
    ['vanoise-peisey', 'montchavin'], ['montchavin', 'pierres-blanches'],
  ]) {
    const pick = label => queues.find(q =>
      catalog.lifts[q.id].start === label.replace('~', '') && (q.direction === 'downhill') === label.startsWith('~'))
    const path = itinerary(pick(source).to, pick(target).from)
    assert.ok(path.length && path.every(e => e.segments), source + ' → ' + target)
  }
})

test('every map destination retains the right sign when the rider starts moving', () => {
  for (const ride of ['skis', 'board']) {
    for (const item of [...course.travel.lifts, ...course.travel.pistes]) {
      const r = startRun('explore', course, ride)
      const { edge } = course.travel.destination(item.teleport)
      advance(r, { teleport: item.teleport })
      assert.equal(r.exit, edge.id)
      for (let i = 0; i < 12; i++) advance(r, {})
      assert.equal(course.piste(r)?.[1], edge.sign?.[1], item.id)
      assert.ok(Math.hypot(r.x - item.from.point[0], r.s - item.from.point[1]) < 1.5, item.id)
    }
  }
})

test('crossing ski lines share a real junction except at the Fun Slope spiral', () => {
  // Sort on east so only overlapping spans need orientation tests. Include
  // unsigned snow-front paths when they run between different sectors.
  const parts = []
  for (const edge of edges.values()) {
    for (let i = 1; i < edge.points.length; i++) {
      const a = edge.points[i - 1], b = edge.points[i]
      parts.push({ edge, a, b, low: Math.min(a[0], b[0]), high: Math.max(a[0], b[0]) })
    }
  }
  parts.sort((p, q) => p.low - q.low)
  const side = ({ a, b }, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  const cut = (p, q) => side(p, q.a) * side(p, q.b) < 0
  const crossings = []
  for (const [i, p] of parts.entries()) {
    for (let j = i + 1; j < parts.length && parts[j].low <= p.high; j++) {
      const q = parts[j]
      if ((!p.edge.piste || !q.edge.piste) && p.edge.sector === q.edge.sector) continue
      if (cut(p, q) && cut(q, p)) crossings.push([p.edge.id, q.edge.id])
    }
  }
  assert.deepEqual(crossings, [['bellecote/fun-slope-ca8514-3', 'bellecote/fun-slope-ca8514-3']])
})

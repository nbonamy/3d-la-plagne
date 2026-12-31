import test from 'node:test'
import assert from 'node:assert/strict'
import { graph, catalog } from '../tools/mountain.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { logFor } from '@nbonamy/3d-snow-sim/explore/ski-day.js'
import { grandTour } from './audit.js'
import { begin, drive } from './rider.js'
import { approach, checkHubs, hubs, short, through } from './routes.js'

const plans = grandTour()
for (const ride of ['skis', 'board']) {
  test(ride + ' · reach the loading area on every incoming line at two target speeds', () => {
    const book = passport()
    let lanes = 0
    for (const end of graph.queues) for (const edge of end.from.in) {
      const { begin: lift, edges } = approach(edge)
      const plan = { begin: lift, edges: [...edges, edge], end }
      lanes++
      for (const [cruise, boardAt] of [[12, 4], [20, 12]]) {
        let reached = false
        const r = begin(lift, ride)
        function observe(r, left) {
          if (left <= 40) {
            assert.ok(!r.air && !r.stumble, edge.id)
            if (graph.boarding(r.x, r.s, end.id) === end) reached = true
          }
        }
        drive(r, book, plan, { steps: 12, cruise, boardAt, stop: observe })
        assert.ok(reached, edge.id)
        assert.equal(r.exit, end.exit.id)
      }
    }
    assert.equal(lanes, 131)
  })

  test(ride + ' · take every marked lane narrower than 20 m at a controlled speed', t => {
    const narrow = [...graph.edges.values()].filter(edge => edge.sign && edge.width < 20)
    const book = passport()
    let margin = Infinity
    for (const edge of narrow) {
      const plan = through(edge.id)
      const r = begin(plan.begin, ride)
      let first = Infinity, last = -Infinity
      function observe(r) {
        if (r.line !== edge.id) return
        const p = graph.locate(r.x, r.s, r.line, r.heading)
        if (p.edge !== edge) return
        first = Math.min(first, p.s)
        last = Math.max(last, p.s)
        margin = Math.min(margin, edge.width / 2 - p.distance)
        assert.ok(!r.air && !r.stumble, edge.id)
        assert.ok(margin > 1.6, edge.id)
      }
      drive(r, book, plan, { steps: 12, boardAt: 4, cruise: 12, stop: observe })
      assert.ok(last - first > .95 * edge.length, edge.id)
    }
    t.diagnostic(ride + ' on ' + narrow.length + ' narrow lanes, minimum shoulder margin ' + margin.toFixed(2) + ' m')
  })

  test(ride + ' · finish the entire day list and return to Grande Rochette without restarting', () => {
    const home = plans[0].begin.exit.id
    const r = begin(plans[0].begin, ride)
    const book = passport()
    const day = logFor(r)
    const stops = new Set(), legs = []
    for (const [i, plan] of plans.entries()) {
      assert.equal(r.exit, plan.begin.exit.id)
      const { observe, visited } = hubs(plan)
      drive(r, book, plan, { steps: 12, boardAt: 14, collect: true, stop: observe })
      assert.equal(day.boardings, i + 1)
      assert.equal(day.lastLift, plan.end.id)
      stops.add(short(plan.end))
      legs.push({ hubs: visited })
    }
    assert.equal(r.exit, home)
    assert.equal(checkHubs(legs), 39)
    assert.deepEqual(stops, new Set(graph.queues.map(short)))
    assert.deepEqual(day.pistes, new Set(Object.keys(graph.pistes)))
    assert.deepEqual(day.lifts, new Set(graph.lifts.keys()))
    assert.deepEqual(book.data.pistes, new Set(Object.keys(catalog.pistes)))
    assert.deepEqual(book.data.lifts, day.lifts)
    for (const id of ['pistes', 'blacks', 'lifts', 'valleys', 'villages', 'crossing', 'cirque',
      'tour', 'vertical', 'constellation', 'air', 'hideouts']) assert.ok(book.earned(id), id)
  })
}

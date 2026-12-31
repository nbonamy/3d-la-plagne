import test from 'node:test'
import assert from 'node:assert/strict'
import { course, graph, catalog } from '../tools/mountain.js'
import { resort } from '@nbonamy/3d-snow-sim'
import { advance } from '@nbonamy/3d-snow-sim/run.js'
import { logFor } from '@nbonamy/3d-snow-sim/explore/ski-day.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { treasures } from '@nbonamy/3d-snow-sim/explore/adventure/trail.js'
import { begin, drive } from './rider.js'
import { bankLine, gateLine, leg, queue, through } from './routes.js'

const { all } = treasures(graph)
const stars = all.filter(t => !t.secret)

test('each main piste has its own star and every sector has a hideout', () => {
  assert.deepEqual(new Set(stars.map(t => t.edge.piste)), new Set(Object.keys(catalog.pistes)))
  assert.equal(stars.length, resort.counts.pistes)
  assert.deepEqual(all.filter(t => t.secret).map(t => t.id).sort(), Object.keys(catalog.sectors).sort())
  for (const t of all) {
    assert.ok(t.metre > 0 && t.metre < t.edge.length)
    assert.equal(graph.locate(t.x, t.s).edge.id, t.edge.id)
    assert.deepEqual(resort.hints[t.id], [t.edge.sign[1], Math.round(course.ground(t.x, t.s))])
    if (t.secret) assert.ok(Math.abs(t.offset) > t.edge.width / 2)
  }
  for (const bump of course.bumps) {
    assert.ok(all.every(t => Math.hypot(t.x - bump.e, t.s - bump.n) > 40), bump.edge.id)
    const p = bump.edge.at(resort.sideHits[bump.edge.piste].at)
    assert.equal(Math.round(course.ground(p.e, p.n)), resort.sideHits[bump.edge.piste].altitude)
  }
})

for (const ride of ['skis', 'board']) {
  test(ride + ' · recover all stars and secrets from real descents', () => {
    const book = passport()
    for (const t of all) {
      const field = t.secret ? 'secrets' : 'stars'
      if (book.data[field].has(t.id)) continue
      const plan = through(t.edge.id)
      drive(begin(plan.begin, ride), book, plan, { collect: true })
      assert.ok(book.data[field].has(t.id), t.id)
    }
    for (const id of ['hideouts', 'constellation', 'air', 'quarter', 'first']) assert.ok(book.earned(id), id)
    const saved = passport({ saved: book.save() })
    assert.deepEqual(saved.data.stars, book.data.stars)
    assert.deepEqual(saved.data.secrets, book.data.secrets)
  })

  test(ride + ' · carve every bank and touch down between the poles', () => {
    const book = passport()
    for (const [id, site] of Object.entries(resort.sideHits)) {
      const plan = through(site.edge)
      drive(begin(plan.begin, ride), book, plan, bankLine(site))
      assert.ok(book.data.bumps.has(id), id)
    }
    assert.ok(book.earned('bumps'))
  })

  test(ride + ' · clear every gate at Stade Jean-Luc Crétier', () => {
    const route = gateLine()
    assert.equal(route.flags.length, resort.stadium.gates.length + 1)
    const plan = through(route.edge.id), book = passport()
    drive(begin(plan.begin, ride), book, plan, route)
    assert.ok(book.earned(resort.stadium.id))
  })

  test(ride + ' · hike from Carella and return via the black Mio piste', () => {
    const { hike } = graph
    const beginAt = queue('carella'), r = begin(beginAt, ride), book = passport()
    book.track(r)
    assert.equal(hike.action(r).climb, true)
    assert.equal(hike.home.id, beginAt.id)
    assert.ok(course.footpath.ridge.length > 300)
    advance(r, { teleport: course.travel.hike })
    assert.equal(r.exit, hike.id)
    assert.equal(logFor(r).lastHike, 1)
    const plan = through(hike.route.returnEdge)
    const exit = plan.edges.indexOf(graph.edges.get(hike.route.returnEdge))
    drive(r, book, { begin: beginAt, edges: [hike, ...plan.edges.slice(exit)], end: plan.end })
    assert.ok(book.earned(hike.route.badge))
    assert.equal(logFor(r).boardings, 1)
  })

  test(ride + ' · lunch spur from Mira and ski away to Plagne Centre', () => {
    const { restaurant } = graph
    const first = restaurant.approaches[0]
    const plan = leg('funiplagne', 'funiplagne', [first, restaurant.exit.id])
    const r = begin(plan.begin, ride), book = passport()
    drive(r, book, plan, { stop: (r) => course.canDine(r) })
    assert.equal(r.leg, 0)
    advance(r, { dine: true })
    assert.ok(r.dining)
    advance(r, { dine: true })
    assert.equal(r.dining, false)
    assert.equal(r.line, restaurant.exit.id)
    drive(r, book, { ...plan, edges: plan.edges.slice(plan.edges.indexOf(restaurant.exit)) })
    assert.equal(r.leg, 1)
  })
}

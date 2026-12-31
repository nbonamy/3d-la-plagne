import { test } from 'node:test'
import assert from 'node:assert/strict'
import { graph, catalog } from '../tools/mountain.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { logFor } from '@nbonamy/3d-snow-sim/explore/ski-day.js'
import { advance } from '@nbonamy/3d-snow-sim/run.js'
import { begin, drive } from './rider.js'
import { approach, leg, queue, short, through, tour, traverseTour, crossing, hubs, checkHubs } from './routes.js'

for (const ride of ['skis', 'board']) {
  test(ride + ' · two unbroken days cross every intersector junction on the snow', () => {
    const legs = []
    for (const itinerary of [tour, traverseTour]) {
      const start = queue(itinerary[0])
      const r = begin(start, ride)
      const book = passport()
      for (let i = 1; i < itinerary.length; i++) {
        const plan = itinerary === tour ? leg(tour[i-1], tour[i]) : crossing(i)
        const { observe, visited } = hubs(plan)
        drive(r, book, plan, { steps: 12, stop: observe })
        legs.push({ hubs: visited })
        assert.equal(logFor(r).boardings, i)
      }
      assert.equal(r.exit, start.exit.id)
      assert.equal(book.data.tour, Object.keys(catalog.sectors).length)
    }
    assert.equal(checkHubs(legs), 39)
  })

  test(ride + ' · continuous valley-to-glacier circuit, Peisey crossing and home', () => {
    const r = begin(queue(tour[0]), ride)
    const book = passport()
    for (let i = 1; i < tour.length; i++) {
      const plan = leg(tour[i - 1], tour[i])
      const { high } = drive(r, book, plan)
      assert.ok(high < 8, tour[i] + ' off course by ' + high)
      assert.equal(r.leg, i)
      assert.equal(logFor(r).boardings, i)
    }
    assert.ok(r.travelled > 38000)
    assert.equal(r.exit, queue(tour[0]).exit.id)
    assert.equal(book.data.tour, Object.keys(catalog.sectors).length)
    for (const id of ['sprint', 'tour', 'crossing']) assert.ok(book.earned(id), id)
    // Keep skiing the Champagny circuit until the 10 km single-day stamp.
    while (!book.earned('vertical') && r.leg < 36) {
      for (const [a, b] of [['funiplagne', 'champagny'], ['champagny', 'verdons-sud'], ['verdons-sud', 'funiplagne']])
        drive(r, book, leg(a, b))
    }
    assert.ok(book.earned('vertical'))
  })

  test(ride + ' · ski to each loading pen, board and leave every station', () => {
    const book = passport()
    for (const end of graph.queues) {
      const plan = { ...approach(end), end }
      const r = begin(plan.begin, ride)
      drive(r, book, plan)
      const [x, s] = end.to.point
      assert.ok(Math.hypot(r.x - x, r.s - s) < 1, short(end))
      assert.equal(logFor(r).lastLift, end.id)
      assert.ok(book.data.lifts.has(end.id))
      // Follow each actual unload, including all 13 download exits.
      const out = through(end.exit.id)
      assert.equal(out.edges.find(e => e.id === end.exit.id).from.id, end.to.id)
      const { trace } = drive(r, book, { begin: end, edges: out.edges.slice(out.edges.indexOf(end.exit)), end: out.end })
      assert.ok(trace.has(end.exit.id), short(end))
      assert.equal(r.leg, 2)
      advance(r, {})
      assert.ok(Number.isFinite(r.y))
    }
    assert.deepEqual(book.data.lifts, new Set(Object.keys(catalog.lifts)))
    for (const id of ['lifts', 'valleys', 'villages', 'crossing']) assert.ok(book.earned(id), id)
  })

  test(ride + ' · ride every branch and unsigned link between real stations', () => {
    const book = passport()
    const seen = new Set()
    const sections = [...graph.edges.values()]
    // A long approach can cover many shorter fragments. Skip only branches
    // actually recorded by Snow Sim during an earlier descent.
    const plans = sections.map(e => [e, through(e.id)]).sort((a, b) => b[1].edges.length - a[1].edges.length)
    for (const [edge, plan] of plans) {
      if (seen.has(edge.id) && (!catalog.pistes[edge.piste] || book.data.pistes.has(edge.piste))) continue
      // Keep tucking through early loading prompts. Six-metre automatic
      // stops can hide short terminal links from the trail recorder.
      const { trace } = drive(begin(plan.begin, ride), book, plan, { steps: 12, boardAt: 3 })
      for (const id of trace) seen.add(id)
    }
    assert.deepEqual(sections.filter(e => !seen.has(e.id)).map(e => e.id), [])
    assert.deepEqual(book.data.pistes, new Set(Object.keys(catalog.pistes)))
    for (const id of ['pistes', 'blacks', 'cirque']) assert.ok(book.earned(id), id)
    const saved = passport({ saved: book.save() })
    assert.deepEqual(saved.data.pistes, book.data.pistes)
    assert.deepEqual(saved.data.blacks, book.data.blacks)
  })
}

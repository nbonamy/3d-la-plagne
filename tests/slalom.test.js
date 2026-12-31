import test from 'node:test'
import assert from 'node:assert/strict'
import { graph, course } from '../tools/mountain.js'
import { resort } from '@nbonamy/3d-snow-sim'
import { trainingLines } from '@nbonamy/3d-snow-sim/explore/stadium.js'
import { badges, passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { gateLine, gateTrace, leg, through } from './routes.js'
import { begin, drive } from './rider.js'
import { advance } from '@nbonamy/3d-snow-sim/run.js'

const stadiums = [...graph.edges.values()].filter(e => e.training && !e.from.in.some(n => n.piste === e.piste))
const belle = 'bellecote/stade-de-belle-plagne-belleslalom-0'

test('all ten stadiums require actual direction changes and have one unobstructed finish', () => {
  assert.equal(stadiums.length, 10)
  for (const edge of stadiums) {
    const parts = through(edge.id).edges.filter(e => e.piste === edge.piste)
    const flags = trainingLines(graph, course.ground, parts)
    for (const part of parts) {
      const expected = resort.gateChallenges.find(s => s.edge === part.id)?.gates ?? resort.stadium.practice[part.id]
      const shown = flags.filter(g => g.edge === part && g.kind === 'gate')
      assert.deepEqual(shown.map(g => [g.s, g.posts[0].offset]), expected, part.id)
    }
    const gates = flags.filter(g => g.kind === 'gate')
    assert.ok(gates.length >= 4, edge.piste)
    assert.equal(flags.length, gates.length + 1, edge.piste)
    assert.equal(flags.at(-1).kind, 'finish', edge.piste)
    let side = 0
    for (const gate of flags) {
      const [a, b] = gate.posts
      const where = gate.edge.id + ' at ' + gate.s
      for (const p of gate.posts) {
        assert.ok(Math.abs(p.offset) <= gate.edge.width / 2 - 2, where)
        assert.equal(graph.locate(p.e, p.n).edge.id, gate.edge.id, where)
      }
      if (gate.kind === 'finish') {
        assert.deepEqual([a.offset, b.offset], [-7, 7], where)
        continue
      }
      assert.equal(gate.poles, resort.stadium.poles.includes(edge.piste), where)
      assert.ok(a.offset * b.offset > 0, 'Centreline shortcut on ' + where)
      assert.notEqual(Math.sign(a.offset), side, where)
      side = Math.sign(a.offset)
      assert.equal(gate.right, side > 0)
      assert.ok(Math.abs(Math.abs(b.offset - a.offset) - 7) < 1e-6, where)
    }
  }
})

test('the Belle Plagne Passport challenge is independent of Crétier', () => {
  const challenge = resort.stadiums?.find(s => s.edge === belle)
  assert.ok(challenge)
  const badge = badges.find(b => b.id === challenge.id)
  assert.equal(badge.name, 'Stade de Belle Plagne')
  assert.equal(badge.goal, challenge.gates.length)
  assert.equal(badges.length, 39)
  const old = passport({ saved: JSON.stringify({ cretier: 15 }) })
  assert.ok(old.earned('cretier'))
  assert.ok(!old.earned(challenge.id))
  assert.equal(old.data[challenge.id], 0)
  const { flags } = gateLine(belle)
  assert.equal(flags.at(-1).s, challenge.finish)
  assert.equal(flags.at(-1).kind, 'finish')
})

for (const ride of ['skis', 'board']) {
  test(ride + ' · weave through every stadium from its lift and miss the gates on the centreline', () => {
    for (const edge of stadiums) {
      const plan = through(edge.id), route = gateLine(edge.id)
      for (const steps of [12, 18]) {
        const trace = gateTrace(route.flags)
        const book = passport()
        drive(begin(plan.begin, ride), book, plan, { ...route, steps, stop: trace.observe })
        assert.equal(trace.margins.length, route.flags.length, edge.id)
        assert.ok(Math.min(...trace.margins) > .65, edge.id + ' ' + trace.margins)
        const challenge = resort.gateChallenges.find(s => s.edge === edge.id)
        if (challenge) assert.ok(book.earned(challenge.id), edge.id)
      }
      const centre = gateTrace(route.flags)
      drive(begin(plan.begin, ride), passport(), plan, { steps: 12, stop: centre.observe })
      assert.equal(centre.margins.length, route.flags.length, edge.id)
      assert.ok(centre.margins.slice(0, -1).every(d => d < 0), edge.id)
    }
  })

  test(ride + ' · retry each slalom from the same lift without teleporting', () => {
    for (const { id, edge, gates } of resort.gateChallenges) {
      const start = id === 'cretier' ? 'becoin' : 'blanchets'
      const lap = leg(start, start, [edge])
      const rider = begin(lap.begin, ride), book = passport()
      for (let attempt = 1; attempt <= 2; attempt++) {
        const line = gateLine(edge)
        if (attempt === 1) line.slalom.get(line.edge)[6][1] = 0
        drive(rider, book, lap, { ...line, steps: 12 })
        assert.equal(rider.exit, lap.begin.exit.id)
        assert.equal(rider.leg, attempt)
        assert.equal(book.data[id], attempt === 1 ? gates.length - 1 : gates.length)
        assert.equal(book.earned(id), attempt === 2)
      }
    }
  })

  test(ride + ' · Belle Plagne counts one clean run, with no credit for skipping the finish', () => {
    const plan = through(belle)
    const events = []
    const book = passport({ notify: event => events.push(event) })
    const rider = begin(plan.begin, ride)
    const { edge } = gateLine(belle)
    const teleport = course.travel.pistes.find(p => p.id === edge.piste).teleport
    const slope = { ...plan, edges: plan.edges.slice(plan.edges.indexOf(edge)) }
    function attempt(miss) {
      advance(rider, { teleport })
      const route = gateLine(belle)
      const targets = route.slalom.get(edge)
      if (miss === 'finish') targets.at(-2)[1] = -11
      else if (miss) targets[miss][1] = 0
      const trace = gateTrace(route.flags)
      drive(rider, book, slope, { ...route, steps: 12, stop: trace.observe })
      assert.equal(trace.margins.length, 23)
      assert.equal(trace.margins.filter(d => d <= 0).length, miss ? 1 : 0)
      if (miss) assert.ok(trace.margins[miss === 'finish' ? 22 : miss - 1] < 0)
    }
    for (const missed of [6, 12, 'finish']) {
      attempt(missed)
      assert.equal(book.data['belle-slalom'], 21)
      assert.ok(!book.earned('belle-slalom'))
    }
    attempt()
    attempt(6)
    assert.equal(events.filter(e => e.type === 'badge' && e.id === 'belle-slalom').length, 1)
    const restored = passport({ saved: book.save() })
    assert.equal(restored.data['belle-slalom'], 22)
    assert.ok(restored.earned('belle-slalom'))
    assert.ok(!restored.earned('cretier'))
  })
}

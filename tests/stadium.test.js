import test from 'node:test'
import assert from 'node:assert/strict'
import { start, advance, gatePenalty } from '@nbonamy/3d-snow-sim/run.js'
import { classic, racer, data } from './classic.js'
import { terrain, graph } from '../tools/mountain.js'

test('Crétier follows the same slope all the way through the runout', () => {
  const c = classic('race')
  const edge = graph.edges.get('aime/stade-jean-luc-cretier-3d0dfa-0')
  assert.equal(c.id, 'cretier')
  assert.equal(c.finish, 956)
  assert.equal(data.runout, 116)
  assert.equal(c.gates.length, 17)
  assert.equal(c.hazards.length, 0)
  assert.equal(c.lifts.length, 11)
  assert.equal(Math.round(c.height(0, 0)), 2334)
  assert.equal(Math.round(c.height(0, c.finish)), 1995)
  for (let s = 0; s <= c.finish + data.runout; s += 2) {
    const { e, n } = c.world(0, s)
    assert.equal(c.height(0, s), terrain.sample(e, n))
    if (s > edge.length) continue
    const at = edge.at(s)
    assert.ok(Math.hypot(e - at.e, n - at.n) < 6, 'Line diverges at ' + s)
  }
  for (const mode of ['race', 'freeride', 'freestyle']) {
    const track = classic(mode)
    assert.equal(track.gates.length, mode === 'race' ? 17 : 0)
    assert.equal(track.jumps.filter(j => j.rise).length, mode === 'freestyle' ? 5 : 0)
  }
})

test('following the centre of the Crétier race misses all 17 gates', () => {
  const c = classic('race')
  const followCentre = racer({ ...c, gates: [] })
  for (const ride of ['skis', 'board']) {
    const r = start('race', c, ride)
    while (!r.finished && r.time < 75) advance(r, followCentre(r))
    assert.equal(r.s, c.finish)
    assert.equal(r.hits, 0)
    assert.equal(gatePenalty(r), 34)
  }
})

for (const ride of ['skis', 'board']) for (const mode of ['race', 'freestyle', 'freeride']) {
  test(ride + ' · finish Crétier ' + mode + ' with keyboard inputs', () => {
    const c = classic(mode)
    const go = racer(c)
    for (const frame of [8, 10, 12]) {
      const r = start(mode, c, ride)
      while (!r.finished && r.time < 75) {
        const input = go(r)
        for (let i = 0; i < frame; i++) {
          advance(r, { ...input, spin: input.turn, flip: input.brake ? -1 : 0 })
          assert.ok(!r.stumble && !r.blocked)
          assert.ok(Math.abs(r.x) < c.width(r.s))
        }
      }
      assert.equal(r.s, c.finish)
      assert.equal(r.hits, c.gates.length)
      if (mode === 'freestyle') {
        assert.equal(r.landings, 5)
        assert.ok(r.points > 1500)
      }
    }
  })
}

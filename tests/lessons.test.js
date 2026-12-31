import test from 'node:test'
import assert from 'node:assert/strict'
import { graph } from '../tools/mountain.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { resort } from '@nbonamy/3d-snow-sim'
import { begin, drive } from './rider.js'
import { gentle, queue, lessons } from './routes.js'

for (const ride of ['skis', 'board']) {
  test(ride + ' · reach all eleven village nursery lifts on green or blue routes', () => {
    const book = passport()
    for (const stations of lessons) {
      const r = begin(queue(stations[0]), ride)
      for (let i = 1; i < stations.length; i++) {
        const leg = gentle(stations[i-1], stations[i])
        const { trace } = drive(r, book, leg)
        for (const id of trace) {
          const sign = graph.edges.get(id).sign
          assert.ok(!sign || ['green', 'blue'].includes(sign[2]), id)
        }
        assert.equal(r.leg, i)
      }
    }
    const { items } = resort.badges.villages
    assert.equal(items.length, 11)
    assert.equal(new Set(items.map(item => item.detail)).size, 11)
    for (const item of items) assert.ok(book.data.lifts.has(item.id), item.name)
    assert.ok(book.earned('villages'))
  })
}

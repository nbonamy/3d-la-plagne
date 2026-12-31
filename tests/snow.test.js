import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { course, graph } from '../tools/mountain.js'
import { cast } from '@nbonamy/3d-snow-sim/explore/crowd.js'
import { passport, guests } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { photoSubjects } from '@nbonamy/3d-snow-sim/explore/adventure/lens.js'
import { encounters } from '@nbonamy/3d-snow-sim/explore/encounters.js'
import { encounters as scenes } from '../src/visitors.js'
import { begin, drive } from './rider.js'
import { through, tour, queue, leg, powder, powderLine } from './routes.js'

test('the moving cast reaches all seven encounters and all four special riders can be met', () => {
  const crowd = cast(course, 21), actors = encounters(graph, scenes)
  const r = begin(queue(tour[0]), 'skis'), book = passport()
  const camera = new PerspectiveCamera(54, 1.6, .6, 1000)
  const seen = new Set()
  function observe(r) {
    const actor = actors(r)
    if (actor?.encounter.t > 1.3) seen.add(actor.line)
    if (Math.round(r.time * 12) % 2 !== 0) return
    for (const guest of crowd(r, null, false, false, r.time)) {
      if (!guest.guest || guest.distance > 25) continue
      book.meet(guest.guest)
      if (book.earned('snap')) continue
      camera.position.set(r.x, r.y + 2.5, -r.s)
      camera.lookAt(guest.x, guest.y + 1, -guest.s)
      camera.updateMatrixWorld()
      const shot = photoSubjects(r, camera, { guest })
      if (shot.guest) book.shoot(book.sector(r), false, shot.guest)
    }
  }
  // Guests rotate over time. Stay on the same outing for a second lap
  // if any costume has yet to come past within the meeting radius.
  for (let lap = 0; lap < 2; lap++) {
    for (let i = 1; i < tour.length; i++) drive(r, book, leg(tour[i-1], tour[i]), { stop: observe })
    if (book.earned('friends')) break
  }
  assert.deepEqual(seen, new Set(scenes.map(s => s.edge)))
  assert.deepEqual(book.data.guests, new Set(guests.map(g => g.id)))
  assert.ok(book.earned('friends') && book.earned('snap'))
})

test('five kilometres in powder on each ride earn Double threat across sessions', () => {
  const book = passport()
  for (const ride of ['skis', 'board']) {
    const outings = passport()
    for (const id of powder) {
      const plan = through(id)
      drive(begin(plan.begin, ride), outings, plan, powderLine(id))
    }
    assert.ok(outings.earned('powder'))
    assert.ok(outings.data.rides.has(ride))
    book.merge(outings.save())
  }
  assert.ok(book.earned('rides'))
})

for (const ride of ['skis', 'board']) {
  test(ride + ' · take off and land on Riders Nation, both boardercrosses and Buffalo Park', () => {
    for (const id of ['montchavin/riders-nation-riders-0', 'montchavin/boarder-cross-riders-nation-9ea42a-2',
      'champagny/boarder-cross-champagny-6a6d33-0', 'centre/buffalo-park-buffalo-0']) {
      const plan = through(id)
      let flights = 0, airborne = false, high = 0
      function measure(r) {
        if (r.line !== id) return
        assert.ok(!r.stumble, id)
        if (!airborne && r.air) flights++
        airborne = !!r.air
        high = Math.max(high, r.y - course.height(r.x, r.s))
      }
      drive(begin(plan.begin, ride), passport(), plan, { stop: measure })
      const park = id.includes('/riders-nation-')
      assert.ok(flights >= (park ? 3 : 1), id)
      assert.ok(high > (park ? 1.6 : .3), id)
      assert.ok(!airborne)
    }
  })
}

import assert from 'node:assert/strict'
import { graph, course } from '../tools/mountain.js'
import { advance, start } from '@nbonamy/3d-snow-sim/run.js'
import { pilot, short } from './routes.js'

export function begin(lift, ride) {
  const r = start('explore', course, ride)
  course.place(r, lift.exit)
  return r
}

export function board(r, book, end) {
  const { leg, travelled } = r
  assert.ok(graph.boarding(r.x, r.s, end.id) === end, end.from.id)
  advance(r, { lift: end.number })
  book.track(r)
  assert.equal(r.leg, leg + 1)
  assert.equal(r.travelled, travelled)
  assert.equal(r.exit, end.exit.id)
}

export function drive(r, book, plan, options = {}) {
  const control = pilot(plan, options)
  const trace = new Set()
  const start = r.time
  const name = short(plan.begin) + ' → ' + short(plan.end)
  let last = 0, moved = start, high = 0
  book.track(r)
  for (;;) {
    const { left, index, input, edge, error } = control(r)
    if (r.line) trace.add(r.line)
    if (options.stop?.(r, left)) return { high, trace, seconds: r.time - start }
    if (left < (options.boardAt ?? 12) && !r.air && graph.boarding(r.x, r.s, plan.end.id) === plan.end) {
      board(r, book, plan.end)
      return { high, trace, seconds: r.time - start }
    }
    if (index > last) {
      moved = r.time
      last = index
    }
    high = Math.max(high, error)
    if (r.time - moved > 10 || error > 23 || r.time - start > 1200) {
      throw Error([name, r.ride, edge?.id, 'on', r.line, 'left', left, 'error', error.toFixed(1), 'at',
        Math.round(r.x), Math.round(r.s), 'speed', r.speed.toFixed(1)].join(' '))
    }
    for (let i = 0; i < (options.steps ?? 10); i++) {
      advance(r, input)
      options.sample?.(r)
    }
    book.track(r)
  }
}

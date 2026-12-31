import assert from 'node:assert/strict'
import { session, shot, snapshot, record } from './session.js'
import { keyboard, traverse, round } from './ski.js'
import { short, through } from '../routes.js'

// The Crozats gate is only 11 m off Carroley. Approach at cruising speed,
// release tuck early and let the normal lift slowdown handle the corner.
// A tap of Up at the final turn would explicitly ask for a jump.
export async function queue({ ride = 'skis' } = {}) {
  const name = 'chromium-basic-' + ride + '-queue'
  const id = 'montchavin/link-croix-0'
  const plan = through(id)
  const [x, n] = plan.end.from.point
  const ctx = await session({ width: 900, height: 552 })
  const { page, info } = ctx
  const samples = []
  const keys = keyboard(page)
  async function steer(input) {
    if (!input) return keys()
    const r = await snapshot(page)
    const metres = Math.hypot(r.x - x, r.s - n)
    if (metres > 55) return keys(input)
    assert.equal(r.air, 0)
    assert.equal(r.stumble, 0)
    samples.push({ metres: round(metres), kmh: round(r.speed * 3.6), line: r.line })
    await keys({ ...input, tuck: false })
  }
  try {
    await ctx.landing({ start: short(plan.begin), basic: true })
    const start = await ctx.play(ride)
    assert.equal(start.exit, plan.begin.exit.id)
    const row = await traverse(page, plan, name, { steer, boardAt: 8, queue: true })
    assert.ok(row.trace.includes(id))
    assert.ok(samples.some(s => s.line === id))
    assert.ok(samples.at(-1).kmh < samples[0].kmh)
    assert.equal(row.boarded, 1)
    ctx.check()
    record(name, { info, row, samples, passed: true })
    console.log(name, row.prompt, samples[0].kmh, 'to', samples.at(-1).kmh, 'km/h')
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors, samples.at(-1))
    throw error
  } finally { await ctx.close() }
}

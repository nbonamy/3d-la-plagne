import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { choose, traverse, pan } from './ski.js'
import { through, powder as trails, powderLine } from '../routes.js'
import { saveOuting } from './backup.js'

// Press F as soon as the game awards a new rider badge. The guest has
// just passed through the chase camera, usually in front and downhill.
async function paparazzi(page, name, visitor) {
  await page.keyboard.press('f')
  await step(page)
  await page.click('#scenery')
  await step(page)
  for (const [i, pitch] of [-.21, .29].entries()) {
    await pan(page, 0, pitch)
    await page.keyboard.press('Space')
    await step(page)
    await page.locator('#photo-result:not([hidden])').waitFor()
    assert.match(await page.textContent('#photo-result'), /Saved to passport/)
    await step(page, 300)
    const success = (await book(page)).stamps.includes('snap')
    if (success) await shot(page, name + '-visitor-' + visitor)
    if (success || i === 1) {
      await page.keyboard.press('f')
      await step(page, 17)
      return { visitor, success, count: i + 1 }
    }
  }
}

export async function powder({ engine = 'chromium', basic = true, ride = 'skis' } = {}) {
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'powder'].join('-')
  const ctx = await session({ engine, width: 1080, height: 610, followGuests: true })
  const { page, info } = ctx
  const report = { info, runs: [], portraits: [] }
  const visitors = new Set()
  async function visit(r, steer) {
    if (report.portraits.some(p => p.success)) return
    const visitor = r.guests.find(g => !visitors.has(g))
    if (visitor) {
      visitors.add(visitor)
      await steer()
      const photo = await paparazzi(page, name, visitor)
      report.portraits.push(photo)
      console.log(name, photo)
    }
  }
  try {
    await ctx.landing({ basic })
    await ctx.play(ride)
    for (const id of trails) {
      const plan = through(id)
      await choose(page, 'lift', plan.begin.id, true)
      const r = await step(page, 17)
      assert.equal(r.exit, plan.begin.exit.id, id)
      const line = powderLine(id)
      const at = plan.edges.slice(0, plan.edges.indexOf(line.edge)).reduce((d, e) => d + e.length, 340)
      const row = await traverse(page, plan, name + '-' + id.replace('/', '-'), { ...line, frames: [[at, 'snow']], visit })
      await step(page, 300)
      report.saved = await book(page)
      report.runs.push({ id, ...row, powder: report.saved.powder })
      console.log(name, id, row.metres, Math.round(report.saved.powder), 'm in powder')
      record(name, report)
      ctx.check()
    }
    assert.equal(report.saved.powder, 5000)
    assert.ok(report.saved.rides.includes(ride))
    const count = report.portraits.reduce((a, p) => a + p.count, 0)
    report.file = await saveOuting(page, name, count)
    ctx.check()
    report.passed = true
    record(name, report)
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

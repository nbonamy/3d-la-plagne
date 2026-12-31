import assert from 'node:assert/strict'
import { session, shot, snapshot, book, record } from './session.js'
import { leg, pilot } from '../routes.js'
import { keyboard, prompt, round } from './ski.js'

// A short unpaused run with the normal animation clock, including leaving
// and reopening the tab's own Passport. No input replay or simulation steps.
export async function lesson({ engine, ride }) {
  const name = [engine, 'hdr', ride, 'lesson'].join('-')
  const ctx = await session({ engine, width: 1136, height: 710, clock: false })
  const { page, info } = ctx
  const plan = leg('indiens', 'indiens')
  const control = pilot(plan, { cruise: 13 })
  const steer = keyboard(page)
  try {
    await ctx.landing({ start: 'indiens' })
    let r = await ctx.play(ride)
    assert.equal(r.exit, plan.begin.exit.id)
    assert.equal(info.state.mode, 'hdr')
    const start = r.time
    const signs = new Set()
    let inputs = 0
    while (r.time - start < 40) {
      if (r.sign) signs.add(r.sign)
      const { input, left, error } = control(r)
      assert.ok(error < 15, JSON.stringify(r))
      if (left < 14 && r.prompt === prompt(plan.end) && !r.air) break
      await steer(input)
      await page.waitForFunction(t => window.downhill().time >= t, r.time + .04)
      r = await snapshot(page)
      inputs++
    }
    await steer()
    assert.ok(signs.has('Indiens') && r.travelled > 100)
    assert.equal(r.prompt, prompt(plan.end))
    await page.keyboard.press('e')
    await page.waitForFunction(() => window.downhill().boardings === 1)
    await page.keyboard.press('Escape')
    await page.waitForSelector('body[data-state="paused"]')
    const top = await snapshot(page)
    assert.equal(top.exit, plan.end.exit.id)
    assert.equal(top.leg, 1)
    assert.ok(Math.abs(top.ground - top.y) < .05)
    await shot(page, name + '-day')
    await page.click('#go')
    await page.waitForFunction(t => window.downhill().travelled > t + 2, top.travelled)
    await page.keyboard.press('b')
    await page.locator('#passport[open]').waitFor()
    const saved = await book(page)
    assert.deepEqual(saved.lifts, [plan.end.id])
    assert.deepEqual(saved.pistes, ['centre/indiens'])
    await page.click('#close-passport')
    await page.goto(page.url())
    await page.locator('#slopes[open]').waitFor()
    if (await page.isVisible('#welcome-map')) await page.click('#welcome-map')
    await page.click('#open-passport')
    await page.locator('#passport[open]').waitFor()
    assert.deepEqual((await book(page)).lifts, saved.lifts)
    await shot(page, name + '-saved')
    ctx.check()
    record(name, { info, inputs, metres: round(r.travelled), seconds: round(r.time - start),
      boarding: r.prompt, exit: top.exit, saved, passed: true })
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

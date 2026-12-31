import assert from 'node:assert/strict'
import { session, shot, step, record } from './session.js'
import { keyboard } from './ski.js'
import { classic, racer } from '../classic.js'

// Read the same 10 Hz samples that will be saved for ghost playback. The
// guest ride has no Passport log. No simulation objects are written to.
function watchReplay() {
  const put = Array.prototype.push
  Array.prototype.push = function (...values) {
    const n = put.apply(this, values)
    const p = values[0]
    if (n === 2 && Array.isArray(p) && p.length === 16 && p[0] === 100 &&
        this[0]?.length === 16 && this[0].every(v => v === 0)) {
      Array.prototype.push = put
      const frames = this
      window.downhill = () => {
        const [ms, s, x, height, heading, , turn] = frames.at(-1)
        const [t, d, w] = frames.at(-2)
        const speed = 1000 * Math.hypot(s - d, x - w) / (ms - t)
        let takeoff = frames.length - 1
        while (frames[takeoff][3] > 0) takeoff--
        const air = (ms - frames[takeoff][0]) / 1000
        return { ms, s, x, height, heading, turn, speed, air, frames: frames.length }
      }
    }
    return n
  }
}

export async function competition({ engine = 'chromium', basic = true, ride = 'skis',
  modes = ['race', 'freestyle', 'freeride'] } = {}) {
  for (const mode of modes) {
    const ctx = await session({ engine })
    const { info, page } = ctx
    const name = [engine, basic ? 'basic' : 'hdr', ride, mode].join('-')
    const steer = keyboard(page), c = classic(mode), go = racer(c)
    let r
    try {
      await page.addInitScript(watchReplay)
      await ctx.landing({ basic })
      r = await ctx.play(ride, mode)
      assert.ok(r.s < 20)
      let view = false, finish = false, high = 0, speed = 0
      while (r.s < c.finish && r.ms < 90000) {
        await steer(go(r))
        r = await step(page, 100)
        speed = Math.max(speed, r.speed)
        high = Math.max(high, r.height)
        if (!view && (c.park ? r.air > .5 : r.s > 42)) {
          await shot(page, name + '-course')
          view = true
        }
        if (!finish && r.s > c.finish - 60) {
          await shot(page, name + '-arch')
          finish = true
        }
      }
      await steer()
      assert.equal(r.s, c.finish)
      await page.waitForSelector('body[data-state=finished] #arcade[open].celebrating')
      const result = await page.textContent('#result')
      const event = await page.textContent('#event')
      assert.match(event, /Jean-Luc Crétier/)
      assert.match(result, { race: /17\/17 gates · \+0s/, freestyle: /5 landed/, freeride: /km\/h/ }[mode])
      await step(page, 400)
      await shot(page, name + '-award')
      await page.fill('#initials', 'SAP')
      await page.click('#post-run button')
      await page.waitForSelector('#scores button')
      assert.match(await page.textContent('#save-status'), /#1 on this browser/)
      await page.click('#scores button')
      await page.waitForSelector('#scores button[aria-pressed=true]')
      assert.match(await page.textContent('#board-status'), /Ghost ready/)
      const key = 'la-plagne.best.cretier-' + mode + '-' + ride
      const best = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
      assert.equal(best.name, 'SAP')
      if (c.park) assert.ok(best.value > 1500)
      else assert.equal(best.value, r.ms)
      ctx.check()
      record(name, { info, event, result, best, frames: r.frames, high, speed, ghost: true, passed: true })
      console.log(name, result, best, r.frames, 'replay frames')
    } catch (error) {
      console.log(name, r, info.errors)
      await shot(page, name + '-error').catch(() => {})
      throw error
    } finally { await ctx.close() }
  }
}

import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { choose, traverse } from './ski.js'
import { queue, gentle, lessons } from '../routes.js'
import { resort } from '@nbonamy/3d-snow-sim'

// Each circuit starts on a lift. Between its stops the only way up is E.
export async function nursery({ engine = 'webkit', basic = true, ride = 'skis', first = 0 } = {}) {
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'learn'].join('-')
  const ctx = await session({ engine, width: 1032, height: 640 })
  const { page, info } = ctx
  const report = { info, runs: [] }
  const done = new Set()
  try {
    await ctx.landing({ start: lessons[first][0], basic })
    await ctx.play(ride)
    for (const [j, stops] of lessons.entries()) {
      if (j < first) continue
      const start = queue(stops[0])
      if (j > first) await choose(page, 'lift', start.id, true)
      assert.equal((await step(page, 34)).exit, start.exit.id)
      const route = []
      for (let i = 1; i < stops.length; i++) {
        const plan = gentle(stops[i-1], stops[i])
        const key = name + '-' + j + '-' + i + '-' + stops[i].replace('~', 'down-')
        const practice = plan.edges.length > 0 && plan.begin.id === plan.end.id && plan.end.direction !== 'downhill'
        const row = await traverse(page, plan, key, {
          evidence: practice, frames: practice ? [[Math.round(plan.edges[0].length / 2), 'lane']] : undefined,
          beginner: true,
        })
        route.push(row)
        done.add(plan.end.id)
        console.log(key, row.from, '→', row.to, row.metres)
      }
      report.runs.push(route)
      record(name, report)
    }
    await step(page, 350)
    const saved = await book(page)
    for (const id of done) assert.ok(saved.lifts.includes(id), id)
    if (!first) {
      for (const { id } of resort.badges.villages.items) assert.ok(done.has(id), id)
      await page.keyboard.press('b')
      await step(page)
      const card = page.locator('[data-badge="villages"]')
      await card.scrollIntoViewIfNeeded()
      assert.equal(await card.getAttribute('class'), 'earned')
      await shot(page, name + '-stamp')
    }
    ctx.check()
    Object.assign(report, { saved, passed: true })
    record(name, report)
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

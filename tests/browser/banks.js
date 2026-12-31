import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { choose, traverse } from './ski.js'
import { through, bankLine } from '../routes.js'
import { resort } from '@nbonamy/3d-snow-sim'
import { saveOuting } from './backup.js'

export async function banks({ engine = 'chromium', basic = true, ride = 'skis' } = {}) {
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'banks'].join('-')
  const ctx = await session({ engine, width: 920, height: 562 })
  const { page, info } = ctx
  const report = { info, runs: [] }
  let key
  try {
    await ctx.landing({ basic })
    await ctx.play(ride)
    const photographed = new Set()
    for (const [id, site] of Object.entries(resort.sideHits)) {
      const plan = through(site.edge)
      await choose(page, 'lift', plan.begin.id, true)
      const r = await step(page, 17)
      assert.equal(r.exit, plan.begin.exit.id, id)
      key = name + '-' + id.replace('/', '-')
      const track = bankLine(site)
      if (!photographed.has(track.edge.sector)) {
        const at = plan.edges.slice(0, plan.edges.indexOf(track.edge)).reduce((d, e) => d + e.length, site.at)
        track.frames = [[at - 25, 'approach'], [at + 4, 'air']]
        photographed.add(track.edge.sector)
      }
      const row = await traverse(page, plan, key, track)
      assert.equal(row.boarded, report.runs.length + 1)
      await step(page, 300)
      const saved = await book(page)
      assert.ok(saved.bumps.includes(id), id)
      report.runs.push({ id, ...row })
      report.saved = saved
      console.log(key, row.metres, row.flights, 'OK')
      ctx.check()
      record(name, report)
    }
    assert.equal(report.saved.bumps.length, Object.keys(resort.sideHits).length)
    await page.keyboard.press('b')
    await step(page)
    const card = page.locator('[data-badge="bumps"]')
    await card.scrollIntoViewIfNeeded()
    assert.equal(await card.getAttribute('class'), 'earned')
    await shot(page, name + '-stamp')
    report.file = await saveOuting(page, name)
    ctx.check()
    report.passed = true
    record(name, report)
  } catch (error) {
    await shot(page, key + '-error').catch(() => {})
    console.error(name, key, info.errors)
    throw error
  } finally { await ctx.close() }
}

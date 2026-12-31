import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { saveOuting } from './backup.js'
import { traverse, round } from './ski.js'
import { grandTour } from '../audit.js'
import { checkHubs, short } from '../routes.js'
import { catalog, graph } from '../../tools/mountain.js'

// The map's "Unvisited" list belongs to this one ski day, independent of
// the Passport. Clear both lists without a restart, import or map jump.
export async function day({ ride = 'skis' } = {}) {
  const name = 'chromium-basic-' + ride + '-day'
  const plans = grandTour()
  const ctx = await session({ width: 900, height: 552 })
  const { page, info } = ctx
  const report = { info, descents: [] }
  try {
    await ctx.landing({ basic: true })
    assert.equal(await book(page), null)
    const start = await ctx.play(ride)
    assert.equal(start.exit, plans[0].begin.exit.id)
    for (const [i, plan] of plans.entries()) {
      const row = await traverse(page, plan, name + '-' + i, { collect: true })
      report.descents.push(row)
      assert.equal(row.boarded, i + 1)
      ctx.check()
      record(name, report)
      console.log(name, row.boarded, row.from, '→', row.to, row.metres)
    }
    const last = await step(page, 400)
    assert.equal(last.leg, plans.length)
    assert.equal(last.boardings, last.leg)
    assert.equal(last.exit, start.exit)
    assert.ok(last.travelled >= 240000)
    assert.equal(checkHubs(report.descents), 39)
    assert.deepEqual(new Set(report.descents.map(r => r.to)), new Set(graph.queues.map(short)))
    const saved = await book(page)
    for (const key of ['pistes', 'lifts']) assert.deepEqual(new Set(saved[key]), new Set(Object.keys(catalog[key])))
    assert.deepEqual(new Set(saved.secrets), new Set(Object.keys(catalog.sectors)))
    assert.equal(saved.stars.length, 139)
    assert.equal(saved.tour, 7)
    Object.assign(report, { saved, metres: round(last.travelled), vertical: round(last.vertical), seconds: round(last.time) })
    await page.keyboard.press('l')
    await step(page)
    await page.check('#unvisited')
    for (const kind of ['lifts', 'pistes']) {
      await page.click('#show-' + kind)
      await step(page)
      const count = kind === 'lifts' ? graph.lifts.size : Object.keys(graph.pistes).length
      assert.equal(await page.textContent('#show-' + kind + ' small'), count + '/' + count)
      report[kind] = await page.textContent('#lift-list')
      assert.equal(report[kind], kind === 'lifts' ? 'Every lift taken!' : 'Every piste skied!')
      await shot(page, name + '-' + kind)
    }
    report.file = await saveOuting(page, name)
    ctx.check()
    report.passed = true
    record(name, report)
    console.log(name, report.metres, report.vertical, report.lifts, report.pistes)
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors, report.descents.length)
    throw error
  } finally { await ctx.close() }
}

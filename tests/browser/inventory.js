import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { course, graph } from '../../tools/mountain.js'
import { resort } from '@nbonamy/3d-snow-sim'

function expected(item) {
  const edge = course.travel.destination(item.teleport).edge
  return { id: item.id, name: item.name, line: edge.id, label: edge.sign?.[1] ?? '' }
}

export async function inventory({ engine = 'chromium', basic = true, ride = 'skis' } = {}) {
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'inventory'].join('-')
  const ctx = await session({ engine })
  const { page, press, info } = ctx
  const report = { info, starts: [], lifts: [], pistes: [] }
  try {
    await ctx.landing({ basic })
    await press('#summit-search label')
    for (const { id, name } of Object.values(resort.starts)) {
      await page.fill('#start-search', name)
      const result = page.locator('#start-results [data-start="' + id + '"]')
      assert.equal(await result.count(), 1, name)
      report.starts.push(id)
    }
    const starts = Object.values(graph.catalog.lifts).map(l => l.start)
    assert.deepEqual(new Set(report.starts), new Set(starts))
    assert.equal(starts.length, resort.counts.lifts)
    await page.fill('#start-search', 'Telemetro')
    await press('[data-start="telemetro"]')
    await shot(page, name + '-search')
    await ctx.play(ride)
    assert.equal(info.state.slope, 'telemetro')
    for (const kind of ['lift', 'piste']) {
      const field = kind + 's'
      const items = course.travel[field]
      for (const [i, item] of items.entries()) {
        const row = expected(item)
        await page.keyboard.press('l')
        await step(page, 34)
        await press('#map-teleport')
        await press('#show-' + field)
        if (!i) {
          const keys = await page.locator('#lift-list button').evaluateAll((buttons, kind) => buttons.map(e => e.dataset[kind]), kind)
          assert.deepEqual(keys.sort(), items.map(o => o.id).sort())
          await shot(page, name + '-' + field)
        }
        const target = page.locator('#lift-list [data-' + kind + '="' + row.id + '"]')
        assert.ok((await target.textContent()).includes(row.name), row.id)
        await target.click()
        const r = await step(page, 34)
        assert.equal(r.boardings, 0)
        assert.equal(r.exit, row.line, row.id)
        assert.equal(r.sign, row.label, row.id)
        assert.ok(Math.hypot(r.x - item.from.point[0], r.s - item.from.point[1]) < 1, row.id)
        assert.ok(Math.abs(r.y - r.ground) < .05, row.id)
        if (kind === 'piste') {
          assert.equal(r.sign, graph.pistes[row.id].name, row.id)
          assert.equal(r.grade, item.colour, row.id)
        }
        if (/rm-(?:glaciers-2|vanoise-peisey|la-roche|indiens|petits-loups|tapis-belle-plagne|champagny)$|mont-de-la-guerre$|rochu$|grenouilles$/.test(row.id))
          await shot(page, name + '-' + row.id.replace('/', '-'))
        report[field].push(row)
        if (i % 20 === 0) record(name, report)
      }
      console.log(name, field, items.length)
    }
    await step(page, 300)
    const saved = await book(page)
    for (const key of ['pistes', 'lifts', 'blacks']) assert.deepEqual(saved?.[key] ?? [], [], key)
    ctx.check()
    report.passed = true
    record(name, report)
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors, report.lifts.length, report.pistes.length)
    throw error
  } finally { await ctx.close() }
}

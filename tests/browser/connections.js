import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { traverse, round } from './ski.js'
import { traverseTour as tour, crossing, queue } from '../routes.js'
import { catalog } from '../../tools/mountain.js'

const views = {
  1: [[2120, 'frete'], [3520, 'derochoir'], [5000, 'bauches']],
  3: [[910, 'marmottes']],
  4: [[2450, 'inversens']],
  8: [[1660, 'bozelet']],
  14: [[3020, 'forest']],
  15: [[2020, 'la-roche']],
  16: [[1420, 'centre']],
  19: [[330, 'soleil']],
  21: [[790, 'trieuse']],
  24: [[420, 'mio'], [2720, 'levasset'], [5720, 'les-bois']],
}

export async function connections({ engine = 'chromium', basic = true, ride = 'skis' } = {}) {
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'connections'].join('-')
  const ctx = await session({ engine, width: 1060, height: 646 })
  const { page, info } = ctx
  const report = { info, route: tour, descents: [] }
  try {
    await ctx.landing({ basic, start: tour[0] })
    const start = await ctx.play(ride)
    assert.equal(start.exit, queue(tour[0]).exit.id)
    assert.equal(info.state.mode, basic ? 'basic' : 'hdr')
    for (let i = 1; i < tour.length; i++) {
      const prefix = name + '-' + String(i).padStart(2, '0') + '-' + tour[i].replace('~', 'down-')
      const row = await traverse(page, crossing(i), prefix, { evidence: true, frames: views[i] })
      report.descents.push(row)
      assert.equal(row.boarded, i)
      record(name, report)
      console.log(name, i, row.from, '→', row.to, row.metres, 'm')
    }
    const last = await step(page, 400)
    assert.equal(last.leg, tour.length - 1)
    assert.equal(last.exit, start.exit)
    assert.ok(last.travelled > 50000)
    const saved = await book(page)
    assert.deepEqual(new Set(saved.lifts), new Set(tour.map(id => queue(id).id)))
    assert.equal(saved.tour, Object.keys(catalog.sectors).length)
    for (const sign of ['Dérochoir', 'Marmottes', 'Inversens', 'Bozelet', 'Edmond Blanchoz Bas', 'Mio', 'Les Bois']) {
      assert.ok(report.descents.some(row => row.signs.includes(sign)), sign)
    }
    // Start the next lap without leaving Explore or jumping to a lift.
    // The full descent into the Bauches valley takes the same outing over 10 km vertical.
    const extra = await traverse(page, crossing(1), name + '-bonus')
    const finish = await step(page, 400)
    assert.equal(finish.leg, tour.length)
    assert.ok(finish.vertical >= 10000)
    assert.equal((await book(page)).vertical, 10000)
    await page.keyboard.press('b')
    await step(page)
    const badge = page.locator('[data-badge="vertical"]')
    await badge.scrollIntoViewIfNeeded()
    assert.equal(await badge.getAttribute('class'), 'earned')
    await shot(page, name + '-vertical')
    report.bonus = { ...extra, vertical: round(finish.vertical) }
    ctx.check()
    Object.assign(report, { saved, metres: round(last.travelled), vertical: round(last.vertical), seconds: round(last.time), passed: true })
    record(name, report)
    return report
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

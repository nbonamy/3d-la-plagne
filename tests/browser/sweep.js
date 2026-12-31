import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { choose, traverse } from './ski.js'
import { audit } from '../audit.js'
import { catalog, graph } from '../../tools/mountain.js'
import { short } from '../routes.js'
import { saveOuting } from './backup.js'

// Down the spiral, around the outside, back through the crossing,
// then under the arch. The two visits must be in the right order.
const spiral = [[799, 1695], [811, 1689], [820, 1697], [814, 1708],
  [801, 1702], [799, 1695, 'snail'], [789, 1665, 'under'], [786, 1648]]

export async function sweep({ engine = 'chromium', basic = true, ride = 'skis', first = 0, last = Infinity } = {}) {
  const cases = audit()
  const subset = first > 0 || last < cases.length
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'sweep'].join('-') + (subset ? '-' + first : '')
  const ctx = await session({ engine, width: 900, height: 552 })
  const { page, info } = ctx
  const report = { info, runs: [], queued: [], missed: [] }
  const queued = new Set()
  let key
  try {
    await ctx.landing({ basic, start: short(cases[first].plan.begin) })
    await ctx.play(ride)
    for (let i = first; i < Math.min(cases.length, last); i++) {
      const { id, edge, goals, plan } = cases[i]
      key = name + '-' + String(i).padStart(3, '0') + '-' + id.replace('/', '-').replace('~', 'down-')
      if (i !== first) await choose(page, 'lift', plan.begin.id, true)
      const r = await step(page, 17)
      assert.equal(r.exit, plan.begin.exit.id, id)
      const boarding = short(plan.end)
      const result = await traverse(page, plan, key, {
        watch: edge?.id, collect: !!edge, queue: !queued.has(boarding),
        checkpoints: edge?.piste === 'bellecote/fun-slope' ? spiral : null,
      })
      queued.add(boarding)
      await step(page, 300)
      const saved = await book(page)
      const missing = goals.filter(([field, value]) => !saved[field]?.includes(value))
      assert.equal(result.boarded, i + 1 - first, id)
      assert.ok(saved.lifts.includes(plan.end.id), id)
      if (edge) assert.ok(result.signs.includes(edge.sign[1]), edge.id)
      report.runs.push({ id, ...result, goals })
      report.queued = [...queued]
      if (missing.length) report.missed.push({ i, id, missing })
      report.saved = saved
      record(name, report)
      console.log(key, result.metres, result.to, missing.length ? JSON.stringify(missing) : 'OK')
      ctx.check()
    }
    if (!subset) {
      const { saved } = report
      assert.deepEqual(queued, new Set(graph.queues.map(short)))
      assert.deepEqual(new Set(saved.pistes), new Set(Object.keys(catalog.pistes)))
      assert.deepEqual(new Set(saved.secrets), new Set(Object.keys(catalog.sectors)))
      assert.equal(saved.stars.length, Object.keys(catalog.pistes).length)
      assert.deepEqual(new Set(saved.lifts), new Set(Object.keys(catalog.lifts)))
      await page.keyboard.press('b')
      await step(page)
      for (const id of ['pistes', 'blacks', 'lifts', 'valleys', 'villages', 'crossing', 'cirque', 'constellation', 'air', 'hideouts']) {
        const card = page.locator('[data-badge="' + id + '"]')
        await card.scrollIntoViewIfNeeded()
        assert.equal(await card.getAttribute('class'), 'earned', id)
        if (['pistes', 'villages', 'constellation'].includes(id)) await shot(page, name + '-stamp-' + id)
      }
    }
    assert.deepEqual(report.missed, [])
    if (!subset) report.file = await saveOuting(page, name)
    ctx.check()
    report.passed = true
    record(name, report)
    return report
  } catch (error) {
    await shot(page, key + '-error').catch(() => {})
    console.error(name, key, info.errors)
    throw error
  } finally { await ctx.close() }
}

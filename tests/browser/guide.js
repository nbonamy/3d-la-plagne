import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { leg, queue } from '../routes.js'
import { prompt, round, traverse } from './ski.js'

// Four searches only. Each itinerary must survive the intermediate
// boardings. The strings are the expected order, independent of the UI.
const routes = [
  ['vanoise-peisey', 'montchavin', 'pierres-blanches', 'plan-leschaux', 'salla', 'blanchets', 'champagny'],
  ['verdons-sud', 'telemetro', 'montalbert'],
  ['envers', 'funiplagne', 'roche-de-mio-2', 'glaciers-1', 'glaciers-2'],
  ['vanoise-express'],
]
const departure = routes.at(-1).at(-1)

export async function guide({ engine = 'chromium', ride = 'skis', basic = true } = {}) {
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'guide'].join('-')
  const ctx = await session({ engine, width: 1160, height: 706 })
  const { page, info } = ctx
  const report = { info, itineraries: [], descents: [] }
  try {
    await ctx.landing({ basic, start: departure })
    const start = await ctx.play(ride)
    let from = departure
    assert.equal(start.exit, queue(departure).exit.id)
    for (const stops of routes) {
      const target = queue(stops.at(-1))
      await page.keyboard.press('l')
      await step(page)
      await page.click('#show-lifts')
      await page.fill('#lift-search', target.name)
      const option = page.locator('#lift-list button[data-lift="' + target.id + '"]')
      await option.hover()
      await step(page)
      const transfers = await page.locator('#connections li').allTextContents()
      assert.deepEqual(transfers, stops.slice(0, -1).map(id => prompt(queue(id)).slice('Take '.length)))
      const prefix = name + '-' + stops.at(-1)
      await shot(page, prefix + '-plan')
      await option.click()
      await step(page)
      report.itineraries.push({ from, destination: target.name, transfers })
      for (const stop of stops) {
        const path = leg(from, stop)
        const key = prefix + '-via-' + stop
        const destination = 'Route to ' + target.name
        assert.equal(await page.textContent('#guide small'), destination)
        const result = await traverse(page, path, key, {
          guide: false, pinned: destination, queue: true,
          ...(stop === 'vanoise-express' && { frames: [[4100, 'crozats'], [6900, 'bauches']] }),
        })
        report.descents.push(result)
        assert.equal(result.boarded, report.descents.length)
        console.log(key, result.from, '→', stop, result.metres)
        from = stop
        record(name, report)
      }
      assert.equal(await page.locator('#guide small.pinned').count(), 0)
    }
    const last = await step(page, 400)
    assert.equal(last.exit, start.exit)
    assert.equal(last.leg, routes.flat().length)
    assert.ok(last.travelled > 32000)
    const saved = await book(page)
    assert.equal(saved.tour, 7)
    assert.deepEqual(new Set(saved.lifts), new Set(routes.flat().map(id => queue(id).id)))
    await page.keyboard.press('l')
    await step(page)
    await page.click('#show-lifts')
    await page.check('#unvisited')
    await step(page)
    assert.equal(await page.locator('#lift-list [data-lift]').count(), 76 - saved.lifts.length)
    await page.uncheck('#unvisited')
    await page.click('#show-pistes')
    await step(page)
    const remaining = await page.locator('#lift-list [data-piste]').evaluateAll(items =>
      items.filter(item => !item.querySelector('[aria-label="Visited"]')).map(item => item.dataset.piste))
    assert.ok(remaining.length > 0 && remaining.length < 156)
    await page.check('#unvisited')
    await step(page)
    const listed = await page.locator('#lift-list [data-piste]').evaluateAll(items => items.map(item => item.dataset.piste))
    assert.deepEqual(listed, remaining)
    await shot(page, name + '-remaining')
    ctx.check()
    Object.assign(report, { saved, metres: round(last.travelled), vertical: round(last.vertical), passed: true })
    record(name, report)
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

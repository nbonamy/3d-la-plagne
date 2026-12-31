import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { backup } from './backup.js'
import { photo, traverse, round } from './ski.js'
import { tour, leg, queue } from '../routes.js'
import { catalog } from '../../tools/mountain.js'
import { resort } from '@nbonamy/3d-snow-sim'

// Capture the named ski sections as well as both sides of each transfer.
// Distances here are checkpoints along a descent, never rider positions.
const scenes = {
  1: [[650, 'kamikaze'], [3410, 'les-bois']],
  2: [[240, 'bouquetins']],
  3: [[1610, 'gavotte']],
  4: [[537, 'pavane'], [1960, 'edmond-blanchoz'], [5390, 'pravendue']],
  5: [[338, 'adrets']],
  6: [[80, 'aime-2000']],
  7: [[121, 'mira'], [1290, 'petite-rochette']],
  10: [[340, 'combe'], [1980, 'glacier']],
  12: [[790, 'tunnel-piste'], [2460, 'entrance'], [2557, 'lights'], [2697, 'tunnel-exit']],
  13: [[1290, 'mont-blanc'], [3172, 'la-duy'], [4470, 'ponturin']],
  15: [[881, 'montchavin']],
  19: [[580, 'dunes'], [1505, 'arpette']],
  20: [[1205, 'bridge']],
}

export async function circuit({ engine = 'chromium', basic = false, ride = 'skis', gallery = true, evidence = true } = {}) {
  const name = [engine, basic ? 'basic' : 'hdr', ride].join('-')
  const ctx = await session({ engine, width: 1120, height: 702 })
  const { page, info } = ctx
  const summary = { info, route: tour, descents: [] }
  const photos = new Set(gallery ? Object.keys(resort.photoTargets) : [])
  try {
    await ctx.landing({ basic })
    await shot(page, name + '-map')
    const r = await ctx.play(ride)
    assert.equal(r.exit, queue(tour[0]).exit.id)
    assert.equal(info.state.mode, basic ? 'basic' : 'hdr')
    if (gallery) await photo(page, null, name)
    for (let i = 1; i < tour.length; i++) {
      const plan = leg(tour[i - 1], tour[i])
      const prefix = name + '-' + String(i).padStart(2, '0') + '-' + tour[i].replace('~', 'down-')
      const row = await traverse(page, plan, prefix, { photos, evidence, frames: scenes[i] })
      summary.descents.push(row)
      assert.equal(row.boarded, i)
      record(name, summary)
      console.log(name, i, row.from, '→', row.to, row.metres, 'm', row.gallery.map(p => p.id).join(','))
    }
    const last = await step(page, 400)
    assert.equal(last.leg, tour.length - 1)
    assert.equal(last.boardings, last.leg)
    assert.equal(last.exit, r.exit)
    assert.ok(last.travelled > 38000)
    const saved = await book(page)
    Object.assign(summary, { metres: round(last.travelled), vertical: round(last.vertical), seconds: round(last.time), saved })
    assert.deepEqual(new Set(saved.lifts), new Set(tour.map(id => queue(id).id)))
    assert.equal(saved.tour, Object.keys(catalog.sectors).length)
    assert.ok(saved.stamps.includes('sprint'))
    if (gallery) {
      assert.deepEqual([...photos], [])
      assert.deepEqual(new Set(saved.photoTargets), new Set(Object.keys(resort.photoTargets)))
      assert.deepEqual(new Set(saved.photos), new Set(Object.keys(catalog.sectors)))
    }
    await page.keyboard.press('b')
    await step(page)
    await page.locator('#passport[open]').waitFor()
    for (const id of ['sprint', 'tour', 'crossing', ...(gallery ? ['postcards', 'gallery', 'frames'] : [])]) {
      const card = page.locator('[data-badge="' + id + '"]')
      await card.scrollIntoViewIfNeeded()
      assert.equal(await card.getAttribute('class'), 'earned', id)
      if (id !== 'postcards' && id !== 'sprint') await shot(page, name + '-' + id)
    }
    if (gallery) summary.backup = await backup(page, name, 1 + Object.keys(resort.photoTargets).length)
    ctx.check()
    summary.passed = true
    record(name, summary)
    console.log(name, summary.metres, 'm', saved.pistes.length, 'pistes,', saved.tour, 'sectors')
    return summary
  } catch (error) {
    await shot(page, name + '-failure').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

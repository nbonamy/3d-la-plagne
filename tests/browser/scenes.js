import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { choose, pan, round } from './ski.js'
import { queue } from '../routes.js'
import { course, graph } from '../../tools/mountain.js'

// The summit deck, tram bays and arcades should be visible from lift exits.
// All camera movements use the deltas of a real drag on the viewfinder.
const targets = [
  ['glaciers-2', 'Live 3000', 4, 'lookout'],
  ['glaciers-2', 'Découverte 3000', 3, 'deck', 1],
  ['glaciers-2', 'Les Creux de la Foudre', 2, 'crystals', 2],
  ['vanoise-peisey', 'Vanoise Express', 8, 'montchavin'],
  ['vanoise-express', 'Plan Peisey', 4, 'peisey'],
  ['envers', 'Plagne Aime 2000', 16, 'paquebot'],
  ['telemetro', 'Plagne Aime 2000', 4, 'arcade', 0, [-2705, 646]],
  ['bergerie', 'Buffalo Kids', 4, 'buffalo', 1],
  ['arpette', 'Plagne Ange', 3.25, 'wings'],
  ['funiplagne', 'Grande Rochette', 3.2, 'heart'],
]

async function scenesFromSnow(ctx, name) {
  const { page } = ctx
  const views = []
  for (const [lift, title, above, file, zoom = 0, aim] of targets) {
    const start = queue(lift)
    await choose(page, 'lift', start.id, true)
    const r = await step(page, 34)
    assert.equal(r.exit, start.exit.id)
    const site = graph.sites.find(s => s.photo?.id === file) ?? graph.sites.find(s => s.name === title)
    const [x, n] = aim ?? site.at
    const bearing = Math.atan2(x - r.x, n - r.s) - r.heading
    const range = Math.hypot(x - r.x, n - r.s)
    const pitch = Math.atan2(course.ground(x, n) + above - r.y - 2.5, range)
    await page.keyboard.press('f')
    await step(page, 84)
    await page.click('#scenery')
    await step(page, 84)
    await pan(page, Math.atan2(Math.sin(bearing), Math.cos(bearing)), pitch + .1)
    for (let i = 0; i < zoom; i++) {
      await page.click('#photo-in')
      await step(page, 100)
    }
    await page.keyboard.press('Space')
    await step(page)
    await page.locator('#photo-result:not([hidden])').waitFor()
    assert.match(await page.textContent('#photo-result'), /Saved to passport/)
    await step(page, 350)
    await shot(page, name + '-' + file)
    await page.keyboard.press('f')
    await step(page, 34)
    views.push({ lift, title, range: round(range) })
  }
  return views
}

export async function scenes({ engine = 'chromium', ride = 'skis', basic = false } = {}) {
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'views'].join('-')
  const ctx = await session({ engine, width: 1200, height: 720 })
  const { page, info } = ctx
  try {
    await ctx.landing({ basic })
    await ctx.play(ride)
    const views = await scenesFromSnow(ctx, name)
    const saved = await book(page)
    assert.ok(['heart', 'wings', 'live'].every(id => saved.photoTargets.includes(id)), JSON.stringify(saved.photoTargets))
    assert.equal(saved.lifts.length, 0)
    await page.keyboard.press('b')
    await step(page)
    await page.click('#passport [data-page="photos"]')
    await page.locator('#photo-grid button').first().waitFor()
    assert.equal(await page.locator('#photo-grid button').count(), views.length)
    await page.locator('#photo-grid img').evaluateAll(images => Promise.all(images.map(i => i.decode())))
    await shot(page, name + '-album')
    ctx.check()
    record(name, { info, views, saved, passed: true })
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

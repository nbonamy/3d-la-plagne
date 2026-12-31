import assert from 'node:assert/strict'
import { session, shot, step, record, book } from './session.js'
import { choose, traverse } from './ski.js'
import { leg, queue, through, gateLine } from '../routes.js'
import { graph } from '../../tools/mountain.js'
import { resort } from '@nbonamy/3d-snow-sim'
import { saveOuting } from './backup.js'
import { focus } from './peaks.js'
import { bellePlagne, practice } from './slalom.js'

export async function panorama(page, name, touch = false) {
  const view = '#lookout[open]'
  await page.keyboard.press('v')
  await step(page, 180)
  await page.locator(view).waitFor()
  const peaks = await page.locator('#skyline strong').allTextContents()
  assert.ok(peaks.length > 0, 'No summits in ' + name)
  const next = page.locator('#peak-right')
  if (touch) await next.tap()
  else await next.click()
  for (let i = 0; i < 10; i++) await step(page, 100)
  await focus(page, 'Mont Blanc', touch)
  await shot(page, name + '-panorama')
  await page.keyboard.press('v')
  await step(page, 34)
  assert.ok(!await page.isVisible(view))
  return peaks
}

export async function menu(ctx, name) {
  const { page, press, info } = ctx
  const { dishes } = graph.restaurant
  await page.locator('#lunch[open]').waitFor()
  await shot(page, name + '-menu')
  for (let i = 0; i < dishes.length; i++) {
    // The test points are read off the artwork, independent of CSS.
    if (i) await press('#order')
    const box = await page.locator('#ardoise').boundingBox()
    const x = box.x + box.width * .42, y = box.y + box.height * [.328, .402, .476, .554, .63, .703][i]
    if (info.phone) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    await step(page)
    assert.equal(await page.textContent('#dish-name'), dishes[i])
    assert.equal(await page.getAttribute('#dish', 'aria-label'), dishes[i])
    assert.ok(await page.isVisible('#dish'))
    if (!info.phone || i === 1) await shot(page, name + '-meal-' + i)
  }
  await press('#leave-table')
  const r = await step(page, 90)
  assert.equal(r.dining, false)
  assert.equal(r.line, graph.restaurant.exit.id)
  await step(page, 260)
  assert.ok((await book(page)).stamps.includes('lunch'))
  return dishes
}

async function startFrom(page, plan) {
  await choose(page, 'lift', plan.begin.id, true)
  const start = await step(page, 34)
  assert.equal(start.exit, plan.begin.exit.id)
  return start
}

async function lunch(ctx, name) {
  const { page } = ctx
  const cafe = graph.restaurant
  const plan = leg('funiplagne', 'funiplagne', [cafe.approaches[0], cafe.exit.id])
  const door = plan.edges.indexOf(cafe.exit)
  const approach = { ...plan, edges: plan.edges.slice(0, door), end: cafe }
  await startFrom(page, plan)
  await choose(page, 'restaurant')
  const to = await traverse(page, approach, name + '-approach', { stop: true, guide: false, evidence: true, prompt: 'Lunch at ' + cafe.name })
  assert.ok(to.metres > 1000)
  await page.keyboard.press('e')
  assert.ok((await step(page)).dining)
  const dishes = await menu(ctx, name)
  const back = await traverse(page, { ...plan, edges: plan.edges.slice(door) }, name + '-return', { evidence: true })
  return { to, dishes, back }
}

async function hike(page, name) {
  const { hike } = graph
  const path = through(hike.route.returnEdge)
  const from = await startFrom(page, { begin: queue('carella') })
  assert.equal(from.prompt, 'Hike to Roche de Mio')
  await shot(page, name + '-carella')
  await page.keyboard.press('e')
  const summit = await step(page, 34)
  assert.equal(summit.exit, hike.id)
  assert.ok(summit.y > from.y)
  assert.equal(summit.boardings, from.boardings)
  await shot(page, name + '-mio')
  const peaks = await panorama(page, name)
  assert.ok(peaks.includes('Mont Blanc') && peaks.includes('Mont Pourri'))
  const join = path.edges.indexOf(graph.edges.get(hike.route.returnEdge))
  const plan = { ...path, edges: [hike, ...path.edges.slice(join)] }
  const route = await traverse(page, plan, name + '-powder', { guide: false, evidence: true, frames: [[110, 'bowl'], [319, 'mio']] })
  await step(page, 300)
  assert.ok((await book(page)).stamps.includes(hike.route.badge))
  return { peaks, altitude: summit.y, route }
}

async function stadium(page, name) {
  const line = gateLine()
  const plan = through(line.edge.id)
  await startFrom(page, plan)
  await choose(page, 'piste', line.edge.piste)
  const run = await traverse(page, plan, name + '-stade', {
    ...line, guide: false, frames: [[180, 'training'], [690, 'gates-2']], evidence: true,
  })
  await step(page, 300)
  assert.equal((await book(page))[resort.stadium.id], 15, run.gates.join(', '))
  assert.ok(run.gates.some(g => g.startsWith('15 / 15')))
  assert.equal(run.margins.length, line.flags.length)
  assert.ok(Math.min(...run.margins) > .65)
  return run
}

async function parks(page, name) {
  const park = through('montchavin/riders-nation-riders-0')
  await startFrom(page, park)
  const run = await traverse(page, park, name + '-riders', { evidence: true, frames: [[196, 'start'], [452, 'rollers']] })
  assert.ok(run.signs.includes('Riders Nation'))
  assert.ok(run.flights >= 3, 'Expected 3 flights on Riders Nation, got ' + run.flights)
  const piste = 'montalbert/grenouilles-ac4750-0'
  const pick = through(piste)
  await startFrom(page, pick)
  const hunt = await traverse(page, pick, name + '-grenouilles', { collect: true, frames: [[320, 'trees']] })
  await step(page, 300)
  const saved = await book(page)
  assert.ok(saved.stars.includes(piste))
  assert.ok(saved.secrets.includes('montalbert'))
  return { run, hunt }
}

const cases = { stadium, bellePlagne, practice, parks, lunch, hike }
export async function activities({ engine = 'chromium', basic = true, ride = 'skis', only = Object.keys(cases) } = {}) {
  const ctx = await session({ engine })
  const { page, info } = ctx
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'activities'].join('-')
  const results = { info }
  try {
    await ctx.landing({ basic })
    await ctx.play(ride)
    for (const key of only) {
      results[key] = await cases[key](key === 'lunch' ? ctx : page, name)
      ctx.check()
      record(name, results)
      console.log(name, key, 'OK')
    }
    results.saved = await book(page)
    results.file = await saveOuting(page, name)
    ctx.check()
    results.passed = true
    record(name, results)
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

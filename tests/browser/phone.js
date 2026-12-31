import assert from 'node:assert/strict'
import { session, shot, step, record, snapshot, book, url } from './session.js'
import { menu } from './activities.js'
import { leg, pilot, queue, gateLine, through } from '../routes.js'
import { bellePlagne } from '../../src/slalom.js'
import { prompt, round, traverse } from './ski.js'
import { focus, shootView } from './peaks.js'

async function targets(page, ids) {
  const miss = await page.evaluate(ids => ids.filter(id => {
    const node = document.querySelector(id)
    if (!node) return true
    const { left, top, width, height, bottom, right } = node.getBoundingClientRect()
    const hit = document.elementFromPoint(left + width / 2, top + height / 2)
    return width < 24 || height < 24 || left < 0 || top < 0 || bottom > innerHeight || right > innerWidth || !node.contains(hit)
  }), ids)
  assert.deepEqual(miss, [])
}

export async function labels(page) {
  const checks = await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const rect = tag => tag.getBoundingClientRect()
    const visible = tag => !tag.hidden && tag.offsetWidth && getComputedStyle(tag).visibility === 'visible'
    const obs = [...document.querySelectorAll('#routes .pin, #routes [aria-pressed=true] b, #summit-search, #map-tools, #open-passport, #map-links, #rides')].filter(visible)
    const test = [...document.querySelectorAll('#villages span')].filter(visible)
    const blocked = []
    for (const tag of test) {
      const a = rect(tag)
      for (const other of obs) {
        const b = rect(other)
        if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
          blocked.push([tag.textContent, other.id || other.className || other.textContent])
      }
      if (a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight) blocked.push(tag.textContent)
      obs.push(tag)
    }
    return { visible: test.map(e => e.textContent), blocked }
  })
  assert.ok(checks.visible.length >= 3, JSON.stringify(checks))
  assert.deepEqual(checks.blocked, [])
  return checks.visible
}

// Chromium exposes held touch drags. WebKit's Playwright touchscreen
// supports taps, so exercise its canvas pointer capture with a held mouse.
async function drag(ctx) {
  const { page, info, context } = ctx
  const { width, height } = page.viewportSize()
  const x = width * .44, y = height * .47
  const cdp = info.engine === 'chromium' ? await context.newCDPSession(page) : null
  let down = false, horizontal = 0, vertical = 0
  async function send(type, u = x, v = y) {
    if (cdp) {
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: u, y: v, id: 1 }] })
    } else if (type === 'touchStart') {
      await page.mouse.move(u, v)
      await page.mouse.down()
    } else if (type === 'touchEnd') await page.mouse.up()
    else await page.mouse.move(u, v)
  }
  return async (input) => {
    if (!input) {
      if (down) await send('touchEnd')
      down = false
      horizontal = vertical = 0
      return
    }
    if (!down) await send('touchStart')
    down = true
    const u = (input.turn || 0) * Math.max(90, width * .19), v = input.brake ? 75 : 0
    if (u !== horizontal || v !== vertical) await send('touchMove', x + u, y + v)
    horizontal = u
    vertical = v
  }
}

// Start on the village lift, ski to another one and come back. Rotate the
// phone after the first boarding. Neither leg uses the keyboard.
export async function village({ engine, basic, ride, start, via, piste }) {
  const ctx = await session({ engine, phone: true })
  const { page, info, press } = ctx
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'village'].join('-')
  const report = { info, descents: [] }
  try {
    await ctx.landing({ basic, start })
    const first = await ctx.play(ride)
    assert.equal(first.exit, queue(start).exit.id)
    assert.equal(info.state.mode, basic ? 'basic' : 'hdr')
    for (const [from, to] of [[start, via], [via, start]]) {
      if (from === via) {
        await page.setViewportSize({ width: 844, height: 390 })
        await step(page, 50)
      }
      const plan = leg(from, to)
      const length = plan.edges.reduce((sum, e) => sum + e.length, 0)
      await targets(page, ['#guide', '#jump', '#photo-button', '#passport-button'])
      await press('#guide')
      await step(page)
      await press('#show-lifts')
      await page.fill('#lift-search', plan.end.name)
      await press('#lift-list [data-lift="' + plan.end.id + '"]')
      await step(page)
      const key = name + '-' + to
      const pointer = await drag(ctx)
      // Releasing steering at an intermediate lift tells Snow Sim to
      // stop there. Carry a slight carve through the queue to pass it.
      const steer = input => pointer(input?.tuck && !input.turn ? { ...input, turn: .07 } : input)
      const row = await traverse(page, plan, key, {
        steer, guide: false, queue: true, frames: [[length * .5, 'lane']],
        board: async () => {
          await targets(page, ['#board'])
          await press('#board')
        },
      })
      report.descents.push(row)
      assert.equal(row.boarded, report.descents.length)
      console.log(key, row.metres, row.signs.join(' → '))
      record(name, report)
    }
    const last = await step(page, 400)
    assert.equal(last.exit, first.exit)
    const saved = await book(page)
    assert.deepEqual(new Set(saved.lifts), new Set([queue(start).id, queue(via).id]))
    assert.ok(saved.pistes.includes(piste), JSON.stringify(saved.pistes))
    await press('#passport-button')
    await step(page)
    await page.locator('#passport[open]').waitFor()
    await shot(page, name + '-passport')
    ctx.check()
    record(name, { ...report, saved, metres: round(last.travelled), vertical: round(last.vertical), passed: true })
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

async function guide(ctx, destination, kind = 'lift') {
  const { page, press } = ctx
  await press('#guide')
  await step(page)
  await targets(page, ['#map-close', '#show-lifts', '#show-pistes', '#map-teleport'])
  await press('#map-teleport')
  if (destination) {
    await press('#show-' + kind + 's')
    await press('#lift-list [data-' + kind + '="' + destination.id + '"]')
  } else await press('#restaurant-route')
  return step(page, 34)
}

async function slalom(ctx, name, steer) {
  const { page, press } = ctx
  const line = gateLine(bellePlagne.edge)
  const plan = through(line.edge.id)
  const start = await guide(ctx, { id: line.edge.piste }, 'piste')
  assert.equal(start.exit, line.edge.id)
  const slope = { ...plan, edges: plan.edges.slice(plan.edges.indexOf(line.edge)) }
  const run = await traverse(page, slope, name + '-belle', {
    ...line, steer, guide: false, board: () => press('#board'),
    frames: [[320, 'turns'], [592, 'award']],
  })
  assert.equal(run.margins.length, bellePlagne.gates.length + 1)
  assert.ok(Math.min(...run.margins) > .65, run.margins.join(', '))
  await step(page, 300)
  const saved = await book(page)
  assert.equal(saved[bellePlagne.id], 22)
  assert.equal(saved.cretier, 0)
  await press('#passport-button')
  await step(page)
  await page.locator('[data-badge="belle-slalom"].earned').scrollIntoViewIfNeeded()
  await shot(page, name + '-badge')
  await press('#close-passport')
  await step(page)
  return run
}

async function peisey(ctx, name, steer) {
  const { page, press } = ctx
  const route = leg('vanoise-express', 'vanoise-peisey')
  const start = await guide(ctx, route.begin)
  assert.equal(start.exit, route.begin.exit.id)
  const control = pilot(route)
  let r = start
  let max = 0
  for (let i = 0; i < 180; i++) {
    const { input, left, error } = control(r)
    if (r.prompt === prompt(route.end) && left < 12 && !r.air) break
    await steer(input)
    r = await step(page, 80)
    max = Math.max(max, error)
  }
  await steer()
  assert.equal(r.prompt, prompt(route.end), JSON.stringify(r))
  assert.ok(r.travelled - start.travelled > 21)
  assert.ok(max < 8, max)
  await targets(page, ['#board'])
  await shot(page, name + '-peisey')
  await press('#board')
  const exit = await step(page, 34)
  assert.equal(exit.boardings, 1)
  assert.equal(exit.exit, route.end.exit.id)
  await step(page, 300)
  await shot(page, name + '-montchavin')
  assert.deepEqual((await book(page)).lifts, [route.end.id])
  return { metres: r.travelled - start.travelled, peakError: max, exit: exit.exit }
}

export async function phone({ engine = 'webkit', basic = false, ride = 'board', storm = basic } = {}) {
  const ctx = await session({ engine, phone: true })
  const { page, press, info } = ctx
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'phone'].join('-')
  const result = { info }
  try {
    await page.goto(url + (basic ? '?basic' : ''))
    await page.locator('#welcome-map').waitFor()
    await targets(page, ['#welcome-map', '#discover-passport'])
    await shot(page, name + '-welcome')
    await press('#welcome-map')
    await page.waitForFunction(() => document.querySelector('#panorama').naturalWidth > 0)
    await page.setViewportSize({ width: 568, height: 320 })
    await press('#map-fit')
    result.landscape = await labels(page)
    await shot(page, name + '-landscape')
    await page.setViewportSize(info.viewport)
    await press('#map-fit')
    await page.waitForFunction(() => document.querySelector('#domain').classList.contains('overview'))
    result.portrait = await labels(page)
    const near = await page.evaluate(() => {
      const positions = {}
      const frame = document.querySelector('#domain').getBoundingClientRect()
      for (const tag of document.querySelectorAll('#villages span')) {
        if (getComputedStyle(tag).visibility !== 'visible') continue
        const { left, width, top, height } = tag.getBoundingClientRect()
        const x = left + width / 2 - frame.left
        const y = top + height / 2 - frame.top
        const gap = Math.hypot(Math.max(0, Math.abs(x - tag.offsetLeft) - width / 2),
          Math.max(0, Math.abs(y - tag.offsetTop) - height / 2))
        positions[tag.dataset.village] = { x, y, gap }
      }
      return positions
    })
    assert.ok(Object.keys(near).length >= 12)
    assert.ok(Object.values(near).every(r => r.gap < 29), JSON.stringify(near))
    assert.ok(near['Plagne Centre'].y < near['Plagne 1800'].y)
    assert.ok(near['Les Coches'].y < near.Montchavin.y)
    await targets(page, ['#summit-search label', '#start', '#map-fit', '#open-passport', '#rides [data-ride="skis"]',
      '#rides [data-ride="board"]', '#weather [data-weather="snow"]', '#night'])
    await shot(page, name + '-map')
    await press('#summit-search label')
    await page.fill('#start-search', 'Glaciers 2')
    await press('[data-start="glaciers-2"]')
    if (storm) {
      await press('[data-weather="snow"]')
      await press('#night')
    }
    await shot(page, name + '-glaciers')
    const r = await ctx.play(ride)
    assert.equal(info.state.slope, 'glaciers-2')
    assert.equal(info.state.mode, basic ? 'basic' : 'hdr')
    assert.equal(info.state.weather, storm ? 'snow' : 'sunny')
    assert.equal(info.state.night, String(storm))
    await targets(page, ['#jump', '#guide', '#photo-button', '#passport-button', '#peaks'])
    const steer = await drag(ctx)
    await steer({ turn: -1 })
    for (let i = 0; i < 4; i++) await step(page, 100)
    await steer()
    const left = await snapshot(page)
    assert.ok(left.heading < r.heading || left.turn < -.1, JSON.stringify([r, left]))
    await press('#jump')
    const jump = await step(page, 100)
    assert.ok(jump.air > 0 && jump.travelled > r.travelled)
    result.jump = { from: r.heading, to: left.heading, airborne: jump.air, metres: jump.travelled }
    await shot(page, name + '-jump')
    for (let i = 0; i < 9; i++) await step(page, 100)
    await press('#peaks')
    await step(page)
    await targets(page, ['#peak-plus', '#peak-photo', '#back-to-snow'])
    await press('#peak-plus')
    await step(page)
    result.peaks = await page.locator('#skyline strong').allTextContents()
    if (storm) assert.deepEqual(result.peaks, [])
    else {
      assert.ok(result.peaks.includes('Mont Blanc'), result.peaks.join(', '))
      result.visible = await focus(page, 'Mont Blanc', true)
    }
    await shot(page, name + '-lookout')
    if (storm) {
      await press('#back-to-snow')
      await step(page)
    } else result.photo = await shootView(ctx, name)
    await press('#photo-button')
    await step(page)
    await targets(page, ['#selfie', '#scenery', '#shutter', '#close-camera'])
    await press('#shutter')
    await step(page)
    await page.locator('#photo-result:not([hidden])').waitFor()
    await step(page, 350)
    await shot(page, name + '-selfie')
    await press('#close-camera')
    await step(page)
    await press('#passport-button')
    await step(page)
    assert.equal(await page.locator('[data-badge="portrait"]').getAttribute('class'), 'earned')
    await press('#passport [data-page="photos"]')
    await page.locator('#photo-grid button').first().waitFor()
    assert.equal(await page.locator('#photo-grid button').count(), storm ? 1 : 2)
    await shot(page, name + '-album')
    await press('#close-passport')
    await step(page)
    result.peisey = await peisey(ctx, name, steer)
    result.slalom = await slalom(ctx, name, steer)
    const entry = await guide(ctx)
    assert.equal(entry.prompt, 'Lunch at La Bergerie')
    await press('#board')
    await step(page)
    result.dishes = await menu(ctx, name)
    ctx.check()
    result.passed = true
    record(name, result)
    console.log(name, 'OK')
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    record(name, result)
    throw error
  } finally { await ctx.close() }
}

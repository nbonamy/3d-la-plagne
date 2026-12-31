import assert from 'node:assert/strict'
import { session, shot, step, record, output } from './session.js'
import { choose } from './ski.js'
import { queue } from '../routes.js'
import { resort } from '@nbonamy/3d-snow-sim'

// The panorama keeps off-screen summits in the DOM. Only count labels
// whose buttons are on-screen, clickable and clear of all the others.
async function labels(page) {
  const view = await page.evaluate(() => {
    const boxes = ['#compass', '#peak-tools'].map(id => document.querySelector(id).getBoundingClientRect())
    const visible = [], obscured = []
    for (const pin of document.querySelectorAll('#skyline button:not([hidden])')) {
      const a = pin.getBoundingClientRect()
      const name = pin.querySelector('strong').textContent
      const centre = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)
      if (!pin.contains(centre) || a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight ||
          boxes.some(b => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)) {
        obscured.push(name)
      }
      boxes.push(a)
      visible.push(name)
    }
    return { visible, obscured }
  })
  assert.deepEqual(view.obscured, [], 'Occluded peak labels ' + view.obscured.join(', '))
  return view.visible
}

export async function focus(page, target, touch = false) {
  const count = await page.locator('#skyline button').count()
  const next = page.locator('#peak-right')
  for (let i = 0; i <= count; i++) {
    const names = await labels(page)
    if (names.includes(target)) {
      const pin = page.locator('#skyline').getByText(target, { exact: true })
      if (touch) await pin.tap()
      else await pin.click()
      for (let j = 0; j < 8; j++) await step(page, 100)
      const visible = await labels(page)
      assert.ok(visible.includes(target))
      return visible
    }
    if (touch) await next.tap()
    else await next.click()
    for (let j = 0; j < 8; j++) await step(page, 100)
  }
  throw Error('Could not bring ' + target + ' into view')
}

// Take the view directly from V. Check the actual JPEG for a non-blank
// scene, including on WebKit where the drawing buffer is ephemeral.
export async function shootView(ctx, name) {
  const { page, press, info } = ctx
  if (info.phone) await press('#peak-photo')
  else await page.keyboard.press('f')
  await step(page, 100)
  assert.equal(await page.getAttribute('#scenery', 'aria-pressed'), 'true')
  await press('#shutter')
  await step(page)
  await page.locator('#photo-result:not([hidden])').waitFor()
  assert.match(await page.textContent('#photo-result'), /Saved to passport/)
  const image = await page.locator('#download-shot').evaluate(async link => {
    const img = new Image()
    img.src = link.href
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 32
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, 32, 32)
    const bytes = ctx.getImageData(0, 0, 32, 32).data
    const values = bytes.filter((_, i) => i % 4 === 1)
    return { width: img.width, height: img.height, range: Math.max(...values) - Math.min(...values) }
  })
  assert.ok(image.width > 300 && image.height > 300 && image.range > 35, JSON.stringify(image))
  const [file] = await Promise.all([page.waitForEvent('download'), press('#download-shot')])
  assert.match(file.suggestedFilename(), /^la-plagne-.*\.jpg$/)
  await file.saveAs(output + '/' + name + '-panorama.jpg')
  await shot(page, name + '-photo-view')
  await press('#close-camera')
  await step(page)
  return image
}

export async function peaks({ engine = 'chromium', basic = false, ride = 'skis' } = {}) {
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'peaks'].join('-')
  const ctx = await session({ engine, width: 1280, height: 768 })
  const { page, info } = ctx
  const report = { info, views: [] }
  const unseen = new Set(resort.peaks.map(p => p.name))
  const lifts = ['funiplagne', 'becoin', 'glaciers-2', 'inversens', 'ange', 'champagny',
    'roche-de-mio-2', 'rossa', 'verdons-sud', 'arpette', 'carella', 'lovatiere', 'borseliers', 'cretes']
  try {
    await ctx.landing({ basic })
    await ctx.play(ride)
    for (const lift of lifts) {
      if (!unseen.size) break
      if (lift !== lifts[0]) await choose(page, 'lift', queue(lift).id, true)
      await page.keyboard.press('v')
      await step(page, 100)
      await page.locator('#lookout[open]').waitFor()
      const all = await page.locator('#skyline strong').allTextContents()
      const candidates = new Set(all.filter(id => unseen.has(id)))
      for (let i = 0; i <= all.length && candidates.size; i++) {
        const shown = await labels(page)
        if (shown.some(id => candidates.has(id))) {
          report.views.push({ lift, heading: await page.textContent('#compass'), shown })
          if (shown.includes('Mont Blanc') && unseen.has('Mont Blanc')) await shot(page, name + '-blanc')
          if (shown.includes('La Grande Casse') && unseen.has('La Grande Casse')) await shot(page, name + '-vanoise')
          for (const id of shown) {
            candidates.delete(id)
            unseen.delete(id)
          }
        }
        if (!candidates.size) break
        await page.click('#peak-right')
        for (let j = 0; j < 8; j++) await step(page, 100)
      }
      console.log(name, lift, all.length, 'in range,', unseen.size, 'left to see')
      await page.keyboard.press('v')
      await step(page)
      record(name, report)
    }
    assert.deepEqual([...unseen], [])
    await choose(page, 'lift', queue('glaciers-2').id, true)
    await page.keyboard.press('v')
    await step(page, 100)
    await focus(page, 'Mont Blanc')
    report.photo = await shootView(ctx, name)
    ctx.check()
    report.passed = true
    record(name, report)
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

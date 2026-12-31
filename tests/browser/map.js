import assert from 'node:assert/strict'
import { session, shot, record, url } from './session.js'
import { labels } from './phone.js'
import { resort } from '@nbonamy/3d-snow-sim'

// Exercise cluster expansion and the map camera with actual controls.
// The search can reach every summit even at the smallest scale.
export async function map({ engine = 'chromium' } = {}) {
  const name = engine + '-panorama'
  const ctx = await session({ engine, width: 1440, height: 900, clock: false })
  const { page, info, press } = ctx
  const report = { info, frames: [] }
  try {
    await ctx.landing({ basic: true })
    for (const [width, height] of [[1440, 900], [1920, 1080], [1280, 720], [1024, 768], [823, 614], [760, 980]]) {
      await page.setViewportSize({ width, height })
      await press('#map-fit')
      const visible = await labels(page)
      await shot(page, name + '-' + width)
      console.log(width, visible.length, resort.villages.map(v => v[0]).filter(v => !visible.includes(v)))
      report.frames.push({ width, height, visible })
    }
    await page.setViewportSize(info.viewport)
    await press('#map-fit')
    await labels(page)
    const group = page.locator('#routes .pin[data-count="+"]:visible').first()
    await group.click()
    const picks = page.locator('#start-group [data-start]')
    assert.ok(await picks.count() > 1)
    const selection = picks.nth(1)
    const id = await selection.getAttribute('data-start')
    await selection.click()
    const pin = page.locator('.pin[aria-pressed=true]:visible')
    assert.equal(await pin.getAttribute('data-slope'), id)
    await press('#map-in')
    await labels(page)
    await shot(page, name + '-zoom')
    await press('#map-fit')
    await labels(page)
    for (const frame of report.frames) {
      if (frame.width >= 1024) assert.deepEqual(new Set(frame.visible), new Set(resort.villages.map(v => v[0])))
    }
    // The attribution and editable survey must be available from the
    // landing screen without contacting the source websites.
    const [credits] = await Promise.all([ctx.context.waitForEvent('page'), press('#credits')])
    await credits.waitForLoadState()
    assert.equal(credits.url(), url + 'la-plagne/credits.html')
    const links = await credits.locator('a').evaluateAll(nodes => nodes.map(node => node.href))
    for (const title of ['www.openstreetmap.org/copyright', 'opendatacommons.org/licenses/odbl/1-0/',
      'www.data.gouv.fr/pages/legal/licences/etalab-2-0', 'doi.org/10.5270/ESA-c5d3d65']) {
      assert.ok(links.includes('https://' + title))
    }
    report.downloads = await credits.evaluate(async () => {
      const downloads = [...document.querySelectorAll('a[download], a[href^="licenses/"]')]
      return Promise.all(downloads.map(async a => {
        const reply = await fetch(a.href)
        const path = a.getAttribute('href')
        if (!reply.ok) throw Error(path)
        if (path.endsWith('.json')) await reply.json()
        else if (!(await reply.arrayBuffer()).byteLength) throw Error('Empty ' + path)
        return path
      }))
    })
    assert.equal(report.downloads.length, 25)
    await credits.setViewportSize({ width: 320, height: 640 })
    assert.ok(await credits.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await credits.close()
    ctx.check()
    report.passed = true
    record(name, report)
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

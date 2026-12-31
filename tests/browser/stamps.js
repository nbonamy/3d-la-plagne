import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { badges, passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { session, shot, output, record, book, url } from './session.js'
import { exportBook } from './backup.js'

// These files come directly from the game's Export button. No edits to
// progress, photo data or game storage are used to complete the collection.
export async function stamps() {
  const sources = ['chromium-hdr-skis', 'chromium-basic-skis-activities', 'chromium-basic-skis-banks',
    'chromium-basic-board-sweep', 'chromium-basic-skis-powder', 'chromium-basic-board-powder']
  const files = sources.map(id => output + '/' + id + '-passport.json')
  for (const id of sources) {
    const report = JSON.parse(await readFile(output + '/' + id + '.json', 'utf8'))
    assert.ok(report.passed && report.build === process.env.BUILD_ID, 'Run ' + id + ' on this build first')
  }
  const passports = await Promise.all(files.map(async file => JSON.parse(await readFile(file, 'utf8'))))
  const combined = passport()
  for (const { raw } of passports) combined.merge(raw)
  assert.deepEqual(badges.filter(b => !combined.earned(b.id)).map(b => b.id), [])
  const name = 'chromium-full-passport'
  const ctx = await session({ clock: false })
  const { page, info } = ctx
  const report = { info, sources, earned: [] }
  try {
    await page.goto(url + 'passport/')
    await page.locator('#import:enabled').waitFor()
    assert.equal(await book(page), null)
    for (const file of files) {
      await page.setInputFiles('#file', file)
      await page.locator('#review:not([hidden]), #status:text-matches("already in your Passport")').waitFor()
      if (file.endsWith('-activities-passport.json')) {
        const review = await page.textContent('#review')
        assert.ok(review.includes('Stade Jean-Luc Crétier · Gates'))
        assert.ok(review.includes('Stade de Belle Plagne · Gates'))
      }
      if (await page.isVisible('#apply')) {
        await page.click('#apply')
        await page.locator('#status').filter({ hasText: 'Passport saved' }).waitFor()
      }
      report.earned.push(Number(await page.textContent('#earned')))
      console.log(file, report.earned.at(-1), 'earned')
    }
    assert.equal(report.earned.at(-1), badges.length)
    const photos = passports.flatMap(data => data.photos)
    await shot(page, name + '-backup')
    const { data } = await exportBook(page, name, photos.length)
    report.saved = JSON.parse(data.raw)
    assert.equal(report.saved['belle-slalom'], 22)
    assert.equal(report.saved.cretier, 15)
    assert.deepEqual(report.saved, JSON.parse(combined.save()))
    assert.ok(photos.every(p => data.photos.some(q => q.file === p.file && q.thumbnail === p.thumbnail)))
    report.photos = photos.length
    await ctx.landing({ basic: true })
    await page.click('#open-passport')
    await page.locator('#passport[open]').waitFor()
    const earned = await page.locator('[data-badge].earned').evaluateAll(cards => cards.map(c => c.dataset.badge))
    assert.deepEqual(new Set(earned), new Set(badges.map(b => b.id)))
    report.collection = earned
    await shot(page, name + '-first')
    await page.locator('[data-badge="crossing"]').scrollIntoViewIfNeeded()
    await shot(page, name + '-last')
    await page.click('#passport [data-page="photos"]')
    await page.locator('#photo-grid button').first().waitFor()
    assert.equal(await page.locator('#photo-grid button').count(), photos.length)
    await page.locator('#photo-grid img').evaluateAll(images => Promise.all(images.map(image => image.decode())))
    await shot(page, name + '-album')
    ctx.check()
    report.passed = true
    record(name, report)
  } catch (error) {
    await shot(page, name + '-error').catch(() => {})
    console.error(name, info.errors)
    throw error
  } finally { await ctx.close() }
}

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { session, shot, output, url, book } from './session.js'

export async function exportBook(page, name, count) {
  await page.locator('#export:enabled').waitFor()
  assert.equal(Number(await page.textContent('#count')), count)
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#export')])
  assert.match(file.suggestedFilename(), /^la-plagne-passport-\d{4}-\d{2}-\d{2}\.json$/)
  const path = output + '/' + name + '-passport.json'
  await file.saveAs(path)
  const data = JSON.parse(await readFile(path, 'utf8'))
  assert.equal(data.format, 'la-plagne-passport-and-photos/v1')
  assert.equal(data.photos.length, count)
  return { path, data }
}

export async function saveOuting(page, name, count = 0) {
  await page.clock.resume()
  await page.goto(url + 'passport/')
  return (await exportBook(page, name, count)).path
}

// Import into an entirely new profile to test both localStorage and the
// IndexedDB images, then export again to compare every original JPEG.
export async function backup(page, name, count) {
  const prior = await book(page)
  await page.click('#passport [data-page="photos"]')
  const rows = page.locator('#photo-grid button')
  await rows.first().waitFor()
  assert.equal(await rows.count(), count)
  await rows.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
  assert.equal(await page.locator('#photo-grid button.selfie').count(), 1)
  await shot(page, name + '-album')
  await page.clock.resume()
  await page.goto(url + 'passport/')
  const { data, path } = await exportBook(page, name, count)
  assert.deepEqual(new Set(data.photos.map(p => p.sector)), new Set(prior.photos))

  const clean = await session({ clock: false })
  const other = clean.page
  try {
    await other.goto(url + 'passport/')
    await other.locator('#import:enabled').waitFor()
    assert.equal(await book(other), null)
    // An actual backup from the neighbour would have its own namespace.
    await other.setInputFiles('#file', {
      name: 'separate.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ ...data, format: 'les-arcs-passport-and-photos/v1' })),
    })
    await other.locator('#error:not(:empty)').waitFor()
    assert.match(await other.textContent('#error'), /La Plagne/)
    assert.equal(await book(other), null)
    await other.setInputFiles('#file', path)
    await other.locator('#review:not([hidden])').waitFor()
    assert.equal(await other.locator('#grid input:checked').count(), count)
    if (count > 7) assert.match(await other.textContent('#badges'), /Seven views of La Plagne/)
    await shot(other, name + '-import')
    await other.click('#apply')
    await other.locator('#status').filter({ hasText: 'Passport saved' }).waitFor()
    const result = await exportBook(other, name + '-restored', count)
    assert.deepEqual(await book(other), JSON.parse(data.raw))
    const after = result.data.photos
    for (const original of data.photos) {
      const match = after.find(p => p.date === original.date && p.sector === original.sector)
      assert.ok(match && match.file === original.file && match.thumbnail === original.thumbnail)
    }
    await other.setInputFiles('#file', path)
    await other.locator('#status').filter({ hasText: 'already in your Passport' }).waitFor()
    assert.deepEqual(clean.info.errors, [])
    return { format: data.format, count, verified: after.map(p => [p.sector, p.piste, p.altitude]) }
  } catch (error) {
    await shot(other, name + '-import-error').catch(() => {})
    throw error
  } finally { await clean.close() }
}

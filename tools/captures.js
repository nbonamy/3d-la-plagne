// Selected real viewports, without overlays or edits. Verify each PNG came
// from this build before encoding it at its original resolution for the guide.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const pictures = {
  map: 'chromium-panorama-1440',
  phone: 'webkit-hdr-board-phone-map',
  'belle-plagne': 'chromium-hdr-skis-village-ourson-lane',
  ourson: 'chromium-hdr-skis-village-belle-plagne-lane',
  eterlou: 'webkit-hdr-skis-village-aiglon-lane',
  coches: 'chromium-basic-board-village-coches-lane',
  storm: 'chromium-basic-skis-phone-montchavin',
  guide: 'chromium-basic-skis-guide-champagny-plan',
  'all-pistes': 'chromium-basic-skis-day-pistes',
  'all-lifts': 'chromium-basic-board-day-lifts',
  centre: 'chromium-hdr-skis-07-roche-de-mio-2-mira',
  champagny: 'chromium-hdr-skis-01-champagny-les-bois',
  montalbert: 'chromium-hdr-skis-04-montalbert-pravendue',
  paquebot: 'chromium-hdr-skis-views-paquebot',
  arcade: 'chromium-hdr-skis-views-arcade',
  live: 'chromium-hdr-skis-views-deck',
  glacier: 'chromium-hdr-skis-10-chalet-de-bellecote-glacier',
  bellecote: 'chromium-hdr-skis-12-arpette-lights',
  spiral: 'chromium-basic-skis-sweep-146-bellecote-fun-slope-ca8514-3-snail',
  'under-spiral': 'chromium-basic-board-sweep-146-bellecote-fun-slope-ca8514-3-under',
  montchavin: 'chromium-hdr-skis-views-montchavin',
  peisey: 'webkit-hdr-board-phone-peisey',
  'peisey-basic': 'webkit-basic-skis-phone-peisey',
  lookout: 'chromium-hdr-skis-peaks-blanc',
  indiens: 'chromium-basic-board-sweep-010-centre-indiens-indian-0-trail',
  derochoir: 'chromium-basic-board-sweep-072-live-derochoir-1fb2c7-1-trail',
  hike: 'chromium-basic-skis-activities-carella',
  'riders-nation': 'chromium-basic-skis-activities-riders-start',
  'stadium': 'chromium-basic-skis-activities-stade-gates',
  'belle-slalom': 'chromium-basic-skis-activities-belle-trail',
  'slalom-best': 'chromium-basic-skis-activities-best',
  'slalom-award': 'chromium-basic-skis-activities-belle-award',
  'slalom-cards': 'webkit-basic-board-activities-earned',
  'slalom-phone': 'webkit-hdr-board-phone-belle-turns',
  bergerie: 'chromium-basic-skis-activities-meal-1',
  race: 'chromium-hdr-skis-race-course',
  freestyle: 'webkit-basic-board-freestyle-arch',
  passport: 'chromium-full-passport-first',
  album: 'chromium-full-passport-album',
}

const hash = data => createHash('sha256').update(data).digest('hex')

// Keep the in-game thumbnails for the photo guide, and verify identical
// JPEGs on both sides of each transfer to a fresh browser profile.
export function album(id, descents, dir, check) {
  const load = suffix => JSON.parse(readFileSync('.check/evidence/' + id + suffix + '-passport.json', 'utf8'))
  const before = load('').photos.sort((a, b) => a.date - b.date)
  const after = load('-restored').photos
  const shots = [{ id: 'selfie' }, ...descents.flatMap(row => row.gallery)]
  assert.equal(before.length, shots.length)
  assert.equal(after.length, shots.length)
  if (!check && dir) mkdirSync(dir, { recursive: true })
  return shots.map((shot, i) => {
    const p = before[i]
    assert.equal(p.selfie, i === 0)
    if (i) {
      assert.equal(Math.round(shot.altitude), p.altitude)
      assert.ok(shot.saved.includes(shot.id))
    }
    const restored = after.find(q => q.date === p.date && q.sector === p.sector)
    assert.ok(restored && restored.file === p.file && restored.thumbnail === p.thumbnail, shot.id)
    const image = Buffer.from(p.file, 'base64')
    const thumbnail = Buffer.from(p.thumbnail, 'base64')
    if (dir) {
      const path = dir + '/' + shot.id + '.jpg'
      if (check) assert.ok(readFileSync(path).equals(thumbnail), path)
      else writeFileSync(path, thumbnail)
    }
    return [id, shot.id, p.area, p.piste, p.altitude, hash(image), hash(thumbnail)]
  })
}

export function captures(build, dir, check) {
  const local = '.check/evidence/'
  const frames = new Map(readFileSync(local + build + '.tsv', 'utf8').trim().split('\n').map(s => s.split('\t')))
  const records = [['file', 'width', 'height', 'browser_capture', 'png_sha256', 'webp_sha256']]
  for (const [file, name] of Object.entries(pictures)) {
    const source = local + name + '.png'
    const target = dir + '/' + file + '.webp'
    const data = readFileSync(source)
    const checksum = hash(data)
    assert.equal(checksum, frames.get(name), source + ' was not captured on build ' + build)
    if (!check) execFileSync('cwebp', ['-quiet', '-q', '85', source, '-o', target])
    records.push([file + '.webp', data.readUInt32BE(16), data.readUInt32BE(20), name, checksum, hash(readFileSync(target))])
  }
  return records
}

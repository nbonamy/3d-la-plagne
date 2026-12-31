// Reconcile the included browser observations offline, without either
// sibling repo, installed npm packages, or the private Playwright cache.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { readTable } from '../tools/table.js'

const dir = 'docs/evidence/'
const rows = name => readTable(dir + name + '.tsv')
const summary = JSON.parse(readFileSync(dir + 'summary.json'))
const stops = rows('stops'), sections = rows('sections')
const checks = rows('checks'), rides = rows('rides')
const same = (a, b) => assert.deepEqual(new Set(a), new Set(b))

test('every public ski and lift ID has a recorded descent and boarding on each ride', () => {
  const winter = readTable('tools/winter.tsv')
  const skiing = winter.filter(r => !['LIFT', 'PEDESTRIAN'].includes(r.kind) && r.name !== 'COLORADO LUGE')
  same(sections.map(s => s.bulletin).filter(Boolean), skiing.map(r => r.id))
  same(stops.map(s => s.bulletin), winter.filter(r => r.kind === 'LIFT').map(r => r.id))

  const json = file => JSON.parse(readFileSync('public/la-plagne/' + file + '.json'))
  const packs = Object.keys(json('catalog').sectors).map(k => json('sectors/' + k + '/network'))
  const edges = packs.flatMap(pack => pack.edges.map(e => e.id))
  const exits = packs.flatMap(pack => pack.lifts.flatMap(l => [l.exit, l.returnExit].filter(Boolean)))
  assert.deepEqual(sections.map(s => s.section).sort(), edges.sort())
  assert.deepEqual(stops.map(s => s.exit).sort(), exits.sort())
  for (const ride of ['skis', 'board']) {
    const runs = checks.filter(c => c.ride === ride)
    const lookup = new Map(runs.map(c => [c.ref, c]))
    assert.equal(lookup.size, runs.length)
    for (const s of sections) {
      const row = lookup.get(s[ride].split(' ')[0])
      assert.ok(row.sections_observed.split(' ').includes(s.section), ride + ' ' + s.section)
      assert.equal(s[ride], row.ref + ' ' + row.from + ' → ' + row.to)
    }
    for (const s of stops) {
      const row = lookup.get(s[ride].split(' ')[0])
      assert.equal(s[ride], row.ref + ' ' + row.from)
      assert.equal(row.to, s.stop)
      assert.equal(row.boarding, 'Take ' + s.boarding)
    }
  }
})

test('each continuous day log joins end to end and shows every piste name, stop and junction', () => {
  for (const ride of ['skis', 'board']) {
    const profile = 'chromium-basic-' + ride + '-day'
    const day = rides.filter(r => r.profile === profile)
    assert.equal(day.length, summary.profiles[profile].boardings)
    let from = 'funiplagne'
    for (const [i, row] of day.entries()) {
      assert.equal(+row.leg, i + 1)
      assert.equal(row.from, from)
      assert.equal(row.boarding, 'Take ' + stops.find(s => s.stop === row.to).boarding)
      from = row.to
    }
    assert.equal(from, 'funiplagne')
    same(day.map(r => r.to), stops.map(s => s.stop))
    same(day.flatMap(r => r.junctions.split(' ')).filter(Boolean), rows('junctions').map(j => j.junction))
    same(day.flatMap(r => r.names_observed.split(' → ')).filter(Boolean), sections.map(s => s.name).filter(Boolean))
  }
})

test('the recordings show ten complete slaloms on each ride and a separate Belle Plagne score', () => {
  const runs = rows('slalom')
  const cards = summary.profiles['chromium-full-passport'].collection
  assert.equal(new Set(cards).size, 39)
  assert.ok(cards.includes('cretier') && cards.includes('belle-slalom'))
  for (const r of runs) {
    const margins = r.gate_margins_m.split(' ').map(Number)
    assert.equal(margins.length, +r.gates)
    assert.equal(margins.filter(d => d > .65).length, +r.cleared)
    assert.equal(margins.flatMap((d, i) => d < 0 ? [i + 1] : []).join(' '), r.missed)
    assert.ok(+r.finish_margin_m > .65)
  }
  for (const profile of ['chromium-basic-skis-activities', 'webkit-basic-board-activities']) {
    const day = runs.filter(r => r.profile === profile)
    const clean = day.filter(r => r.cleared === r.gates)
    assert.equal(clean.length, 10)
    assert.equal(new Set(clean.map(r => r.piste)).size, 10)
    assert.equal(clean.reduce((n, r) => n + +r.gates, 0), 141)
    same(clean.filter(r => r.badge).map(r => r.badge + ' ' + r.gates), ['cretier 15', 'belle-slalom 22'])
    assert.deepEqual(day.filter(r => r.missed).map(r => [r.badge, r.cleared, r.missed]), [['belle-slalom', '21', '6']])
  }
  const phones = runs.filter(r => r.profile.endsWith('-phone'))
  assert.equal(new Set(phones.map(r => r.profile)).size, 4)
  assert.ok(phones.every(r => r.badge === 'belle-slalom' && r.cleared === '22' && r.gates === '22'))
  assert.equal(runs.length, 26)
})

test('all browser combinations are represented and the saved images match the logs', () => {
  const layouts = rows('layouts')
  assert.ok(layouts.every(r => r.analytics_stub === 'true' && r.errors === '0' && summary.profiles[r.profile]))
  const observed = new Set(layouts.map(r => [r.browser, r.layout, r.renderer, r.ride].join(' ')))
  for (const browser of ['chromium', 'webkit']) for (const screen of ['desktop', 'phone']) {
    for (const mode of ['hdr', 'basic']) for (const ride of ['skis', 'board']) {
      const key = [browser, screen, mode, ride].join(' ')
      assert.ok(observed.has(key), key)
    }
  }
  const hash = file => createHash('sha256').update(readFileSync(dir + file)).digest('hex')
  for (const frame of rows('captures')) assert.equal(hash(frame.file), frame.webp_sha256, frame.file)
  const photos = rows('photos').filter(r => r.profile === 'chromium-hdr-skis')
  assert.equal(photos.length, summary.profiles['chromium-hdr-skis'].photosRestored)
  for (const p of photos) assert.equal(hash('photos/' + p.subject + '.jpg'), p.thumbnail_sha256, p.subject)
})

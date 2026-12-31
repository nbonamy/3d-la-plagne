// Reduce independent Playwright recordings to the parts useful for a
// route audit. Keep full-size frames and player backups in .check.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { graph, catalog, course } from './mountain.js'
import { audit, grandTour } from '../tests/audit.js'
import { queue, short, checkHubs, tour, traverseTour, lessons } from '../tests/routes.js'
import { fingerprint } from '../tests/fingerprint.js'
import { album, captures } from './captures.js'
import { badges } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { trainingLines } from '@nbonamy/3d-snow-sim/explore/stadium.js'
import { resort } from '@nbonamy/3d-snow-sim'

const dir = 'docs/evidence'
const check = process.argv.includes('--check')
const build = fingerprint(process.env.LA_PLAGNE_BUILD || 'dist')
// The sibling projects are local npm packs. Their package version can
// stay the same between two revisions of the panorama or the simulator.
const packages = Object.fromEntries(['@nbonamy/3d-engine-snow', '@nbonamy/3d-snow-sim'].map(name =>
  [name, fingerprint('node_modules/' + name)]))
const summary = { build, packages, browsers: {}, profiles: {} }
const layouts = [['browser', 'layout', 'renderer', 'ride', 'profile', 'initial_viewport', 'game_mode',
  'weather', 'night', 'requests', 'analytics_stub', 'errors']]
const combinations = new Set()
const same = (values, expected) => assert.deepEqual(new Set(values), new Set(expected))
const metres = rows => Math.round(rows.reduce((total, row) => total + row.metres, 0))

function read(id) {
  const data = JSON.parse(readFileSync('.check/evidence/' + id + '.json', 'utf8'))
  assert.ok(data.passed && data.build === build, 'Run ' + id + ' on build ' + build)
  for (const info of [data.info, data.peer].filter(Boolean)) {
    assert.deepEqual(info.errors, [], id)
    assert.ok(info.mocked.includes('/api/analytics.js'), id)
    const version = summary.browsers[info.engine] ??= info.version
    assert.equal(info.version, version)
    if (info.state) {
      assert.equal(info.state.id, 'la-plagne')
      assert.ok(id.includes(info.state.mode + '-' + info.state.ride), id)
      const { mode, ride, run, weather, night } = info.state
      const layout = [info.engine, info.phone ? 'phone' : 'desktop', mode, ride]
      combinations.add(layout.join(' '))
      layouts.push([...layout, id, info.viewport.width + '×' + info.viewport.height, run, weather, night,
        info.requests, info.mocked.includes('/api/analytics.js'), info.errors.length])
    }
  }
  summary.profiles[id] = {}
  return data
}

function save(file, value) {
  const text = Array.isArray(value)
    ? value.map(row => row.join('\t')).join('\n') + '\n'
    : JSON.stringify(value, null, 2) + '\n'
  if (check) assert.ok(readFileSync(dir + '/' + file, 'utf8') === text, file + ' is stale')
  else writeFileSync(dir + '/' + file, text)
}

function verifyStop(row) {
  const end = queue(row.to)
  assert.equal(row.exit, end.exit.id)
  assert.equal(row.prompt, 'Take ' + end.name + (end.direction ? ' ' + end.direction : ''))
  // The recorder also checks ground contact at the exact unload position.
  assert.ok(Math.abs(row.unload - end.to.height) < .4, row.to)
  for (const id of row.trace) assert.ok(graph.edges.has(id), id)
  for (const { step } of row.crossings) assert.ok(step <= 4)
}

function panorama(photo) {
  assert.ok(photo.width > 300 && photo.height > 300 && photo.range > 35)
  return photo.width + '×' + photo.height
}

const dayRoute = ['funiplagne', ...grandTour().map(plan => short(plan.end))]
const photosTaken = [['profile', 'subject', 'area', 'piste', 'altitude_m', 'jpeg_sha256', 'thumbnail_sha256']]
const checks = [['ride', 'ref', 'target', 'from', 'to', 'metres', 'seconds', 'boarding', 'unload_m',
  'max_deviation_m', 'peak_kmh', 'sections_observed']]
const rides = [['profile', 'outing', 'leg', 'from', 'to', 'metres', 'seconds', 'boarding', 'unload_m',
  'junctions', 'names_observed', 'photos', 'max_deviation_m', 'peak_kmh']]
const slalom = [['profile', 'piste', 'start', 'return_lift', 'badge', 'cleared', 'gates', 'missed',
  'finish_margin_m', 'gate_margins_m']]
const practice = new Set(Object.keys(resort.stadium.practice).map(id => graph.edges.get(id).piste))
const lanes = trainingLines(graph, course.ground)
function slalomRun(profile, run, piste, fromTop = false, missed = []) {
  verifyStop(run)
  const marks = lanes.filter(mark => mark.edge.piste === piste)
  const total = marks.length - 1
  const challenge = resort.gateChallenges.find(s => s.edge === marks[0].edge.id)
  assert.ok(run.signs.includes(graph.pistes[piste].name))
  assert.equal(marks.at(-1).kind, 'finish')
  assert.equal(run.margins.length, marks.length)
  const gates = run.margins.slice(0, -1), finish = run.margins.at(-1)
  const cleared = gates.filter(d => d > .65).length
  assert.deepEqual(gates.flatMap((d, i) => d < 0 ? [i + 1] : []), missed)
  assert.ok(cleared === total - missed.length && finish > .65)
  if (challenge) assert.ok(run.gates.includes(cleared + ' / ' + total + ' gates'))
  slalom.push([profile, piste, fromTop ? 'Teleport → Pistes' : run.from, run.to, challenge?.id, cleared,
    total, missed.join(' '), finish, gates.join(' ')])
}

function add(id, outing, rows) {
  let previous
  for (const [i, row] of rows.entries()) {
    verifyStop(row)
    if (previous) assert.equal(row.from, previous.to, id)
    previous = row
    rides.push([id, outing, i + 1, row.from, row.to, row.metres, row.seconds, row.prompt, row.unload,
      row.hubs.join(' '), row.signs.join(' → '), row.gallery.map(p => p.id).join(' '),
      row.maxDeviation, row.peakKmh])
  }
}

function connected(id, route) {
  const { descents, metres, vertical, saved, backup, bonus, itineraries, lifts, pistes } = read(id)
  if (route) assert.deepEqual([descents[0].from, ...descents.map(d => d.to)], route)
  assert.equal(descents.at(-1).to, descents[0].from, id)
  for (const [i, row] of descents.entries()) assert.equal(row.boarded, i + 1, id)
  add(id, 'tour', descents)
  assert.equal(saved.tour, Object.keys(catalog.sectors).length)
  const detail = summary.profiles[id] = { metres, vertical, boardings: descents.length, pistes: saved.pistes.length }
  if (route === dayRoute) {
    assert.equal(checkHubs(descents), 39)
    same(descents.map(row => row.to), graph.queues.map(short))
    same(saved.pistes, Object.keys(catalog.pistes))
    same(saved.lifts, Object.keys(catalog.lifts))
    same(saved.secrets, Object.keys(catalog.sectors))
    assert.equal(saved.stars.length, 139)
    assert.equal(lifts, 'Every lift taken!')
    assert.equal(pistes, 'Every piste skied!')
    const observed = descents.flatMap(row => row.trace.map(edge => graph.edges.get(edge).piste)).filter(Boolean)
    same(observed, Object.keys(graph.pistes))
    Object.assign(detail, { lifts: saved.lifts.length, stars: saved.stars.length,
      dayList: Object.keys(graph.pistes).length, junctions: 39, stops: graph.queues.length })
  } else if (route === tour) {
    same(saved.photoTargets, Object.keys(resort.photoTargets))
    assert.equal(backup.count, 10)
    photosTaken.push(...album(id, descents, id === 'chromium-hdr-skis' && dir + '/photos', check))
    detail.photosRestored = backup.count
  } else if (bonus) {
    assert.ok(bonus.vertical >= 10000)
    assert.equal(bonus.boarded, descents.length + 1)
    assert.equal(bonus.from, descents.at(-1).to)
    add(id, 'second-lap', [bonus])
    detail.bonusVertical = bonus.vertical
    detail.bonusMetres = bonus.metres
  } else {
    assert.equal(itineraries.length, 4)
    detail.searches = itineraries.length
  }
  return descents
}

const traces = new Map([...graph.edges].map(([id]) => [id, []]))
const boarding = new Map(graph.queues.map(q => [short(q), []]))
const junctions = new Map([...graph.nodes.keys()].filter(id => id.startsWith('hub/')).map(id => [id, []]))
const cases = audit().map(row => row.id)
for (const ride of ['skis', 'board']) {
  const ski = ride === 'skis'
  const basic = 'chromium-basic-' + ride
  const loop = connected(ski ? 'chromium-hdr-skis' : basic, tour)
  const crossing = connected(basic + '-connections', traverseTour)
  assert.equal(checkHubs([...loop, ...crossing]), 39)
  for (const [hub, records] of junctions) {
    const visit = [...loop, ...crossing].find(row => row.hubs.includes(hub))
    records.push(visit.from + ' → ' + visit.to)
  }
  connected((ski ? basic : 'webkit-basic-board') + '-guide')
  connected(basic + '-day', dayRoute)

  const approach = basic + '-queue'
  const { row, samples } = read(approach)
  add(approach, 'approach', [row])
  assert.ok(samples.some(s => s.line === 'montchavin/link-croix-0'))
  assert.ok(samples.at(-1).kmh < samples[0].kmh)
  summary.profiles[approach] = { metres: row.metres, boarding: row.prompt,
    approachKmh: samples[0].kmh, boardingKmh: samples.at(-1).kmh }

  const sweep = read(basic + '-sweep')
  assert.deepEqual(sweep.runs.map(r => r.id), cases)
  assert.deepEqual(sweep.missed, [])
  same(sweep.queued, boarding.keys())
  same(sweep.saved.pistes, Object.keys(catalog.pistes))
  same(sweep.saved.lifts, Object.keys(catalog.lifts))
  same(sweep.saved.secrets, Object.keys(catalog.sectors))
  assert.equal(sweep.saved.stars.length, 139)
  assert.equal(sweep.saved.blacks.length, 19)
  const spiral = sweep.runs.find(r => r.id.startsWith('bellecote/fun-slope-')).points
  assert.equal(spiral.length, 8)
  for (const i of [0, 5]) assert.ok(Math.hypot(spiral[i][0] - 799, spiral[i][1] - 1695) < 3)
  const observed = new Map(), boarded = new Map()
  function count(kind, rows) {
    for (const [i, row] of rows.entries()) {
      verifyStop(row)
      assert.equal(row.boarded, i + 1)
      const ref = kind + String(i).padStart(3, '0')
      checks.push([ride, ref, row.id, row.from, row.to, row.metres, row.seconds, row.prompt,
        row.unload, row.maxDeviation, row.peakKmh, row.trace.join(' ')])
      for (const id of row.trace) {
        if (!observed.has(id)) observed.set(id, ref + ' ' + row.from + ' → ' + row.to)
      }
      if (!boarded.has(row.to)) boarded.set(row.to, ref + ' ' + row.from)
    }
  }
  count('S', sweep.runs)
  same(boarded.keys(), boarding.keys())
  summary.profiles[basic + '-sweep'] = {
    runs: sweep.runs.length, metres: metres(sweep.runs), sections: observed.size,
    stops: boarded.size, pistes: sweep.saved.pistes.length, stars: sweep.saved.stars.length,
    secrets: sweep.saved.secrets.length, lifts: sweep.saved.lifts.length,
    spiral: spiral.map(([east, north, time]) => ({ east, north, seconds: Number((time - spiral[0][2]).toFixed(2)) })),
  }
  const branches = read(basic + '-branches')
  assert.ok(!branches.fromSweep || branches.fromSweep === observed.size)
  count('B', branches.runs)
  same(observed.keys(), traces.keys())
  assert.equal(branches.total, observed.size)
  for (const [id, row] of traces) row.push(observed.get(id))
  for (const [id, row] of boarding) row.push(boarded.get(id))
  summary.profiles[basic + '-branches'] = {
    runs: branches.runs.length, metres: metres(branches.runs), totalSections: observed.size,
  }

  const learn = ski ? 'webkit-basic-skis-learn' : basic + '-learn'
  const nursery = read(learn)
  assert.equal(nursery.runs.length, lessons.length)
  for (const [i, rows] of nursery.runs.entries()) {
    assert.deepEqual([rows[0].from, ...rows.map(r => r.to)], lessons[i])
    for (const id of rows.flatMap(row => row.trace)) {
      const { sign } = graph.edges.get(id)
      assert.ok(!sign || ['green', 'blue'].includes(sign[2]), learn + ' on ' + id)
    }
    add(learn, i + 1, rows)
  }
  for (const { id } of resort.badges.villages.items) assert.ok(nursery.saved.lifts.includes(id))
  summary.profiles[learn] = { lessons: lessons.length, stops: nursery.runs.flat().length, metres: metres(nursery.runs.flat()) }

  const banks = read(basic + '-banks')
  same(banks.saved.bumps, Object.keys(resort.sideHits))
  summary.profiles[basic + '-banks'] = { landed: banks.saved.bumps.length }
  const powder = read(basic + '-powder')
  assert.equal(powder.saved.powder, 5000)
  summary.profiles[basic + '-powder'] = { powder: powder.saved.powder, portraits: powder.portraits }

  const adventure = (ski ? basic : 'webkit-basic-board') + '-activities'
  const { stadium, bellePlagne, practice: training, saved, hike, lunch, parks } = read(adventure)
  assert.equal(saved.cretier, 15)
  assert.equal(saved['belle-slalom'], 22)
  slalomRun(adventure, stadium, 'aime/stade-jean-luc-cretier')
  slalomRun(adventure, bellePlagne.partial, 'bellecote/stade-de-belle-plagne', true, [6])
  slalomRun(adventure, bellePlagne.run, 'bellecote/stade-de-belle-plagne')
  same(Object.keys(training), practice)
  for (const [piste, run] of Object.entries(training)) slalomRun(adventure, run, piste)
  assert.ok(hike.peaks.includes('Mont Blanc') && hike.peaks.includes('Mont Pourri'))
  assert.equal(lunch.dishes.length, 6)
  summary.profiles[adventure] = {
    gates: saved.cretier, stadium: stadium.metres, bellePlagne: saved['belle-slalom'],
    practiceGates: Object.values(training).reduce((n, r) => n + r.margins.length - 1, 0), hike: Math.round(hike.altitude),
    flights: parks.run.flights, dishes: lunch.dishes.length,
  }

  const desktop = ski ? 'chromium-hdr-skis' : 'webkit-basic-board'
  const { views, photo } = read(desktop + '-peaks')
  const visible = new Set(views.flatMap(v => v.shown))
  same(visible, resort.peaks.map(p => p.name))
  summary.profiles[desktop + '-peaks'] = {
    visible: visible.size, starts: [...new Set(views.map(v => v.lift))], download: panorama(photo),
  }
  for (const mode of ['race', 'freestyle', 'freeride']) {
    const id = desktop + '-' + mode
    const { result, best, frames, ghost } = read(id)
    assert.ok(ghost && frames > 0)
    summary.profiles[id] = { result, score: best.value, ghostFrames: frames }
  }
  for (const engine of ['chromium', 'webkit']) {
    const id = engine + (ski ? '-basic-skis' : '-hdr-board') + '-phone'
    const { portrait, landscape, jump, peisey, dishes, visible, peaks, info, photo, slalom: mobile } = read(id)
    slalomRun(id, mobile, 'bellecote/stade-de-belle-plagne', true)
    assert.ok(jump.airborne > 0 && peisey.metres > 30 && dishes.length === 6)
    const storm = engine === 'chromium' && ski
    if (storm) assert.equal(peaks.length, 0)
    else assert.ok(visible.includes('Mont Blanc'))
    assert.equal(peisey.exit, queue('vanoise-peisey').exit.id)
    summary.profiles[id] = { portrait: portrait.length, landscape: landscape.length, bellePlagne: mobile.margins.length - 1,
      weather: info.state.weather, night: info.state.night === 'true',
      signs: peaks.length, crossingMetres: Number(peisey.metres.toFixed(2)), returnExit: peisey.exit,
      ...(!storm && { download: panorama(photo) }) }

    const village = engine + (ski ? '-hdr-skis' : '-basic-board') + '-village'
    const loop = read(village)
    assert.equal(loop.descents.length, 2)
    assert.equal(loop.descents.at(-1).to, loop.descents[0].from)
    assert.equal(loop.saved.lifts.length, 2)
    add(village, 'village', loop.descents)
    summary.profiles[village] = { metres: loop.metres, vertical: loop.vertical, lifts: loop.saved.lifts }
  }
  const lesson = (ski ? 'webkit-hdr-skis' : 'chromium-hdr-board') + '-lesson'
  const run = read(lesson)
  assert.equal(run.exit, queue('indiens').exit.id)
  assert.deepEqual(run.saved.pistes, ['centre/indiens'])
  summary.profiles[lesson] = { metres: run.metres, seconds: run.seconds, boarding: run.boarding }
}
connected('webkit-hdr-board', tour)
const scenes = 'chromium-hdr-skis-views'
const { views } = read(scenes)
assert.equal(views.length, 10)
summary.profiles[scenes] = { views }
for (const engine of ['chromium', 'webkit']) {
  const id = engine + '-panorama'
  const { frames, downloads } = read(id)
  assert.equal(downloads.length, 25)
  summary.profiles[id] = { labels: Object.fromEntries(frames.map(f => [f.width + '×' + f.height, f.visible.length])),
    creditsFiles: downloads.length }
}
const inventory = 'chromium-basic-skis-inventory'
const { starts, lifts, pistes } = read(inventory)
same(starts, resort.starts.map(s => s.id))
same(lifts.map(l => l.id), Object.keys(catalog.lifts))
same(pistes.map(p => p.id), Object.keys(graph.pistes))
summary.profiles[inventory] = { starts: starts.length, lifts: lifts.length, pistes: pistes.length }
for (const id of ['party', 'loopback']) {
  const { partner, apart, back } = read(id)
  summary.profiles[id] = { partner, apart, back }
}
const full = 'chromium-full-passport'
const { sources, collection, photos } = read(full)
same(collection, badges.map(b => b.id))
summary.profiles[full] = { sources, collection, photos }

const sections = [['section', 'bulletin', 'name', 'metres', 'skis', 'board']]
for (const [id, records] of traces) {
  const edge = graph.edges.get(id)
  const item = graph.pistes[edge.piste]
  sections.push([id, item?.bulletin?.join(' ') ?? '', item?.name ?? '', Math.round(edge.length), ...records])
}
const stops = [['stop', 'id', 'bulletin', 'boarding', 'exit', 'skis', 'board']]
for (const [key, records] of boarding) {
  const q = queue(key)
  const rows = catalog.lifts[q.id].bulletin
  const bulletin = rows.length > 1 && q.direction === 'downhill' ? rows[1] : rows[0]
  stops.push([key, q.id, bulletin, q.name + (q.direction ? ' ' + q.direction : ''), q.exit.id, ...records])
}
same(stops.slice(1).map(row => row[2]), Object.values(catalog.lifts).flatMap(lift => lift.bulletin))
const hubs = [['junction', 'east_m', 'north_m', 'elevation_m', 'sectors', 'skis', 'board']]
for (const [id, legs] of junctions) {
  const n = graph.nodes.get(id)
  const sectors = new Set([...n.in, ...n.out, ...n.lifts, ...n.arrivals].map(e => e.id.split('/')[0]))
  hubs.push([id, ...n.point, Math.round(n.height), [...sectors].sort().join(' '), ...legs])
}
for (const engine of ['chromium', 'webkit']) for (const screen of ['phone', 'desktop']) {
  for (const mode of ['hdr', 'basic']) for (const ride of ['skis', 'board']) {
    const key = [engine, screen, mode, ride].join(' ')
    assert.ok(combinations.has(key), 'Missing browser run for ' + key)
  }
}
if (!check) mkdirSync(dir, { recursive: true })
save('layouts.tsv', layouts)
save('captures.tsv', captures(build, dir, check))
save('photos.tsv', photosTaken)
save('checks.tsv', checks)
save('slalom.tsv', slalom)
save('summary.json', summary)
save('rides.tsv', rides)
save('junctions.tsv', hubs)
save('sections.tsv', sections)
save('stops.tsv', stops)
console.log(build, Object.keys(summary.profiles).length, 'browser recordings,', rides.length - 1, 'legs,',
  traces.size, 'sections and', boarding.size, 'boarding points on each ride,', collection.length, 'badges')

import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { catalog, graph, course } from './mountain.js'
import { treasures } from '@nbonamy/3d-snow-sim/explore/adventure/trail.js'
import { competition, overview as stadiumLine } from './competition.js'
import { stadium } from '../src/stadium.js'
import { pin } from '../src/projection.js'

const { sectors, pistes, lifts, mapPistes } = catalog
const counts = {
  pistes: Object.keys(pistes).length,
  blacks: Object.values(pistes).filter(p => p.colour === 'black').length,
  lifts: Object.keys(lifts).length,
}
const installations = { fixed: {}, detachable: {}, cabins: {}, custom: [], singleTrams: [] }
const overview = { pistes: [], parks: [], lifts: [], [stadium.id]: stadiumLine }
competition(process.argv.includes('--check'))

function plot([e, n]) {
  const pos = pin(e, n, course.ground(e, n))
  assert.ok(pos.every(v => v > 0 && v < 10000), 'Map margin at ' + [e, n])
  return pos
}

for (const edge of graph.edges.values()) {
  if (!edge.piste) continue
  const path = edge.points.map(plot)
  overview.pistes.push([edge.piste, edge.sign[2], path])
  if (mapPistes[edge.piste] && !edge.training) overview.parks.push(path)
}

// On the short unmarked aprons, the picker names the actual destination
// or the first marked run beyond the station.
const aprons = {
  stade: 'Stade Aime 2000', france: 'Plagne Centre', telebus: 'Plagne Villages', patinoire: 'Les Coches',
  sucette: 'Montchavin', 'vanoise-express': 'Plan Peisey',
  'roche-de-mio-2': 'Roche de Mio', carella: 'Roche de Mio', 'verdons-sud': 'Les Verdons',
  montalbert: 'Le Fornelet', adrets: 'Adrets', salla: 'Arpette',
}
const snowfront = {
  telebus: 'Plagne Villages', biquet: 'Plagne Villages', aollets: 'Plagne Villages', chevrette: 'Plagne Villages',
  'dou-du-praz': 'Plagne Soleil', solu: 'Plagne Soleil', bergerie: 'Plagne Soleil',
  'tapis-belle-plagne': 'Belle Plagne', 'belle-plagne': 'Belle Plagne', tyrolien: 'Belle Plagne',
  'plagne-1800': 'Plagne 1800', melezes: 'Plagne 1800', praconduit: 'Plagne 1800', roche: 'La Roche',
  'vanoise-express': 'Plan Peisey', 'vanoise-peisey': 'Les Coches',
}
const starts = []
for (const lift of graph.lifts.values()) {
  const { id, name, exit, to, type } = lift
  const { start, detachable, seats, cabin } = lifts[id]
  const piste = exit.sign?.[1] ?? aprons[start] ?? exit.to.out.find(edge => edge.sign)?.sign[1]
  assert.ok(piste, 'No marked departure or station at ' + id)
  starts.push({
    id: start, name, resort: snowfront[start] ?? sectors[id.split('/')[0]], lift: id, type, departure: exit.id,
    altitude: Math.round(to.height), at: plot(to.point), piste,
  })
  if (type === 'chair_lift') installations[detachable ? 'detachable' : 'fixed'][name] = seats
  if (type === 'cable_car' && id.includes('/rm-vanoise-')) {
    installations.custom.push(id)
    installations.singleTrams.push(id)
  }
  if (cabin) installations.cabins[name] = cabin
  overview.lifts.push([id, lift.points.map(plot)])
}
assert.deepEqual(new Set(overview.pistes.map(([id]) => id)), new Set(Object.keys(graph.pistes)))
assert.deepEqual(new Set(starts.map(s => s.lift)), new Set(Object.keys(lifts)))
assert.equal(new Set(starts.map(s => s.id)).size, counts.lifts)

const hints = Object.fromEntries(treasures(graph).all.map(t => [t.id, [t.edge.sign[1], Math.round(course.ground(t.x, t.s))]]))

// The shutter aims at the front of the rendered prop. Project from the
// builder's coordinates so moving a landmark also moves the Passport target.
const photoTargets = {}, gallery = [], frames = []
const round = value => Math.round(value * 100) / 100
for (const { photo, at: [e, n], front = 180, owner } of graph.sites) {
  if (!photo) continue
  const { id, name, aim: [x, y, z], detail } = photo
  const yaw = (180 - front) * Math.PI / 180
  const at = [round(e + x * Math.cos(yaw) + z * Math.sin(yaw)), round(n + x * Math.sin(yaw) - z * Math.cos(yaw))]
  assert.ok(!photoTargets[id])
  photoTargets[id] = { at, height: round(y + course.ground(e, n) - course.ground(...at)) }
  const collection = photo.pair ? frames : gallery
  collection.push({ set: 'photoTargets', id, name, detail: sectors[owner] + ' · ' + detail })
}

const villages = graph.sites.filter(site => (site.type === 'village' && site.model !== 'church') || site.peisey)
  .map(({ name, at, labelOffset = [0, 0] }) => [name, ...plot(at).map((v, i) => v + labelOffset[i])])

villages.push(['La Plagne Vallée', ...plot([-3797, 5889])])
villages.push(['Live 3000', ...starts.find(s => s.id === 'glaciers-2').at])

function save(file, value, indent = 0) {
  const json = JSON.stringify(value, null, indent) + '\n'
  if (process.argv.includes('--check')) {
    assert.ok(readFileSync(file, 'utf8') === json, file + ' is stale. Run npm run map.')
  } else writeFileSync(file, json)
}
save('src/domain.json', { sectors, counts, starts, installations, hints, villages, photoTargets, gallery, frames }, 2)
save('public/la-plagne/overview.json', overview)

import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { catalog, graph, survey } from './mountain.js'
import { readTable } from './table.js'

const check = process.argv.includes('--check')
const directory = 'docs/sectors'
if (!check) mkdirSync(directory, { recursive: true })
const table = readTable('tools/winter.tsv')
const byRef = new Map()
const seen = new Set()
for (const kind of ['lifts', 'pistes', 'mapPistes']) {
  for (const [id, game] of Object.entries(catalog[kind])) for (const key of game.bulletin) {
    assert.ok(!byRef.has(key))
    byRef.set(key, { kind, id, ...game })
  }
}
const directions = {
  12837: 'Glaciers 1 → Chiaupe',
  12864: 'Glaciers 1 → Roche de Mio',
}
const attractions = {
  11231: ['Colorado Luge', 'Sled lane', 'Fenced route beside Colorado'],
  12835: ['Découverte 3000', 'Pedestrian', 'Live 3000 viewing platform'],
  12836: ['Les Creux de la Foudre', 'Pedestrian', 'Summit bridge and crystals'],
}
const types = {
  CHAIRLIFT: 'Fixed chair', DETACHABLE_CHAIRLIFT: 'Detachable chair', SURFACE_LIFT: 'Platter',
  GONDOLA: 'Gondola', FUNITEL: 'Funitel', TRAM: 'Tram', ROPE_TOW: 'Rope tow', MAGIC_CARPET: 'Carpet',
}
const status = { OPEN: 'Open', CLOSED: 'Closed', STOPPED: 'Stopped', OUT_OF_PERIOD: 'Off calendar' }
const coord = (a, b) => [a, b].map(Math.round).join(' → ')
const length = line => line.slice(1).reduce((total, [x, y], i) => total + Math.hypot(x - line[i][0], y - line[i][1]), 0)
const plain = name => name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase().replace(/[^A-Z0-9]/g, '')
const cite = (name, ref) => plain(name) === plain(ref) ? name : name + ' · ' + ref
const source = (key, line) => (line.approximate ? '≈ ' : '') + '`' + key + '`'
const fmt = n => Number(n) ? Math.round(Number(n)).toLocaleString('en-US') : '—'
const round = Math.round
let runs = 0, parks = 0, links = 0, liftLength = 0
for (const e of graph.edges.values()) {
  if (!e.piste) links += e.length
  else if (catalog.pistes[e.piste]) runs += e.length
  else parks += e.length
}
for (const q of graph.lifts.values()) liftLength += length(q.points)
console.log('Projected metres', { downhill: round(runs), activities: round(parks), links: round(links), lifts: round(liftLength) })
for (const [sector, title] of Object.entries(catalog.sectors)) {
  const rows = table.filter(r => r.sector === sector)
  const lines = [
    '# ' + title, '',
    '[Whole resort](../coverage.md) · [Source assignments](../../tools/sectors/' + sector + '.py) · [Playable network](../../public/la-plagne/sectors/' + sector + '/network.json)', '',
    'The number is the [winter bulletin](https://ouvertures.la-plagne.com/) ID. Status is the 30 December 2026 snapshot at 08:52 UTC. All ski routes are available in the game.', '',
    'Lengths are in metres, with the published figure first and the game’s horizontal length second. A dash means the feed gives zero. Elevations show the game’s entry and exit. The [survey](../../public/la-plagne/survey.json) contains the original IDs and points for each key. ≈ marks estimated geometry.', '',
  ]
  function section(title, columns) {
    lines.push('## ' + title, '', '| ' + columns.join(' | ') + ' |', '| ' + columns.map(() => '---').join(' | ') + ' |')
  }
  function entry(row, ...items) {
    assert.ok(!seen.has(row.id) && status[row.status])
    seen.add(row.id)
    lines.push('| ' + [row.id, ...items, status[row.status]].join(' | ') + ' |')
  }
  section('Lifts', ['ID', 'Name', 'Type', 'Boarding', 'Listed / game', 'Altitude', 'Survey', 'Status'])
  for (const row of rows.filter(r => r.kind === 'LIFT')) {
    const item = byRef.get(+row.id)
    const lift = graph.lifts.get(item.id)
    const line = survey.lifts[item.source]
    const home = row.id === '12864'
    const boarding = directions[row.id] ? 'As shown' : graph.queues.filter(q => q.id === item.id).length > 1 ? 'Both ends' : 'One way'
    const points = [lift.from.height, lift.to.height]
    const type = types[row.grade] + (item.seats ? ' × ' + item.seats : '')
    entry(row, directions[row.id] ?? cite(item.name, row.name), type, boarding, fmt(row.length) + ' / ' + fmt(length(lift.points)),
      coord(...(home ? points.reverse() : points)), source(item.source, line))
  }
  lines.push('')
  for (const [kind, caption] of [['pistes', 'Downhill'], ['mapPistes', 'Ski activities']]) {
    const named = rows.filter(r => byRef.get(+r.id)?.kind === kind)
    if (!named.length) continue
    section(caption, ['ID', 'Name', 'Colour', 'Listed / game', 'Altitude', 'Sections', 'Survey', 'Status'])
    for (const row of named) {
      const item = byRef.get(+row.id)
      const edges = [...graph.edges.values()].filter(e => e.piste === item.id)
      assert.ok(edges.length)
      const keys = new Set(edges.map(e => e.id.slice(item.id.length + 1).replace(/-\d+$/, '')))
      const raw = [...keys].map(key => source(key, survey.lines[key])).join(' ')
      const metres = edges.reduce((total, e) => total + e.length, 0)
      const altitude = coord(Math.max(...edges.map(e => e.top)), Math.min(...edges.map(e => e.to.height)))
      entry(row, cite(item.name, row.name), item.colour, fmt(row.length) + ' / ' + fmt(metres), altitude, edges.length, raw)
    }
    lines.push('')
  }
  const sites = rows.filter(r => attractions[r.id])
  if (sites.length) {
    section('Along the route', ['ID', 'Name', 'Use', 'Scene', 'Status'])
    for (const row of sites) entry(row, ...attractions[row.id])
    lines.push('')
  }
  const text = lines.join('\n')
  const path = directory + '/' + sector + '.md'
  if (check) assert.equal(readFileSync(path, 'utf8'), text, 'Run npm run coverage')
  else writeFileSync(path, text)
}
assert.equal(seen.size, table.length)
console.log(seen.size, 'unique entries across', Object.keys(catalog.sectors).length, 'sectors')

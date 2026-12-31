import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readTable } from '../tools/table.js'

const json = file => JSON.parse(readFileSync('public/la-plagne/' + file + '.json'))
const winter = readTable('tools/winter.tsv')
const sort = a => [...a].sort()
const totals = {
  // green, blue, red, black, lift rows
  centre: [2, 17, 2, 2, 14],
  bellecote: [2, 15, 3, 2, 15],
  aime: [2, 10, 7, 6, 9],
  live: [0, 1, 2, 3, 4],
  champagny: [1, 11, 6, 2, 7],
  montchavin: [0, 15, 5, 4, 20],
  montalbert: [2, 9, 8, 0, 8],
}

test('winter bulletin includes operating, temporarily closed and training entries', () => {
  assert.equal(new Set(winter.map(r => r.id)).size, winter.length)
  for (const [sector, expected] of Object.entries(totals)) {
    const rows = winter.filter(r => r.sector === sector)
    const pistes = rows.filter(r => r.kind === 'DOWNHILL_SKIING')
    const counts = ['GREEN', 'BLUE', 'RED', 'BLACK'].map(g => pistes.filter(r => r.grade === g).length)
    assert.deepEqual([...counts, rows.filter(r => r.kind === 'LIFT').length], expected, sector)
  }
  assert.equal(winter.filter(r => r.kind === 'DOWNHILL_SKIING').length, 139)
  assert.equal(winter.filter(r => r.kind === 'LIFT').length, 77)
})

test('all official IDs have exactly one owner in the game', () => {
  const { sectors, pistes, lifts, mapPistes } = json('catalog')
  assert.deepEqual(sort(Object.keys(sectors)), sort(Object.keys(totals)))
  for (const [kind, entries] of [['LIFT', lifts], ['DOWNHILL_SKIING', pistes], ['activities', mapPistes]]) {
    const rows = winter.filter(r => kind === 'activities'
      ? !['LIFT', 'DOWNHILL_SKIING', 'PEDESTRIAN'].includes(r.kind) && r.name !== 'COLORADO LUGE'
      : r.kind === kind)
    assert.deepEqual(sort(rows.map(r => +r.id)), sort(Object.values(entries).flatMap(r => r.bulletin)))
    for (const [id, entry] of Object.entries(entries)) {
      for (const ref of entry.bulletin) {
        const row = rows.find(r => +r.id === ref)
        assert.ok(id.startsWith(row.sector + '/'), id)
        if (kind === 'DOWNHILL_SKIING') assert.equal(entry.colour, row.grade.toLowerCase(), id)
      }
    }
  }
  assert.equal(Object.keys(lifts).length, 76)
  assert.deepEqual(lifts['live/rm-glaciers-1'].bulletin, [12837, 12864])
  assert.equal(Object.keys(pistes).length, 139)
  assert.equal(Object.values(pistes).filter(r => r.colour === 'black').length, 19)
})

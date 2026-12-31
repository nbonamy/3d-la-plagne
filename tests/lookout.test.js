import test from 'node:test'
import assert from 'node:assert/strict'
import { visiblePeaks } from '@nbonamy/3d-engine-snow/lookout.js'
import { course, terrain, graph } from '../tools/mountain.js'
import { resort } from '@nbonamy/3d-snow-sim'

// The same terrain ray as V. The browser test additionally checks the
// rendered scene, including buildings, foreground trees and label placement.
test('every panorama label is visible over the snow from a public lift', () => {
  const seen = new Set()
  const labels = new Set(resort.peaks.map(p => p.name))
  assert.equal(labels.size, resort.peaks.length)
  for (const p of resort.peaks) {
    assert.match(p.ign, /^PAIOROGR/)
    assert.ok(Math.abs(terrain.sample(...p.at) - p.altitude) < 8, p.name)
  }
  for (const { to } of graph.lifts.values()) {
    for (const p of visiblePeaks(course.terrain, ...to.point, to.height + 2.5)) {
      assert.ok(p.distance < terrain.sight)
      seen.add(p.name)
    }
  }
  assert.deepEqual([...labels].filter(n => !seen.has(n)), [])
})

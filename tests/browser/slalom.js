import assert from 'node:assert/strict'
import { resort } from '@nbonamy/3d-snow-sim'
import { graph } from '../../tools/mountain.js'
import { bellePlagne as challenge } from '../../src/slalom.js'
import { book, shot, step } from './session.js'
import { choose, traverse } from './ski.js'
import { through, gateLine } from '../routes.js'

const card = '[data-badge="belle-slalom"]'

async function openCard(page) {
  await page.keyboard.press('b')
  await step(page)
  await page.locator('#passport[open]').waitFor()
  await page.locator(card).scrollIntoViewIfNeeded()
  assert.equal(await page.locator('[data-badge]').count(), 39)
}

export async function bellePlagne(page, name) {
  const { edge, id, gates } = challenge
  const plan = through(edge)
  const miss = gateLine(edge)
  const prior = (await book(page))?.cretier ?? 0

  // A deliberate miss from the same Teleport → Pistes entry as a player.
  await choose(page, 'piste', miss.edge.piste, true)
  assert.equal((await step(page)).exit, edge)
  const slope = { ...plan, edges: plan.edges.slice(plan.edges.indexOf(miss.edge)) }
  miss.slalom.get(miss.edge)[6][1] = 0
  const partial = await traverse(page, slope, name + '-miss', { ...miss, guide: false })
  assert.equal(partial.margins.length, gates.length + 1)
  assert.deepEqual(partial.margins.map((d, i) => d < 0 ? i + 1 : 0).filter(Boolean), [6])
  await step(page, 300)
  assert.equal((await book(page))[id], 21)
  await openCard(page)
  assert.match(await page.textContent(card + '.missing'), /Best 21 \/ 22/)
  await shot(page, name + '-best')
  await page.click(card + ' button')
  assert.equal(await page.textContent('#remaining-title'), challenge.name)
  const hints = await page.locator('#remaining-list li').allTextContents()
  assert.deepEqual(hints, [...gates.map(([, off], i) => 'Gate ' + (i + 1) + ' · ' + (off > 0 ? 'Right' : 'Left')),
    'Cross the finish'])
  await shot(page, name + '-hints')
  await page.click('#close-passport')
  await step(page)

  // Take the full approach from Quillis on the winning run.
  await choose(page, 'lift', plan.begin.id, true)
  assert.equal((await step(page)).exit, plan.begin.exit.id)
  const line = gateLine(edge)
  const approach = plan.edges.slice(0, plan.edges.indexOf(line.edge)).reduce((d, part) => d + Math.ceil(part.length), 0)
  const run = await traverse(page, plan, name + '-belle', {
    ...line, guide: false, watch: edge,
    frames: [[approach + 151, 'turns'], [approach + 523, 'finish'], [approach + 591, 'award']],
  })
  assert.equal(run.margins.length, gates.length + 1)
  assert.ok(Math.min(...run.margins) > .65, run.margins.join(', '))
  assert.ok(run.gates.includes('22 / 22 gates'), run.gates.join(', '))
  await step(page, 300)
  const saved = await book(page)
  assert.equal(saved[id], 22)
  assert.equal(saved.cretier, prior)
  await openCard(page)
  assert.match(await page.textContent(card + '.earned'), /22 \/ 22/)
  await shot(page, name + '-earned')
  await page.click('#close-passport')
  await step(page)
  return { partial, run }
}

export async function practice(page, name) {
  const results = {}
  for (const id of Object.keys(resort.stadium.practice)) {
    const edge = graph.edges.get(id)
    if (results[edge.piste]) continue
    const plan = through(id)
    await choose(page, 'lift', plan.begin.id, true)
    assert.equal((await step(page)).exit, plan.begin.exit.id)
    const line = gateLine(id)
    const run = await traverse(page, plan, name + '-' + edge.piste.split('/')[1], {
      ...line, guide: false, watch: id,
    })
    assert.equal(run.margins.length, line.flags.length, edge.piste)
    assert.ok(Math.min(...run.margins) > .65, edge.piste + ' ' + run.margins)
    results[edge.piste] = run
  }
  assert.equal(Object.keys(results).length, 8)
  return results
}

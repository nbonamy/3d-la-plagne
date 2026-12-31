import assert from 'node:assert/strict'
import { course, graph } from '../../tools/mountain.js'
import { hubs, pilot, short, gateTrace } from '../routes.js'
import { book, step, shot, snapshot } from './session.js'
import { resort } from '@nbonamy/3d-snow-sim'

export const round = x => Math.round(x * 100) / 100
export const prompt = station => 'Take ' + station.name + (station.direction ? ' ' + station.direction : '')
const deg = Math.PI / 180
const difference = a => Math.atan2(Math.sin(a), Math.cos(a))
const { photoTargets } = resort

export function keyboard(page) {
  let held = new Set()
  return async ({ turn, tuck, brake, jump, grab } = {}) => {
    const next = new Set()
    if (turn) next.add(turn < 0 ? 'ArrowLeft' : 'ArrowRight')
    if (grab) next.add('g')
    if (brake) next.add('ArrowDown')
    if (tuck) next.add('ArrowUp')
    for (const key of held) if (!next.has(key)) await page.keyboard.up(key)
    for (const key of next) if (!held.has(key)) await page.keyboard.down(key)
    if (jump) await page.keyboard.press('Space')
    held = next
  }
}

export async function choose(page, kind, id, teleport = false) {
  await page.keyboard.press('l')
  await step(page)
  assert.ok(await page.isVisible('#resort-map[open]'))
  if (teleport) await page.click('#map-teleport')
  if (kind === 'restaurant') await page.click('#restaurant-route')
  else {
    await page.click('#show-' + kind + 's')
    await page.click('#lift-list button[data-' + kind + '="' + id + '"]')
  }
  await step(page, 17)
  assert.ok(!await page.isVisible('#resort-map'))
}

export async function pan(page, yaw, tilt) {
  const { width, height } = page.viewportSize()
  const scale = height / (54 * deg)
  const dx = -yaw * scale, dy = tilt * scale
  const n = Math.ceil(Math.max(1, Math.abs(dx) / (.63 * width), Math.abs(dy) / (.35 * height)))
  for (let i = 0; i < n; i++) {
    await page.mouse.move(width/2 - dx/(2*n), height/2 - dy/(2*n))
    await page.mouse.down()
    await page.mouse.move(width/2 + dx/(2*n), height/2 + dy/(2*n), { steps: 4 })
    await page.mouse.up()
    await step(page, 100)
  }
  for (let i = 0; i < 3; i++) await step(page, 100)
}

export async function photo(page, id, prefix) {
  const r = await snapshot(page)
  await page.keyboard.press('f')
  await step(page)
  assert.ok(await page.isVisible('#lookout.photograph[open]'))
  if (id) {
    await page.click('#scenery')
    await step(page)
    const { at: [x, n], height } = photoTargets[id]
    const range = Math.hypot(x - r.x, n - r.s)
    assert.ok(range <= 35)
    const target = Math.atan2(x - r.x, n - r.s)
    const pitch = Math.atan2(course.ground(x, n) + height - r.y - 2.5, range)
    await pan(page, difference(target - r.heading), pitch + .1)
  }
  await page.keyboard.press('Space')
  await step(page)
  await page.locator('#photo-result:not([hidden])').waitFor()
  assert.match(await page.textContent('#photo-result'), /Saved to passport/)
  await step(page, 350)
  const saved = await book(page)
  await shot(page, prefix + '-photo-' + (id || 'selfie'))
  if (id) assert.ok(saved.photoTargets.includes(id), 'Photo missed ' + id + ' from ' + JSON.stringify(r))
  else assert.ok(saved.stamps.includes('portrait'))
  await page.keyboard.press('f')
  await step(page, 17)
  return { id, x: round(r.x), n: round(r.s), altitude: round(r.y), line: r.line, saved: saved.photoTargets }
}

export async function traverse(page, plan, name, options = {}) {
  const control = pilot(plan, options), steer = options.steer ?? keyboard(page)
  const { observe, visited } = hubs(plan)
  const { end } = plan
  if (options.guide !== false) await choose(page, 'lift', end.id)
  let r = await snapshot(page)
  const before = r
  let flights = 0, last = 0, progress = r.time, maxError = 0, peak = 0, lastGate = ''
  const gallery = [], signs = [], gates = [], crossings = [], taken = new Set(), trace = new Set()
  const slalom = options.flags && gateTrace(options.flags)
  const checks = options.checkpoints ?? []
  const points = []
  const frames = options.frames ?? []
  const capture = async suffix => {
    if (!taken.has(suffix)) {
      await shot(page, name + '-' + suffix)
      taken.add(suffix)
    }
  }
  const boarding = options.prompt ?? prompt(end)
  for (;;) {
    const state = control(r)
    observe(r)
    slalom?.observe(r)
    const { left, index, input, error } = state
    const next = checks[points.length]
    if (next && Math.hypot(next[0] - r.x, next[1] - r.s) < 3) {
      assert.equal(r.line, options.watch)
      points.push([round(r.x), round(r.s), round(r.time)])
      if (next[2]) await capture(next[2])
    }
    const here = graph.edges.get(r.line)
    if (here) trace.add(here.id)
    const label = graph.edges.get(r.label)
    assert.equal(r.leg, before.leg, 'Unexpected transfer on ' + name)
    assert.equal(r.boardings, before.boardings)
    if (options.pinned) assert.ok(r.directions.endsWith(options.pinned), r.directions)
    assert.equal(r.sign, label?.sign?.[1] ?? '', JSON.stringify(r))
    if (r.line === options.watch && r.sign && graph.locate(r.x, r.s, r.line, r.heading).s > 20) {
      await capture('trail')
    }
    if (r.sign) {
      assert.equal(r.grade, label.sign[2], r.line)
      if (options.beginner) assert.ok(['green', 'blue'].includes(r.grade), name + ' on ' + r.sign)
      if (signs.at(-1) !== r.sign) signs.push(r.sign)
    }
    const sector = graph.catalog.sectors[here?.sector]
    if (sector) assert.equal(r.stage, sector, r.line)
    if (index > last) {
      progress = r.time
      last = index
    }
    if (r.gates && r.gates !== lastGate) {
      gates.push(r.gates)
      lastGate = r.gates
      if (slalom && r.gates.startsWith((options.flags.length - 1) + ' / ' + (options.flags.length - 1))) {
        await capture('gates')
      }
    }
    maxError = Math.max(error, maxError)
    peak = Math.max(r.speed, peak)
    if (error > 24 || r.time - progress > 10 || r.time - before.time > 1200) {
      throw Error(name + ' stalled at ' + [index, left, round(error)] + ' ' + JSON.stringify(r))
    }
    if (left < (options.boardAt ?? 14) && r.prompt === boarding && !r.air) break
    if (options.visit && r.guests?.length) await options.visit(r, steer)
    if (index % 1000 < 2 && index >= 1000 && process.env.VERBOSE) console.log(name, r.sign, left)
    for (const [at, key] of frames) if (index >= at) await capture(key)
    if (!r.air && options.photos) for (const id of options.photos) {
      const [x, n] = photoTargets[id].at
      if (Math.hypot(x - r.x, n - r.s) <= 31) {
        await steer()
        gallery.push(await photo(page, id, name))
        options.photos.delete(id)
      }
    }
    await steer(input)
    const previous = r
    r = await step(page, options.interval ?? 100)
    if (r.air && !previous.air) {
      flights++
      if (options.frames && flights <= 3) await capture('jump-' + flights)
    }
    if (r.stage !== previous.stage) {
      const change = Math.hypot(previous.x - r.x, previous.s - r.s)
      assert.ok(change < 4 && r.travelled >= previous.travelled, name)
      assert.ok(Math.abs(r.speed - previous.speed) < 4)
      crossings.push({ from: previous.stage, to: r.stage, altitude: round(r.y), step: round(change), metres: round(r.travelled) })
      if (options.evidence) await capture('crossing-' + crossings.length)
    }
  }
  await steer()
  if (options.watch) assert.ok(taken.has('trail'), 'No passage on ' + options.watch)
  assert.equal(points.length, checks.length, 'Checkpoint missed on ' + name)
  if (options.evidence || options.queue) await capture('queue')
  const result = {
    from: short(plan.begin), to: end === graph.restaurant ? end.name : short(end), flights, metres: round(r.travelled - before.travelled),
    maxDeviation: round(maxError), peakKmh: round(peak * 3.6), seconds: round(r.time - before.time),
    signs, crossings, gallery, gates, trace: [...trace], hubs: visited, prompt: r.prompt, altitude: round(r.y),
    ...(slalom && { margins: slalom.margins.map(round) }),
    ...(points.length && { points }),
  }
  if (options.stop) return result
  assert.ok(graph.boarding(r.x, r.s, end.id) === end, name)
  if (options.board) await options.board()
  else await page.keyboard.press('e')
  const exit = await step(page, 34)
  assert.equal(exit.exit, end.exit.id, JSON.stringify(exit))
  assert.equal(exit.leg, r.leg + 1)
  assert.equal(exit.boardings, r.boardings + 1)
  assert.ok(exit.time - r.time < .05 && exit.travelled - r.travelled < 1)
  assert.equal(exit.air, 0)
  assert.ok(Math.abs(exit.ground - exit.y) < .05)
  assert.ok(Math.hypot(exit.x - end.to.point[0], exit.s - end.to.point[1]) < 1)
  if (options.evidence) await capture('exit')
  return { ...result, exit: exit.exit, unload: round(exit.y), boarded: exit.boardings }
}

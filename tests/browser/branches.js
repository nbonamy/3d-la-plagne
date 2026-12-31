import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { session, shot, step, record, output } from './session.js'
import { choose, traverse } from './ski.js'
import { graph } from '../../tools/mountain.js'
import { through } from '../routes.js'

// Independent station-to-station tests fill any gaps in the named ski
// routes. Count the simulator's actual assigned line, never the projected
// itinerary. Reuse an earlier sweep only for the exact same build.
export async function branches({ engine = 'chromium', basic = true, ride = 'skis', sweep } = {}) {
  const name = [engine, basic ? 'basic' : 'hdr', ride, 'branches'].join('-')
  const file = output + '/' + name.replace(/branches$/, 'sweep') + '.json'
  if (!sweep && process.env.BUILD_ID && existsSync(file)) {
    const data = JSON.parse(readFileSync(file, 'utf8'))
    if (data.passed && data.build === process.env.BUILD_ID) sweep = data
  }
  const seen = new Set(sweep?.runs.flatMap(row => row.trace) ?? [])
  if (sweep) {
    assert.ok(sweep.passed && !seen.has(undefined))
    assert.equal(sweep.info.state.ride, ride)
  }
  const plans = [...graph.edges.values()].map(e => [e.id, through(e.id)])
    .sort((a, b) => b[1].edges.length - a[1].edges.length)
  const ctx = await session({ engine, width: 820, height: 508 })
  const { page, info } = ctx
  const report = { info, fromSweep: seen.size, runs: [] }
  let key
  try {
    await ctx.landing({ basic })
    await ctx.play(ride)
    async function run(id, plan, options) {
      await choose(page, 'lift', plan.begin.id, true)
      const r = await step(page, 17)
      assert.equal(r.exit, plan.begin.exit.id, id)
      key = name + '-' + id.replace('/', '-')
      const row = await traverse(page, plan, key, { boardAt: 3, ...options })
      assert.equal(row.boarded, report.runs.length + 1)
      for (const path of row.trace) seen.add(path)
      report.runs.push({ id, ...row })
      report.total = seen.size
      console.log(key, row.metres, row.to, seen.size, row.trace.includes(id) ? 'OK' : 'recheck')
      ctx.check()
      record(name, report)
    }
    // At a fork the rider can briefly have the neighbouring path assigned.
    // Take a slower second pass to catch a missed short section.
    for (const options of [{}, { interval: 83, cruise: 12 }]) {
      for (const [id, plan] of plans) if (!seen.has(id)) await run(id, plan, options)
    }
    const missing = [...graph.edges.keys()].filter(id => !seen.has(id))
    assert.deepEqual(missing, [])
    assert.equal(report.total, graph.edges.size)
    report.passed = true
    record(name, report)
    return report
  } catch (error) {
    await shot(page, key + '-error').catch(() => {})
    console.error(name, key, info.errors)
    throw error
  } finally { await ctx.close() }
}

import assert from 'node:assert/strict'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { chromium, webkit } from 'playwright'

export const output = '.check/evidence'
export const url = 'http://127.0.0.1:' + (process.env.PORT || 4194) + '/'

export function record(name, data) {
  if (process.env.BUILD_ID) data.build = process.env.BUILD_ID
  writeFileSync(output + '/' + name + '.json', JSON.stringify(data, null, 2) + '\n')
}

// Bind a read-only instrument to Snow Sim's own ski-day log. Each action
// below still has to go through the public keyboard or touch controls.
function instrument(followGuests) {
  const put = WeakMap.prototype.set
  WeakMap.prototype.set = function (key, value) {
    const saved = put.call(this, key, value)
    if (value?.boardings === 0 && value.lifts instanceof Set && key?.course?.network) {
      WeakMap.prototype.set = put
      const $ = selector => document.querySelector(selector)
      window.downhill = () => {
        const { x, s, y, speed, heading, turn, time, leg, exit, line, label, travelled, air, stumble, dining } = key
        return {
          x, s, y, speed, heading, turn, time, leg, exit, line, label, travelled, air, stumble, dining,
          ground: key.course.ground(x, s), boardings: value.boardings, gates: $('#run-stat').textContent,
          vertical: value.vertical, sign: $('#piste').hidden ? '' : $('#piste span:last-child').textContent,
          grade: $('#piste span').dataset.colour, prompt: $('#board').hidden ? '' : $('#board span').textContent,
          stage: $('#run-caption').textContent.replace(/ · $/, ''), directions: $('#guide').textContent.trim(),
          guests: followGuests ? JSON.parse(localStorage.getItem('la-plagne.passport.v1'))?.guests : undefined,
        }
      }
    }
    return saved
  }
}

export const snapshot = page => page.evaluate(() => window.downhill())
export const book = page => page.evaluate(() => JSON.parse(localStorage.getItem('la-plagne.passport.v1')))
export async function step(page, ms = 84) {
  await page.clock.fastForward(ms)
  return snapshot(page)
}
export async function shot(page, name) {
  const png = await page.screenshot({ path: output + '/' + name + '.png', timeout: 30000 })
  if (process.env.BUILD_ID) {
    const hash = createHash('sha256').update(png).digest('hex')
    appendFileSync(output + '/' + process.env.BUILD_ID + '.tsv', name + '\t' + hash + '\n')
  }
}

export async function session({ engine = 'chromium', phone = false, clock = true, width, height, followGuests = false, relay = false } = {}) {
  const device = phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}
  const viewport = { width: width ?? (phone ? 393 : 1360), height: height ?? (phone ? 852 : 820) }
  const browser = engine === 'webkit' ? await webkit.launch() :
    await chromium.launch({ args: process.platform === 'darwin' ? ['--use-angle=metal'] : [] })
  const info = { engine, version: browser.version(), phone, viewport, requests: 0, mocked: [], errors: [] }
  const context = await browser.newContext({ ...device, viewport, serviceWorkers: 'block', acceptDownloads: true })
  context.setDefaultTimeout(18000)
  mkdirSync(output, { recursive: true })
  context.on('weberror', evt => info.errors.push(evt.error().stack ?? evt.error().message))
  context.on('response', r => {
    if (!r.ok() && r.status() !== 304) info.errors.push([r.status(), r.url()])
  })
  const room = url.replace('http:', 'ws:') + 'la-plagne-room'
  await context.routeWebSocket(target => !relay || target.href !== room, socket => {
    info.mocked.push('WebSocket')
    socket.close()
  })
  await context.route('**/*', route => {
    const req = route.request()
    const { origin, pathname } = new URL(req.url())
    if (origin !== new URL(url).origin) {
      info.errors.push('Blocked off-site request ' + req.url())
      return route.abort()
    }
    if (pathname === '/api/analytics.js') {
      info.mocked.push(pathname)
      return route.fulfill({ contentType: 'text/javascript', body: 'export function analytics(name){ window.analyticsId = name; return null }' })
    }
    if (relay && req.method() === 'HEAD' && pathname === '/') return route.continue()
    if (req.method() !== 'GET' || /^\/(api\/|scores|la-plagne-room)/.test(pathname)) {
      info.mocked.push(req.method() + ' ' + pathname)
      return req.method() === 'HEAD' ? route.fulfill({ status: 200, body: '' }) : route.fulfill({ json: { scores: [] } })
    }
    info.requests++
    return route.continue()
  })
  await context.addInitScript(instrument, followGuests)
  const page = await context.newPage()
  if (relay) page.on('websocket', socket => { info.relay = socket.url() === room })
  if (clock) await page.clock.install()
  const press = selector => phone ? page.tap(selector) : page.click(selector)
  async function landing({ start = '', basic = false } = {}) {
    const query = new URLSearchParams()
    if (basic) query.append('basic', '')
    if (start) query.append('start', start)
    await page.goto(url + '?' + query)
    await page.locator('#slopes[open]').waitFor()
    if (await page.isVisible('#welcome-map')) await press('#welcome-map')
    await page.waitForFunction(() => document.querySelector('#panorama').naturalWidth > 0)
    await page.evaluate(async () => {
      await document.querySelector('#panorama').decode()
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
  }
  async function play(ride = 'skis', mode = 'explore') {
    if (mode !== 'explore') await press('#modes [data-run="' + mode + '"]')
    await press('#rides [data-ride="' + ride + '"]')
    await press('#start')
    await page.waitForSelector('body[data-state="riding"], #error:not([hidden])', { timeout: 100000 })
    if (await page.isVisible('#error')) throw Error(await page.textContent('#error'))
    if (clock) await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 300))
    info.state = await page.evaluate(() => ({ ...document.body.dataset, id: window.analyticsId }))
    assert.equal(info.state.id, 'la-plagne')
    assert.equal(info.state.ride, ride)
    assert.equal(info.state.run, mode)
    return snapshot(page)
  }
  function check() {
    assert.ok(info.mocked.includes('/api/analytics.js'))
    assert.deepEqual(info.errors, [])
  }
  return { page, context, press, landing, play, info, check, close: () => browser.close() }
}

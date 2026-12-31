import assert from 'node:assert/strict'
import { session, shot, record, url } from './session.js'
import { queue } from '../routes.js'

// Exercise the offline SharedWorker in two tabs and the loopback Vite
// relay between Chromium and WebKit. All remote services stay disabled.
export async function party({ relay = false } = {}) {
  const name = relay ? 'loopback' : 'party'
  const options = { clock: false, width: 968, height: 622, relay }
  const ctx = await session(options)
  const { page: host, info } = ctx
  const peer = relay && await session({ ...options, engine: 'webkit' })
  const guest = relay ? peer.page : await ctx.context.newPage()
  const together = action => Promise.all([host, guest].map(action))
  const state = name => together(p => p.waitForSelector('body[data-state="' + name + '"]', { timeout: 90000 }))
  const departure = queue('montalbert'), high = queue('roche')
  assert.ok(departure.number > 63 && high.number > 63)
  try {
    await together(async page => {
      await page.goto(url + '?basic&start=montalbert')
      await page.locator('#slopes[open]').waitFor()
      if (await page.isVisible('#welcome-map')) await page.click('#welcome-map')
      await page.click('#multiplayer')
    })
    await host.click('#create-game')
    await host.locator('[data-room=host]').waitFor()
    assert.ok(await host.isDisabled('#start'))
    await guest.fill('#invite-code', await host.textContent('#room-code'))
    await guest.click('#join-game button')
    await guest.locator('[data-room=guest]').waitFor()
    await host.waitForSelector('#start:enabled')
    assert.ok(await guest.isDisabled('#start-search'))
    await host.click('#start')
    await state('riding')
    // Send a real boarding action from the guest. The upper bits of this
    // lift number have to make the round trip in the packed input stream.
    await guest.locator('#board').filter({ hasText: 'Montalbert downhill' }).waitFor()
    await guest.keyboard.press('e')
    await guest.locator('#board').filter({ hasText: 'Montalbert uphill' }).waitFor()
    await together(p => p.waitForFunction(() => /^2\.\d km$/.test(document.querySelector('#duel-gap').textContent)))
    const apart = await together(p => p.textContent('#duel-gap'))
    await shot(host, name + '-download')
    await guest.click('#board')
    await together(p => p.waitForFunction(() => /^\d+ m$/.test(document.querySelector('#duel-gap').textContent)))
    const back = await together(p => p.textContent('#duel-gap'))
    await host.keyboard.press('l')
    await host.click('#map-teleport')
    await host.click('#show-lifts')
    await host.click('[data-lift="' + high.id + '"]')
    await guest.locator('#duel-mark').filter({ hasText: high.exit.sign[1] }).waitFor()
    await shot(guest, name + '-golf')
    await guest.keyboard.press('Escape')
    await state('paused')
    assert.ok(await guest.isDisabled('#go'))
    await host.click('#slope')
    await state('welcome')
    await guest.click('#leave-lobby')
    await host.waitForSelector('[data-room=host] #start:disabled')
    await host.click('#leave-lobby')
    await together(p => p.waitForSelector('body:not([data-room]) #multiplayer'))
    ctx.check()
    if (relay) {
      peer.check()
      assert.equal(info.relay, true)
      assert.equal(peer.info.relay, true)
    } else assert.ok(info.mocked.some(x => x.startsWith('HEAD ')))
    assert.ok(!info.mocked.includes('WebSocket'))
    record(name, { info, peer: peer?.info, apart, back, partner: high.exit.sign[1], passed: true })
    console.log('Room', departure.number, apart, back, high.number, high.exit.sign[1])
  } catch (error) {
    await together(p => shot(p, name + (p === host ? '-host-error' : '-guest-error')).catch(() => {}))
    console.error(info.errors)
    throw error
  } finally {
    if (peer) await peer.close()
    await ctx.close()
  }
}

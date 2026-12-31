import { preview } from 'vite'
import { existsSync } from 'node:fs'
import { fingerprint, verifyPreview } from './fingerprint.js'
import { checkHubs } from './routes.js'

const board = { ride: 'board' }
const webkit = { engine: 'webkit' }
const jobs = {
  'map-chromium': ['map'],
  'map-webkit': ['map', webkit],
  'peaks-skis': ['peaks'],
  'peaks-board': ['peaks', { ...webkit, ...board, basic: true }],
  scenes: ['scenes'],
  inventory: ['inventory'],
  'lesson-chromium': ['lesson', { engine: 'chromium', ...board }],
  'lesson-webkit': ['lesson', { ...webkit, ride: 'skis' }],
  'circuit-skis': ['circuit'],
  'connections-skis': ['connections'],
  'circuit-board': ['circuit', { ...board, basic: true }],
  'connections-board': ['connections', board],
  'circuit-webkit': ['circuit', { ...webkit, ...board }],
  'guide-skis': ['guide'],
  'guide-board': ['guide', { ...webkit, ...board }],
  'activities-skis': ['activities'],
  'activities-board': ['activities', { ...webkit, ...board }],
  nursery: ['nursery'],
  'nursery-board': ['nursery', { engine: 'chromium', ...board }],
  'phone-webkit-hdr': ['phone'],
  'phone-webkit-basic': ['phone', { basic: true, ride: 'skis', storm: false }],
  'phone-chromium-basic': ['phone', { engine: 'chromium', basic: true, ride: 'skis' }],
  'phone-chromium-hdr': ['phone', { engine: 'chromium' }],
  'village-chromium-basic': ['phone', { engine: 'chromium', basic: true, ...board,
    start: 'coches', via: 'montchavin', piste: 'montchavin/montchavin' }, 'village'],
  'village-chromium-hdr': ['phone', { engine: 'chromium', ride: 'skis',
    start: 'belle-plagne', via: 'ourson', piste: 'bellecote/ourson' }, 'village'],
  'village-webkit-basic': ['phone', { ...webkit, basic: true, ...board,
    start: 'belle-plagne', via: 'ourson', piste: 'bellecote/ourson' }, 'village'],
  'village-webkit-hdr': ['phone', { ...webkit, ride: 'skis',
    start: 'aiglon', via: 'eterlou', piste: 'champagny/bergerie' }, 'village'],
  'competition-skis': ['competition', { basic: false }],
  'competition-board': ['competition', { ...webkit, ...board }],
  party: ['party'],
  loopback: ['party', { relay: true }],
  'powder-skis': ['powder'],
  'powder-board': ['powder', board],
  'banks-skis': ['banks'],
  'banks-board': ['banks', board],
  'day-skis': ['day'],
  'day-board': ['day', board],
  'queue-skis': ['queue'],
  'queue-board': ['queue', board],
  'sweep-skis': ['sweep'],
  'branches-skis': ['branches'],
  'sweep-board': ['sweep', board],
  'branches-board': ['branches', board],
  stamps: ['stamps'],
}

const list = process.argv.slice(2)
if (list.includes('--list')) {
  console.log(Object.keys(jobs).join('\n'))
  process.exit()
}
const outDir = process.env.LA_PLAGNE_BUILD || 'dist'
if (!existsSync(outDir + '/index.html')) throw Error('Run npm run build first')
for (const name of list) if (!Object.hasOwn(jobs, name)) throw Error('Unknown test ' + name)
process.env.BUILD_ID = fingerprint(outDir)
console.log('Production files', process.env.BUILD_ID)
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
process.env.PORT = server.httpServer.address().port
const results = {}
try {
  await verifyPreview(outDir, process.env.PORT)
  for (const name of list.length ? list : Object.keys(jobs)) {
    const [job, opts = {}, run = job] = jobs[name]
    const ride = opts.ride || 'skis'
    const suite = await import('./browser/' + job + '.js')
    console.time(name)
    results[name] = await suite[run]({ ...opts, sweep: results['sweep-' + ride] })
    console.timeEnd(name)
    if (['circuit', 'connections'].includes(job) && opts.engine !== 'webkit') {
      const first = results['circuit-' + ride], second = results['connections-' + ride]
      if (first && second) {
        const count = checkHubs([...first.descents, ...second.descents])
        console.log(ride, count, 'shared junctions physically reached')
      }
    }
  }
} finally {
  await server.close()
}

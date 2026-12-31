import { snowEngine } from '@nbonamy/3d-engine-snow/vite.js'
import { snowSim } from '@nbonamy/3d-snow-sim/vite.js'
import area from './src/area.js'

// A local preview has no analytics service. Serve the tiny module the shared
// client expects, without bundling it into the game.
function offline(server) {
  server.middlewares.use('/api/analytics.js', (request, response) => {
    response.setHeader('Content-Type', 'text/javascript')
    response.end('export function analytics() { return null }')
  })
}

export default {
  plugins: [
    snowEngine(), snowSim(area),
    { name: 'local-analytics', configureServer: offline, configurePreviewServer: offline },
  ],
}

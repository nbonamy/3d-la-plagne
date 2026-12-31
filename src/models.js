import { paquebot, residence, snowfront, church } from './models/villages.js'
import { lookout, bridge, crystals, relay, cairn } from './models/peaks.js'
import { heart, wings } from './models/sculptures.js'
import { vanoise, tunnel, schoolBelt, canopy } from './models/engineering.js'
import { animal, cabin, squirrel, gnome } from './models/carvings.js'
import { fort, bison, sledge, sliding, mushrooms, spinner, snail, clock, banner, rail } from './models/parks.js'
import { refuges } from './models/terrace.js'

function sector(local) {
  const models = { ...refuges, schoolBelt, residence, cairn, chapel: church, ...local }
  return (builder, site, ...args) => {
    const draw = models[site.model]
    if (!draw) throw Error('Missing La Plagne scenery model ' + site.owner + '/' + site.model)
    draw(builder, site, ...args)
  }
}

export const decorations = {
  centre: sector({ heart, relay, ibex: animal, fort, bison, sledge, canopy, colorado: sliding }),
  aime: sector({ paquebot, church, cabin, clock, iceTrack: sliding }),
  bellecote: sector({ wings, snowfront, tunnel, spinner, snail }),
  live: sector({ live: lookout, bridge, crystals }),
  champagny: sector({ church, chamois: animal, banner }),
  montchavin: sector({ vanoise, squirrel, banner, rail }),
  montalbert: sector({ gnome, mushrooms }),
}

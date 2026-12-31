import trails from './trails.json' with { type: 'json' }
import sideHits from './banks.json' with { type: 'json' }
import { bellePlagne, practice } from './slalom.js'

const places = [
  {
    sector: 'centre', name: 'Plagne Centre', spot: 'La Poste des neiges', model: 'postOffice',
    point: ['ramy-ba6c35-3', 405, -24], clue: 'A letter from Grande Rochette is waiting on the left of Ramy.',
  },
  {
    sector: 'bellecote', name: 'Plagne Bellecôte', spot: 'The ice garden', model: 'crystal',
    point: ['leitchoums-93e46e-4', 90, -24], clue: 'Watch the snow sparkle on the left of Leitchoums.',
  },
  {
    sector: 'aime', name: 'Aime 2000', spot: 'Le conseil des Étroits', model: 'council',
    point: ['etroits-87ea32-1', 730, -23], clue: 'Find the snowmen huddled off the left of Étroits.',
  },
  {
    sector: 'live', name: 'Live 3000', spot: 'Chiaupe crystals', model: 'crystal',
    point: ['frete-c27809-10', 485, 24], clue: 'Keep right on Frête below the glacier station.',
  },
  {
    sector: 'champagny', name: 'Champagny', spot: 'The sun terrace', model: 'council',
    point: ['rossa-67dd7a-0', 450, 24], clue: 'The snowmen came for the sun. Look right on Rossa.',
  },
  {
    sector: 'montchavin', name: 'Montchavin', spot: 'Special delivery', model: 'sleigh',
    point: ['dos-rond-f5fce8-0', 320, -24], clue: 'Look left on Dos Rond for a reindeer taking a break.',
  },
  {
    sector: 'montalbert', name: 'Montalbert', spot: 'Letters from the forest', model: 'postOffice',
    point: ['grenouilles-ac4750-0', 355, -26], clue: 'Send a postcard from the left of Grenouilles.',
  },
]

const stadium = {
  id: 'cretier', name: 'Stade Jean-Luc Crétier', edge: 'aime/stade-jean-luc-cretier-3d0dfa-0',
  practice,
  poles: ['centre/stade-des-aollets', 'champagny/stade-de-champagny', 'montchavin/stade-leschaux'],
  gates: [
    [69, 1.8], [125, -2.4], [186, 3], [248, -2.4], [315, 3], [382, -3],
    [446, 2], [502, -1.6], [556, 1.8], [608, -1.6], [662, 2], [725, -2],
    [789, 3], [856, -3], [918, 2.4],
  ],
}

const sprint = {
  first: { id: 'bellecote/rm-colosses', name: 'Colosses', detail: 'Start in Plagne Bellecôte' },
  last: { id: 'centre/rm-funiplagne', name: 'Funiplagne', detail: 'Cross the plateau to Plagne Centre' },
  destination: 'Funiplagne', seconds: 165,
}

const hike = {
  id: 'bellecote/mio-summit', badge: 'mio-summit', name: 'Le belvédère', summit: 'Roche de Mio',
  pass: 'bellecote/carella-top', home: 'bellecote/rm-carella',
  crest: [[0, 0], [24, 6], [54, -3], [66, -33], [102, -69]],
  top: [[-48, 61], [-27, 38], [-9, 20], [0, 0]],
  bowl: [[2865, -1355], [2839, -1322], [2806, -1304], [2763, -1282], [2735, -1255], [2722, -1254]],
  forest: 400, clearing: 400, returnEdge: 'bellecote/mio-7c9d68-1', finish: 'bellecote/mio', destination: 'Mio',
}

export const restaurant = {
  id: 'centre/la-bergerie-cafe', owner: 'centre', name: 'La Bergerie', type: 'restaurant',
  model: 'bergerie', at: [-821, -303], front: 216, clearance: 18,
  exit: 'centre/link-bergerie-lunch-2', approaches: ['centre/link-bergerie-lunch-0'],
  dishes: [
    'Salade italienne', 'Tartiflette', 'Fromages de Savoie',
    'Tartelette myrtille', 'Fondant au chocolat', 'Chocolat chaud',
  ],
  links: [],
}

export const activities = { trails, places, sideHits, stadium, stadiums: [bellePlagne], sprint, hike, restaurant }

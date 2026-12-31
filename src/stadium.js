import { pin } from './projection.js'

// Same ground as Explore. The arch sits 61 m above the join with the
// Plagne Centre apron. The start and timing line use projected metres.
export const stadium = {
  id: 'cretier',
  name: 'Jean-Luc Crétier',
  resort: 'La Plagne',
  country: 'France',
  hint: 'Drop below Bécoin. Hold your line over the roll and accelerate into Plagne Centre.',
  at: pin(-3026.1, -304.7, 2334),
  altitude: 2334,
  terrain: 'la-plagne/cretier.bin',
  texture: 'la-plagne/cretier.webp',
  finish: 956,
  finishName: 'Plagne Centre',
  signs: [[0, 'Jean-Luc Crétier', 'red']],
  welcomes: [[895, 'Plagne Centre', -1]],
  shoulders: [[0, 130, 9], [130, 403, 13], [403, 680, 18], [680, 876, 11], [876, 1072, 6]],
  nets: [[57, 134, -1], [205, 329, 1], [442, 527, -1], [721, 819, 1], [872, 947, -1], [872, 947, 1]],
  park: [[114, -.05, 2.85], [300, -.12, 3.2], [468, .08, 3.4], [639, -.14, 3.2], [801, 0, 2.85]],
}

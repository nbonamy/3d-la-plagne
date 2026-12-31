import { stadium } from './stadium.js'
import { activities } from './activities.js'
import domain from './domain.json' with { type: 'json' }
import peaks from './peaks.json' with { type: 'json' }
import { project } from './projection.js'

export default {
  ...domain,
  ...activities,
  tour: { [stadium.id]: stadium },
  traffic: {
    routes: [['centre/mira-b677e3-1'], ['montchavin/mont-blanc-d5932f-10']],
    summit: 'centre/mira-b677e3-1',
    pullOff: 'centre/mira-b677e3-7',
    quiet: ['mont-de-la-guerre', 'rochu', 'derochoir'],
    continuation: {
      'centre/link-edb150-1': 'centre/link-27a0d1-0',
      'montchavin/link-33357b-1': 'montchavin/link-33357b-4',
    },
  },
  badges: {
    villages: {
      name: 'Little turns', icon: 'lift',
      clue: 'Ride a beginner lift in each of the eleven ski villages.',
      items: [
        ['indiens', 'Plagne Centre'], ['biquet', 'Plagne Villages'], ['solu', 'Plagne Soleil'],
        ['stade', 'Plagne Aime 2000'], ['praconduit', 'Plagne 1800'],
        ['ourson', 'Plagne Bellecôte'], ['tapis-belle-plagne', 'Belle Plagne'],
        ['aiglon', 'Champagny-en-Vanoise'], ['tk-montalbert', 'Plagne Montalbert'],
        ['patinoire', 'Les Coches'], ['sucette', 'Montchavin'],
      ].map(([slug, detail]) => {
        const { name, lift } = domain.starts.find(s => s.id === slug)
        return { set: 'lifts', id: lift, name, detail }
      }),
    },
    valleys: {
      name: 'Four valley stations', icon: 'lift',
      clue: 'Ride up from Champagny, La Roche, Montchavin and Montalbert.',
      items: [
        { set: 'lifts', id: 'champagny/rm-champagny', name: 'Champagny', detail: 'Below Les Bois' },
        { set: 'lifts', id: 'montalbert/rm-roche', name: 'La Roche', detail: 'Below Edmond Blanchoz' },
        { set: 'lifts', id: 'montchavin/rm-montchavin', name: 'Montchavin', detail: 'Down past Les Coches' },
        { set: 'lifts', id: 'montalbert/rm-montalbert', name: 'Montalbert', detail: 'At the foot of Pravendue' },
      ],
    },
    cirque: {
      name: 'The high cirque', icon: 'peaks', clue: 'Follow every marked run in the Live 3000 bowl.',
      items: [
        ['combe', 'Combe', 'Glaciers 2'],
        ['bellecote', 'Bellecôte', 'Glaciers 2'],
        ['rochu', 'Rochu', 'Glaciers 2'],
        ['frete', 'Frête', 'Col de la Chiaupe'],
        ['lanche-ronde', 'Lanche Ronde', 'Chalet de Bellecôte'],
        ['derochoir', 'Dérochoir', 'Below Frête'],
      ].map(([slug, name, detail]) => ({ set: 'pistes', name, id: 'live/' + slug, detail })),
    },
    'mio-summit': { approach: 'At the top of Carella, press E to climb Roche de Mio.' },
    gallery: {
      name: 'Seven views of La Plagne', icon: 'camera',
      clue: 'Photograph a landmark in every sector. Frame each one from within 35 m.',
      items: domain.gallery,
    },
    frames: {
      name: 'Heart and wings', icon: 'camera',
      clue: 'Photograph the metal heart on Grande Rochette and the wings at Arpette.',
      items: domain.frames,
    },
    crossing: {
      name: 'Two sides of the valley', icon: 'lift', clue: 'Take the Vanoise Express over the Ponturin and back.',
      items: [
        { set: 'lifts', id: 'montchavin/rm-vanoise-express', name: 'Montchavin to Peisey', detail: 'Above Les Coches' },
        { set: 'lifts', id: 'montchavin/rm-vanoise-peisey', name: 'Peisey to Montchavin', detail: 'Cross the apron at Plan Peisey' },
      ],
    },
  },
  id: 'la-plagne',
  name: 'La Plagne',
  country: 'France',
  project,
  peaks,
  defaultStart: 'funiplagne',
  texture: new URL('./relief.webp', import.meta.url).href,
  prominent: ['funiplagne', 'roche-de-mio-2', 'glaciers-2', 'arpette', 'becoin', 'champagny',
    'montalbert', 'montchavin', 'vanoise-express', 'dos-rond', 'blanchets', 'verdons-sud'],
  welcome: 'Start on Mira at Grande Rochette. Follow the blue signs to Plagne Centre or cross the ridge to Champagny. Press L to pick your next lift.',
}

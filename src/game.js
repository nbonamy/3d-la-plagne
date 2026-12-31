import { startGame } from '@nbonamy/3d-snow-sim/game.js'
import area from './area.js'
import { decorations } from './models.js'
import { tableView } from './models/terrace.js'
import { arrangeLabels } from './map-labels.js'
import { encounters } from './visitors.js'
import './game.css'

startGame({ ...area, decorations, tableView, encounters }).then(arrangeLabels)

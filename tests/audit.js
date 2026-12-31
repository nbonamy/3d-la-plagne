import { graph, catalog } from '../tools/mountain.js'
import { treasures } from '@nbonamy/3d-snow-sim/explore/adventure/trail.js'
import { search } from '@nbonamy/3d-snow-sim/explore/routing.js'
import { short, through, approach, queue } from './routes.js'

// One real descent through the star on each named run. Add the other ski
// activities and any boarding directions not already visited along the way.
export function audit() {
  const finds = treasures(graph).all
  const lines = new Set(finds.map(t => t.edge))
  for (const id of Object.keys(catalog.mapPistes)) {
    const edges = [...graph.edges.values()].filter(e => e.piste === id)
    lines.add(edges.sort((a, b) => b.length - a.length)[0])
  }
  const descents = [...lines].map(edge => {
    const plan = through(edge.id)
    const goals = finds.filter(t => t.edge === edge).map(t => [t.secret ? 'secrets' : 'stars', t.id])
    if (catalog.pistes[edge.piste]) goals.push(['pistes', edge.piste])
    return { plan, id: edge.id, edge, goals }
  })
  for (const end of graph.queues) {
    if (descents.some(row => row.plan.end === end)) continue
    const plan = { ...approach(end), end }
    descents.push({ id: 'station/' + short(end), plan, goals: [] })
  }
  return descents
}

// Visit all the targets in a single outing from Grande Rochette. Go to the
// closest outstanding target, allowing transfers en route. A fixed cost
// for transfers favours continuing on snow. Split only at real boardings.
export function grandTour() {
  const pending = new Set([...audit().filter(item => item.edge).map(item => item.edge), ...graph.queues])
  const home = queue('funiplagne')
  const cost = part => part.segments ? part.length : 900
  const next = node => [...node.out, ...node.lifts].find(part => pending.has(part))
  const route = []
  let at = home.to
  while (pending.size) {
    const { destination, route: way } = search(at, next, cost)
    const part = next(destination)
    route.push(...way, part)
    pending.delete(part)
    at = part.to
  }
  route.push(...search(at, node => node === home.from, cost).route, home)
  const plans = []
  let begin = home, edges = []
  for (const part of route) {
    if (part.segments) edges.push(part)
    else {
      plans.push({ begin, edges, end: part })
      begin = part
      edges = []
    }
  }
  return plans
}

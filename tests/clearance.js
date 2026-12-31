import { Box3, Triangle } from 'three'
import { createModelBuilder } from '@nbonamy/3d'
import { graph, course } from '../tools/mountain.js'
import { lifts } from '@nbonamy/3d-snow-sim/tour/lifts.js'

function* centrelines() {
  for (const edge of [...graph.edges.values(), graph.hike]) {
    const count = Math.ceil(edge.length)
    for (let i = 0; i <= count; i++) {
      const along = i * edge.length / count
      const { e: x, n } = edge.at(along)
      yield { edge, along, x, n }
    }
  }
}

// A route can pass well under a cable, terminal or tunnel. Compare an
// upright skier with the actual triangles, including enclosed supports.
export function clearance(radius, points = centrelines()) {
  const cache = new Map()
  const cell = v => Math.floor(v / 8)
  const key = (i, j) => i * 8192 + j
  for (const { edge, along, x, n } of points) {
    const z = -n, y = course.ground(x, n)
    const id = key(cell(x), cell(z))
    if (!cache.has(id)) cache.set(id, [])
    cache.get(id).push({ x, y, z, edge, along })
  }
  return geometry => {
    const { index, attributes: { position } } = geometry
    const tri = new Triangle(), bounds = new Box3(), skier = new Box3()
    const hits = new Set()
    for (let k = 0; k < (index ? index.count : position.count); k += 3) {
      tri.setFromAttributeAndIndices(position, index ? index.getX(k) : k,
        index ? index.getX(k+1) : k+1, index ? index.getX(k+2) : k+2)
      const { min, max } = bounds.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
      for (let i = cell(min.x-radius); i <= cell(max.x+radius); i++)
        for (let j = cell(min.z-radius); j <= cell(max.z+radius); j++) {
          const points = cache.get(key(i, j))
          if (!points) continue
          for (const p of points) {
            const { x, y, z } = p
            if (x + radius < min.x || z + radius < min.z || x - radius > max.x || z - radius > max.z ||
                y + 2.45 < min.y || y + .14 > max.y) continue
            skier.min.set(x-radius, y+.14, z-radius)
            skier.max.set(x+radius, y+2.45, z+radius)
            if (skier.intersectsTriangle(tri)) hits.add(p)
          }
        }
    }
    return [...hits]
  }
}

export function liftMesh(lift) {
  const builder = createModelBuilder(1)
  lifts({ ...builder, movable() {} }, { ...course, lifts: [lift] }, () => {}, false)
  return builder.finish().geometry
}

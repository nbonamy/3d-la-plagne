import { followCamera } from '@nbonamy/3d-engine-snow/camera.js'
import { start as startRun } from '@nbonamy/3d-snow-sim/run.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { createModelBuilder } from '@nbonamy/3d'
import { graph, course } from '../tools/mountain.js'
import { resort } from '@nbonamy/3d-snow-sim'
import { signAtlas } from '@nbonamy/3d-snow-sim/tour/signs.js'
import { spans } from '@nbonamy/3d-snow-sim/tour/lifts.js'
import { localGround } from '@nbonamy/3d-snow-sim/explore/decor.js'
import { nearSegment } from '@nbonamy/3d-snow-sim/explore/graph.js'
import { loadingSigns } from '@nbonamy/3d-snow-sim/explore/lift-signs.js'
import { markers } from '@nbonamy/3d-snow-sim/explore/scenery.js'
import { trainingLines } from '@nbonamy/3d-snow-sim/explore/stadium.js'
import { townscape } from '@nbonamy/3d-snow-sim/explore/valley.js'
import { photoSubjects } from '@nbonamy/3d-snow-sim/explore/adventure/lens.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { decorations } from '../src/models.js'
import { tableView } from '../src/models/terrace.js'
import { clearance, liftMesh } from './clearance.js'
import { gateLine, through, tour, leg } from './routes.js'
import { begin, drive } from './rider.js'

const { ground } = course
function model(site, night) {
  const b = createModelBuilder(1)
  const [e, n] = site.at, yaw = (180 - (site.front ?? 180)) * Math.PI / 180
  // Match the narrow API exposed by streamed tiles. Sign faces have
  // negligible depth, model them as a 1 cm slab for clearance probes.
  const tile = { group: b.group, box: b.box, cyl: b.cyl, rod: b.rod, emit: b.emit }
  const sign = (x, y, z, w, h) => {
    assert.ok(site.name)
    b.box(x, y, z, w, h, .01, [1, 1, 1, 8])
  }
  b.group(e, ground(e, n), -n, yaw, () => {
    decorations[site.owner](tile, site, sign, night, localGround(ground, e, n, yaw))
  })
  const { geometry } = b.finish()
  assert.ok(geometry.attributes.position.count > 0, site.model)
  geometry.computeBoundingBox()
  assert.ok(Number.isFinite(geometry.boundingBox.max.y))
  return geometry
}

const shapes = new Map(graph.sites.map(s => [s, model(s, false)]))
test('Live 3000 has level planks and continuous decks above the ridge', () => {
  for (const [model, lane, run] of [['bridge', 1.25, 13.95], ['live', 2.73, 4.4]]) {
    const site = graph.sites.find(s => s.model === model)
    const mesh = new Mesh(shapes.get(site), new MeshBasicMaterial({ side: DoubleSide }))
    const [e, n] = site.at
    const yaw = (180 - site.front) * Math.PI / 180
    const heights = []
    for (const x of [-lane, lane]) {
      for (let z = -run; z <= run; z += .25) {
        const u = e + x * Math.cos(yaw) + z * Math.sin(yaw)
        const v = n + x * Math.sin(yaw) - z * Math.cos(yaw)
        const ray = new Raycaster(new Vector3(u, ground(e, n) + 3.25, -v), new Vector3(0, -1, 0))
        const hit = ray.intersectObject(mesh)[0]
        assert.ok(hit && hit.point.y > ground(u, v), model + ' at ' + [u, v])
        heights.push(hit.point.y)
      }
    }
    assert.ok(Math.max(...heights) - Math.min(...heights) < .02, model + ' deck uneven')
  }
})

test('models render on snow at night and every label fits above the village strip', () => {
  const { labels, size, columns, rows, slots } = signAtlas(course)
  assert.ok(slots <= rows * columns)
  assert.equal(size, 4096)
  for (const [site, geometry] of shapes) {
    const night = model(site, true)
    assert.equal(night.attributes.position.count, geometry.attributes.position.count)
    if (site.name) assert.ok(labels.has('site/' + site.name))
    assert.ok(geometry.boundingBox.min.y < ground(...site.at) + 10)
  }
  for (const id of graph.lifts.keys()) assert.ok(labels.has('lift/' + id), id)
  for (const id of Object.keys(graph.pistes)) assert.ok(labels.has(id), id)
})

test('all loading signs have clear sightlines from each incoming lane or direct lift transfer', () => {
  const material = new MeshBasicMaterial({ side: DoubleSide })
  const meshes = [...shapes.values(), ...course.lifts.map(liftMesh)].map(g => {
    g.computeBoundingBox()
    return new Mesh(g, material)
  })

  // Four queues start directly at an unload pad with no incoming ski lane.
  // Use the follow camera's offset at arrival as the viewpoint there.
  function transfer(lift) {
    const scene = { camera: new PerspectiveCamera(55, 1.6, .1, 200), reset() {} }
    const cam = followCamera({ course })
    const r = startRun('explore', course, 'skis')
    course.place(r, lift.from.arrivals[0].exit)
    cam.update(scene, r, cam.begin(scene, r), r.time, 1 / 60)
    return scene.camera.position
  }

  function clear(eye, target, nearby) {
    const beam = target.clone().sub(eye)
    const reach = beam.length()
    const ray = new Raycaster(eye, beam.normalize(), 0, reach)
    if (ray.intersectObjects(nearby).length) return false
    const p = new Vector3()
    for (let d = 1; d <= reach; d++) {
      ray.ray.at(d, p)
      if (ground(p.x, -p.z) > p.y) return false
    }
    return true
  }

  for (const { lift, e, n, h, face } of loadingSigns(graph, ground)) {
    const centre = new Vector3(e, h + 2.46, -n)
    const near = meshes.filter(m => m.geometry.boundingBox.distanceToPoint(centre) < 60)
    const points = [centre]
    // Sample all four corners of the printed area in Snow Sim's 5 × 1.25 m frame.
    for (const side of [-2.27, 2.27]) for (const top of [-.47, .47]) {
      points.push(new Vector3(e + side * Math.cos(face), h + 2.46 + top, -n + side * Math.sin(face)))
    }
    function visible(eye) {
      const bearing = Math.atan2(e - eye.x, n + eye.z)
      return Math.abs(Math.cos(bearing - face)) > .4 && points.every(p => clear(eye, p, near))
    }
    if (!lift.from.in.length) assert.ok(visible(transfer(lift)), lift.id)
    for (const edge of lift.from.in) {
      let seen = false
      for (let d = Math.min(36, edge.length); d >= 0 && !seen; d -= 1.5) {
        const p = edge.at(edge.length - d)
        seen = visible(new Vector3(p.e, ground(p.e, p.n) + 1.85, -p.n))
      }
      assert.ok(seen, edge.id + ' → ' + lift.id)
    }
  }
})

test('the two independent Vanoise cabins each have one pylon-free axis and galleries at both ends', () => {
  const trams = course.lifts.filter(l => l.type === 'cable_car' && l.id.includes('/rm-vanoise'))
  const galleries = graph.sites.filter(s => s.model === 'vanoise')
  assert.equal(trams.length, 2)
  assert.equal(galleries.length, 2)
  const cables = trams.map(l => spans(l, ground))
  for (const [i, cable] of cables.entries()) {
    assert.equal(cable.sides.length, 1)
    assert.equal(cable.line.length, 1)
    assert.equal(cable.gauge, 0)
    assert.ok(cable.length > 1800)
    assert.ok(resort.installations.custom.includes(trams[i].id))
    for (const { e, n, h } of cable.points) {
      const terminal = galleries.find(({ at }) => Math.hypot(e - at[0], n - at[1]) < 6)
      const roof = shapes.get(terminal).boundingBox.max.y
      assert.ok(roof > h && roof < h + 8)
    }
  }
  for (let i = 0; i <= 100; i++) {
    const [a, b] = cables.map((span, j) => span.line[0].point(j ? 1 - i/100 : i/100, 1))
    const gap = Math.hypot(a[0] - b[0], a[2] - b[2])
    assert.ok(gap > 7 && gap < 11)
  }
})

function checkStructures(probe) {
  function check(name, mesh) {
    const hits = probe(mesh)
    const lines = [...new Set(hits.map(p => p.edge.id))]
    assert.deepEqual(lines, [], 'Obstruction by ' + name + ' on ' + lines.join(', '))
  }
  for (const [site, geometry] of shapes) check(site.model + ' at ' + site.at, geometry)
  for (const lift of course.lifts) check(lift.id, liftMesh(lift))
  const valley = createModelBuilder(1)
  townscape(valley, course.terrain.blocks)
  check('village', valley.finish().geometry)
}

test('a skier fits down every centreline past pylons, buildings, belts and terminals', () => {
  checkStructures(clearance(1.6))
})

test('turns between slalom gates clear the actual poles, nets, buildings and lifts', () => {
  const points = []
  for (const edge of graph.edges.values()) {
    if (!edge.training || edge.from.in.some(e => e.piste === edge.piste)) continue
    const plan = through(edge.id)
    for (const ride of ['skis', 'board']) for (const steps of [12, 18]) {
      const before = points.length
      drive(begin(plan.begin, ride), passport(), plan, {
        ...gateLine(edge.id), steps,
        sample(r) {
          if (graph.edges.get(r.line)?.piste === edge.piste) points.push({ edge, x: r.x, n: r.s })
        },
      })
      assert.ok(points.length > before, edge.id)
    }
  }
  const probe = clearance(.65, points)
  checkStructures(probe)
  const builder = createModelBuilder(1)
  markers(builder, course, (b, key, x, y, z, w, h) => b.box(x, y, z, w, h, .01, [1, 1, 1, 8]), true)
  assert.deepEqual(probe(builder.finish().geometry).map(p => [p.edge.id, p.x, p.z]), [])
})

test('piste markers clear the next turn of a hairpin and each named run has its own disc', t => {
  const builder = createModelBuilder(1)
  const positions = new Set(), discs = new Map(), signs = new Set()
  const position = (e, n) => e.toFixed(5) + ',' + n.toFixed(5)
  let at
  markers({
    ...builder,
    group(x, y, z, angle, draw) {
      const previous = at
      at = position(x, -z)
      positions.add(at)
      builder.group(x, y, z, angle, draw)
      at = previous
    },
  }, course, (b, key, x, y, z, w, h) => {
    if (graph.pistes[key]) discs.set(at, key)
    if (key.startsWith('lift/')) signs.add(key.slice(5))
    b.box(x, y, z, w, h, .01, [1, 1, 1, 8])
  }, true)
  assert.deepEqual(new Set(discs.values()), new Set(Object.keys(graph.pistes)))
  assert.deepEqual(signs, new Set(graph.lifts.keys()))

  // Compare both shoulders with the actual group and panel positions. A
  // wide parallel bend can cover a pole even if a narrow link is closer.
  let candidates = 0, poles = 0, right = 0
  for (const edge of graph.edges.values()) {
    if (!edge.sign) continue
    for (let d = 23; d < edge.length - 9; d += 32) {
      const { e, n, bearing } = edge.at(d)
      const pair = [-1, 1].map(side => {
        const x = e + Math.cos(bearing) * edge.width / 2 * side
        const y = n - Math.sin(bearing) * edge.width / 2 * side
        const key = position(x, y)
        const clear = !graph.onPiste(x, y, 1) && !graph.hike.segments.some(s => nearSegment(s, x, y, 4))
        assert.equal(positions.has(key), clear, edge.id + ' at ' + d)
        candidates++
        if (clear) poles++
        return clear ? key : null
      })
      const first = pair.find(Boolean)
      const disc = (d - 23) % 160 === 0 && first
      for (const p of pair) if (p) assert.equal(discs.get(p), p === disc ? edge.piste : undefined, edge.id)
      if (disc && disc === pair[1]) right++
    }
  }
  t.diagnostic(poles + ' of ' + candidates + ' poles, ' + discs.size + ' discs including ' + right + ' on the right')

  const mesh = builder.finish().geometry
  const gates = trainingLines(graph, ground).filter(mark => mark.kind === 'gate')
  // Inside slalom poles can come within 2 m of the axis. Still check
  // those at body width, with full pole clearance everywhere else.
  const obstructions = clearance(2)(mesh).filter(({ edge, along }) =>
    !gates.some(g => g.edge === edge && Math.abs(g.s - along) < 4))
  assert.deepEqual(obstructions.map(p => [p.edge.id, p.along]), [])
  assert.deepEqual(clearance(.65)(mesh).map(p => [p.edge.id, p.along]), [])
})

test('the forest mask keeps trees off the ski lanes and their loading pads', () => {
  for (const edge of graph.edges.values()) {
    const steps = Math.ceil(edge.length / 2)
    for (let i = 0; i <= steps; i++) {
      const { e, n, bearing } = edge.at(i * edge.length / steps)
      for (const side of [-1.6, 0, 1.6]) {
        const cover = course.terrain.sample(e + side * Math.cos(bearing), n - side * Math.sin(bearing), true)
        assert.ok(cover < 0, edge.id)
      }
    }
  }
})

test('each local photo is achievable from the circuit and fails when the subject is out of frame', () => {
  const edges = tour.slice(1).flatMap((q, i) => leg(tour[i], q).edges)
  const camera = new PerspectiveCamera(54, 1.6, .6, 1000)
  const near = new Set()
  for (const [id, { at: [x, n], height }] of Object.entries(resort.photoTargets)) {
    const site = graph.sites.find(s => s.photo?.id === id)
    for (const edge of edges) {
      if (near.has(id) || edge.sector !== site.owner) continue
      for (let d = 0; d < edge.length; d += 1.5) {
        const p = edge.at(d)
        const dist = Math.hypot(p.e - x, p.n - n)
        if (dist > 31.5 || dist < 20) continue
        const rider = { x: p.e, s: p.n, course }
        camera.position.set(p.e, ground(p.e, p.n) + 2.5, -p.n)
        camera.lookAt(x, ground(x, n) + height, -n)
        camera.updateMatrixWorld()
        assert.ok(photoSubjects(rider, camera, { tiles: shapes }).targets.includes(id),
          id + ' is occluded on approach along ' + edge.id)
        camera.rotateY(Math.PI)
        camera.updateMatrixWorld()
        assert.ok(!photoSubjects(rider, camera, { tiles: shapes }).targets.includes(id))
        near.add(id)
        break
      }
    }
  }
  assert.deepEqual(near, new Set(Object.keys(resort.photoTargets)))
  const subjects = graph.sites.filter(site => site.photo && !site.photo.pair)
  assert.deepEqual(new Set(subjects.map(s => s.owner)), new Set(Object.keys(graph.catalog.sectors)))
  assert.equal(near.size, subjects.length + 2)
  assert.deepEqual(new Set(resort.badges.frames.items.map(s => s.id)), new Set(['heart', 'wings']))
  tableView(course, camera)
  const { x, y, z } = camera.position
  assert.ok(y > ground(x, -z) + 1.2 && y < ground(x, -z) + 6)
})

test('suspended carriers clear the roofs, including the Télémetro passage and four tram bays', () => {
  const paths = []
  for (const lift of course.lifts) {
    const { line, sides, surface, large } = spans(lift, ground)
    for (const span of line) for (const side of sides) {
      const steps = Math.ceil(span.d / 2)
      const reach = surface ? 3.5 : large ? 7.1 : 4.7
      for (let i = 0; i <= steps; i++) {
        const [x, y, z] = span.point(i / steps, side)
        paths.push({ x, y, z, reach, id: lift.id })
      }
    }
  }
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0)
  const material = new MeshBasicMaterial({ side: DoubleSide })
  const hits = new Set()
  for (const [site, geometry] of shapes) {
    const { min, max } = geometry.boundingBox
    const mesh = new Mesh(geometry, material)
    for (const { x, y, z, reach, id } of paths) {
      if (x < min.x || z < min.z || x > max.x || z > max.z || y - reach > max.y || y < min.y) continue
      ray.ray.origin.set(x, y, z)
      ray.far = reach
      if (ray.intersectObject(mesh).length) hits.add([site.name ?? site.model, site.at, id].join(' '))
    }
  }
  assert.deepEqual([...hits], [])
})

test('both portals leave the chase camera and rider in each other’s sight', () => {
  for (const [type, id, first, last] of [
    ['snail', 'bellecote/fun-slope-ca8514-3', 836, 879],
    ['tunnel', 'bellecote/tunnel-342768-0', 0, 139],
  ]) {
    const site = graph.sites.find(s => s.model === type)
    assert.ok(site, type)
    const mesh = new Mesh(shapes.get(site), new MeshBasicMaterial({ side: DoubleSide }))
    const e = graph.edges.get(id)
    const scene = { camera: new PerspectiveCamera(55, .46, .1, 200), reset() {} }
    for (const mode of ['follow', 'wide']) for (const direction of [1, -1]) {
      const cam = followCamera({ course })
      const r = startRun('explore', course, 'board')
      r.speed = 22
      for (let i = 0; i <= last - first; i++) {
        const d = direction > 0 ? first + i : last - i
        const { e: x, n: s, bearing } = e.at(d)
        Object.assign(r, { x, s, y: ground(x, s), time: i / 22, travelled: i, heading: bearing + (direction > 0 ? 0 : Math.PI) })
        cam.update(scene, r, cam.begin(scene, r, false, mode), r.time, 1 / 22)
        const eye = scene.camera.position
        const toward = new Vector3(x, r.y + 1.15, -s).sub(eye)
        const reach = toward.length()
        const ray = new Raycaster(eye, toward.normalize(), 0, reach)
        assert.equal(ray.intersectObject(mesh).length, 0, [type, d, direction, mode].join(' '))
        assert.ok(eye.y > ground(eye.x, -eye.z) + .5)
      }
    }
  }
})

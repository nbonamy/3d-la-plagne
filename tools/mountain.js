// Load the same packs as the browser with the registered local resort.
import '../src/setup.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { resort } from '@nbonamy/3d-snow-sim'
import { decode } from '@nbonamy/3d-snow-sim/tour/course.js'
import { buildNetwork } from '@nbonamy/3d-snow-sim/explore/graph.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { settlements } from '@nbonamy/3d-snow-sim/explore/valley.js'
import { valleyFloor } from '@nbonamy/3d-snow-sim/explore/landscape.js'

const asset = path => readFileSync(new URL('../public/' + resort.data + '/' + path, import.meta.url))
const json = path => JSON.parse(asset(path + '.json'))
export const catalog = json('catalog')
export const survey = json('survey')
const packs = { hub: json('foundation') }
for (const id of Object.keys(catalog.sectors)) {
  const dir = 'sectors/' + id + '/'
  packs[id] = { ...json(dir + 'network'), ...json(dir + 'scenery') }
}

export const terrain = decode(gunzipSync(asset('terrain.bin')))
export const graph = buildNetwork(catalog, survey, terrain.sample, packs)
terrain.floor = valleyFloor(gunzipSync(asset('valley-floor.bin')))
terrain.blocks = settlements(graph, terrain.sample, json('valley'))
export const course = openCourse(graph, terrain, resort.starts.find(s => s.id === resort.defaultStart).departure)

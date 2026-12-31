import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { join, relative } from 'node:path'

function files(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => relative(directory, join(entry.parentPath, entry.name)).replaceAll('\\', '/')).sort()
}

// Bind route observations to the exact build, including the static GIS data.
export function fingerprint(directory) {
  const hash = createHash('sha256')
  for (const path of files(directory)) {
    hash.update(path).update('\0').update(readFileSync(join(directory, path))).update('\0')
  }
  return hash.digest('hex').slice(0, 20)
}

// Check what a player receives from the preview, including both index
// pages, the terrain and files a particular test may not request.
export async function verifyPreview(directory, port) {
  let bytes = 0
  const paths = files(directory)
  for (const path of paths) {
    const url = new URL(path.replace(/index\.html$/, ''), 'http://127.0.0.1:' + port + '/')
    const response = await fetch(url, { redirect: 'error' })
    assert.ok(response.ok, path)
    const data = Buffer.from(await response.arrayBuffer())
    assert.ok(data.equals(readFileSync(join(directory, path))), path)
    bytes += data.length
  }
  console.log('Verified preview on port', port, paths.length, 'files,', bytes, 'bytes')
}

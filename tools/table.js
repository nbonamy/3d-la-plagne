import { readFileSync } from 'node:fs'

// The winter roster and the included browser observations use plain TSV.
export function readTable(file) {
  const [header, ...lines] = readFileSync(file, 'utf8').replace(/\r?\n$/, '').split(/\r?\n/)
  const fields = header.split('\t')
  return lines.map((line, i) => {
    const cells = line.split('\t')
    if (cells.length !== fields.length) throw Error(file + ' line ' + (i + 2) + ' has ' + cells.length + ' cells')
    return Object.fromEntries(fields.map((key, j) => [key, cells[j]]))
  })
}

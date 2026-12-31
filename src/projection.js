// Looking south into the Vanoise from the Tarentaise. Give central villages
// extra room on the paper map and keep the Champagny slopes visible behind the col.
export function project(e, n, z) {
  const x = -e + n * .12
  const y = n + e * .12 - .65 * (z - 2100)
  return [.51 + Math.atan(x / 5750) / 1.81, .47 + Math.atan(y / 6200) / 1.96]
}

export function pin(e, n, z) {
  return project(e, n, z).map(v => Math.round(v * 10000))
}

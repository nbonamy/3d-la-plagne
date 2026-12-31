// The altitude villages sit only a few hundred metres apart. On a
// zoomed-out map give the lift controls first choice of space.
const order = [
  'Plagne Centre', 'Champagny-en-Vanoise', 'Plagne Montalbert', 'Montchavin',
  'Plagne Bellecôte', 'Plagne Aime 2000', 'Live 3000', 'Belle Plagne', 'Les Coches', 'Plan Peisey',
  'La Roche', 'Plagne 1800', 'Plagne Villages', 'Plagne Soleil', 'La Plagne Vallée',
]
// On a pocket overview the central cluster shares half a dozen pins.
const compact = new Set(['Plagne Centre', 'Plagne 1800', 'Plagne Soleil', 'Plagne Villages', 'Plagne Aime 2000'])
function offsets(across, down, weight) {
  const values = []
  for (let x = -across; x <= across; x++) for (let y = -down; y <= down; y++) values.push([x, y])
  const distance = ([x, y]) => x * x * weight + y * y
  return values.sort((a, b) => distance(a) - distance(b))
}
const fullMap = offsets(6, 12, 4)
const pocketMap = offsets(14, 11, 1)

export function arrangeLabels() {
  const frame = document.querySelector('#domain')
  const labels = [...frame.querySelectorAll('#villages span')]
  labels.sort((a, b) => order.indexOf(a.textContent) - order.indexOf(b.textContent))

  for (const tag of labels) tag.dataset.village = tag.textContent
  function place() {
    const { width, height, x, y } = frame.getBoundingClientRect()
    if (!width || !height || !labels.length || labels[0].hidden) return
    const small = width < 525 && frame.classList.contains('overview')
    for (const tag of labels) {
      const village = tag.dataset.village
      const title = small && compact.has(village) ? village.slice('Plagne '.length) : village
      if (tag.textContent !== title) tag.textContent = title
    }
    const busy = []
    const controls = '.pin:not([hidden]), .pin[aria-pressed=true] b, #summit-search, #map-tools, #open-passport, #map-links, #rides, #slopes-title'
    for (const element of document.querySelectorAll(controls)) {
      const box = element.getBoundingClientRect()
      if (!box.width) continue
      busy.push([box.left - x, box.top - y, box.right - x, box.bottom - y])
    }
    const sizes = labels.map(tag => [tag.offsetLeft, tag.offsetTop, tag.offsetWidth, tag.offsetHeight])
    for (const [i, tag] of labels.entries()) {
      const [u, v, w, h] = sizes[i]
      tag.style.visibility = 'hidden'
      if (u < 0 || v < 0 || u > width || v > height) continue
      const xStep = small ? (w / 2 + h * 2) / 13 : w / 8
      const yStep = small ? h / 4 : h / 3
      for (const [side, row] of small ? pocketMap : fullMap) {
        const dx = Math.round(side * xStep), below = Math.round(row * yStep)
        const pad = Math.max(3, h / 3)
        const left = u + dx - w / 2 - pad, top = v + below - h / 2 - 2
        const right = left + w + pad * 2, bottom = top + h + 4
        if (top < 2 || bottom > height - 2 || left < 2 || right > width - 2) continue
        if (busy.some(([l, t, r, b]) => left < r && right > l && top < b && bottom > t)) continue
        busy.push([left, top, right, bottom])
        tag.style.translate = dx + 'px ' + below + 'px'
        tag.style.visibility = 'visible'
        break
      }
    }
  }

  // The simulator draws the panorama, then resolves groups of nearby pins.
  // Read once after each complete layout, including selection and pinch zoom.
  const watcher = new MutationObserver(place)
  watcher.observe(frame.querySelector('#routes'), { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden', 'style'] })
  watcher.observe(frame.querySelector('#panorama'), { attributes: true, attributeFilter: ['style'] })
  new ResizeObserver(place).observe(frame)
  document.fonts.ready.then(place)
}

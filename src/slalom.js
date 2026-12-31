// Distances along the piste and signed offsets to the inside pole, in metres.
// The outside pole is another seven metres out on the same side of the run.
export const bellePlagne = {
  id: 'belle-slalom', name: 'Stade de Belle Plagne',
  edge: 'bellecote/stade-de-belle-plagne-belleslalom-0',
  gates: [
    [42, 2.1], [68, -2.5], [92, 2.7], [113, -3],
    [144, 2.4], [170, -3.3], [194, 3], [216, -2.2], [237, 2.9], [260, -2.4],
    [285, 3.8], [312, -4], [337, 2.5], [360, -2.4], [381, 2.2], [404, -3.1],
    [430, 3.8], [457, -3.5], [481, 2.4], [502, -2.3], [523, 2.2], [546, -2],
  ],
  // Keep both finish posts above the merge with the Belle Plagne village run.
  finish: 577,
}

// Blue lanes have longer, shallower turns. The three single-pole courses
// have short combinations with extra room at bends and shared entrances.
export const practice = {
  'centre/stade-de-la-chevrette-d778ba-0': [
    [34, -2], [67, 2.2], [101, -2.2], [134, 2],
  ],
  'centre/stade-plagne-villages-villagesslalom-0': [
    [44, -2], [76, 2.2], [105, -2.2], [133, 2],
  ],
  'aime/stade-dromadaire-dromasl-0': [
    [47, 2], [79, -2.2], [109, 2.2], [140, -2],
    [177, 2.4], [208, -2.2], [239, 2.2], [267, -2],
  ],
  'centre/stade-des-aollets-aolletsslalom-0': [
    [45, 1.8], [88, -2], [110, 1.8], [130, -1.8], [150, 2], [170, -2.3],
    [193, 2], [215, -1.8], [235, 1.7], [255, -1.8],
    [277, 2.2], [302, -2.6], [325, 2.2], [348, -1.8],
  ],
  'champagny/stade-de-champagny-a63d9f-0': [
    [41, -2.4], [66, 2.2], [90, -2], [112, 1.8], [134, -2.2],
    [161, 2.7], [185, -2.4], [207, 2], [229, -2], [251, 2],
    [275, -2.3], [301, 2.8], [325, -2.6], [347, 2], [368, -2],
    [389, 2.5], [410, -2.2], [468, 2.3], [492, -2], [517, 2],
  ],
  'montchavin/stade-leschaux-leschaux-0': [
    [54, -1.8], [95, 2], [117, -2.2], [138, 2],
    [158, -1.7], [178, 1.8], [199, -2.3], [223, 2.6], [248, -2.4],
    [270, 2], [291, -1.8], [312, 2.1], [335, -2.4], [358, 2.3],
    [379, -1.8], [399, 1.8], [419, -1.9], [441, 1.8],
  ],
  'montchavin/stade-de-la-buffette-280381-0': [
    [45, 2.1], [76, -2.6], [105, 3.2], [135, -3], [166, 2.3],
    [194, -2.2], [220, 2.5], [247, -2.4], [274, 2.4], [307, -2.8],
    [338, 3.1], [369, -3], [400, 2.8], [433, -2.3], [461, 2.2],
    [486, -2.3], [511, 2.2], [539, -2.8], [569, 2.5], [600, -2.3],
  ],
  // Continue alternating across the two crossings at Montalbert. The
  // short final section carries only the finish before the sharp left.
  'montalbert/stade-de-montalbert-fc73b7-0': [
    [37, 2.1], [66, -2.4], [93, 2.2], [118, -2], [144, 2.4], [173, -2.5], [199, 2],
  ],
  'montalbert/stade-de-montalbert-fc73b7-6': [
    [26, -2.1], [56, 2.4], [84, -2.5], [113, 2.4], [141, -2.5],
    [168, 2.2], [193, -2], [219, 2.3], [246, -2],
  ],
  'montalbert/stade-de-montalbert-fc73b7-13': [],
}

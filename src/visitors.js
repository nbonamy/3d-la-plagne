// Each encounter follows a surveyed edge. Distances are measured along
// the centreline. The skier eases onto the shoulder at the end of the move.
function carve(edge, trigger, side, outfit, jump = false) {
  const at = trigger + 24
  return {
    edge, trigger, outfit, approachSpeed: 16, approachLimitToRider: true,
    approachLead: [{ speed: 6, metres: 17 }, { speed: 23, metres: 24 }],
    approach: [
      { from: trigger - 68, at: at - 68, offset: side * 4, yaw: -side * 9, roll: -side * 16 },
      { from: trigger - 33, at: at - 33, offset: -side * 5, yaw: -side * 8, tuck: .38 },
      { from: trigger - 16, at: at - 16, offset: -side * 6.1, yaw: side * 6, roll: side * 18 },
    ],
    powder: 1.77, powderScale: 1.55, powderDuration: .45,
    frames: [
      { t: 0, at, offset: -side * 3, yaw: side * 14, roll: side * 13, tuck: jump ? .89 : .44 },
      { t: .41, at: at + 6.4, offset: -side, yaw: side * 15, height: jump ? 1.13 : 0,
        leftReach: jump ? 1 : .15, rightReach: jump ? 1 : .15, pitch: jump ? -11 : 0 },
      { t: .84, at: at + 12.6, offset: side, yaw: side * 22, tuck: .78, roll: side * 7 },
      { t: 1.54, at: at + 21.3, offset: side * 5.2, yaw: side * 32, roll: -side * 13, tuck: .45 },
      { t: 2.01, at: at + 25.5, offset: side * 8.7, yaw: side * 85, roll: -side * 24, tuck: .6 },
      { t: 2.42, at: at + 26.4, offset: side * 9.1, yaw: side * 112 },
      { t: 3.03, at: at + 26.4, offset: side * 9.1, yaw: side * 131, leftReach: 1, rightReach: .4 },
      { t: 3.78, at: at + 26.4, offset: side * 9.1, yaw: side * 128 },
    ],
  }
}

export const encounters = [
  carve('centre/mira-b677e3-1', 118, 1, 'navy', true),
  carve('bellecote/arpette-7dabf9-26', 95, -1, 'coral'),
  carve('aime/edmond-blanchoz-db35f3-13', 244, -1, 'navy'),
  carve('live/combe-81729a-52', 637, -1, 'coral', true),
  carve('champagny/les-bois-026554-0', 532, 1, 'coral'),
  carve('montchavin/mont-blanc-d5932f-10', 218, -1, 'navy', true),
  {
    edge: 'montalbert/adrets-be7e35-14', trigger: 179, outfit: 'coral',
    approach: [
      { from: 55, at: 74, offset: -6, tuck: .58 },
      { from: 113, at: 139, offset: 4, roll: 22 },
      { from: 145, at: 169, offset: 6, roll: -23, yaw: -8 },
    ],
    powder: .95, powderScale: 2.65, powderDuration: .75,
    frames: [
      { t: 0, at: 203, offset: 2.2, yaw: -11, tuck: .83 },
      { t: .46, at: 210, offset: -.5, yaw: -26, pitch: 10, roll: -21, leftReach: .96 },
      { t: .92, at: 216, offset: -3.2, yaw: -36, roll: -51, sit: .61, rightReach: .92 },
      { t: 1.34, at: 220.5, offset: -5.3, yaw: -82, pitch: -28, roll: -78, sit: 1, feetUp: .85 },
      { t: 1.91, at: 224.3, offset: -7.5, yaw: -137, pitch: -39, roll: -25, sit: 1, feetUp: .6 },
      { t: 2.63, at: 226, offset: -8.1, yaw: -167, pitch: -8, sit: 1, leftReach: .36 },
    ],
    skis: {
      release: .97,
      left: [{ t: 1.52, at: 222, offset: -8.3, yaw: -72, height: .64 }, { t: 2.71, at: 229, offset: -10, yaw: -118 }],
      right: [{ t: 1.83, at: 225, offset: -2.6, yaw: 17, height: .44 }, { t: 3, at: 232, offset: -4.1, yaw: 65 }],
    },
  },
]

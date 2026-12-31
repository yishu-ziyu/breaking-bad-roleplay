import { Kit, PI, TAU } from './kit.ts'
import { Stage, brass, edge, group, ink, iron, paper, print, red, teal, tin, white } from './cityRoomSet.ts'
import {
  clock,
  deskPhone,
  documents,
  files,
  pencilCup,
  poster,
  rollingChair,
  terminal,
  vent,
  yucca,
} from './cityRoomProps.ts'

// Moulded turquoise vinyl with a single shared steel rail.
function seating(s: Stage, x: number, z: number, yaw: number, count: number) {
  const k = new Kit()
  k.box(iron, 0, 0.322, 0, count * 0.6, 0.09, 0.085)
  for (let i = 0; i < count; i++) {
    const a = (i - (count - 1) * 0.5) * 0.61
    const vinyl = i === 2 ? '#4b7772' : '#32645e'
    k.box(vinyl, a, 0.424, 0.038, 0.519, 0.095, 0.492, -0.001, -0.035)
    k.box('#416f68', a, 0.47, 0.025, 0.483, 0.022, 0.459)
    k.box(vinyl, a, 0.729, -0.213, 0.52, 0.462, 0.078, 0, -0.117)
    k.box('#4d7971', a, 0.733, -0.174, 0.484, 0.407, 0.013, 0, -0.117)
    k.bar(vinyl, [a - 0.243, 0.922, -0.232], [a + 0.243, 0.922, -0.232], 0.043)
    for (const d of [-1, 1]) {
      k.bar(tin, [a + d * 0.181, 0.33, 0], [a + d * 0.181, 0.338, -0.237], 0.019)
      k.bar(tin, [a + d * 0.181, 0.338, -0.237], [a + d * 0.181, 0.834, -0.291], 0.019)
      k.box('#aba58e', a + d * 0.291, 0.639, 0.008, 0.034, 0.027, 0.389)
      k.box(iron, a + d * 0.291, 0.653, 0.028, 0.055, 0.038, 0.395)
      k.bar(tin, [a + d * 0.291, 0.337, -0.074], [a + d * 0.291, 0.642, -0.111], 0.019)
    }
  }
  for (const d of [-1, 1]) {
    const u = d * (count * 0.306 - 0.21)
    k.bar(tin, [u, 0.08, 0], [u, 0.353, 0], 0.032)
    k.box(iron, u, 0.035, 0, 0.065, 0.053, 0.532)
  }
  group(s.scene, k, x, 0.006, z, yaw)
  s.contact(x, 0.009, z, yaw ? 1.18 : count * 0.94, yaw ? count * 0.94 : 1.18)
}
function counter(s: Stage) {
  const k = s.set
  const width = 3.62
  k.box('#869989', -0.072, 0.5, 0.156, width, 1, 0.498)
  for (let j = 0; j < 29; j++)
    k.box(j % 4 === 1 ? '#477871' : '#3a6762', -1.79 + j * 0.123, 0.487, 0.407, 0.119, 0.934, 0.066)
  for (const y of [0.088, 0.889]) k.box(teal, -0.072, y, 0.453, width, 0.079, 0.051)
  k.box(edge, -0.069, 0.974, 0.227, width + 0.14, 0.089, 0.891)
  k.box('#faf1d1', -0.069, 1.033, 0.221, width + 0.19, 0.057, 0.925)
  k.box('#ddbe89', -0.069, 0.958, 0.673, width + 0.16, 0.027, 0.024)
  // Cashier's recessed tray and a pen on its coiled tether.
  k.box(tin, 0.373, 1.067, 0.39, 0.475, 0.014, 0.324)
  k.box('#666558', 0.373, 1.077, 0.39, 0.433, 0.008, 0.27)
  k.box(white, 0.364, 1.085, 0.393, 0.18, 0.004, 0.219, 0.129)
  k.box('#b94236', 0.402, 1.088, 0.451, 0.062, 0.005, 0.021, 0.129)
  k.cyl(iron, 0.755, 1.083, 0.558, 0.049, 0.047)
  k.bar('#294243', [0.755, 1.101, 0.558], [0.8, 1.268, 0.586], 0.013)
  k.curve(
    ink,
    [
      [0.8, 1.262, 0.586],
      [0.884, 1.234, 0.503],
      [0.865, 1.077, 0.509],
      [0.769, 1.098, 0.56],
    ],
    0.004,
  )
  k.box('#a79b7a', -0.072, 2.391, 0.126, 3.765, 0.246, 0.428)
  const rail = '#a99678'
  for (const x of [-1.861, -0.772, 1.021, 1.712]) {
    k.box(rail, x, 1.709, 0.213, 0.052, 1.34, 0.092)
    k.box('#f9d99f', x - 0.019, 1.717, 0.264, 0.014, 1.335, 0.027)
  }
  for (const y of [2.234, 1.206]) k.box(rail, -0.072, y, 0.213, 3.62, 0.041, 0.072)
  s.glass(-0.073, 1.72, 0.225, 3.576, 0.994, 0, '#acc8bc', 0.103)
  // Talk-through grille punched in the divider.
  k.cyl('#b5a385', 0.39, 1.499, 0.283, 0.118, 0.042, 0.118, 24, 0, PI / 2)
  k.cyl('#5c5344', 0.39, 1.499, 0.309, 0.084, 0.014, 0.089, 24, 0, PI / 2)
  for (let i = 0; i < 6; i++) k.box('#b6ad90', 0.39, 1.448 + i * 0.02, 0.319, 0.134, 0.008, 0.006)
  for (const [x, n] of [
    [-1.323, 1],
    [1.35, 2],
  ]) {
    k.box(teal, x, 2.072, 0.279, 0.31, 0.27, 0.045)
    k.label(x, 2.07, 0.305, 0.26, 0.212, 0, '0' + n, white, teal, true)
  }
  k.box(teal, 0.448, 2.584, 0.284, 2.489, 0.473, 0.228)
  k.box('#dfca9f', 0.448, 2.584, 0.406, 2.44, 0.429, 0.018)
  const sign = s.art(
    0.448,
    2.584,
    0.418,
    2.4,
    0.404,
    (c, w, h) => {
      c.fillStyle = teal
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ba4a25'
      c.fillRect(0, 0, h, h)
      c.fillStyle = '#fff0cc'
      c.fillRect(h * 0.39, h * 0.14, h * 0.23, h * 0.72)
      c.fillRect(h * 0.14, h * 0.39, h * 0.72, h * 0.23)
      print(c, 'B I L L I N G', 0.577 * w, 0.54 * h, h * 0.79, w * 0.773, white)
    },
    { light: 0.48 },
  )
  s.focus(sign)
  s.lit.box('#f2ead1', -0.104, 2.248, 0.171, 3.11, 0.038, 0.19)
  s.pool(0.438, 2.696, 0.107, 3.74, 1.42, '#fff5ab', 0.096, 0)
  // Old insurance notices on the glass retain the pieces of tape.
  for (const x of [-1.495, -1.152]) {
    k.box('#ffedc3', x, 1.64, 0.288, 0.281, 0.392, 0.012, 0, 0, 0.037)
    for (let i = 0; i < 8; i++)
      k.box(i ? tin : red, x, 1.76 - i * 0.035, 0.298, i ? 0.218 : 0.164, 0.012, 0.006)
    k.box('#c4b188', x, 1.849, 0.299, 0.13, 0.047, 0.006, 0, 0, -0.045)
  }
  // Take-a-number dispenser. The paper is still hanging out.
  k.cyl(iron, 1.291, 1.086, 0.484, 0.125, 0.053)
  k.cyl('#a64729', 1.291, 1.207, 0.484, 0.043, 0.22)
  k.cyl('#a53b25', 1.291, 1.393, 0.484, 0.157, 0.145, 0.161, 18, 0, PI / 2)
  k.cyl('#eb5437', 1.291, 1.393, 0.56, 0.147, 0.022, 0.151, 18, 0, PI / 2)
  k.box('#a53324', 1.291, 1.295, 0.556, 0.29, 0.142, 0.211)
  k.box('#442824', 1.291, 1.267, 0.667, 0.151, 0.033, 0.014)
  k.box(paper, 1.291, 1.242, 0.706, 0.098, 0.006, 0.098, 0, 0.455)
  k.label(1.291, 1.421, 0.586, 0.217, 0.089, 0, 'TICKETS', white, red)
  documents(k, -0.585, 1.069, 0.451, 0.092, 0.24, 0.024)
  pencilCup(k, -0.916, 1.061, 0.489)
  k.box(teal, -1.507, 1.19, 0.41, 0.461, 0.259, 0.098)
  for (let i = 0; i < 3; i++)
    k.box([red, '#816333', white][i], -1.624 + i * 0.12, 1.38, 0.411, 0.11, 0.215, 0.042, 0, 0.15)
}

export function clinic() {
  const s = new Stage([-1.94, 1.48, 5.42, 0.419, 1.51, 0.14, 36.1], [10.97, 3.28, 7.82], 613)
  const k = s.set
  const sand = '#e4cc9c'
  s.shell('#cec09f', '#bdbaa5')
  s.sideWindow(3.46, sand, teal, 3.33, 0.602)
  k.box(sand, -3.437, 1.672, -0.08, 3.05, 3.34, 0.18)
  k.box(sand, 2.647, 1.672, -0.08, 1.787, 3.34, 0.18)
  k.box('#e4d5ad', -0.071, 2.805, -0.068, 3.68, 1.05, 0.25)
  for (const [x, w] of [
    [-3.42, 3.04],
    [2.62, 1.84],
  ]) {
    k.box('#728778', x, 0.658, 0.026, w, 1.318, 0.04)
    k.box(teal, x, 0.084, 0.061, w, 0.158, 0.061)
    k.box(teal, x, 1.31, 0.066, w, 0.114, 0.084)
    k.box('#e5c481', x, 1.311, 0.114, w, 0.024, 0.021)
  }
  // The open space on the other side of the hatch is a second, occupied room.
  k.box('#c5b58e', -0.084, 1.52, -1.961, 4.22, 3.15, 0.16)
  for (const d of [-1, 1]) k.box('#bbab8a', -0.086 + d * 1.873, 1.331, -0.92, 0.155, 2.631, 2.05)
  k.box('#b49e72', -0.091, 2.582, -0.858, 4, 0.16, 2.41)
  k.box('#967957', -0.147, 0.754, -0.463, 3.71, 0.058, 0.976)
  k.box('#58655f', -0.347, 1.54, -1.782, 2.885, 1.69, 0.245)
  for (let j = 0; j < 4; j++) {
    const y = 0.784 + j * 0.418
    k.box('#bf9e71', -0.35, y, -1.529, 2.89, 0.036, 0.438)
    files(k, s.rng, -1.696, y + 0.019, -1.341, 34, 0.078)
    k.box('#7f6b49', -0.54, y + 0.192, -1.525, 0.04, 0.383, 0.43)
  }
  for (const n of [-1.82, 1.097]) k.box('#9f835e', n, 1.551, -1.478, 0.045, 1.64, 0.401)
  terminal(
    s,
    -0.669,
    0.78,
    -0.421,
    -0.48,
    (c, w, h) => {
      c.fillStyle = '#335a58'
      c.fillRect(0, 0, w, h)
      for (let j = 0; j < 8; j++) {
        c.fillStyle = j === 0 ? '#e4ca7d' : '#c2e0c9'
        c.fillRect(w * 0.091, h * (0.127 + j * 0.097), w * (0.456 + 0.325 * Math.sin(j)), h * 0.039)
      }
    },
    '#b6ab84',
    0.656,
  )
  rollingChair(s, 0.308, -0.79, '#3f635e', -0.61)
  deskPhone(s, 1.15, 0.787, -0.216, -0.33)
  counter(s)
  seating(s, -2.853, 0.775, 0, 3)
  seating(s, 2.999, 1.97, -PI / 2, 3)
  seating(s, -1.092, 3.035, PI, 3)
  // A cloth bag forgotten on a waiting-room chair.
  k.box('#7c4225', -1.049, 0.637, 2.951, 0.32, 0.306, 0.174, 0.113)
  k.curve(
    '#4e311f',
    [
      [-1.18, 0.764, 2.898],
      [-1.109, 0.929, 2.88],
      [-0.951, 0.934, 2.898],
      [-0.914, 0.76, 2.884],
    ],
    0.013,
  )
  k.box(brass, -1.039, 0.702, 3.039, 0.052, 0.034, 0.012)
  yucca(s, 2.34, 0.015, 0.62, 1.54)
  poster(s, -2.612, 1.951, 0.103, 0.91, 1.18, 'WELLNESS')
  clock(s, 2.318, 2.442, 0.064, 0.253)
  k.box(teal, 2.64, 1.733, 0.068, 1.376, 0.372, 0.085)
  k.label(2.64, 1.733, 0.119, 1.286, 0.19, 0, 'EMERGENCY   →', white, teal, true)
  vent(k, -1.336, 2.906, 0.089, 0.72)
  k.cyl('#575043', -2.008, 0.492, 0.849, 0.044, 0.976)
  k.cyl('#373637', -2.008, 0.036, 0.849, 0.209, 0.061)
  k.box('#803522', -2.008, 1.165, 0.849, 0.086, 0.383, 0.191)
  k.box(red, -2.008, 1.333, 0.849, 0.393, 0.377, 0.037)
  k.label(-2.008, 1.335, 0.869, 0.303, 0.122, 0, 'NEXT', white, red)
  for (let j = 0; j < 3; j++) s.strip(-2.442 + 2.265 * j, 3.259, 1.713, 1.62, 0.53)
  s.strip(-0.143, 2.431, -1.12, 1.23, 0.279)
  s.light('#c7f9f1', 0.02, 2.081, -0.85, 2.16, 4.72, 1.27)
  s.light('#dffff7', 0.65, 2.862, 1.68, 3.05, 5, 1.39)
  s.light('#ffe4a6', -2.71, 2.748, 2.949, 2.66, 5.4, 1.4)
  // Cue light strip by the ticket booth, with a slight ageing fluorescent drift.
  const cue = s.light('#ff6632', 1.41, 2.018, 0.545, 0.163, 1)
  s.motion.push((t) => {
    cue.intensity = 0.157 + 0.018 * Math.sin(t * TAU * 0.64)
  })
  return s.finish([-1.94, 1.48, 5.42, 0.127, 1.544, 0.14, 36.1])
}

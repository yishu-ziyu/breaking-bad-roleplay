import * as T from 'three'
import { Kit, PI, TAU, select } from './kit.ts'
import type { XYZ } from './kit.ts'
import {
  Stage,
  brass,
  edge,
  group,
  ink,
  iron,
  paper,
  print,
  red,
  teal,
  tin,
  walnut,
  white,
} from './cityRoomSet.ts'
import { clock, documents, mug, rollingChair, vent } from './cityRoomProps.ts'

const shellBlue = '#364546',
  mahogany = '#663422',
  aluminium = '#b2ac97'
function speaker(k: Kit, x: number, y: number, z: number, scale: number) {
  k.box('#1d2022', x, y, z, 0.57 * scale, 0.83 * scale, 0.346 * scale)
  k.box(iron, x, y, z + 0.173 * scale, 0.529 * scale, 0.787 * scale, 0.03)
  for (const [oy, r] of [
    [0.208, 0.092],
    [-0.106, 0.208],
  ]) {
    for (const [offset, radius, color] of [
      [0, 1, ink],
      [0.017, 0.8, '#5f5347'],
      [0.026, 0.68, '#2c2828'],
      [0.036, 0.33, '#16181a'],
    ] as const)
      k.cyl(
        color,
        x,
        y + oy * scale,
        z + (0.201 + offset) * scale,
        r * radius * scale,
        0.037 * scale,
        r * radius * scale,
        22,
        0,
        PI / 2,
      )
  }
}
function airLamp(s: Stage) {
  const k = s.set
  const x = -0.035,
    y = 2.273,
    z = 0.264
  k.box('#352320', x, y, z, 1.536, 0.487, 0.186)
  k.box('#b57a4e', x, y, z + 0.103, 1.502, 0.452, 0.039)
  k.box('#4b211e', x, y, z + 0.129, 1.46, 0.435, 0.027)
  const sign = s.art(
    x,
    y,
    z + 0.153,
    1.405,
    0.382,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#a91409')
      g.addColorStop(0.42, '#fc3511')
      g.addColorStop(0.94, '#bd1007')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#fd9a43'
      c.lineWidth = h * 0.02
      c.strokeRect(h * 0.054, h * 0.048, w - h * 0.108, h * 0.904)
      c.shadowBlur = h * 0.097
      c.shadowColor = '#ffab54'
      print(c, 'ON  AIR', w * 0.502, h * 0.545, h * 0.841, w * 0.87, '#fff2c7')
    },
    { flat: true, quality: 740 },
  )
  s.focus(sign)
  const mat = sign.material as T.MeshBasicMaterial
  mat.color.setScalar(2.23)
  s.pool(x, y, z + 0.182, 2.838, 1.19, '#ff3c14', 0.408, 0)
  s.pool(x, y, z + 0.186, 1.981, 0.71, '#ff2f11', 0.2, 0)
  const glow = s.light('#ff421e', x + 0.15, y - 0.13, z + 0.445, 1.578, 2.746)
  s.motion.push((t) => {
    glow.intensity = 1.68 + Math.sin(t * 2.18) * 0.061
  })
  k.curve(
    ink,
    [
      [x - 0.646, 2.452, z],
      [x - 0.705, 2.631, 0.218],
      [x - 0.617, 2.832, 0.202],
      [x - 0.617, 3.163, 0.202],
    ],
    0.016,
  )
}
function booth(s: Stage) {
  const k = s.set
  const low = 0.884,
    high = 1.975
  k.box(mahogany, -0.724, 0.431, -0.068, 3.344, 0.877, 0.29)
  k.box(mahogany, -0.724, 2.666, -0.068, 3.344, 1.368, 0.34)
  k.box('#402d23', -0.724, 2.005, 0.124, 3.445, 0.128, 0.361)
  k.box(edge, -0.724, 1.937, 0.213, 3.415, 0.024, 0.159)
  k.box(walnut, -0.724, low, 0.111, 3.421, 0.118, 0.372)
  k.box(ink, -0.724, low + 0.076, 0.068, 3.382, 0.028, 0.281)
  for (const x of [-2.389, 0.956]) {
    k.box(edge, x, 1.418, 0.057, 0.084, 1.138, 0.255)
    k.box('#231a17', x, 1.418, 0.138, 0.106, 1.044, 0.061)
  }
  s.glass(-0.704, (high + low) * 0.5, 0.025, 3.36, 1.072, 0, '#567879', 0.19)
  // Lettering on the booth glass; the performance booth is also modelled.
  s.art(
    -1.267,
    1.52,
    0.108,
    1.196,
    0.654,
    (c, w, h) => {
      print(c, 'KABQ', 0.5 * w, 0.323 * h, 0.73 * h, w * 0.957, white)
      c.fillStyle = '#e77946'
      c.fillRect(w * 0.072, h * 0.668, w * 0.856, h * 0.056)
      print(c, '9 8 . 6   F M', w * 0.5, h * 0.878, h * 0.23, w * 0.846, '#f2d2a0')
    },
    { light: 0.5 },
  )
  k.box('#392823', -2.397, 1.444, -1.4, 0.235, 2.81, 2.78)
  k.box('#543023', 0.917, 1.353, -1.4, 0.163, 2.71, 2.78)
  k.box('#685047', -0.755, 0.733, -2.616, 3.39, 1.468, 0.19)
  k.box(walnut, -0.755, 2.411, -2.611, 3.39, 0.775, 0.18)
  k.box('#77523e', -0.755, 2.796, -1.193, 3.39, 0.15, 2.673)
  s.window(-0.745, 1.747, -2.583, 3.131, 0.596, 0, '#3e3232', 4, 0.43)
  k.box(edge, -0.752, 0.819, -1.299, 2.977, 0.082, 0.932)
  rollingChair(s, -0.107, -1.775, ink, 0.18)
  k.bar(iron, [0.571, 0.84, -1.191], [0.571, 1.77, -1.191], 0.022)
  k.bar(ink, [0.579, 1.74, -1.191], [-0.137, 1.563, -1.191], 0.024)
  k.cyl(aluminium, -0.102, 1.496, -1.17, 0.063, 0.174, 0.064, 14, 0, 0.037, -0.307)
  k.ball(ink, -0.123, 1.421, -1.179, 0.074)
  speaker(k, -1.943, 1.296, -1.361, 1)
  s.light('#ed9a49', -0.348, 1.953, -1.466, 2.08, 3.24)
}
function mixingDesk(s: Stage) {
  const x = 0.18,
    z = 1.91
  const k = new Kit()
  k.box('#17191a', 0, 0, 0, 1.84, 0.083, 0.746)
  k.box(shellBlue, 0, 0.051, 0, 1.81, 0.034, 0.704)
  for (const d of [-1, 1]) k.box('#8e472b', d * 0.939, 0.025, 0, 0.058, 0.143, 0.808)
  for (let i = 0; i < 17; i++) {
    const xx = -0.848 + i * 0.0893
    k.box(i % 4 ? '#647371' : '#4b5654', xx, 0.068, 0, 0.079, 0.015, 0.661)
    for (let j = 0; j < 4; j++) {
      k.cyl(ink, xx, 0.091, -0.272 + j * 0.067, 0.024, 0.034)
      k.cyl([red, blueGrey, tin, brass][j], xx, 0.113, -0.272 + j * 0.067, 0.019, 0.009, 0.02)
    }
    k.box('#afac98', xx, 0.079, 0.105, 0.051, 0.287, 0.029, 0, PI / 2)
    k.box('#2a2323', xx, 0.103, 0.112, 0.011, 0.008, 0.285)
    k.box(i % 3 ? paper : '#cc5336', xx, 0.117, s.rng() * 0.231 - 0.009, 0.067, 0.035, 0.047)
    k.box(i % 5 ? ink : red, xx, 0.092, 0.292, 0.041, 0.026, 0.045)
  }
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 3; i++)
      k.box(
        [red, white, brass, teal, white][row],
        0.676 + i * 0.075,
        0.097,
        0.278 - row * 0.083,
        0.059,
        0.048,
        0.058,
      )
  group(s.scene, k, x, 0.95, z, -0.083, 0.166)
  const m = s.set
  m.box(ink, 0.109, 1.151, 1.512, 1.767, 0.256, 0.219)
  for (let i = 0; i < 4; i++) {
    const u = -0.539 + 0.301 * i
    s.art(
      u,
      1.162,
      1.634,
      0.278,
      0.164,
      (c, w, h) => {
        c.fillStyle = '#f7d682'
        c.fillRect(0, 0, w, h)
        c.lineWidth = 5
        c.strokeStyle = '#53362b'
        c.beginPath()
        c.arc(w * 0.5, h * 0.989, h * 0.735, -PI * 0.87, -PI * 0.125)
        c.stroke()
        c.strokeStyle = '#b22c15'
        c.beginPath()
        c.arc(w * 0.5, h * 0.989, h * 0.735, -0.88, -0.431)
        c.stroke()
        print(c, 'VU', w * 0.5, 0.625 * h, h * 0.181, 0.5 * w, '#8b593c')
      },
      { light: 1.24, quality: 206 },
    )
    const p = new Kit()
    p.bar(ink, [0, -0.002, 0], [0, 0.127, 0], 0.0044)
    const hand = group(s.scene, p, u, 1.084, 1.641, 0, 0, 0, false)
    s.motion.push((t) => {
      hand.rotation.z = 0.317 + 0.275 * Math.sin(3.22 * t + i) + 0.133 * Math.sin(t * 8.4 + i)
    })
  }
  for (let i = 0; i < 7; i++) {
    s.lit.box(i === 5 ? '#e75631' : '#87e391', 0.601 + i * 0.04, 1.214, 1.63, 0.024, 0.028, 0.018)
    m.cyl(iron, 0.594 + i * 0.041, 1.127, 1.642, 0.015, 0.048, 0.015, 10, 0, PI / 2)
  }
}
const blueGrey = '#618887'
function microphone(s: Stage) {
  const k = s.set
  // Parallelogram boom, counterweight spring, cable and a card mic flag.
  const a: XYZ = [-1.26, 0.971, 1.632],
    b: XYZ = [-1.546, 1.819, 1.661],
    c: XYZ = [0.335, 1.651, 1.788]
  k.cyl(iron, a[0], a[1] - 0.028, a[2], 0.11, 0.079)
  k.bar(ink, a, b, 0.036)
  k.bar('#54554f', [a[0] + 0.066, a[1], a[2]], [b[0] + 0.066, b[1], b[2]], 0.02)
  k.bar(ink, b, c, 0.027)
  k.bar('#756e60', [b[0], b[1] + 0.055, b[2]], [c[0], c[1] + 0.055, c[2]], 0.019)
  k.bar('#a4977d', [b[0] + 0.273, b[1] + 0.085, b[2]], [b[0] + 0.895, b[1] + 0.021, b[2] + 0.038], 0.024)
  for (const p of [a, b, c]) {
    k.cyl('#56534a', ...p, 0.069, 0.088, 0.069, 16, 0, PI / 2)
    k.cyl('#c0a378', p[0], p[1], p[2] + 0.056, 0.034, 0.03, 0.034, 14, 0, PI / 2)
  }
  k.curve(
    '#211c1b',
    [
      [-1.84, 0.885, 1.57],
      [-1.66, 1.698, 1.702],
      [-1.472, 1.903, 1.698],
      [-0.569, 1.791, 1.752],
      [0.327, 1.831, 1.76],
      [0.403, 1.603, 1.761],
    ],
    0.012,
    27,
  )
  const mic = new Kit()
  mic.cyl('#1d2020', 0, 0, 0, 0.082, 0.35, 0.095, 22)
  mic.cyl('#9b8e72', 0, -0.058, 0, 0.093, 0.13, 0.096, 26)
  for (let i = 0; i < 6; i++) mic.cyl(iron, 0, -0.118 + i * 0.023, 0, 0.096, 0.009, 0.096, 26)
  mic.cyl('#872a16', 0, 0.173, 0, 0.106, 0.15, 0.105, 24)
  mic.ball('#a32d20', 0, 0.235, 0, 0.105, 0.106, 0.106)
  mic.cyl('#2c2420', 0, 0.054, 0, 0.107, 0.078, 0.107, 23)
  mic.bar('#211c1a', [0, -0.174, 0], [0, -0.23, 0], 0.02)
  for (const d of [-1, 1]) {
    mic.bar('#a9a493', [d * 0.117, -0.107, 0.065], [d * 0.117, 0.013, 0.065], 0.008)
    mic.bar('#67645e', [d * 0.117, -0.077, 0.059], [d * 0.077, -0.092, 0.038], 0.011)
  }
  group(s.scene, mic, 0.412, 1.595, 1.806, -0.31, -0.079, -2.364)
  k.curve(
    '#241c1c',
    [
      [0.264, 1.769, 1.737],
      [0.074, 1.871, 1.704],
      [-0.021, 1.768, 1.704],
      [0.184, 1.684, 1.724],
      [0.354, 1.644, 1.719],
    ],
    0.011,
  )
  k.box('#432b22', 0.425, 1.599, 1.88, 0.239, 0.121, 0.212, 0.475)
  const flag = s.art(
    0.476,
    1.599,
    1.977,
    0.236,
    0.115,
    (ctx, w, h) => {
      ctx.fillStyle = paper
      ctx.fillRect(0, 0, w, h)
      print(ctx, 'KABQ', w * 0.5, h * 0.535, h * 0.698, w * 0.9, red)
    },
    { yaw: 0.475, light: 0.36 },
  )
  flag.receiveShadow = false
}
function recorder(s: Stage, x: number, y: number, z: number) {
  const k = s.set
  k.box('#472f26', x, y, z, 1.392, 1.109, 0.462)
  k.box('#a0957a', x, y, z + 0.25, 1.295, 1.037, 0.069)
  k.box('#36312c', x, y - 0.324, z + 0.281, 1.28, 0.361, 0.051)
  for (const d of [-1, 1]) {
    const reel = new Kit()
    reel.cyl(iron, 0, 0, 0, 0.291, 0.096, 0.29, 34, 0, PI / 2)
    reel.cyl('#baa786', 0, 0, 0.055, 0.288, 0.017, 0.289, 35, 0, PI / 2)
    for (let n = 0; n < 3; n++) {
      const a = (n * TAU) / 3
      reel.cyl('#523322', 0.153 * Math.sin(a), 0.153 * Math.cos(a), 0.067, 0.085, 0.008, 0.085, 19, 0, PI / 2)
    }
    reel.cyl(ink, 0, 0, 0.075, 0.042, 0.069, 0.042, 13, 0, PI / 2)
    const wheel = group(s.scene, reel, x + d * 0.314, y + 0.196, z + 0.362, 0, 0, 0, false)
    s.motion.push((t) => {
      wheel.rotation.z = -0.73 * t
    })
    k.cyl(ink, x + d * 0.479, y - 0.33, z + 0.357, 0.086, 0.093, 0.086, 19, 0, PI / 2)
    s.lit.box('#ffc460', x + d * 0.179, y - 0.277, z + 0.324, 0.29, 0.127, 0.027)
  }
  for (let i = 0; i < 8; i++)
    k.box(i === 1 ? red : tin, x - 0.245 + i * 0.069, y - 0.423, z + 0.356, 0.054, 0.079, 0.084)
}

export function radio() {
  const s = new Stage([1.82, 1.423, 4.652, -0.18, 1.565, 0.164, 36.8], [10, 3.7, 4.29], 987, 0.77)
  const k = s.set
  s.shell('#503124', '#62372b')
  s.sideWindow(3.46, mahogany, walnut, 3.33, 0.89)
  for (const [x, w] of [
    [-3.656, 2.55],
    [2.281, 2.674],
  ]) {
    k.box('#402722', x, 1.681, -0.101, w, 3.4, 0.263)
    for (let j = 0; j < 26; j++) {
      const u = x + ((j - 12.5) * w) / 26
      k.box(
        select(['#53372d', '#7c4836', '#814232', '#713f2a'], s.rng()),
        u,
        1.658,
        0.091,
        w / 30,
        3.287,
        0.097 + s.rng() * 0.124,
      )
    }
  }
  for (let j = 0; j < 6; j++) k.box('#39221d', -0.711, 2.118 + j * 0.187, 0.118, 3.329, 0.018, 0.046)
  booth(s)
  airLamp(s)
  microphone(s)
  mixingDesk(s)
  k.box('#67392b', -0.694, 0.444, 1.86, 5.998, 0.858, 1.174)
  k.box('#a35b33', -0.693, 0.881, 1.85, 6.128, 0.112, 1.32)
  k.box('#d38c54', -0.693, 0.91, 2.525, 6.137, 0.029, 0.046)
  k.box('#502d24', -0.693, 0.858, 2.521, 6.157, 0.058, 0.041)
  recorder(s, 1.754, 1.582, 0.465)
  clock(s, 1.681, 2.56, 0.224, 0.285)
  speaker(k, -2.78, 1.79, 0.639, 1.36)
  speaker(k, 2.91, 1.834, 0.389, 0.866)
  k.box('#322426', 1.85, 0.683, 0.436, 1.709, 0.751, 0.602)
  for (let i = 0; i < 12; i++) {
    k.box(i % 4 === 0 ? red : teal, 1.189 + i * 0.11, 1.013, 0.511, 0.09, 0.18, 0.249)
  }
  for (let i = 0; i < 2; i++) s.strip(-1.798 + 2.83 * i, 3.185, 1.304, 1.81, 0.367)
  rollingChair(s, -1.801, 2.996, ink, PI + 0.182)
  documents(k, -0.962, 0.941, 2.137, 0.023, 0.367, -0.194)
  mug(s, 1.41, 0.94, 1.869, white)
  vent(k, -1.87, 2.722, 0.143, 0.698)
  s.light('#ffaa55', -1.337, 2.963, 2.162, 2.694, 5.1, 1.55)
  s.light('#f8cf97', 1.808, 2.714, 2.49, 1.879, 5.25, 1.3)
  s.light('#ffcb85', 0.264, 1.799, 2.792, 1.352, 2.223, 1.28)
  return s.finish([3.04, 1.251, 6.195, 1.257, 0.157, 0.127, 58])
}

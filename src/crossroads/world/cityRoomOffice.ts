import * as T from 'three'
import { Kit, PI, TAU, seed } from './kit.ts'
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
import {
  cabinet,
  clock,
  deskPhone,
  documents,
  files,
  mug,
  pencilCup,
  poster,
  rollingChair,
  yucca,
} from './cityRoomProps.ts'

const oak = '#875435',
  cherry = '#572e1e',
  bronze = '#88602d'

// Emerald glass shade on a brass swing arm. A real light and a second pool
// on the blotter keep the desk legible long after the sun leaves the blinds.
function bankersLamp(s: Stage, x: number, y: number, z: number) {
  const k = s.set
  k.cyl(cherry, x, y + 0.048, z, 0.173, 0.094, 0.161, 28)
  k.cyl(brass, x, y + 0.088, z, 0.167, 0.086, 0.098, 29)
  k.cyl(bronze, x, y + 0.139, z, 0.071, 0.118, 0.038, 20)
  k.cyl(brass, x, y + 0.343, z, 0.027, 0.474, 0.023, 18)
  k.cyl(bronze, x, y + 0.45, z, 0.051, 0.081, 0.051, 14)
  const shaft = y + 0.613
  for (const d of [-1, 1]) {
    k.curve(
      brass,
      [
        [x, y + 0.443, z],
        [x + d * 0.225, y + 0.442, z],
        [x + d * 0.322, y + 0.497, z],
        [x + d * 0.337, shaft, z],
        [x + d * 0.297, shaft, z],
      ],
      0.017,
      14,
    )
    k.cyl(bronze, x + 0.322 * d, shaft, z, 0.036, 0.067, 0.037, 15, 0, 0, PI / 2)
    k.ball('#e7bc6d', x + 0.351 * d, shaft, z, 0.019)
  }
  for (let i = 0; i < 11; i++) k.ball(brass, x + 0.182, shaft - 0.025 - i * 0.016, z + 0.076, 0.008)
  k.ball(bronze, x + 0.182, shaft - 0.207, z + 0.076, 0.017)
  const shape = new T.Shape()
  shape.moveTo(-0.168, -0.056)
  shape.bezierCurveTo(-0.144, 0.247, 0.129, 0.252, 0.169, -0.056)
  shape.lineTo(-0.168, -0.056)
  const glass = new T.ExtrudeGeometry(shape, {
    bevelSize: 0.015,
    bevelThickness: 0.021,
    bevelSegments: 4,
    steps: 1,
    depth: 0.537,
  })
  glass.translate(0, 0, -0.268)
  const dome = new T.Mesh(
    glass,
    new T.MeshStandardMaterial({
      color: '#137260',
      roughness: 0.363,
      metalness: 0.09,
      emissive: '#004938',
      emissiveIntensity: 1.21,
    }),
  )
  dome.position.set(x, shaft, z)
  dome.rotation.set(0, PI / 2, 0)
  dome.castShadow = true
  dome.receiveShadow = true
  s.scene.add(dome)
  s.focus(dome)
  for (const side of [-1, 1]) {
    const a = x + 0.285 * side
    k.curve(
      bronze,
      [
        [a, shaft - 0.054, z - 0.168],
        [a, shaft + 0.104, z - 0.109],
        [a, shaft + 0.169, z],
        [a, shaft + 0.102, z + 0.11],
        [a, shaft - 0.054, z + 0.168],
      ],
      0.007,
      16,
    )
  }
  k.box(bronze, x, shaft - 0.065, z, 0.59, 0.019, 0.365)
  k.box('#f3b35e', x, shaft - 0.066, z + 0.185, 0.594, 0.011, 0.006)
  s.lit.box('#ffee9e', x, shaft - 0.079, z, 0.564, 0.016, 0.345)
  s.light('#ffce62', x, shaft - 0.186, z + 0.053, 1.208, 1.29, 1.21)
  s.pool(x, y + 0.016, z, 1.79, 1.217, '#ffc956', 0.305)
  s.pool(x, shaft - 0.091, z + 0.201, 0.961, 0.248, '#ffc76c', 0.153, 0)
  s.contact(x, y + 0.004, z, 0.719, 0.674, 0.49)
}
function typewriter(s: Stage, x: number, y: number, z: number) {
  const k = new Kit()
  k.box('#342e28', 0, 0.023, 0, 0.491, 0.044, 0.462)
  k.box('#58635b', 0, 0.099, -0.072, 0.474, 0.135, 0.292)
  k.box('#7d8474', 0, 0.074, 0.113, 0.447, 0.041, 0.229, 0, 0.228)
  for (const d of [-1, 1]) {
    k.box('#525348', d * 0.219, 0.081, 0.118, 0.035, 0.075, 0.221, 0, 0.258)
    k.cyl(ink, d * 0.276, 0.189, -0.143, 0.041, 0.04, 0.046, 12, 0, 0, PI / 2)
    k.box('#37362e', d * 0.039, 0.198, -0.101, 0.062, 0.055, 0.033)
  }
  k.cyl(ink, 0, 0.189, -0.143, 0.041, 0.519, 0.041, 17, 0, 0, PI / 2)
  k.box(paper, 0.025, 0.301, -0.173, 0.279, 0.252, 0.013, 0, -0.244)
  for (let i = 0; i < 9; i++) {
    k.box(
      tin,
      0.003,
      0.399 - i * 0.014,
      -0.189 + i * 0.0035,
      0.204 + 0.023 * Math.sin(i * 1.2),
      0.004,
      0.004,
      0,
      -0.244,
    )
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 11; i++) {
      const dx = (i - 5) * 0.035 + ((j % 2) - 0.5) * 0.014
      k.cyl(
        j === 1 && i === 0 ? red : '#323532',
        dx,
        0.112 - j * 0.009,
        0.051 + j * 0.039,
        0.015,
        0.022,
        0.015,
        10,
      )
    }
  k.box('#1c211e', 0, 0.078, 0.21, 0.216, 0.021, 0.029)
  k.bar(tin, [-0.236, 0.192, -0.141], [-0.322, 0.227, -0.051], 0.011)
  k.box(iron, -0.318, 0.243, -0.039, 0.051, 0.021, 0.041)
  group(s.scene, k, x, y, z, -0.217).scale.setScalar(1.18)
  s.contact(x, y + 0.004, z, 1.155, 1.026)
}

function wallMap(c: CanvasRenderingContext2D, w: number, h: number) {
  const rng = seed(318)
  c.fillStyle = '#d4c198'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#ab7448'
  c.lineWidth = 3
  c.strokeRect(w * 0.05, h * 0.034, w * 0.9, h * 0.93)
  print(c, 'NEW  MEXICO', w * 0.5, h * 0.106, h * 0.083, w * 0.763, '#7f3726', 'center', 'Georgia,serif')
  c.save()
  c.beginPath()
  for (const [u, v] of [
    [0.124, 0.193],
    [0.864, 0.196],
    [0.856, 0.346],
    [0.821, 0.35],
    [0.818, 0.794],
    [0.227, 0.795],
    [0.203, 0.84],
    [0.119, 0.84],
  ])
    c.lineTo(u * w, v * h)
  c.closePath()
  c.fillStyle = '#eddbad'
  c.fill()
  c.save()
  c.clip()
  c.lineWidth = 1.58
  for (let j = 0; j < 22; j++) {
    c.strokeStyle = j % 3 ? '#85664666' : '#604636a6'
    c.beginPath()
    const base = rng() * 0.59 + 0.185
    for (let n = 0; n < 11; n++) {
      const a = base + Math.sin(j + n) * 0.034
      c.lineTo((j % 2 ? a : n * 0.101) * w, (j % 2 ? n * 0.102 : a) * h)
    }
    c.stroke()
  }
  c.strokeStyle = '#3b7f79'
  c.lineWidth = 9
  c.beginPath()
  for (let n = 0; n < 65; n++)
    c.lineTo(w * (0.466 + 0.068 * Math.sin(n * 0.124) + 0.008 * rng()), 0.176 * h + n * h * 0.011)
  c.stroke()
  c.strokeStyle = '#a04b2b'
  c.lineWidth = 4.5
  c.beginPath()
  c.moveTo(0, h * 0.414)
  c.lineTo(w * 0.411, h * 0.462)
  c.lineTo(w * 0.706, h * 0.387)
  c.lineTo(w, h * 0.41)
  c.stroke()
  c.restore()
  for (const [u, v] of [
    [0.483, 0.347],
    [0.411, 0.462],
    [0.427, 0.734],
    [0.766, 0.589],
    [0.253, 0.391],
    [0.27, 0.611],
  ]) {
    c.fillStyle = '#682f22'
    c.beginPath()
    c.arc(w * u, h * v, w * 0.011, 0, TAU)
    c.fill()
    c.fillRect(w * (u + 0.029), h * (v - 0.01), w * 0.086, h * 0.009)
  }
  print(
    c,
    'LAND OF ENCHANTMENT',
    w * 0.5,
    h * 0.902,
    h * 0.043,
    w * 0.741,
    '#7f3726',
    'center',
    'Georgia,serif',
  )
  c.restore()
}
function shelves(s: Stage, x: number, w: number) {
  const k = s.set
  k.box('#462a1d', x, 1.41, 0.076, w, 2.74, 0.191)
  for (const side of [-1, 1]) k.box(cherry, x + (side * w) / 2, 1.42, 0.249, 0.091, 2.82, 0.534)
  for (let j = 0; j < 6; j++) {
    const y = 0.391 + j * 0.461
    k.box(oak, x, y, 0.316, w, 0.041, 0.436)
    k.box(edge, x, y, 0.528, w, 0.019, 0.036)
    if (j === 5) continue
    files(k, s.rng, x - w * 0.5 + 0.068, y + 0.021, 0.49, Math.floor((w - 0.101) / 0.081), 0.081, true)
  }
  k.box(cherry, x, 2.783, 0.254, w + 0.163, 0.119, 0.592)
  k.box(edge, x, 2.832, 0.254, w + 0.19, 0.024, 0.623)
  for (let n = 0; n < 3; n++) {
    const dx = x + (n - 1) * 0.456
    k.box('#c7a279', dx, 3.013, 0.267, 0.439, 0.342, 0.42)
    k.box('#dbc396', dx, 3.146, 0.267, 0.452, 0.063, 0.439)
    k.box(iron, dx, 3.069, 0.489, 0.186, 0.032, 0.011)
    k.box(white, dx, 2.965, 0.489, 0.216, 0.077, 0.011)
  }
}

function deskFan(s: Stage, x: number, y: number, z: number) {
  const k = s.set
  k.cyl(iron, x, y + 0.035, z, 0.133, 0.073, 0.103)
  k.cyl(tin, x, y + 0.199, z - 0.018, 0.031, 0.317, 0.029)
  const middle = y + 0.36
  k.cyl(ink, x, middle, z, 0.116, 0.235, 0.126, 23, 0, PI / 2)
  k.cyl(tin, x, middle, z + 0.074, 0.119, 0.02, 0.12, 18, 0, PI / 2)
  for (const r of [0.227, 0.171, 0.117, 0.061]) {
    const ring = new T.TorusGeometry(r, 0.0038, 5, 32)
    k.add(ring, '#a39474', [x, middle, z + 0.229 - r * 0.182], [1, 1, 1])
    ring.dispose()
  }
  for (let j = 0; j < 16; j++) {
    const a = (j * TAU) / 16
    k.bar(
      tin,
      [x, middle, z + 0.239],
      [x + 0.225 * Math.sin(a), middle + 0.225 * Math.cos(a), z + 0.187],
      0.0031,
    )
  }
  const blades = new Kit()
  const propeller = new T.SphereGeometry(1, 9, 7)
  for (let j = 0; j < 3; j++) {
    const a = (j * TAU) / 3
    blades.add(
      propeller,
      teal,
      [Math.sin(a) * 0.118, Math.cos(a) * 0.118, 0],
      [0.066, 0.107, 0.015],
      [0, 0.308, -a],
    )
  }
  propeller.dispose()
  const moving = group(s.scene, blades, x, middle, z + 0.147, 0, 0, 0, false)
  s.motion.push((t) => {
    moving.rotation.z = -t * 5.19
  })
  k.cyl(brass, x, middle, z + 0.246, 0.042, 0.028, 0.043, 15, 0, PI / 2)
}
export function office() {
  const s = new Stage([-1.56, 1.366, 5.055, 0.541, 1.52, 0.471, 37.1], [11.37, 3.51, 6.98], 943, 0.935)
  const k = s.set
  s.shell('#ceb590', '#855337')
  s.sideWindow(3.34, '#caae78', cherry, 3.33, 0.873)
  k.box('#c19b60', -0.719, 1.66, -0.106, 8.261, 3.36, 0.201)
  k.box(oak, -0.739, 0.615, 0.021, 8.281, 1.23, 0.101)
  for (let j = 0; j < 38; j++)
    k.box(j % 3 === 1 ? walnut : oak, -4.81 + j * 0.217, 0.603, 0.081, 0.202, 1.209, 0.052)
  for (const y of [0.057, 1.229, 3.169]) {
    k.box(cherry, -0.729, y, 0.089, 8.24, 0.107, 0.146)
    k.box(edge, -0.728, y + 0.047, 0.171, 8.24, 0.021, 0.016)
  }
  shelves(s, -2.717, 1.966)
  cabinet(s, -1.308, 0.586, '#707366', 5)
  cabinet(s, -0.701, 0.586, '#827e65', 5)
  cabinet(s, 2.653, 0.577, '#605f51', 6)
  documents(k, -1.288, 1.614, 0.634, 0.123, 0.313)
  deskFan(s, -0.706, 1.615, 0.571)
  files(k, s.rng, 2.429, 1.933, 0.691, 6, 0.077)
  k.box(cherry, 0.298, 2.245, 0.088, 1.257, 1.544, 0.058)
  k.box(brass, 0.298, 2.245, 0.126, 1.198, 1.481, 0.028)
  s.art(0.299, 2.245, 0.143, 1.161, 1.435, wallMap)
  poster(s, 1.498, 2.312, 0.077, 0.728, 0.929, 'SANDIA', 'gold')
  clock(s, -1.128, 2.58, 0.093, 0.272)
  yucca(s, 1.989, 0.021, 0.687, 1.684)
  rollingChair(s, 0.645, 1.134, '#5a2f27', 0.239)
  // Main desk with inlaid leather, drawers and brass hardware.
  const x = 0.364,
    z = 2.016
  k.box(oak, x, 0.423, z, 2.916, 0.809, 1.013)
  k.box(cherry, x, 0.842, z, 3.036, 0.1, 1.153)
  k.box('#b87940', x, 0.869, z, 3.079, 0.019, 1.176)
  k.box('#935738', x, 0.904, z, 3.059, 0.058, 1.187)
  k.box(brass, x, 0.942, z, 0.976, 0.014, 0.688)
  k.box('#4d4033', x, 0.951, z, 0.952, 0.008, 0.669)
  for (const side of [-1, 1]) {
    const u = x + side * 1.074
    k.box(cherry, u, 0.466, 2.527, 0.751, 0.694, 0.044)
    for (let j = 0; j < 3; j++) {
      const y = 0.233 + j * 0.225
      k.box(oak, u, y, 2.563, 0.702, 0.212, 0.043)
      k.box(brass, u, y + 0.027, 2.607, 0.255, 0.027, 0.069)
    }
    for (const offset of [-1, 1]) k.box(cherry, u + offset * 0.372, 0.427, 2.538, 0.048, 0.815, 0.093)
  }
  k.box(cherry, x, 0.437, 2.533, 1.17, 0.619, 0.021)
  k.box(walnut, x, 0.435, 2.55, 1.108, 0.574, 0.019)
  bankersLamp(s, 0.039, 0.943, 1.833)
  typewriter(s, -0.591, 0.94, 2.152)
  deskPhone(s, 1.494, 0.942, 1.992, -0.254)
  documents(k, 0.697, 0.96, 2.193, 0.044, 0.353, 0.13)
  documents(k, 1.083, 0.951, 1.964, 0.19, 0.302, -0.092)
  documents(k, -0.903, 0.941, 1.688, 0.145, 0.198, 0.164)
  pencilCup(k, 0.338, 0.963, 1.768, bronze)
  mug(s, 1.635, 0.942, 2.426, '#c49b67')
  k.bar(ink, [0.15, 0.97, 2.186], [0.289, 0.97, 2.292], 0.009)
  k.box('#e3cc92', -0.275, 0.939, 2.371, 0.12, 0.005, 0.088, 0.117)
  const visitor = new Kit()
  visitor.box(cherry, 0, 0.573, 0, 0.684, 0.123, 0.56)
  visitor.box('#67382a', 0, 0.927, 0.268, 0.72, 0.775, 0.137, 0, 0.131)
  for (const d of [-1, 1]) {
    visitor.bar(walnut, [d * 0.334, 0.347, 0.233], [d * 0.342, 1.34, 0.326], 0.029)
    visitor.box(brass, d * 0.332, 1.292, 0.389, 0.029, 0.047, 0.021)
  }
  group(s.scene, visitor, -1.68, 0, 2.955, 0.535)
  s.strip(0.217, 3.187, 1.753, 1.81, 0.582)
  s.light('#ffdb97', -0.84, 2.8, 1.787, 2.47, 4.77, 1.184)
  s.light('#ffe2b7', 1.855, 2.534, 2.137, 1.677, 5.19, 1.45)
  return s.finish([-1.56, 1.17, 5.055, 1.423, 0.829, 0.471, 37.1])
}

import * as T from 'three'
import { Kit, PI, TAU, seed, select } from './kit.ts'
import {
  Stage,
  blue,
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
import { clock, documents, files, mug, pencilCup, rollingChair, vent } from './cityRoomProps.ts'

function periodic(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#ffecc5'
  c.fillRect(0, 0, w, h)
  const cols = [
    'H _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ He',
    'Li Be _ _ _ _ _ _ _ _ _ _ B C N O F Ne',
    'Na Mg _ _ _ _ _ _ _ _ _ _ Al Si P S Cl Ar',
    'K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr',
    'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe',
    'Cs Ba * Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn',
    'Fr Ra ** Rf Db Sg Bh Hs Mt Ds Rg',
    '_ _ La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu',
    '_ _ Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr',
  ]
  const bw = w * 0.0526,
    bh = h * 0.075
  print(c, 'PERIODIC TABLE', w / 2, h * 0.095, h * 0.115, w * 0.92, '#5d3826')
  for (const [j, row] of cols.entries())
    for (const [i, symbol] of row.split(' ').entries()) {
      if (symbol === '_') continue
      const x = w * 0.028 + i * bw,
        y = h * 0.192 + j * bh + (j > 6 ? bh * 0.45 : 0)
      c.fillStyle =
        j > 6 ? '#9ac3a0' : i < 2 ? '#df8757' : i < 12 ? '#e3b050' : i === 17 ? '#d0764f' : '#72a99e'
      c.fillRect(x, y, bw * 0.934, bh * 0.93)
      print(
        c,
        symbol,
        x + bw * 0.46,
        y + bh * 0.498,
        bh * 0.636,
        bw * 0.81,
        '#3e3020',
        'center',
        'Georgia,serif',
      )
    }
  print(c, 'MESA HIGH      ·      SCIENCE DEPARTMENT', w * 0.445, h * 0.26, h * 0.04, w * 0.494, teal)
}
function chalkboard(c: CanvasRenderingContext2D, w: number, h: number) {
  const rng = seed(552)
  const green = c.createLinearGradient(0, 0, w, h)
  green.addColorStop(0, '#36584e')
  green.addColorStop(1, '#233f37')
  c.fillStyle = green
  c.fillRect(0, 0, w, h)
  // A hand-wiped patch with several lessons still showing through it.
  c.lineCap = 'round'
  for (let i = 0; i < 540; i++) {
    c.beginPath()
    const x = rng() * w,
      y = rng() * h
    c.moveTo(x, y)
    c.quadraticCurveTo(x + w * 0.08, y + h * (rng() - 0.5) * 0.25, x + w * 0.19, y + h * (rng() - 0.5) * 0.46)
    c.lineWidth = 1 + rng() * 13
    c.strokeStyle = i % 3 ? '#ffeec809' : '#090d0c0a'
    c.stroke()
  }
  const pale = '#f1ecce'
  const font = '"Bradley Hand", "Segoe Print", cursive'
  c.save()
  c.translate(0.04 * w, h * 0.13)
  c.rotate(-0.048)
  print(c, 'LIGHT & MATTER', 0, 0, h * 0.115, 0.41 * w, pale, 'left', font)
  c.strokeStyle = '#f1ce8b'
  c.lineWidth = h * 0.008
  c.beginPath()
  c.moveTo(0, h * 0.07)
  c.lineTo(0.43 * w, h * 0.085)
  c.stroke()
  print(c, 'n = 1, 2, 3 ...', w * 0.041, h * 0.232, h * 0.086, 0.294 * w, pale, 'left', font)
  print(c, 'visible light', w * 0.035, h * 0.598, h * 0.069, w * 0.345, '#ffd793', 'left', font)
  c.restore()
  const center = [0.696 * w, 0.537 * h]
  c.save()
  c.translate(...(center as [number, number]))
  for (let i = 0; i < 3; i++) {
    c.save()
    c.rotate((PI * i) / 3 - 0.22)
    c.beginPath()
    c.ellipse(0, 0, 0.391 * h, 0.132 * h, 0, 0, TAU)
    c.strokeStyle = i === 0 ? '#ecb362' : pale
    c.lineWidth = h * 0.008
    c.stroke()
    c.beginPath()
    c.arc(h * 0.389, 0, h * 0.019, 0, TAU)
    c.fillStyle = pale
    c.fill()
    c.restore()
  }
  c.fillStyle = '#ecae5d'
  c.beginPath()
  c.arc(0, 0, 0.069 * h, 0, TAU)
  c.fill()
  c.restore()
  const spectrum = ['#d6825a', '#e9ac4e', '#f5ce72', '#c6d47f', '#94d4b3', '#83c5cd', '#9399cd']
  spectrum.forEach((color, i) => {
    c.fillStyle = color
    c.fillRect((0.052 + i * 0.05) * w, h * 0.746, w * 0.046, h * 0.065)
  })
  for (let i = 0; i < 15000; i++) {
    c.fillStyle = i % 4 ? '#0b392b38' : '#ffffff3e'
    c.fillRect(rng() * w, rng() * h, 1, 1)
  }
}
function bench(s: Stage, x: number, z: number, width: number, h: number) {
  const k = s.set
  k.box('#9f5e39', x, h * 0.47, z, width - 0.104, h * 0.91, 0.787)
  k.box('#4d3426', x, 0.092, z, width - 0.109, 0.162, 0.78)
  const count = width > 2.4 ? 6 : 4,
    dx = (width - 0.13) / count
  for (let j = 0; j < count; j++) {
    const a = x + (j - (count - 1) * 0.5) * dx
    k.box(j % 3 === 0 ? '#be7745' : '#b77240', a, h * 0.437, z + 0.402, dx - 0.021, h * 0.51, 0.032)
    k.box('#c38752', a, h * 0.794, z + 0.402, dx - 0.021, h * 0.165, 0.036)
    k.box(brass, a, h * 0.804, z + 0.442, dx * 0.475, 0.021, 0.036)
    k.bar(
      tin,
      [a + (j % 2 ? -0.381 : 0.381) * dx, h * 0.586, z + 0.447],
      [a + (j % 2 ? -0.381 : 0.381) * dx, h * 0.446, z + 0.447],
      0.01,
    )
  }
  k.box('#3b3c36', x, h - 0.055, z, width, 0.109, 0.91)
  k.box('#5a5546', x, h - 0.046, z + 0.454, width, 0.014, 0.017)
  s.contact(x, 0.009, z + 0.298, width * 1.52, 1.36)
}
function glassware(s: Stage, x: number, y: number, z: number, size: number, hue: string, flask: boolean) {
  const ss = flask
    ? [
        [0.082, 0],
        [0.087, 0.018],
        [0.084, 0.06],
        [0.029, 0.164],
        [0.028, 0.238],
        [0.033, 0.245],
      ]
    : [
        [0.064, 0],
        [0.071, 0.006],
        [0.072, 0.183],
        [0.076, 0.19],
      ]
  const bottle = new T.Mesh(
    new T.LatheGeometry(
      ss.map(([a, b]) => new T.Vector2(a, b)),
      24,
    ),
    new T.MeshStandardMaterial({
      color: '#cee8da',
      roughness: 0.21,
      metalness: 0.07,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.285,
      depthWrite: false,
    }),
  )
  bottle.position.set(x, y, z)
  bottle.scale.setScalar(size)
  s.scene.add(bottle)
  const k = new Kit()
  k.cyl(hue, 0, 0.055, 0, flask ? 0.081 : 0.065, 0.093, flask ? 0.056 : 0.066, 24)
  k.cyl('#f1dab1', 0, 0.103, 0, flask ? 0.059 : 0.066, 0.005, flask ? 0.059 : 0.066, 24)
  const lip = new T.TorusGeometry(ss.at(-1)![0], 0.005, 5, 21)
  k.add(lip, '#e0f2d9', [0, ss.at(-1)![1], 0], [1, 1, 1], [PI / 2, 0, 0])
  lip.dispose()
  for (let i = 0; i < 4; i++)
    k.box(white, 0.002, 0.025 + 0.019 * i, flask ? 0.088 - i * 0.004 : 0.073, 0.029, 0.003, 0.004)
  k.bar(
    '#d2e4d7',
    [0.036, 0.012, 0.066],
    [flask ? 0.009 : 0.036, flask ? 0.162 : 0.169, flask ? 0.029 : 0.066],
    0.003,
  )
  group(s.scene, k, x, y, z).scale.setScalar(size)
  s.contact(x, y + 0.003, z, 0.44 * size, 0.29 * size)
}
function stool(k: Kit, x: number, z: number) {
  k.cyl('#744229', x, 0.651, z, 0.193, 0.067, 0.195, 22)
  k.cyl('#bf7241', x, 0.685, z, 0.181, 0.008, 0.181, 22)
  const foot = new T.TorusGeometry(0.19, 0.012, 6, 24)
  k.add(foot, tin, [x, 0.273, z], [1, 1, 1], [PI / 2, 0, 0])
  foot.dispose()
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      k.bar(tin, [x + u * 0.102, 0.622, z + v * 0.102], [x + u * 0.162, 0.039, z + v * 0.162], 0.014)
      k.cyl(ink, x + u * 0.162, 0.028, z + v * 0.162, 0.024, 0.055)
    }
}

export function classroom() {
  const s = new Stage([-1.82, 1.52, 5.79, 0.603, 1.614, 0.44, 35.8], [10.5, 3.23, 6.2], 184)
  const k = s.set
  s.shell('#ded0aa', '#c9ae80', 3.58)
  s.sideWindow(3.46, '#eacb93', walnut, 3.58, 0.3)
  k.box('#d5b47d', -0.71, 1.79, -0.096, 8.5, 3.59, 0.19)
  for (let y = 0.221; y < 3.34; y += 0.205) k.box('#b4905e', -0.68, y, 0.006, 8.56, 0.011, 0.013)
  k.box('#b77447', -0.68, 0.46, 0.049, 8.4, 0.92, 0.11)
  for (const y of [0.075, 0.884]) k.box(walnut, -0.66, y, 0.119, 8.45, 0.11, 0.09)
  // Sliding chalkboard and roll-up wall chart.
  k.box('#633b20', -0.786, 1.804, 0.081, 5.56, 1.821, 0.111)
  k.box('#264a40', -0.795, 1.802, 0.149, 5.446, 1.721, 0.046)
  s.art(-1.74, 1.802, 0.178, 3.53, 1.684, chalkboard, { quality: 1024 })
  k.box(edge, -0.793, 0.962, 0.208, 5.582, 0.072, 0.211)
  for (const x of [-0.689, -1.232, -1.66]) k.box(paper, x, 1.018, 0.255, 0.109, 0.019, 0.018, -0.29)
  k.box(iron, -1.352, 1.033, 0.247, 0.199, 0.063, 0.077)
  k.box(edge, -1.352, 1.09, 0.247, 0.201, 0.041, 0.083)
  for (const d of [-1, 1]) k.cyl(walnut, 0.927 + d * 0.711, 2.939, 0.179, 0.013, 0.539)
  k.bar('#683e2a', [-0.081, 2.706, 0.21], [1.921, 2.706, 0.21], 0.049)
  k.bar('#996b39', [-0.047, 1.273, 0.211], [1.91, 1.273, 0.211], 0.031)
  s.focus(s.art(0.925, 1.978, 0.21, 1.876, 1.416, periodic))
  k.curve(
    walnut,
    [
      [0.877, 1.254, 0.212],
      [0.93, 1.162, 0.22],
      [0.989, 1.254, 0.212],
    ],
    0.005,
  )
  clock(s, -0.717, 3.074, 0.116, 0.236)
  vent(k, -2.86, 3.106, 0.02, 0.618)
  // Side cupboards with real shelving depth and sliding glass.
  k.box('#714228', 2.694, 1.368, 0.261, 1.33, 2.686, 0.46)
  k.box('#946037', 2.69, 1.389, 0.505, 1.263, 2.532, 0.043)
  for (const y of [0.21, 0.651, 1.086, 1.536, 2.032, 2.51]) k.box(edge, 2.69, y, 0.594, 1.351, 0.048, 0.364)
  for (let i = 0; i < 8; i++) {
    const x = 2.141 + 0.153 * i
    const col = select([blue, '#7d9a80', '#ac7445', '#d5ab62'], s.rng())
    k.cyl(col, x, 2.156, 0.649, 0.057, 0.211, 0.061, 14)
    k.cyl(ink, x, 2.289, 0.649, 0.04, 0.058)
    k.box(white, x, 2.163, 0.707, 0.082, 0.066, 0.007)
    k.cyl('#c0cdbc', x, 1.665, 0.642, 0.061, 0.195, 0.043)
    k.cyl(tin, x, 1.829, 0.642, 0.024, 0.133)
  }
  files(k, s.rng, 2.13, 1.132, 0.8, 15, 0.079, true)
  s.glass(2.696, 1.848, 0.806, 1.307, 1.389, 0, '#bcd2cc', 0.16)
  for (const x of [2.047, 2.68, 3.347]) k.box('#734427', x, 1.887, 0.801, 0.067, 1.526, 0.037)
  k.box('#80432d', 2.695, 2.694, 0.574, 1.395, 0.086, 0.46)
  // Demonstration desk, worn sink and a sunlit set of glass flasks.
  bench(s, -0.162, 1.522, 3.039, 1.048)
  rollingChair(s, -1.812, 0.742, teal, 0.683)
  k.box('#b0b39e', -0.76, 1.051, 1.543, 0.635, 0.025, 0.379)
  k.box('#232d2d', -0.76, 1.071, 1.543, 0.553, 0.021, 0.287)
  k.cyl(tin, -0.921, 1.175, 1.334, 0.036, 0.252)
  k.curve(
    '#d1c8a6',
    [
      [-0.921, 1.287, 1.334],
      [-0.921, 1.477, 1.334],
      [-0.785, 1.556, 1.441],
      [-0.671, 1.478, 1.557],
      [-0.671, 1.414, 1.557],
    ],
    0.021,
    19,
  )
  k.bar(brass, [-0.99, 1.224, 1.334], [-0.848, 1.224, 1.334], 0.019)
  for (const [x, sz, col] of [
    [0.406, 1.26, '#cf7234'],
    [0.715, 0.97, '#2e8280'],
    [0.962, 0.78, '#bc9d56'],
  ] as const)
    glassware(s, x, 1.055, 1.606 + 0.05 * x, sz, col, x !== 0.962)
  k.cyl(tin, 0.33, 1.388, 1.419, 0.011, 0.683)
  k.box('#5e5549', 0.328, 1.072, 1.43, 0.284, 0.044, 0.18)
  k.bar(tin, [0.291, 1.587, 1.419], [0.548, 1.587, 1.419], 0.013)
  documents(k, -0.185, 1.049, 1.541, 0.086, 0.334, -0.151)
  mug(s, -1.312, 1.05, 1.71, '#275c58')
  pencilCup(k, -1.458, 1.048, 1.362)
  // Two molecular models, built as geometry so they have depth in oblique views.
  for (const base of [-2.788, 2.73]) {
    const z = base > 0 ? 1.62 : 1.18
    const x = base > 0 ? 2.455 : -2.894
    const y = 1.282
    k.box(edge, x, 0.456, z, 0.95, 0.91, 0.741)
    k.box('#443a34', x, 0.932, z, 1.01, 0.067, 0.771)
    k.cyl(iron, x, 1.07, z, 0.012, 0.291)
    k.ball('#404641', x, y, z, 0.106)
    for (const [dx, dy, dz] of [
      [0.284, 0.132, 0.021],
      [-0.16, 0.223, 0.071],
      [-0.134, -0.168, 0.173],
      [0.017, -0.113, -0.271],
    ]) {
      k.bar('#9c9078', [x, y, z], [x + dx, y + dy, z + dz], 0.021)
      k.ball(dx > 0.1 ? red : paper, x + dx, y + dy, z + dz, 0.071)
    }
  }
  for (const x of [-2.46, 0.591, 2.93]) {
    bench(s, x, 3.174, 1.914, 0.91)
    stool(k, x - 0.451, 3.838)
    stool(k, x + 0.408, 3.828)
    documents(k, x - 0.294, 0.911, 3.229, 0.041, 0.303, 0.082)
    k.box('#416565', x + 0.23, 0.941, 3.087, 0.32, 0.057, 0.391, -0.167)
    k.box(paper, x + 0.236, 0.973, 3.082, 0.134, 0.011, 0.058, -0.167)
    k.box(ink, x + 0.288, 0.922, 3.394, 0.235, 0.012, 0.012, 0.197)
  }
  for (const d of [-1, 1])
    for (const a of [-2, 0.416, 2.65]) s.strip(a, 3.499, 2.65 + 1.559 * d, 1.719, 0.482)
  s.light('#ffe3b2', 0.321, 2.892, 1.238, 1.69, 5.4, 2.1)
  s.light('#fff0d5', -2.3, 2.932, 3.149, 1.23, 5.2, 1.7)
  s.light('#fbe9c9', 2.519, 2.809, 2.328, 1.04, 5.5, 1.38)
  return s.finish([-1.82, 1.51, 5.79, -0.406, 0.817, 0.44, 35.8])
}

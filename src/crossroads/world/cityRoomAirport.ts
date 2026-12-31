import * as T from 'three'
import { Kit, PI, TAU, select } from './kit.ts'
import type { XYZ } from './kit.ts'
import { Stage, blue, group, ink, iron, paper, print, red, teal, tin, white } from './cityRoomSet.ts'
import { clock, deskPhone, documents, mug, pencilCup, rollingChair, terminal } from './cityRoomProps.ts'

const concrete = '#b9a78c',
  gunmetal = '#454b4b',
  dark = '#222b32'
const ground = -1.7
function tower(s: Stage, x: number, z: number) {
  const k = new Kit()
  k.cyl(gunmetal, 0, -0.66, 0, 4.745, 2.08, 4.25, 8)
  k.cyl('#e6cfac', 0, 4.97, 0, 2.02, 10.37, 1.38, 12)
  k.box('#657476', 0.03, 4.96, 1.47, 0.38, 10.4, 0.609)
  for (let i = 0; i < 6; i++) k.box(dark, 0.034, 1.09 + i * 1.468, 1.801, 0.236, 0.388, 0.201)
  k.cyl('#b37b4d', 0, 9.091, 0, 1.42, 1.329, 2.848, 10)
  for (const y of [9.733, 10.833, 13.648]) k.cyl(gunmetal, 0, y, 0, 3.112, 0.238, 3.112, 10)
  k.cyl('#eed6a4', 0, 10.211, 0, 2.734, 1.063, 2.734, 10)
  k.cyl('#344b4f', 0, 12.09, 0, 2.604, 2.267, 3.119, 10)
  const bulbs = new Kit()
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10
    const u = Math.sin(a),
      v = Math.cos(a)
    const shade = i % 3 === 0 ? '#688780' : i % 2 ? '#476763' : '#839e94'
    k.box(shade, 2.79 * u, 12.104, 2.79 * v, 1.51, 1.857, 0.094, a, 0.209)
    bulbs.box(i % 3 === 0 ? '#f6ca6b' : '#ffd793', 2.787 * u, 11.424, 2.787 * v, 1.201, 0.397, 0.108, a)
    const p = (r: number, h: number): XYZ => [r * Math.sin(a + PI * 0.1), h, r * Math.cos(a + PI * 0.1)]
    k.bar(dark, p(2.645, 10.908), p(3.23, 13.329), 0.083)
    k.bar(iron, p(3.216, 9.781), p(3.216, 10.432), 0.055)
    k.bar(
      iron,
      p(3.216, 10.43),
      [3.216 * Math.sin(a - PI * 0.1), 10.43, 3.216 * Math.cos(a - PI * 0.1)],
      0.036,
    )
  }
  k.cyl('#ceb894', 0, 13.281, 0, 3.663, 0.383, 3.588, 10)
  k.cyl('#725543', 0, 13.727, 0, 2.393, 0.638, 1.601, 10)
  k.cyl('#dbc799', 0, 14.226, 0, 0.851, 0.57, 0.79, 10)
  k.bar(tin, [0, 14.445, 0], [0, 16.891, 0], 0.107)
  k.bar(iron, [0.42, 15.48, 0], [-0.42, 15.48, 0], 0.072)
  k.bar(tin, [1.904, 13.498, 0], [1.904, 15.091, 0], 0.047)
  k.bar(tin, [-1.909, 13.498, 0], [-1.909, 16.003, 0], 0.047)
  group(s.scene, k, x, 0, z, 0.21, 0, 0, false)
  const lit = bulbs.done({ shadow: false, material: new T.MeshBasicMaterial({ vertexColors: true }) })
  lit.position.set(x, 0, z)
  lit.rotation.y = 0.21
  s.scene.add(lit)
  const lamp = new T.Mesh(new T.SphereGeometry(0.211, 12, 8), new T.MeshBasicMaterial({ color: '#ff3413' }))
  lamp.position.set(x, 16.923, z)
  s.scene.add(lamp)
  const glint = s.pool(x, 16.923, z + 0.24, 5.8, 5.8, '#ff3c11', 0.5, 0)
  const light = s.art(
    x + 0.635,
    10.209,
    z + 2.74,
    2.21,
    0.71,
    (c, w, h) => {
      print(c, 'A B Q', 0.5 * w, 0.55 * h, 0.83 * h, w * 0.96, '#392b23')
    },
    { yaw: 0.21, light: 0.36 },
  )
  s.focus(light)
  s.motion.push((t, _m, cue) => {
    const glow = Math.exp(-((Math.sin(PI * t * 0.62) / 0.44) ** 2))
    lamp.material.color.set('#ff4422').multiplyScalar(0.79 + glow * 4)
    glint.material.opacity = 0.1 + glow * 0.88
    lit.visible = cue.night > 0.21
  })
}

function plate(
  k: Kit,
  outline: [number, number][],
  at: XYZ,
  hue: string,
  depth: number,
  rot: XYZ = [0, 0, 0],
) {
  const shape = new T.Shape()
  outline.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  })
  shape.closePath()
  const slab = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, steps: 1 })
  k.add(slab, hue, at, [1, 1, 1], rot)
  slab.dispose()
}
function jet(s: Stage) {
  const k = new Kit()
  const body = '#f7efdc',
    livery = '#b03e20'
  const lateral = (col: string, x: number, y: number, z: number, a: number, b: number, length: number) =>
    k.cyl(col, x, y, z, a, length, b, 24, 0, 0, PI * -0.5)
  lateral(body, -0.64, 0, 0, 1.077, 1.077, 13.81)
  lateral(body, -8.978, 0.22, 0, 0.34, 1.08, 3.022)
  k.ball(body, 6.318, -0.009, 0, 2.548, 1.071, 1.069)
  k.ball('#324c54', 7.575, 0.412, 0, 0.893, 0.427, 0.931)
  k.ball(body, 7.75, -0.109, 0, 1.392, 0.637, 0.893)
  for (const d of [-1, 1]) {
    const z = d * 1.071
    k.box(livery, -0.628, -0.237, d * 1.02, 13.89, 0.134, 0.112)
    k.box(teal, -0.626, -0.409, d * 0.968, 13.89, 0.079, 0.107)
    for (let i = 0; i < 23; i++) {
      const x = -6.404 + i * 0.547
      k.box(blue, x, 0.237, z * 0.97, 0.208, 0.259, 0.119)
      k.box('#9bbcb3', x, 0.265, z * 1.031, 0.135, 0.11, 0.039)
    }
    for (const x of [-6.841, 5.91]) {
      k.box(tin, x, 0.046, z * 0.976, 0.655, 1.374, 0.117)
      k.box(body, x, 0.046, z * 1.039, 0.534, 1.242, 0.092)
      k.box(iron, x, 0.275, z * 1.092, 0.242, 0.247, 0.04)
    }
    plate(
      k,
      [
        [2.21, 0.58],
        [-3.899, 10.56],
        [-5.13, 10.51],
        [-2.75, 0.51],
      ],
      [0, -0.451, 0],
      '#c2bab0',
      0.152,
      [d * PI * 0.5, 0, 0],
    )
    plate(
      k,
      [
        [-8.062, 0.23],
        [-10.76, 3.527],
        [-11.33, 3.511],
        [-9.76, 0.23],
      ],
      [0, 0.618, 0],
      teal,
      0.094,
      [d * PI * 0.5, 0, 0],
    )
    k.bar(tin, [1.79, -0.25, d * 3.5], [1.723, -0.867, d * 3.575], 0.134)
    lateral(body, 1.562, -1.002, d * 3.575, 0.431, 0.651, 1.905)
    lateral(ink, 2.526, -1.002, d * 3.575, 0.55, 0.55, 0.098)
    lateral(tin, 2.55, -1.002, d * 3.575, 0.205, 0.205, 0.172)
    k.bar(gunmetal, [-1.05, -0.532, d * 1.948], [-1.05, -2.036, d * 1.948], 0.076)
    for (const dx of [-0.321, 0.321])
      k.cyl(ink, dx - 1.05, -2.012, d * 1.948, 0.327, 0.309, 0.317, 14, 0, PI / 2)
  }
  k.bar(tin, [5.55, -0.84, 0], [5.55, -2.067, 0], 0.084)
  k.cyl(ink, 5.571, -2.062, 0, 0.274, 0.26, 0.274, 14, 0, PI / 2)
  plate(
    k,
    [
      [-9.704, 0.18],
      [-11.29, 4.371],
      [-10.124, 4.371],
      [-6.443, 0.485],
    ],
    [0, 0.117, -0.167],
    livery,
    0.338,
  )
  plate(
    k,
    [
      [-9.98, 0.742],
      [-10.786, 3.145],
      [-8.029, 2.095],
      [-7.023, 1.061],
    ],
    [0, 0.117, -0.176],
    teal,
    0.357,
  )
  const root = group(s.scene, k, 0, ground + 2.337, -24, -0.17, 0, 0, false)
  const shadow = s.contact(0, ground + 0.058, -24, 29, 9, 0.76)
  s.motion.push((t) => {
    root.position.x = shadow.position.x = -62 + ((t * 0.468 + 64.6) % 123)
  })
}
function tarmac(s: Stage) {
  const k = new Kit(),
    rng = s.rng
  k.box('#9a907f', 0, ground - 0.061, -53, 160, 0.118, 106)
  for (let i = 0; i < 23; i++) {
    k.box(concrete, -66 + i * 6, ground + 0.014, -14, 0.06, 0.02, 28)
    if (i % 3 === 0) k.box(white, -66 + i * 6, ground + 0.025, -20, 0.117, 0.021, 20)
    k.box('#726b5d', -44 + i * 4, ground + 0.025, -12, 3.89, 0.025, 0.026)
  }
  k.box('#534e4a', 0, ground + 0.026, -38, 132, 0.031, 13.8)
  for (let i = 0; i < 26; i++) {
    k.box('#ded5aa', -53 + i * 4, ground + 0.045, -38, 2.39, 0.02, 0.133)
    k.box('#dcaa43', -52 + i * 4, ground + 0.017, -25, 2.628, 0.018, 0.21)
    for (const z of [-32, -44])
      s.lit.ball(z === -32 ? '#e1aa49' : '#668cef', -52 + i * 4, ground + 0.178, z, 0.108)
  }
  for (let i = 0; i < 13; i++) {
    const x = -60 + i * 10,
      height = 1.6 + rng() * 2.17
    k.box(select(['#c7b594', '#cf8c55', '#9a6552'], rng()), x, ground + height / 2, -61, 8.87, height, 7)
    k.box(tin, x, ground + height, -61, 9.357, 0.215, 7.28)
    k.box('#464c4c', x, ground + height * 0.39, -57.45, 5.9, height * 0.77, 0.13)
    for (const u of [-1, 1])
      s.lit.box('#fcc663', x + u * 3, ground + height * 0.844, -57.29, 0.253, 0.168, 0.14)
  }
  for (const x of [-29.7, -19.44, 4.16, 13.3, 23.52]) {
    k.cyl(tin, x, 3.14, -31.6, 0.132, 9.65, 0.079)
    k.box(iron, x, 7.876, -31.6, 1.812, 0.231, 0.416)
    for (const d of [-1, 0, 1]) s.lit.box('#edba6f', x + 0.61 * d, 7.793, -31.337, 0.489, 0.184, 0.08)
    s.pool(x, 7.77, -31.29, 4.1, 2.9, '#fcad54', 0.32, 0)
  }
  s.scene.add(k.done({ shadow: false }))
  tower(s, -9.69, -48.8)
  jet(s)
}

function radar(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#102429'
  c.fillRect(0, 0, w, h)
  const glow = c.createRadialGradient(0.5 * w, 0.5 * h, 0, 0.5 * w, 0.5 * h, 0.485 * h)
  glow.addColorStop(0, '#2d7968')
  glow.addColorStop(1, '#113d3d')
  c.fillStyle = glow
  c.beginPath()
  c.arc(w * 0.5, h * 0.5, h * 0.48, 0, TAU)
  c.fill()
  c.save()
  c.translate(w * 0.5, h * 0.5)
  c.lineWidth = 1.47
  c.strokeStyle = '#65b093'
  for (let j = 1; j <= 5; j++) {
    c.beginPath()
    c.arc(0, 0, h * 0.093 * j, 0, TAU)
    c.stroke()
  }
  for (let a = 0; a < 8; a++) {
    c.rotate(PI / 4)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(h * 0.49, 0)
    c.stroke()
  }
  c.restore()
  c.fillStyle = '#c4eb95'
  for (const [u, v] of [
    [0.32, 0.27],
    [0.39, 0.76],
    [0.71, 0.53],
    [0.579, 0.32],
    [0.25, 0.67],
  ]) {
    c.fillRect(u * w, v * h, 8, 8)
    c.fillRect(u * w + 13, v * h - 4, 29, 3)
  }
  print(c, 'ABQ', w * 0.039, h * 0.09, h * 0.086, w * 0.188, '#9ed9ba', 'left')
}
function board(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#141f24'
  c.fillRect(0, 0, w, h)
  print(c, 'DEPARTURES', w * 0.06, h * 0.121, h * 0.129, w * 0.79, '#ffd076', 'left')
  for (let j = 0; j < 8; j++) {
    c.fillStyle = j % 2 ? '#293135' : '#1a282d'
    c.fillRect(w * 0.047, h * (0.199 + j * 0.094), w * 0.91, h * 0.088)
    print(
      c,
      ['SANTA FE', 'PHOENIX', 'DENVER', 'AUSTIN', 'DALLAS', 'LAS VEGAS', 'EL PASO', 'SEATTLE'][j],
      w * 0.073,
      h * (0.238 + j * 0.094),
      h * 0.069,
      w * 0.643,
      '#dde5c8',
      'left',
      'monospace',
    )
    c.fillStyle = j % 3 === 1 ? '#cc5530' : '#b9c65c'
    c.fillRect(0.742 * w, h * (0.228 + j * 0.094), 0.147 * w, 0.021 * h)
  }
}

export function airport() {
  const s = new Stage([0.785, 1.514, 4.237, -0.188, 1.71, 0.15, 37.7], [6.44, 4.11, -11.28], 326)
  const k = s.set
  s.shell('#98937e', '#696251', 3.284)
  k.box('#484e4c', 0, 0.424, -0.058, 10, 0.851, 0.221)
  k.box(gunmetal, 0, 3.133, -0.062, 10, 0.341, 0.309)
  k.box('#3e4242', 4.89, 1.61, 2.95, 0.16, 3.25, 8.17)
  k.box(blue, 0, 0.881, 0.082, 10, 0.089, 0.271)
  // The glazed wall leans out over the apron. Keep the tower clear of seams.
  for (const x of [-4.6, -2.82, -1.311, 0.899, 2.62, 4.6]) {
    k.box(dark, x, 1.93, -0.181, 0.102, 2.176, 0.185, 0, -0.179)
    k.box('#969081', x - 0.036, 1.927, -0.086, 0.029, 2.17, 0.02, 0, -0.179)
  }
  s.glass(0, 1.939, -0.192, 9.8, 2.088, 0, '#7facc2', 0.059).rotation.x = -0.179
  k.box('#4b4f4d', 0, 2.986, -0.094, 10, 0.13, 0.61)
  k.box('#333b3b', 0, 3.12, 0.438, 10, 0.176, 0.535)
  for (let n = 0; n < 5; n++) k.box(tin, 0, 3.081, 0.179 + n * 0.106, 10, 0.209, 0.042)
  k.box(dark, -1.964, 2.626, 0.16, 1.436, 0.63, 0.284)
  k.label(-1.962, 2.646, 0.317, 1.296, 0.253, 0, 'AIRFIELD OPS', white, teal, true)
  clock(s, 1.45, 2.68, 0.291, 0.259)
  k.box(iron, 1.45, 2.76, 0.213, 0.632, 0.651, 0.148)
  tarmac(s)
  // Wood-veneered consoles with a gentle perspective break at either side.
  k.box(gunmetal, 0, 0.429, 1.356, 7.92, 0.858, 1.326)
  k.box('#906141', 0, 0.881, 1.362, 8.014, 0.057, 1.448)
  k.box('#465055', 0, 0.922, 1.356, 8.047, 0.054, 1.412)
  k.box('#21282a', 0, 0.57, 1.999, 7.964, 0.55, 0.13)
  for (let i = -4; i <= 4; i++) {
    k.box(dark, i * 0.843, 0.981, 0.872, 0.814, 0.19, 0.29, 0.0, 0.16)
    for (let j = 0; j < 12; j++) {
      k.box(j === 7 ? red : tin, i * 0.843 - 0.321 + 0.059 * j, 1.017, 1.013, 0.033, 0.033, 0.036)
      s.lit.box(
        j % 4 === 0 ? '#ee7757' : '#72b29e',
        i * 0.843 - 0.321 + 0.059 * j,
        0.983,
        1.018,
        0.022,
        0.013,
        0.016,
      )
    }
  }
  const screen = terminal(s, -0.111, 0.95, 1.24, 0.028, radar, '#333d3b', 0.761)
  terminal(s, -0.921, 0.949, 1.313, 0.273, board, '#71736a', 0.709)
  terminal(s, 1.818, 0.95, 1.214, -0.264, board, gunmetal, 0.761)
  // A sweep on the face of the cathode ray tube, registered to its tilted housing.
  const needle = new T.Mesh(
    new T.CircleGeometry(0.215, 28, 0, 0.172),
    new T.MeshBasicMaterial({
      color: '#acf98e',
      opacity: 0.52,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  needle.position.copy(screen.position)
  needle.position.z += 0.009
  s.scene.add(needle)
  s.motion.push((t) => {
    needle.rotation.set(0, 0.028, -t * 0.997, 'YXZ')
  })
  for (const x of [-1.89, 0.798]) {
    k.box('#2d3232', x, 0.982, 1.518, 0.669, 0.199, 0.557, 0, 0.217)
    for (let i = 0; i < 7; i++) {
      const z = 1.341 + i * 0.069,
        y = 1.134 - 0.015 * i
      k.box('#51565a', x, y, z, 0.642, 0.029, 0.067, 0, 0.217)
      for (const side of [-1, 1]) {
        k.box(
          select([paper, '#a7d1d2', '#e8a477', '#dada8a'], s.rng()),
          x + side * 0.163,
          y + 0.024,
          z,
          0.297,
          0.019,
          0.053,
          0,
          0.217,
        )
        k.box(iron, x + side * 0.139, y + 0.037, z, 0.102, 0.001, 0.01, 0, 0.217)
      }
    }
  }
  deskPhone(s, -1.548, 0.955, 1.692, 0.185)
  pencilCup(k, 0.432, 0.954, 1.202, tin)
  mug(s, 0.334, 0.956, 1.739, '#aa4223')
  documents(k, 1.465, 0.961, 1.789, 0.067, 0.298, -0.108)
  rollingChair(s, -1.078, 2.756, blue, PI - 0.308)
  rollingChair(s, 1.847, 2.646, '#733d2d', PI + 0.272)
  s.light('#7cc8be', -0.078, 1.423, 1.984, 0.374, 2.56, 1.76)
  s.light('#c9e2dc', -1.29, 2.835, 2.468, 1.83, 4.81, 1.63)
  s.light('#ffa664', 2.09, 2.22, 1.834, 1.023, 3.26, 1.3)
  s.strip(-1.407, 3.14, 2.37, 1.78, 0.31)
  s.strip(0.818, 3.14, 2.37, 1.78, 0.31)
  return s.finish([0.785, 1.514, 4.237, 0.42, 1.484, 0.15, 40.1])
}

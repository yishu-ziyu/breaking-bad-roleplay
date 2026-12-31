import * as T from 'three'
import { Kit, PI, TAU, seed, select, canvasTexture } from './kit.ts'
import { pot, vent, condenser, windowPane, umbrella, roof, shrub } from './props.ts'
import type { CoreSite } from '../setting.ts'

const cream = '#f5daa7',
  chalk = '#ffedce',
  brick = '#b4462a',
  iron = '#414145',
  rust = '#965336',
  turquoise = '#348383',
  coral = '#cd533d',
  sun = '#f3ab43'
function star(k: Kit, x: number, y: number, z: number, r: number, ink: string, angle = 0) {
  for (let i = 0; i < 4; i++) k.box(ink, x, y, z, 0.11 * r, (i % 2 ? 1.28 : 2) * r, 0.15, angle, 0, (i * PI) / 4)
  k.ball(chalk, x, y, z, 0.18 * r, 0.18 * r, 0.16)
}
function patina(k: Kit, x: number, z: number, w: number, d: number, h: number, seedValue = 381) {
  const rnd = seed(seedValue)
  for (let i = 0; i < 90; i++) {
    const xx = x + (rnd() - 0.5) * w,
      zz = z + (rnd() - 0.5) * d
    k.box(
      select(['#ad8161', '#91664f', '#ce9464', '#b49579'], rnd()),
      xx,
      h + 0.01,
      zz,
      0.08 + rnd() * 0.25,
      0.015,
      0.016 + rnd() * 0.083,
      rnd(),
    )
  }
}
function motel() {
  const k = new Kit()
  const x = -13.7,
    z = -17.3,
    w = 19.8
  k.box('#d1885f', x, 3.12, z, w, 6.24, 5.7)
  k.box('#a4523b', x, 1.37, z, w + 0.12, 2.71, 5.78)
  k.box('#d89962', x, 4.64, z, w + 0.1, 2.96, 5.82)
  roof(k, x, 6.25, z, w + 0.5, 6, '#e9c192', '#98745a')
  patina(k, x, z, w, 5.7, 6.34)
  for (const t of [-20, -12.5, -6.8]) {
    condenser(k, t, 6.37, -18, 0.95)
    vent(k, t - 0.91, 6.33, -16.3, 0.135)
    k.box('#c6a283', t + 0.77, 6.42, -18.48, 0.094, 0.127, 2.69)
  }
  for (const level of [0, 1]) {
    const y = level * 3.08
    k.box(cream, x, y + 0.135, -13.54, w + 0.2, 0.24, 2.02)
    k.box(coral, x, y + 0.163, -12.501, w + 0.21, 0.155, 0.076)
    k.box(chalk, x, y + 2.96, -14.42, w + 0.04, 0.16, 0.18)
    for (let i = 0; i < 6; i++) {
      const dx = -21.3 + 3.05 * i
      k.box('#75382a', dx + 0.83, y + 1.41, -14.312, 1.16, 2.32, 0.28)
      k.box(i === 5 ? '#b9432c' : '#2c7f7a', dx + 0.83, y + 1.35, -14.125, 1, 2.2, 0.12)
      k.box('#79aaa1', dx + 0.83, y + 1.78, -14.042, 0.72, 0.54, 0.045)
      k.box('#e6bf70', dx + 0.48, y + 1.23, -14.012, 0.083, 0.12, 0.08)
      k.box('#593b2b', dx + 1.49, y + 1.9, -14.11, 0.22, 0.24, 0.11)
      windowPane(k, dx - 0.62, y + 1.67, -14.31, 1.18, 1.19, 0, (i + level) % 4 === 0)
      k.box('#bdb9a1', dx - 0.42, y + 0.68, -14.07, 0.76, 0.4, 0.55)
      for (let j = 0; j < 3; j++) k.box('#625a50', dx - 0.42, y + 0.57 + j * 0.082, -13.78, 0.69, 0.043, 0.023)
      k.box(cream, dx - 1.49, y + 1.63, -12.69, 0.14, 2.98, 0.16)
      if (level) {
        for (let j = 0; j < 9; j++) k.box(turquoise, dx - 1.43 + j * 0.34, y + 0.75, -12.59, 0.038, 0.99, 0.045)
        k.box('#3f6961', dx, y + 1.21, -12.59, 3.08, 0.074, 0.09)
        k.box('#b68259', dx, y + 0.44, -12.59, 3.05, 0.09, 0.065)
      }
      if (i % 2 === 0) pot(k, dx + 0.03, -13.6, 0.71, y + 0.28)
    }
  }
  k.box('#9d543e', x, 6.26, -13.61, w + 0.51, 0.28, 2.16)
  k.box('#f0ca8c', x, 6.12, -12.42, w + 0.59, 0.23, 0.24)
  for (let i = 0; i < 111; i++)
    k.box(i % 4 ? '#b85c35' : '#c57547', x - 10 + i * 0.181, 6.41, -13.64, 0.148, 0.12, 2.41, 0, 0.12)
  for (let i = 0; i < 11; i++) {
    k.box('#cb9664', -4.66, 0.182 + 0.28 * i, -9.02 - i * 0.35, 1.62, 0.2, 0.42)
    k.box('#493f36', -5.31, 0.65 + i * 0.28, -9.02 - i * 0.35, 0.061, 1.07, 0.065)
  }
  k.bar(iron, [-5.31, 1.12, -8.96], [-5.31, 4.22, -12.86], 0.052)
  k.box('#dc9364', -24.3, 1.92, -12, 4.2, 3.84, 14.2)
  roof(k, -24.3, 3.88, -12, 4.42, 14.42, '#f2cc9a', '#ae7752')
  for (let j = 0; j < 4; j++) windowPane(k, -22.15, 1.96, -7.09 - j * 2.98, 2.1, 1.46, PI / 2, j % 3 === 1)
  k.label(-24.3, 2.94, -4.867, 3.36, 0.68, 0, 'OFFICE', chalk, brick)
  windowPane(k, -24.31, 1.33, -4.845, 2.48, 1.62)
  condenser(k, -24.4, 3.99, -8.4)
  k.box('#eee0ce', -17.6, 0.107, -9.8, 7.01, 0.196, 5.29)
  k.box('#4ea3a5', -17.6, 0.21, -9.8, 6.46, 0.04, 4.67)
  const surface = canvasTexture(512, 320, (c, w, h) => {
    c.fillStyle = '#41b5b9'
    c.fillRect(0, 0, w, h)
    const r = seed(3831)
    for (let i = 0; i < 330; i++) {
      c.strokeStyle = i % 4 ? '#d3fcdb77' : '#2b7e8a77'
      c.lineWidth = r() * 2.9 + 0.15
      c.beginPath()
      const x = r() * w,
        y = r() * h
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 8, y + 11 * r(), x + 28 * r(), y + 5 * r())
      c.stroke()
    }
    c.lineWidth = 15
    c.strokeStyle = '#2d868a'
    c.strokeRect(0, 0, w, h)
    c.lineWidth = 2
    c.strokeStyle = '#f8f3c8'
    c.strokeRect(9, 9, w - 18, h - 18)
  })
  const pool = new T.Mesh(
    new T.PlaneGeometry(6.45, 4.65),
    new T.MeshStandardMaterial({ map: surface, roughness: 0.23, metalness: 0.12 }),
  )
  pool.name = 'pool'
  pool.rotation.x = -PI / 2
  pool.position.set(-17.6, 0.239, -9.8)
  pool.receiveShadow = true
  k.g.add(pool)
  for (const t of [0, 0.56])
    k.curve(
      '#e1d3af',
      [
        [-14.5, 0.46, -9.3 + t],
        [-14.17, 0.86, -9.3 + t],
        [-14.03, 0.46, -9.3 + t],
        [-14.03, 0.19, -9.3 + t],
      ],
      0.041,
    )
  for (const dx of [-19.8, -16.2]) {
    k.box('#fef4cc', dx, 0.34, -6.45, 1.79, 0.13, 0.67)
    k.box('#cde0bb', dx + 0.74, 0.6, -6.45, 0.68, 0.12, 0.67, 0, 0, 0.78)
    k.box('#d29064', dx, 0.16, -6.45, 1.14, 0.24, 0.55)
  }
  umbrella(k, -21.09, -10.65, '#e2763d', 0.82)
  // The freestanding, two-sided Googie motel pylon.
  for (const t of [-0.52, 0.52]) k.cyl('#8e4837', -6.49 + t, 3.33, -5.38, 0.104, 6.66)
  k.box('#893e30', -6.5, 5.91, -5.41, 2.12, 5.84, 0.49, -0.24)
  k.box('#f5cfa2', -6.5, 5.91, -5.41, 1.95, 5.69, 0.56, -0.24)
  k.sign(
    -6.57,
    5.91,
    -5.121,
    1.82,
    5.51,
    -0.24,
    (c, w, h) => {
      c.fillStyle = '#c34329'
      c.fillRect(0, 0, w, h)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '900 ' + h * 0.186 + 'px "Arial Black",sans-serif'
      c.fillStyle = '#ffebaf'
      ;[...'MOTEL'].forEach((ch, i) => c.fillText(ch, w / 2, h * (0.115 + i * 0.193), w * 0.81))
      for (let i = 0; i < 32; i++)
        for (const x of [w * 0.048, w * 0.952]) {
          c.beginPath()
          c.arc(x, h * (0.018 + i * 0.031), w * 0.018, 0, TAU)
          c.fill()
        }
    },
    true,
  )
  const lettering = k.g.children.at(-1) as T.Mesh
  const reverse = lettering.clone()
  reverse.position.set(-6.43, 5.91, -5.699)
  reverse.rotation.y = PI - 0.24
  k.g.add(reverse)
  k.label(-6.43, 2.88, -5.63, 3.68, 0.76, PI - 0.24, 'VACANCY', '#f9e1a3', '#205959', true)
  k.box('#255b59', -6.5, 2.84, -5.38, 3.91, 0.92, 0.44, -0.24, 0, 0.05)
  k.label(-6.571, 2.88, -5.125, 3.68, 0.76, -0.24, 'VACANCY', '#f9e1a3', '#205959', true)
  star(k, -7.51, 8.87, -5.18, 1.08, sun, -0.24)
  for (let j = 0; j < 7; j++)
    for (const yy of [1.8, 4.72]) windowPane(k, -21.66 + 2.64 * j, yy, -20.25, 1.38, 1.03, PI, j % 3 === 0)
  for (const t of [-1, 1])
    for (const y of [1.7, 4.8]) windowPane(k, -3.736, y, -17.28 + t * 1.34, 1.58, 1.15, PI / 2, t > 0)
  k.label(-3.677, 3.29, -17.28, 4.28, 0.87, PI / 2, 'S U N S E T', cream, '#9e402a')
  k.label(-26.466, 2, -11.29, 7.52, 1.65, -PI / 2, 'S U N S E T', cream, '#92462e')
  return k.done()
}
function diner() {
  const k = new Kit(),
    x = -9.7,
    z = 13.6
  k.box('#b44a36', x, 1.69, z, 9.5, 3.38, 6.1)
  k.box(cream, x, 1.75, z, 9.68, 1.78, 6.28)
  k.box('#c95237', x, 1.11, z, 9.79, 0.24, 6.39)
  k.box(turquoise, x, 0.77, z, 9.73, 0.16, 6.36)
  for (let i = 0; i < 5; i++) windowPane(k, x - 3.75 + i * 1.85, 2.12, z - 3.13, 1.55, 1.29, PI, i === 3)
  for (const dx of [-1, 1])
    for (let j = 0; j < 3; j++)
      windowPane(k, x + dx * 4.83, 2.08, z - 2 + j * 2, 1.55, 1.24, (-PI / 2) * dx, j === 1)
  k.box('#9c4b38', x, 1.44, z - 3.19, 1.52, 2.8, 0.22)
  k.box('#23635e', x, 1.35, z - 3.34, 1.24, 2.57, 0.12)
  k.box('#764532', x, 0.13, z - 3.73, 1.94, 0.26, 0.69)
  k.box('#81a7a0', x, 1.82, z - 3.42, 0.89, 1.21, 0.07)
  k.box('#ddbd74', x + 0.4, 1.29, z - 3.5, 0.08, 0.29, 0.05)
  for (let i = 0; i < 25; i++) {
    const dx = x - 4.85 + i * 0.405
    k.box(i % 2 === 0 ? coral : chalk, dx, 2.99, 9.9, 0.406, 0.077, 1.25, 0, -0.27)
    k.box(i % 2 === 0 ? coral : chalk, dx, 2.71, 9.29, 0.405, 0.27, 0.086)
  }
  for (const [y, ink] of [
    [3.33, cream],
    [3.51, turquoise],
    [3.68, cream],
  ] as const)
    k.box(ink, x, y, z, 10.16, 0.17, 6.78)
  roof(k, x, 3.79, z, 9.95, 6.56, '#2b756e', '#92826d')
  k.box('#317d78', x, 3.96, z - 3.25, 10, 0.42, 0.24)
  patina(k, x, z, 9.45, 6.12, 3.88)
  k.box('#c49973', -8, 1.37, 19.2, 7, 2.74, 3.29)
  roof(k, -8, 2.76, 19.2, 7.28, 3.52)
  for (const dx of [-12.7, -7.1]) condenser(k, dx, 3.9, 14.4)
  for (const dx of [-11, -10.44, -9.88]) vent(k, dx, 3.89, 15.7, 0.165)
  for (const xx of [-11.76, -8.1]) {
    k.box(iron, xx, 4.61, 11.5, 0.075, 1.64, 0.09)
    k.bar(iron, [xx, 5.2, 11.55], [xx, 3.9, 12.74], 0.046)
  }
  k.box('#743826', x, 5.28, 11.46, 6.28, 1.47, 0.24)
  k.label(x, 5.28, 11.315, 6.15, 1.31, PI, 'C O M E T', '#fff3b6', '#b34027', true)
  k.label(x, 5.28, 11.601, 6.15, 1.31, 0, 'C O M E T', '#fff3b6', '#b34027', true)
  k.box(cream, x, 6, 11.48, 6.44, 0.13, 0.28)
  star(k, -12.66, 6.19, 11.22, 0.93, sun)
  umbrella(k, -15.04, 7.65, '#e66033', 0.83)
  k.cyl(rust, -5.5, 2.03, 8.9, 0.08, 4.06)
  k.box('#d9a56e', -5.5, 4, 8.9, 2.76, 1.29, 0.34, -0.43)
  k.label(-5.591, 4, 9.075, 2.65, 1.17, -0.43, 'DINER', chalk, '#b14c30', true)
  k.label(-5.41, 4, 8.727, 2.65, 1.17, PI - 0.43, 'DINER', chalk, '#b14c30', true)
  for (let i = 0; i < 3; i++) windowPane(k, -10.2 + 2.2 * i, 1.38, 20.953, 1.56, 1.16)
  k.box('#944631', -8, 2.46, 20.985, 6.93, 0.31, 0.13)
  for (const dx of [-10.2, -6.4]) vent(k, dx, 2.9, 19, 0.2)
  return k.done()
}
function radio() {
  const k = new Kit()
  k.box('#c46543', -21, 2.3, 13.6, 8.6, 4.6, 8)
  roof(k, -21, 4.64, 13.6, 8.91, 8.25, '#df9270', '#b78361')
  for (let i = 0; i < 3; i++) k.box('#f1dca5', -21, 3.81 - i * 0.45, 13.6, 8.74, 0.16, 8.15)
  for (let i = 0; i < 4; i++) windowPane(k, -24.2 + i * 2.1, 1.95, 9.56, 1.64, 1.56, PI)
  for (let i = 0; i < 5; i++) windowPane(k, -25.34, 2.04, 10.6 + i * 1.52, 1.04, 1.48, -PI / 2)
  k.box('#e7ba85', -21, 2.87, 9, 4.9, 0.26, 1.49)
  k.box('#de9959', -21, 1.58, 9.46, 2.06, 3.17, 0.27)
  k.box('#386769', -21, 1.31, 9.27, 1.48, 2.59, 0.18)
  k.label(-21, 3.83, 9.494, 4.78, 1.2, PI, '98.6 FM', chalk, '#334e50', true)
  condenser(k, -23, 4.77, 11.55)
  const x = -20,
    z = 14.16
  for (let i = 0; i < 8; i++) {
    const y = 4.76 + i * 1.29,
      r = 1.19 - i * 0.13,
      s = r - 0.13,
      color = i % 4 < 2 ? '#a53c2c' : '#e6d9bc'
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        k.bar(color, [x + a * r, y, z + b * r], [x + a * s, y + 1.29, z + b * s], 0.065, 0.06)
        k.bar(iron, [x + a * r, y, z + b * r], [x - a * s, y + 1.29, z + b * s], 0.029)
        k.bar(iron, [x + a * r, y, z + b * r], [x + a * s, y + 1.29, z - b * s], 0.029)
        k.bar('#514236', [x + a * r, y, z + b * r], [x - a * r, y, z + b * r], 0.033)
      }
  }
  k.cyl(coral, x, 15.51, z, 0.077, 2.35)
  k.ball('#ed3723', x, 16.78, z, 0.16)
  for (let i = 0; i < 3; i++) k.bar(iron, [x - 0.4, 14.8 - i * 0.4, z], [x + 0.4, 14.8 - i * 0.4, z], 0.027)
  k.box('#713e2a', -21, 6.17, 10.32, 6.44, 1.5, 0.16)
  for (const x0 of [-23.3, -18.6]) k.box(iron, x0, 5.36, 10.34, 0.084, 1.37, 0.1)
  k.label(-21, 6.2, 10.214, 6.39, 1.45, PI, 'K A B Q', cream, '#973726', true)
  k.label(-21, 6.2, 10.43, 6.39, 1.45, 0, 'K A B Q', cream, '#973726', true)
  for (let i = 0; i < 2; i++) {
    const xx = -23.3 + i * 5
    k.cyl('#6b5947', xx, 5.13, 15, 0.1, 0.94)
    k.cyl('#dad7c7', xx, 5.77, 15, 0.24, 0.58, 0.94, 19, 0, -0.85, 0.14)
    k.bar('#4c5256', [xx, 5.79, 15], [xx, 6.45, 14.19], 0.039)
    k.ball('#abaeac', xx, 6.46, 14.16, 0.133)
  }
  k.box('#bb724b', -18, 1.15, 19.6, 5.03, 2.3, 3.5)
  k.box('#a75533', -18, 2.32, 19.6, 5.33, 0.18, 3.87)
  for (let i = 0; i < 3; i++) windowPane(k, -24.28 + i * 1.52, 1.84, 17.664, 1, 1.67)
  k.label(-20.83, 3.61, 17.71, 6.48, 1.42, 0, 'ON AIR', cream, brick)
  for (let i = 0; i < 3; i++) k.box('#613a29', -19.5 + i * 1.56, 1.19, 21.37, 1.33, 1.87, 0.07)
  condenser(k, -18.63, 2.48, 19.24, 0.82)
  return k.done()
}

function station() {
  const k = new Kit()
  k.box('#dda963', 11.1, 1.96, 18.3, 12.4, 3.92, 5.4)
  roof(k, 11.1, 3.97, 18.3, 12.75, 5.68, '#d38041', '#ad9177')
  for (let j = 0; j < 2; j++) {
    k.box('#623729', 8.05 + j * 4, 1.65, 15.55, 3.6, 3.31, 0.16)
    for (let i = 0; i < 16; i++)
      k.box(i < 4 ? '#867c6e' : '#b9b5a0', 8.05 + j * 4, 0.13 + i * 0.184, 15.445, 3.53, 0.163, 0.052)
    for (let i = 0; i < 4; i++) k.box('#526266', 6.73 + j * 4 + i * 0.88, 2.27, 15.39, 0.74, 0.35, 0.067)
  }
  k.label(10.2, 3.58, 15.434, 8.64, 0.75, PI, 'S E R V I C E', '#fff0c3', '#af3d25')
  windowPane(k, 15.72, 2, 15.56, 1.8, 1.56, PI)
  for (const z of [17.27, 19.42]) windowPane(k, 4.86, 2.21, z, 1.24, 1.54, -PI / 2)
  vent(k, 13.97, 4.07, 19.36)
  condenser(k, 14.6, 4.08, 17.3)
  for (const x of [8.35, 13.8]) {
    k.box('#d6bb94', x, 0.145, 11.2, 1.44, 0.29, 3.08)
    k.cyl('#e6c79d', x, 2.37, 11.35, 0.16, 4.73)
    for (const z of [10.32, 12.31]) {
      k.box(coral, x, 0.87, z, 0.86, 1.19, 0.53)
      k.box('#fcdeac', x, 1.61, z, 0.84, 0.73, 0.51)
      k.box('#423d37', x, 1.72, z - 0.27, 0.69, 0.31, 0.052)
      k.box('#65523a', x, 1.72, z + 0.27, 0.69, 0.31, 0.052)
      k.box(coral, x, 2.02, z, 0.89, 0.11, 0.61)
      k.curve(
        '#35322c',
        [
          [x + 0.41, 1.74, z],
          [x + 0.65, 1.18, z],
          [x + 0.59, 0.58, z],
          [x + 0.43, 1.11, z - 0.18],
        ],
        0.038,
      )
      k.box('#544737', x - 0.52, 0.99, z, 0.115, 1.22, 0.12)
    }
  }
  const hood = new Kit()
  hood.box('#eee1c8', 10.97, 4.59, 11.2, 11.21, 0.23, 5.68)
  hood.box('#c74721', 10.97, 4.83, 11.2, 11.32, 0.44, 5.81)
  hood.box('#edb345', 10.97, 5.05, 11.2, 11.38, 0.14, 5.83)
  hood.box('#d8c8af', 10.97, 5.15, 11.2, 11.23, 0.13, 5.7)
  for (let i = 0; i < 21; i++) hood.box('#bfb09b', 5.58 + i * 0.534, 5.235, 11.2, 0.038, 0.04, 5.79)
  const top = hood.done()
  top.name = 'canopy'
  k.g.add(top)
  k.cyl('#904135', 5.56, 2.86, 5.8, 0.124, 5.71)
  k.box('#e6cda0', 5.56, 4.23, 5.8, 2.15, 1.23, 0.28, -0.27)
  k.label(5.52, 4.25, 5.96, 2.02, 1.11, -0.27, '1.89⁹', '#f9edc8', '#913d26', true)
  k.label(5.6, 4.25, 5.64, 2.02, 1.11, PI - 0.27, '1.89⁹', '#f9edc8', '#913d26', true)
  k.cyl('#f5d790', 5.56, 6.31, 5.8, 1.28, 0.38, 1.28, 32, -0.27, PI / 2)
  for (const a of [-0.27, PI - 0.27]) {
    k.sign(
      5.56 + 0.205 * Math.sin(a),
      6.31,
      5.8 + 0.205 * Math.cos(a),
      2.45,
      2.45,
      a,
      (c, w, h) => {
        c.beginPath()
        c.arc(w / 2, h / 2, w / 2, 0, TAU)
        c.fillStyle = '#bd4023'
        c.fill()
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillStyle = '#ffeebe'
        c.font = 'bold ' + w * 0.18 + 'px Arial'
        c.fillText('ROUTE', w / 2, h * 0.3)
        c.font = '900 ' + w * 0.54 + 'px Impact, sans-serif'
        c.fillText('66', w / 2, h * 0.62, w * 0.69)
      },
      true,
    )
  }
  for (let i = 0; i < 5; i++) windowPane(k, 5.68 + 2.64 * i, 2.23, 21.035, 1.05, 1.27, 0, i % 2 === 0)
  k.box('#b64123', 11.1, 0.53, 21.04, 12.34, 0.61, 0.106)
  k.label(11.1, 3.42, 21.07, 11.81, 0.88, 0, 'T I R E S    ·    O I L    ·    G A S', cream, brick)
  k.box('#be8544', 11.21, 3.9, 21.23, 12.43, 0.17, 0.53)
  k.label(4.854, 1.09, 18.21, 4.89, 1.22, -PI / 2, 'G A R A G E', cream, brick)
  for (let i = 0; i < 4; i++) k.cyl(iron, 6.19, 4.05 + i * 0.074, 17.15, 0.46, 0.076)
  k.box('#e9ca99', 9.63, 4.24, 17.76, 0.06, 0.22, 3.44)
  condenser(k, 8.59, 4.07, 18.1)
  return k.done()
}
function wash() {
  const k = new Kit(),
    x = 22.1,
    z = 15
  k.box('#216663', x, 2.22, z, 7.9, 4.44, 10.8)
  for (const side of [-1, 1]) {
    k.box('#d5dbc6', x + side * 3.54, 2.27, z, 0.98, 4.54, 10.93)
    k.box('#edba51', x + side * 3.54, 1.27, z, 1.04, 0.42, 11.07)
    for (let i = 0; i < 5; i++) windowPane(k, x + side * 4.06, 2.83, 11.12 + i * 1.88, 1.37, 1.99, (side * PI) / 2)
  }
  k.box('#263e40', x, 1.78, 9.5, 5.83, 3.61, 0.21)
  for (const tx of [20.3, 23.9]) {
    for (let i = 0; i < 19; i++)
      k.cyl(i % 6 < 3 ? '#468c8f' : '#719d9b', tx, 0.22 + i * 0.16, 9.29, 0.62, 0.135, 0.62, 11, i * 0.2)
    k.cyl('#d0bf91', tx, 3.29, 9.32, 0.18, 0.39)
  }
  roof(k, x, 4.63, z, 8.36, 11.02, '#357974', '#a1a194')
  for (let i = 0; i < 7; i++) {
    k.box('#376369', x, 4.91, 11.29 + i * 1.33, 4.3, 0.39, 1.24)
    for (const d of [-1, 1]) k.box('#7faeac', x + d * 0.99, 5.13, 11.29 + i * 1.33, 1.9, 0.13, 1.13)
  }
  k.box('#278688', x, 4.69, 9.44, 8.49, 1.92, 0.46)
  k.label(x, 4.77, 9.183, 8.17, 1.48, PI, 'CAR WASH', '#fff2cf', '#237b7f', true)
  k.box('#f7c456', x, 3.85, 9.09, 8.47, 0.15, 0.32)
  k.cyl('#647370', 24.8, 2.42, 6.26, 0.082, 4.84)
  k.box('#395d57', 24.8, 4.48, 6.26, 2.71, 1.13, 0.19)
  k.label(24.8, 4.46, 6.137, 2.62, 1.09, PI, 'WASH', '#f1dfa1', '#267d79', true)
  k.box('#263d3d', x, 1.78, 20.45, 5.83, 3.61, 0.18)
  for (let j = 0; j < 13; j++)
    k.box(j % 2 ? '#3f797a' : '#3c6668', x - 2.47 + 0.412 * j, 1.95, 20.574, 0.27, 2.99, 0.058, 0, 0.024 * (j % 3))
  k.label(x, 3.94, 20.55, 6.48, 0.91, 0, 'B L U E   W A V E', cream, '#2d7276', true)
  return k.done()
}
function yard() {
  const k = new Kit()
  const r = seed(992)
  k.box('#b47e58', 20, 2.14, -16.4, 11.2, 4.28, 6.9)
  for (let i = 0; i < 66; i++)
    k.box(i % 3 ? '#bd7c51' : '#c2855c', 14.5 + 0.17 * i, 2.14, -12.88, 0.1, 4.19, 0.068)
  for (const d of [-1, 1]) {
    k.box('#d5b98f', 20, 4.91, -16.4 + d * 1.83, 11.86, 0.29, 3.99, 0, d * 0.33)
    for (let j = 0; j < 65; j++) {
      k.box(
        select(['#bc8261', '#9a5741', '#bb6a46', '#ad603f', '#ba8053'], r()),
        14.23 + j * 0.18,
        5.08,
        -16.4 + d * 1.83,
        0.129,
        0.084,
        4,
        0,
        d * 0.33,
      )
    }
  }
  k.box('#8a4f3e', 20, 5.7, -16.4, 11.92, 0.12, 0.22)
  k.box('#534039', 20, 1.66, -12.79, 5.7, 3.32, 0.24)
  for (let i = 0; i < 13; i++) k.box('#918575', 20, 1.16 + 0.166 * i, -12.64, 5.34, 0.154, 0.097)
  k.label(20, 3.89, -12.77, 8.6, 0.98, 0, 'AUTO SALVAGE', '#f9d599', '#73422f')
  for (const xx of [15.91, 24.11]) windowPane(k, xx, 2.21, -12.77, 1.58, 1.7)
  for (let j = 0; j < 11; j++) {
    const x = 15.12 + 0.53 * j
    k.box(select(['#b2643f', '#907363', '#a37448', '#8a5947'], r()), x, 1, -9.63, 0.52, 1.95 + r() * 0.29, 0.1)
    k.box('#b29a79', x, 1, -9.56, 0.09, 1.94, 0.045)
  }
  for (const x of [14.84, 20.74]) k.cyl('#685544', x, 1.27, -9.59, 0.094, 2.54)
  k.label(18, 1.22, -9.49, 1.71, 0.73, 0, 'KEEP OUT', chalk, '#803426')
  for (let i = 0; i < 8; i++) {
    const x = 15.4 + r() * 4.62,
      z = -10.37 - r()
    for (let m = 0; m < 3 + r() * 3; m++) k.cyl('#413933', x, 0.14 + m * 0.23, z, 0.33, 0.21)
  }
  // Riveted tower with wind-worn lettering.
  const x = 8.29,
    z = -17.59
  for (const d of [-1, 1])
    for (const n of [-1, 1]) {
      k.box('#a09a7d', x + d * 2.21, 0.3, z + n * 2.21, 0.83, 0.62, 0.83)
      k.bar('#694638', [x + d * 2.21, 0.31, z + n * 2.21], [x + d * 1.57, 7.07, z + n * 1.57], 0.19, 0.156)
      k.bar('#7f503d', [x + d * 2.12, 1.22, z + n * 2.12], [x + d * 1.61, 6.3, z - n * 1.61], 0.065)
      k.bar('#7f503d', [x + d * 2.12, 1.22, z + n * 2.12], [x - d * 1.61, 6.3, z + n * 1.61], 0.065)
      k.box(iron, x + d * 1.93, 3.77, z, 0.121, 0.14, 3.94)
      k.box(iron, x, 3.77, z + n * 1.93, 3.94, 0.14, 0.12)
    }
  k.cyl('#8d5d47', x, 6.8, z, 3.14, 0.29, 3.14, 24)
  k.cyl('#7ba6a0', x, 8.98, z, 2.55, 4.16, 2.55, 32)
  for (let i = 0; i < 36; i++) {
    const a = (i * TAU) / 36
    k.cyl(
      i % 3 === 0 ? '#8db2a8' : '#649087',
      x + Math.sin(a) * 2.541,
      9,
      z + Math.cos(a) * 2.541,
      0.038,
      4,
      0.037,
      6,
    )
    k.cyl('#413f36', x + Math.sin(a) * 3.09, 7.31, z + Math.cos(a) * 3.09, 0.029, 0.89, 0.029, 6)
  }
  for (const y of [7.05, 10.86, 8.13, 9.94]) k.cyl('#4a736f', x, y, z, 2.617, 0.093, 2.617, 32)
  k.cyl('#ad6546', x, 11.83, z, 2.94, 1.64, 0.17, 28)
  for (let i = 0; i < 28; i++) {
    const a = (i * TAU) / 28
    k.bar(
      '#95573e',
      [x + 0.15 * Math.sin(a), 12.65, z + 0.15 * Math.cos(a)],
      [x + 2.97 * Math.sin(a), 11.03, z + 2.97 * Math.cos(a)],
      0.041,
    )
  }
  k.cyl('#e5a55f', x, 12.78, z, 0.26, 0.33, 0.18)
  for (const y of [7.36, 7.77]) {
    const ring = new T.TorusGeometry(3.09, 0.032, 5, 40)
    k.add(ring, iron, [x, y, z], [1, 1, 1], [PI / 2, 0, 0])
    ring.dispose()
  }
  for (const d of [-1, 1]) k.cyl(iron, x + 0.25 * d, 3.92, z + 3.07, 0.046, 7.82)
  for (let m = 0; m < 23; m++) k.box(iron, x, 0.18 + 0.34 * m, z + 3.07, 0.54, 0.043, 0.056)
  const a = -0.44
  for (const [j, l] of [...'ABQ'].entries()) {
    const theta = a + (j - 1) * 0.455
    k.label(
      x + Math.sin(theta) * 2.64,
      9,
      z + Math.cos(theta) * 2.64,
      1.18,
      1.49,
      theta,
      l,
      '#eee2b9',
      undefined,
      false,
    )
  }
  for (const t of [5.6, 7.65, 12.45]) {
    for (const row of [-19.85, -15.14])
      for (let i = 0; i < 2; i++) {
        const color = select(['#8e3c2e', '#547774', '#d19052', '#b9af82', '#7d4a32'], r())
        k.box(color, t, i * 0.87 + 0.39, row, 1.74, 0.71, 1.47, r() * 0.13)
        k.box('#625149', t, i * 0.87 + 0.79, row, 1.51, 0.19, 1.21, r() * 0.18)
      }
  }
  for (const side of [-1, 1])
    for (let j = 0; j < 3; j++)
      windowPane(k, 20 + side * 5.62, 2.37, -18.46 + 2.08 * j, 1.33, 1.25, (side * PI) / 2)
  k.label(20, 2.62, -19.91, 10.57, 2.34, PI, 'S A L V A G E', '#efdcb4', '#884632')
  shrub(k, 6.9, -14.6, 0.72)
  shrub(k, 14.63, -7.81, 0.75)
  return k.done()
}
export function blocks(scene: T.Scene) {
  const groups: Record<CoreSite, T.Group> = {
    motel: motel(),
    diner: diner(),
    station: station(),
    radio: radio(),
    wash: wash(),
    yard: yard(),
  }
  for (const [name, b] of Object.entries(groups)) {
    b.name = name
    b.userData.place = name
    scene.add(b)
  }
  return groups
}

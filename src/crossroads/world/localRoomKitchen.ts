import { Kit, PI, TAU, seed } from './kit.ts'
import type { Room } from './rooms.ts'
import { walls } from './localRoomWindow.ts'
import { lampShade, steam, wallClock, newsprint } from './localRoomThings.ts'
import {
  ash,
  bevel,
  copper,
  cream,
  gold,
  mint,
  mug,
  patina,
  plant,
  print,
  ring,
  setDesign,
  southwest,
  vista,
  walnut,
  wood,
} from './localRoomSet.ts'
import type { SetDesign, Paint } from './localRoomSet.ts'

function refrigerator(s: SetDesign) {
  const k = new Kit(),
    x = -0.543,
    w = 0.934,
    ivory = '#d9d1af'
  bevel(k, ash, x, 1.022, 0.446, w, 1.922, 0.79, 0.061)
  bevel(k, ivory, x, 1.002, 0.434, w + 0.035, 1.948, 0.77, 0.057)
  for (const [y, h] of [
    [0.697, 1.31],
    [1.681, 0.583],
  ]) {
    bevel(k, '#cdc7ac', x, y, 0.884, w + 0.038, h, 0.197, 0.056)
    k.bar(ash, [x + 0.381, y - 0.18, 0.995], [x + 0.381, y + 0.18, 0.995], 0.024)
    k.bar(cream, [x + 0.373, y - 0.17, 1.011], [x + 0.373, y + 0.17, 1.011], 0.016)
  }
  k.box('#887254', x, 1.361, 0.941, 0.923, 0.042, 0.056)
  for (let i = 0; i < 5; i++) k.box('#806644', x, 0.087 + i * 0.024, 0.994, 0.69, 0.007, 0.003)
  bevel(k, '#6d3d25', x - 0.274, 1.87, 0.985, 0.226, 0.071, 0.017, 0.008)
  k.label(x - 0.274, 1.868, 0.997, 0.206, 0.048, 0, 'M O N T E', '#f3d38b', '#633525')
  // An uneven family drawing, a desert postcard and the shopping list
  // overlap around the latch, out of the freezer door's way.
  const drawing: Paint = (c, w, h) => {
    c.fillStyle = '#f5e1b5'
    c.fillRect(0, 0, w, h)
    const rand = seed(32228)
    for (let j = 0; j < 24; j++) {
      c.strokeStyle = '#548b58'
      c.lineWidth = 2 + rand() * 4
      c.beginPath()
      c.moveTo(0, h * (0.77 + rand() * 0.16))
      c.lineTo(w, h * (0.78 + rand() * 0.16))
      c.stroke()
    }
    c.fillStyle = '#cda481'
    c.fillRect(w * 0.25, h * 0.46, 0.54 * w, 0.36 * h)
    c.fillStyle = '#bd4228'
    c.beginPath()
    c.moveTo(0.13 * w, 0.48 * h)
    c.lineTo(0.48 * w, 0.22 * h)
    c.lineTo(0.87 * w, 0.49 * h)
    c.closePath()
    c.fill()
    c.fillStyle = '#4c665a'
    c.fillRect(0.36 * w, 0.59 * h, w * 0.15, h * 0.23)
    c.fillStyle = '#608d9a'
    c.fillRect(0.58 * w, 0.61 * h, w * 0.1, h * 0.096)
    c.fillStyle = '#e49b38'
    c.beginPath()
    c.arc(0.81 * w, 0.19 * h, 0.094 * w, 0, TAU)
    c.fill()
    c.fillStyle = '#4e5c7a'
    c.font = '900 ' + w * 0.115 + 'px monospace'
    c.fillText('M   A  M  A', w * 0.09, h * 0.15, w * 0.57)
    patina(c, w, h, 1090)
  }
  print(s, x + 0.045, 1.637, 1.001, 0.351, 0.37, drawing, { width: 320, roll: 0.108 })
  print(s, x - 0.259, 1.512, 1.006, 0.245, 0.177, vista, { width: 216, roll: -0.11 })
  print(
    s,
    x - 0.134,
    1.125,
    1.002,
    0.211,
    0.333,
    (c, w, h) => {
      c.fillStyle = '#eee2be'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#75462d'
      c.font = 'italic bold ' + h * 0.094 + 'px Georgia'
      for (const [i, word] of ['coffee', 'milk', 'red chile', 'bread'].entries()) {
        c.fillText(word, w * 0.1, (0.21 + i * 0.16) * h, w * 0.84)
        c.fillStyle = '#537072'
        c.fillRect(0.06 * w, h * (0.25 + i * 0.16), w * 0.86, 1.3)
        c.fillStyle = '#573a2e'
      }
    },
    { width: 224, roll: -0.074 },
  )
  for (const [dx, y, key] of [
    [-0.167, 1.775, 0],
    [-0.281, 1.59, 1],
    [0.137, 1.84, 2],
    [-0.161, 1.26, 3],
    [0.258, 1.19, 0],
  ]) {
    k.cyl(
      [copper, '#477957', '#c88e2e', '#8f3835'][key],
      x + dx,
      y,
      1.023,
      0.033,
      0.017,
      0.033,
      21,
      0,
      PI / 2,
    )
  }
  const basket = new Kit()
  basket.cyl('#b77949', x, 2.069, 0.43, 0.289, 0.224, 0.32, 17)
  for (let i = 0; i < 6; i++)
    ring(basket, i % 2 ? walnut : gold, x, 1.977 + i * 0.04, 0.43, 0.29 + i * 0.005, 0.011)
  basket.cyl('#533624', x, 2.18, 0.43, 0.283, 0.011)
  for (let i = 0; i < 4; i++)
    basket.ball(
      i === 2 ? '#bb4529' : '#7b8947',
      x + 0.131 * Math.sin(i * 1.72),
      2.219,
      0.44 + 0.173 * Math.cos(i * 1.72),
      0.089,
      0.095,
      0.088,
    )
  s.group('fruit-basket', basket).position.x = -0.178
  s.group('family-fridge', k, 'lacquer')
}
const tiles: Paint = (c, w, h) => {
  const n = 16,
    s = w / n
  c.fillStyle = '#ecd4a7'
  c.fillRect(0, 0, w, h)
  for (let j = 0; j < h / s; j++)
    for (let i = 0; i < n; i++) {
      c.save()
      c.translate((i + 0.5) * s, (j + 0.5) * s)
      c.strokeStyle = '#a66e46'
      c.lineWidth = 2.2
      c.strokeRect(-s / 2, -s / 2, s, s)
      for (let side = 0; side < 4; side++) {
        c.rotate(PI / 2)
        c.fillStyle = (i + j) % 2 ? '#376963' : '#bf5534'
        c.beginPath()
        c.moveTo(0, 0)
        c.quadraticCurveTo(s * 0.33, -s * 0.18, 0, -s * 0.49)
        c.quadraticCurveTo(-s * 0.32, -s * 0.19, 0, 0)
        c.fill()
        c.fillStyle = '#c68b49'
        c.fillRect(0.299 * s, 0.299 * s, s * 0.124, s * 0.124)
      }
      c.fillStyle = '#805039'
      c.beginPath()
      c.arc(0, 0, 0.132 * s, 0, TAU)
      c.fill()
      c.restore()
    }
  patina(c, w, h)
}
function counters(s: SetDesign) {
  const k = new Kit(),
    teal = '#4c8176'
  const cabinet = (x: number, y: number, w: number, h: number, z: number, ink: string) => {
    k.box(ink, x, y, z, w, h, 0.068)
    k.box('#4d3826', x, y, z + 0.039, w - 0.071, h - 0.079, 0.018)
    k.box(ink, x, y, z + 0.049, w - 0.09, h - 0.099, 0.02)
    k.box(gold, x - 0.05, y + h * 0.36, z + 0.094, w * 0.253, 0.021, 0.046)
  }
  for (const [x, w] of [
    [1.96, 3.97],
    [-2.75, 3.37],
  ]) {
    k.box(walnut, x, 0.464, 0.367, w, 0.799, 0.716)
    bevel(k, '#e7cc9d', x, 0.908, 0.395, w + 0.01, 0.108, 0.79, 0.027)
    k.box('#547d69', x, 0.897, 0.792, w, 0.027, 0.012)
    for (let i = 0; i < 5; i++)
      cabinet(x - w * 0.5 + (w * (i + 0.5)) / 5, 0.514, w / 5 - 0.009, 0.658, 0.762, teal)
    print(s, x, 1.117, 0.029, w, 0.34, tiles, { width: 702 })
  }
  for (const x of [-3.68, -1.786, 3.348]) {
    k.box('#814226', x, 2.287, 0.26, 1.405, 1.312, 0.448)
    k.box('#9f603b', x, 2.921, 0.25, 1.49, 0.123, 0.546)
    for (const side of [-1, 1]) cabinet(x + side * 0.345, 2.279, 0.674, 1.237, 0.493, '#ad7348')
    k.box('#724331', x, 1.616, 0.291, 1.47, 0.077, 0.55)
    print(s, x, 1.347, 0.026, 1.428, 0.52, tiles)
  }
  k.box('#957552', 1.082, 0.975, 0.398, 1.027, 0.029, 0.61)
  k.box('#535d58', 1.082, 0.996, 0.395, 0.94, 0.021, 0.544)
  k.box('#8a968c', 1.082, 1.011, 0.45, 0.887, 0.012, 0.373)
  k.curve(
    '#c6beb1',
    [
      [1.04, 0.97, 0.161],
      [1.04, 1.392, 0.162],
      [1.04, 1.419, 0.369],
      [1.04, 1.334, 0.458],
    ],
    0.025,
    16,
  )
  k.cyl('#7b8782', 1.04, 1.336, 0.458, 0.033, 0.072)
  for (const d of [-1, 1]) {
    k.cyl('#b0aa98', 1.038 + d * 0.107, 1.041, 0.178, 0.039, 0.131)
    k.ball(d < 0 ? '#c95226' : '#44666b', 1.038 + d * 0.107, 1.112, 0.172, 0.046, 0.012, 0.044)
  }
  plant(k, 0.477, 1.208, 0.186, 0.69, '#b85936')
  plant(k, 2.17, 1.208, 0.173, 0.91, '#55816d')
  k.cyl(cream, 0.275, 1.1, 0.47, 0.096, 0.279, 0.099)
  for (const j of [-1, 0, 1]) {
    k.bar(walnut, [0.275, 1.125, 0.45], [0.275 + j * 0.081, 1.436 + j * 0.066, 0.46], 0.009)
    k.ball(j === 0 ? '#af5d29' : '#c99863', 0.275 + j * 0.081, 1.446 + j * 0.066, 0.46, 0.034, 0.064, 0.014)
  }
  for (let i = 0; i < 5; i++) {
    const x = 1.81 + i * 0.063
    k.cyl(i % 2 ? '#f8edcc' : '#47746c', x, 1.136, 0.424, 0.174, 0.039, 0.181, 24, 0, 0, 1.4)
  }
  // A scarlet enamel kettle and a battered stove with four burners.
  const sx = -2.02
  bevel(k, '#dcd2af', sx, 0.541, 0.51, 1.03, 0.855, 0.91, 0.041)
  k.box('#301f17', sx, 0.51, 0.971, 0.907, 0.53, 0.051)
  k.box('#4f4a42', sx, 0.522, 1.003, 0.706, 0.36, 0.016)
  k.box(cream, sx, 0.822, 1.032, 0.877, 0.064, 0.09)
  k.box('#d6c59d', sx, 1.09, 0.133, 1.04, 0.31, 0.173)
  for (let j = 0; j < 5; j++)
    k.cyl('#4e4e3a', sx - 0.413 + j * 0.203, 1.105, 0.22, 0.044, 0.041, 0.047, 16, 0, PI / 2)
  for (const d of [-1, 1])
    for (const z of [0.413, 0.743]) ring(k, ash, sx + 0.231 * d, 0.981, z, 0.124, 0.018)
  const ex = sx + 0.23
  k.cyl('#b13b2b', ex, 1.074, 0.72, 0.135, 0.133, 0.158, 24)
  k.cyl('#d75b32', ex, 1.177, 0.72, 0.16, 0.084, 0.093, 24)
  k.cyl(ash, ex, 1.224, 0.72, 0.092, 0.013)
  k.ball(ash, ex, 1.249, 0.72, 0.035, 0.025, 0.034)
  k.curve(
    ash,
    [
      [ex - 0.112, 1.166, 0.72],
      [ex - 0.124, 1.323, 0.72],
      [ex, 1.399, 0.72],
      [ex + 0.128, 1.315, 0.72],
      [ex + 0.106, 1.171, 0.72],
    ],
    0.018,
  )
  k.bar(copper, [ex + 0.105, 1.12, 0.727], [ex + 0.234, 1.228, 0.753], 0.061, 0.028)
  s.contact(0.263, 0.965, 0.483, 0.303, 0.41)
  s.contact(1.916, 0.965, 0.43, 0.593, 0.452)
  s.group('sink', k, 'lacquer')
}
function table(s: SetDesign) {
  const k = new Kit(),
    x = 0.79,
    z = 2.617
  bevel(k, '#835035', x, 0.757, z, 2.234, 0.098, 1.334, 0.045)
  print(s, x, 0.808, z, 2.164, 1.263, wood('#af744a'), { tilt: -PI * 0.5, rough: 0.61 })
  print(s, x, 0.813, z, 2.15, 0.541, southwest, { tilt: -PI * 0.5, width: 768 })
  for (const side of [-1, 1]) {
    const px = x + side * 0.81
    k.box(walnut, px, 0.389, z, 0.094, 0.752, 0.435)
    const seat = new Kit()
    bevel(seat, walnut, 0, 0.568, 0, 0.58, 0.081, 0.523)
    for (const d of [-1, 1]) seat.cyl(walnut, d * 0.251, 0.659, -0.241, 0.028, 1.15, 0.025, 10)
    for (let j = 0; j < 4; j++) seat.cyl('#916342', -0.15 + 0.1 * j, 0.882, -0.25, 0.011, 0.576)
    seat.box('#995734', 0, 1.193, -0.241, 0.54, 0.086, 0.055)
    const chair = s.group('breakfast-chair-' + side, seat)
    chair.position.set(x + side * 0.88, 0, 1.903 + side * 0.172)
    chair.rotation.y = side * 0.38
  }
  for (const side of [-1, 1]) {
    const cx = x + 0.569 * side,
      cz = z + 0.21 * side
    k.cyl('#f3dda6', cx, 0.835, cz, 0.157, 0.037, 0.211, 28)
    ring(k, mint, cx, 0.855, cz, 0.182, 0.005)
    k.cyl('#99693b', cx + 0.248, 0.84, cz, 0.009, 0.271, 0.01, 10, 0, PI / 2)
    bevel(k, '#a24927', cx, 0.882, cz, 0.19, 0.038, 0.158, 0.018, 0.11)
    bevel(k, '#dc9c52', cx, 0.903, cz, 0.171, 0.003, 0.138, 0.001, 0.11)
    if (side < 0) k.ball('#d15c23', cx - 0.139, 0.912, cz + 0.09, 0.069, 0.075, 0.064)
    else {
      k.ball('#ead9a4', cx, 0.914, cz, 0.078, 0.011, 0.06)
      k.ball('#f7daad', cx - 0.035, 0.913, cz + 0.037, 0.064, 0.013, 0.049)
      k.ball('#e6a022', cx + 0.014, 0.931, cz, 0.031, 0.021, 0.03)
    }
    s.contact(cx, 0.814, cz, 0.631, 0.639, 0.95)
  }
  const cx = x + 0.04,
    cz = z - 0.23
  mug(k, cx, 0.813, cz, '#397b6e', 1, 1.36)
  steam(s, cx, 0.969, cz)
  s.contact(cx, 0.814, cz, 0.331, 0.29, 0.92)
  s.contact(x - 0.335, 0.814, z + 0.253, 0.239, 0.243, 0.85)
  s.contact(x - 0.07, 0.814, z + 0.277, 0.276, 0.283, 0.84)
  mug(k, x - 0.335, 0.813, z + 0.253, '#c7642f', -1, 1.16)
  print(s, x + 0.557, 0.819, z - 0.272, 0.546, 0.304, newsprint, { tilt: -PI / 2, roll: -0.17 })
  k.cyl('#efe0c5', x - 0.07, 0.896, z + 0.277, 0.071, 0.146, 0.072, 18)
  k.cyl('#796553', x - 0.07, 0.979, z + 0.277, 0.073, 0.031, 0.062, 18)
  s.group('breakfast', k)
}

export function kitchen(): Room {
  const s = setDesign([1.96, 1.39, 4.59, 0.4, 1.404, 0.65, 38.7], [0.87, 1.76, 2.285])
  walls(s, {
    left: 0.171,
    right: 2.528,
    bottom: 1.208,
    top: 2.735,
    ink: '#e0be81',
    trim: '#f7d8a2',
    street: 'cottonwood',
    panes: 2,
    blind: 3,
  })
  refrigerator(s)
  counters(s)
  table(s)
  const k = new Kit()
  lampShade(s, k, 0.87, 2.105, 2.285, 0.302, '#b2512e', '#7f4523')
  wallClock(s, k, -0.794, 2.46, 0.061, 0.242, '#396965')
  s.lamp([-1.739, 1.51, 0.779], 0xffc276, 0.53, 0.97, 1.94)
  s.lamp([1.106, 1.88, 0.535], 0xffd592, 0.26, 1.51, 2.63)
  s.group('dome', k)
  return s.room
}

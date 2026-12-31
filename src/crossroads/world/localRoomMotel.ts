import * as T from 'three'
import { Kit, PI, TAU, seed } from './kit.ts'
import type { Room } from './rooms.ts'
import { walls } from './localRoomWindow.ts'
import { lampShade, pegBoard, telephone, wallClock } from './localRoomThings.ts'
import {
  ash,
  bevel,
  cream,
  gold,
  mint,
  patina,
  plant,
  print,
  ring,
  setDesign,
  vista,
  wood,
} from './localRoomSet.ts'
import type { SetDesign } from './localRoomSet.ts'

function roomKeys(s: SetDesign) {
  const k = new Kit(),
    x = 0.254,
    y = 1.574,
    w = 2.268,
    h = 1.408
  pegBoard(k, x, y, 0.108, w, h, '#572f1b')
  print(
    s,
    x,
    y,
    0.158,
    w - 0.034,
    h - 0.034,
    (c, W, H) => {
      wood('#824926')(c, W, H)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold ' + H * 0.046 + 'px Georgia'
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 8; col++) {
          const n = 1 + col + row * 8
          const cx = ((col + 0.5) * W) / 8,
            cy = ((row + 0.185) * H) / 4
          c.fillStyle = '#493020'
          c.fillRect(cx - 28, cy - 14, 56, 28)
          c.fillStyle = '#f2ce89'
          c.fillText(String(n).padStart(2, '0'), cx, cy + 2)
        }
    },
    { width: 848 },
  )
  const random = seed(2154)
  for (let row = 0; row < 4; row++) {
    const base = y + h / 2 - (row * h) / 4
    k.box('#b36e3d', x, base, 0.209, w, 0.029, 0.131)
    for (let col = 0; col < 8; col++) {
      const dx = x + ((col - 3.5) * w) / 8,
        dy = base - 0.121
      k.box('#6d3e25', dx + w / 16, base - h / 8, 0.181, 0.019, h / 4, 0.058)
      k.cyl('#d59846', dx, dy, 0.216, 0.009, 0.13, 0.009, 8, 0, PI / 2)
      k.ball(cream, dx, dy + 0.008, 0.278, 0.016)
      if (random() < 0.27) continue
      const tilt = (random() - 0.5) * 0.56
      ring(k, '#dda654', dx, dy - 0.033, 0.243, 0.039, 0.005, 0)
      const pick = col % 2 ? '#d8b57a' : '#cc8c43'
      k.ball(pick, dx - 0.023, dy - 0.075, 0.275, 0.022, 0.024, 0.008)
      k.box(pick, dx - 0.042, dy - 0.118, 0.279, 0.012, 0.09, 0.007, 0, 0, -0.28)
      k.box(pick, dx - 0.045, dy - 0.147, 0.279, 0.027, 0.012, 0.007, 0, 0, -0.28)
      const tag = col === 2 || col === 5 ? '#28756c' : '#bb4721'
      bevel(k, tag, dx + 0.027, dy - 0.132, 0.236, 0.084, 0.129, 0.023, 0.011, 0, 0, tilt)
      k.box(col === 5 ? '#ded09e' : gold, dx + 0.027, dy - 0.136, 0.254, 0.052, 0.034, 0.008, 0, 0, tilt)
    }
  }
  s.group('key-rack', k, 'lacquer')
}
function wallSign(s: SetDesign) {
  const k = new Kit()
  bevel(k, '#744123', 0.254, 2.628, 0.107, 2.39, 0.618, 0.142, 0.043)
  const sign = print(
    s,
    0.254,
    2.628,
    0.185,
    2.285,
    0.554,
    (c, w, h) => {
      c.fillStyle = '#1f4845'
      c.fillRect(0, 0, w, h)
      c.lineWidth = 5
      c.strokeStyle = '#dd9348'
      c.strokeRect(6, 6, w - 12, h - 12)
      c.save()
      c.beginPath()
      c.arc(0.117 * w, 0.488 * h, h * 0.303, PI, TAU)
      c.fillStyle = '#ff8f4e'
      c.fill()
      c.beginPath()
      for (let j = 0; j < 4; j++) {
        c.fillStyle = '#ffd079'
        c.fillRect(w * 0.038 + 0.007 * w * j, h * (0.505 + j * 0.091), w * (0.159 - j * 0.014), h * 0.05)
      }
      c.font = '900 ' + h * 0.653 + 'px "Avenir Next Condensed",Impact,sans-serif'
      c.fillStyle = '#ffdfa3'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.shadowColor = '#dc5a2b'
      c.shadowBlur = 19
      c.fillText('S U N S E T', w * 0.499, h * 0.531, w * 0.532)
      c.fillStyle = '#ff8d5b'
      c.font = '800 ' + h * 0.237 + 'px Impact,sans-serif'
      c.fillText('MOTEL', w * 0.872, h * 0.386, w * 0.164)
      c.font = '800 ' + h * 0.176 + 'px Georgia'
      c.fillStyle = '#eabd75'
      c.fillText('O F F I C E', w * 0.87, h * 0.661, w * 0.17)
      c.restore()
      patina(c, w, h, 4300)
    },
    { lit: 0.44, bright: 1.14, width: 832 },
  )
  s.act((t, c) => (sign.material.emissiveIntensity = 0.43 + c.night * 1.18 + 0.037 * Math.sin(t * 2.051)))
  s.shine(-0.62, 2.705, 0.251, 0.734, 0xffa855, 0.139, 0.23)
  s.group('sunset', k)
}

function bell(s: SetDesign, x: number, y: number, z: number) {
  const k = new Kit()
  const low = '#764025',
    yellow = '#edb951'
  k.cyl(ash, x, y + 0.011, z, 0.124, 0.024, 0.114, 31)
  k.cyl(low, x, y + 0.032, z, 0.109, 0.027, 0.105, 31)
  ring(k, yellow, x, y + 0.038, z, 0.106, 0.0057)
  ring(k, '#583928', x, y + 0.048, z, 0.098, 0.005)
  const points = [
    [0.105, 0.042],
    [0.105, 0.051],
    [0.099, 0.061],
    [0.091, 0.069],
    [0.088, 0.089],
    [0.082, 0.103],
    [0.067, 0.12],
    [0.051, 0.13],
    [0.04, 0.136],
    [0.021, 0.139],
    [0.016, 0.14],
  ].map(([a, b]) => new T.Vector2(a, b))
  const profile = new T.LatheGeometry(points, 36)
  k.add(profile, '#d79a41', [x, y, z], [1, 1, 1])
  profile.dispose()
  ring(k, '#ffcf5e', x, y + 0.067, z, 0.092, 0.003)
  k.cyl('#4d2b1d', x, y + 0.143, z, 0.015, 0.045)
  k.cyl(yellow, x, y + 0.169, z, 0.034, 0.015, 0.031, 23)
  k.ball(cream, x, y + 0.177, z, 0.031, 0.008, 0.031)
  k.ball('#fff7b3', x + 0.045, y + 0.124, z + 0.047, 0.018, 0.007, 0.009)
  const bell = s.group('service-bell', k, 'chrome')
  bell.traverse((o) => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) {
      o.material.roughness = 0.245
      o.material.metalness = 0.49
    }
  })
}
function checkIn(s: SetDesign) {
  const k = new Kit()
  k.box('#663b25', 0, 0.599, 2.113, 7.12, 0.913, 0.781)
  for (let j = 0; j < 24; j++) {
    const px = -3.43 + j * 0.303
    k.box(j % 2 ? '#894927' : '#713927', px, 0.596, 2.501, 0.288, 0.899, 0.087)
  }
  bevel(k, '#965431', 0, 1.074, 2.174, 7.68, 0.143, 0.953, 0.053)
  print(s, 0, 1.149, 2.174, 7.54, 0.918, wood('#a86031', '#ffdbab25', 85), {
    width: 1024,
    tilt: -PI / 2,
    rough: 0.39,
  })
  k.box('#d6904f', 0, 1.058, 2.667, 7.61, 0.023, 0.022)
  k.box('#5e3324', 0, 0.891, 2.672, 7.64, 0.13, 0.031)
  k.box(gold, 0, 0.814, 2.695, 7.65, 0.013, 0.022)
  // One key is still on the counter, near the guest side of the bell.
  ring(k, '#c3a36b', 1.078, 1.163, 2.411, 0.052, 0.005)
  k.cyl(gold, 1.114, 1.163, 2.431, 0.027, 0.012, 0.027, 17)
  k.box(gold, 1.189, 1.165, 2.447, 0.117, 0.014, 0.022, -0.166)
  k.box('#c8954e', 1.238, 1.164, 2.462, 0.021, 0.017, 0.046, -0.166)
  bevel(k, mint, 1.024, 1.164, 2.482, 0.095, 0.017, 0.142, 0.006, -0.38)
  k.box(gold, 1.039, 1.178, 2.448, 0.044, 0.009, 0.026, -0.38)
  s.contact(1.107, 1.149, 2.448, 0.391, 0.269, 0.84)
  const bookX = 0.233,
    bookZ = 2.337
  bevel(k, '#5d341e', bookX, 1.163, bookZ, 0.662, 0.024, 0.388, 0.015, -0.122)
  bevel(k, '#e8d1a1', bookX, 1.191, bookZ, 0.641, 0.042, 0.361, 0.021, -0.122)
  print(
    s,
    bookX,
    1.214,
    bookZ,
    0.622,
    0.343,
    (c, w, h) => {
      c.fillStyle = '#f2dfbc'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#60321d'
      c.font = 'bold 22px Georgia'
      c.textAlign = 'center'
      c.fillText('SUNSET   •   GUESTS', w * 0.5, h * 0.13)
      c.fillStyle = '#9e8065'
      for (let m = 0; m < 11; m++) c.fillRect(w * 0.04, h * (0.211 + 0.068 * m), w * 0.92, 1.7)
      for (const frac of [0.043, 0.225, 0.513, 0.69, 0.911]) c.fillRect(w * frac, h * 0.216, 1.6, h * 0.687)
      const r = seed(6734)
      for (let i = 0; i < 7; i++) {
        c.strokeStyle = '#393d49'
        c.lineWidth = 2
        c.beginPath()
        for (let j = 0; j < 24; j++) {
          const x = w * (0.24 + 0.0074 * j)
          c.lineTo(x, h * (0.238 + i * 0.068) + r() * 12 - 5)
        }
        c.stroke()
      }
      patina(c, w, h)
    },
    { width: 632, tilt: -PI / 2, roll: -0.122 },
  )
  k.bar('#273436', [0.064, 1.231, 2.343], [0.434, 1.232, 2.224], 0.011)
  k.bar(gold, [0.434, 1.232, 2.224], [0.466, 1.233, 2.211], 0.011, 0.001)
  // A tired brass bell beside the sign-in ledger.
  bell(s, 0.734, 1.149, 2.366)
  s.contact(0.744, 1.149, 2.372, 0.451, 0.423, 0.91)
  s.contact(1.456, 1.149, 2.136, 0.55, 0.43, 0.74)
  s.contact(-0.353, 1.149, 2.033, 0.31, 0.242)
  telephone(s, 1.46, 1.148, 2.136, '#42665e', -0.19)
  bevel(k, '#484e3b', -0.353, 1.236, 2.022, 0.146, 0.184, 0.143, 0.027)
  for (let i = 0; i < 5; i++)
    k.bar(
      i % 2 ? '#db9851' : '#284950',
      [-0.358 + i * 0.009, 1.263, 2.02],
      [-0.46 + i * 0.053, 1.441 + (i % 2) * 0.048, 2.056 + i * 0.012],
      0.008,
    )
  for (let i = 0; i < 4; i++) {
    bevel(k, i % 2 ? '#adb7a6' : '#bdb892', -0.814, 1.19 + i * 0.059, 2.056, 0.471, 0.056, 0.352, 0.012)
    k.box(i % 2 ? '#7b3d26' : ash, -0.814, 1.187 + i * 0.059, 2.234, 0.439, 0.036, 0.025)
  }
  bevel(k, ash, -0.873, 1.469, 2.122, 0.5, 0.27, 0.248, 0.054)
  k.box('#615e51', -0.874, 1.565, 2.235, 0.443, 0.068, 0.074)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 6; j++)
      k.cyl(
        i === 1 ? '#84301b' : '#f4ddb7',
        -1.013 + j * 0.063,
        1.407 + i * 0.034,
        2.258,
        0.012,
        0.028,
        0.014,
        9,
        0,
        PI / 2,
      )
  s.group('reception', k)
}
function lobbyFan(s: SetDesign) {
  const k = new Kit(),
    x = 2.19,
    y = 1.61,
    z = 0.65
  bevel(k, '#325f56', x, 1.087, z, 0.381, 0.078, 0.291, 0.037)
  k.cyl(mint, x, 1.29, z, 0.032, 0.413, 0.024)
  k.ball('#485347', x, y, z - 0.081, 0.117, 0.103, 0.127)
  for (const radius of [0.167, 0.266, 0.312]) ring(k, '#a4906a', x, y, z + 0.104, radius, 0.006, 0)
  for (let i = 0; i < 19; i++) {
    const a = (TAU * i) / 19
    k.bar('#b6a177', [x, y, z + 0.14], [x + 0.312 * Math.cos(a), y + 0.312 * Math.sin(a), z + 0.101], 0.0031)
  }
  k.cyl(gold, x, y, z + 0.144, 0.069, 0.043, 0.063, 18, 0, PI / 2)
  s.group('fan-grille', k, 'chrome')
  const rotor = new Kit()
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2
    bevel(
      rotor,
      mint,
      0.139 * Math.sin(a),
      0.139 * Math.cos(a),
      0,
      0.116,
      0.253,
      0.031,
      0.016,
      0,
      0.046,
      -a - 0.27,
    )
  }
  const g = s.group('fan', rotor, 'lacquer')
  g.position.set(x, y, z)
  s.act((t) => (g.rotation.z = -t * 3.35))
}
export function motel(): Room {
  const s = setDesign([1.27, 1.433, 4.137, 0.205, 1.538, 0.11, 42.9], [0.158, 2.145, 1.404])
  walls(s, {
    left: 1.683,
    right: 4.775,
    bottom: 0.91,
    top: 2.837,
    ink: '#537b6f',
    trim: '#a0633b',
    panes: 2,
    street: 'courtyard',
    blind: 4,
  })
  const k = new Kit()
  for (let i = 0; i < 47; i++) {
    const x = -5.876 + i * 0.254
    k.box(i % 3 ? '#77452c' : '#8c5232', x, 0.579, 0.075, 0.247, 0.875, 0.128)
  }
  k.box('#cd975e', 0, 1.002, 0.13, 11.5, 0.058, 0.097)
  bevel(k, '#854224', 0.537, 0.605, 0.498, 6.173, 0.874, 0.67, 0.037)
  k.box('#c78d58', 0.537, 1.046, 0.533, 6.23, 0.074, 0.78)
  lampShade(s, k, -1.218, 2.261, 1.517, 0.291, '#9e4427', '#b88148', 1)
  wallClock(s, k, -1.465, 2.64, 0.078, 0.364, ash)
  plant(k, 1.559, 1.089, 0.654, 0.91)
  plant(k, -1.481, 1.092, 0.612, 1.31, '#bd712b')
  plant(k, 2.934, 1.092, 0.63, 1.095)
  k.box('#622e22', -2.24, 1.63, 0.171, 0.748, 1.125, 0.18)
  for (let i = 0; i < 4; i++) {
    print(s, -2.24, 1.332 + i * 0.222, 0.285, 0.55, 0.249, vista)
    k.box(gold, -2.24, 1.216 + i * 0.222, 0.302, 0.722, 0.029, 0.031)
  }
  s.group('clerk-counter', k)
  roomKeys(s)
  wallSign(s)
  checkIn(s)
  lobbyFan(s)
  s.lamp([1.151, 2.531, 0.442], 0xffc074, 0.36, 1.103, 2.72)
  s.lamp([-0.613, 1.627, 2.092], 0xffd79f, 0.45, 0.92, 2.33)
  return s.room
}

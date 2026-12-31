import { Kit, PI, TAU } from './kit.ts'
import type { Room } from './rooms.ts'
import { walls } from './localRoomWindow.ts'
import { ash, bevel, cream, gold, mint, mug, patina, print, ring, setDesign, walnut } from './localRoomSet.ts'
import type { SetDesign, Paint } from './localRoomSet.ts'
import { lampShade, paper, steam } from './localRoomThings.ts'

const red = '#a42f23',
  scarlet = '#cf4731',
  tan = '#dcad6f',
  metal = '#b3aea2'
function condiments(k: Kit, x: number, y: number, z: number) {
  bevel(k, metal, x, y + 0.018, z, 0.37, 0.033, 0.224, 0.011)
  for (const d of [-1, 1]) {
    k.cyl(d < 0 ? '#c6421c' : '#eaaf30', x + 0.063 * d, y + 0.121, z - 0.034, 0.044, 0.184, 0.039, 18)
    k.cyl(d < 0 ? '#d54c23' : '#f5c145', x + 0.063 * d, y + 0.231, z - 0.034, 0.043, 0.052, 0.009, 18)
    k.cyl(cream, x + 0.063 * d, y + 0.263, z - 0.034, 0.009, 0.021, 0.007)
    k.cyl(d < 0 ? '#624328' : '#eee3c4', x + 0.108 * d, y + 0.083, z + 0.067, 0.027, 0.12, 0.024, 12)
    k.ball('#c0c29e', x + 0.108 * d, y + 0.141, z + 0.067, 0.028, 0.016, 0.028)
  }
  bevel(k, '#8d9684', x + 0.275, y + 0.092, z, 0.141, 0.174, 0.137, 0.019)
  bevel(k, '#efcf9c', x + 0.275, y + 0.092, z + 0.071, 0.112, 0.145, 0.009, 0.003)
  k.box(ash, x + 0.275, y + 0.112, z + 0.08, 0.099, 0.018, 0.011)
  k.box(cream, x + 0.275, y + 0.126, z + 0.091, 0.066, 0.042, 0.031, 0, 0.23)
}
function booths(s: SetDesign) {
  const k = new Kit(),
    chrome = new Kit()
  for (let i = 0; i < 3; i++) {
    const x = -0.425 + i * 2.245,
      z = 1.162
    for (const sign of [-1, 1]) {
      const column = x + 0.954 * sign
      k.box('#61392b', column, 0.509, z, 0.113, 0.769, 1.489)
      bevel(k, red, column, 1.038, z, 0.197, 0.793, 1.506, 0.063)
      for (let n = -3; n <= 3; n++) {
        bevel(
          k,
          n % 2 ? '#c7442f' : '#bd422d',
          column - 0.063 * sign,
          1.02,
          z + 0.199 * n,
          0.145,
          0.665,
          0.196,
          0.057,
        )
        k.ball(tan, column - 0.137 * sign, 1.033, z + n * 0.199, 0.011, 0.012, 0.012)
      }
      bevel(k, scarlet, column - 0.196 * sign, 0.599, z, 0.509, 0.142, 1.47, 0.062)
      bevel(k, '#713a2d', column - 0.217 * sign, 0.388, z, 0.425, 0.301, 1.47, 0.039)
      bevel(k, cream, column, 1.41, z, 0.175, 0.058, 1.509, 0.028)
      chrome.box(metal, column, 1.295, z + 0.729, 0.234, 0.083, 0.066)
      chrome.box(metal, column, 0.881, z + 0.78, 0.169, 0.941, 0.035)
      chrome.box(ash, column, 0.864, z + 0.812, 0.103, 0.794, 0.025)
      chrome.cyl(ash, column, 0.923, z + 0.835, 0.024, 0.024, 0.016, 12, 0, PI / 2)
    }
    bevel(k, metal, x, 0.863, z, 1.055, 0.091, 1.307, 0.028)
    bevel(k, '#e3cc9c', x, 0.918, z, 1.049, 0.028, 1.305, 0.013)
    chrome.cyl(metal, x, 0.502, z, 0.064, 0.824, 0.064, 18)
    chrome.cyl(ash, x, 0.221, z, 0.242, 0.077, 0.176, 18)
    k.box(red, x, 0.862, z + 0.647, 1.037, 0.018, 0.021)
    condiments(k, x - 0.085, 0.933, z - 0.376)
    s.contact(x, 0.934, z - 0.376, 0.806, 0.346)
    s.contact(x - 0.224, 0.933, z + 0.254, 0.269, 0.272, 0.92)
    mug(k, x - 0.224, 0.933, z + 0.254, cream, -1)
    if (!i) steam(s, x - 0.231, 1.052, z + 0.254)
    paper(s, x + 0.191, 0.937, z + 0.23, 0.231, 0.367, 0.22, 'COMET', red)
  }
  s.group('booths', k, 'vinyl')
  s.group('table-trim', chrome, 'chrome')
}

const neonComet: Paint = (c, w, h) => {
  c.fillStyle = '#173533'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#945b41'
  c.lineWidth = w * 0.011
  c.strokeRect(3, 3, w - 6, h - 6)
  c.strokeStyle = '#f5a257'
  c.lineWidth = w * 0.0032
  c.beginPath()
  c.ellipse(w * 0.51, h * 0.445, w * 0.411, h * 0.239, -0.173, 0, TAU)
  c.stroke()
  c.fillStyle = '#173533'
  c.fillRect(w * 0.218, h * 0.225, w * 0.587, h * 0.461)
  c.save()
  c.translate(w * 0.501, h * 0.414)
  c.rotate(-0.113)
  c.font = 'italic 800 ' + h * 0.534 + 'px Georgia, serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.strokeStyle = '#ff6746'
  c.lineWidth = w * 0.008
  c.shadowColor = '#ff4929'
  c.shadowBlur = w * 0.026
  c.strokeText('Comet', 0, 0, w * 0.659)
  c.fillStyle = '#ffb57c'
  c.fillText('Comet', 0, 0, w * 0.659)
  c.restore()
  c.save()
  c.translate(w * 0.123, h * 0.411)
  for (let i = 0; i < 4; i++) {
    c.rotate(PI / 4)
    c.fillStyle = '#ffce73'
    c.fillRect(-w * 0.004, -h * (i % 2 ? 0.21 : 0.129), w * 0.008, h * (i % 2 ? 0.42 : 0.258))
  }
  c.beginPath()
  c.arc(0, 0, h * 0.05, 0, TAU)
  c.fillStyle = '#ffe3b9'
  c.fill()
  c.restore()
  c.fillStyle = '#86e2d4'
  c.shadowColor = '#53ccb2'
  c.shadowBlur = w * 0.016
  c.font = '900 ' + h * 0.17 + 'px "Arial Narrow", sans-serif'
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.fillText('D   I   N   E   R', w * 0.51, h * 0.827, w * 0.44)
  patina(c, w, h)
}
function sign(s: SetDesign) {
  const k = new Kit()
  bevel(k, '#5a392d', -0.164, 2.197, 0.044, 2.22, 0.934, 0.097, 0.046)
  const word = print(s, -0.164, 2.197, 0.103, 2.145, 0.868, neonComet, {
    lit: 0.78,
    bright: 1.47,
    width: 785,
  })
  s.act((t, c) => (word.material.emissiveIntensity = 0.74 + c.night * 1.36 + 0.042 * Math.sin(t * 2.12)))
  s.shine(-0.845, 2.385, 0.139, 0.88, 0xff7342, 0.17, 0.29)
  s.shine(0.127, 1.93, 0.124, 1.27, 0x53d4c2, 0.11, 0.18)
  s.lamp([-0.164, 2.252, 0.59], 0xff7542, 0.56, 1.76, 2.48)
  s.group('comet', k)
}

function service(s: SetDesign) {
  const k = new Kit()
  k.box('#6a3926', -3.783, 1.121, 0.22, 4.801, 1.867, 0.379)
  k.box('#8c9c8d', -3.86, 1.711, 0.29, 4.25, 1.156, 0.4)
  k.box('#313531', -3.88, 1.634, 0.511, 4.09, 0.994, 0.103)
  k.box('#d7c9a1', -3.75, 2.39, 0.451, 4.4, 0.18, 0.406)
  for (const d of [-1, 1]) {
    k.box('#c1b696', -3.855 + d * 2.14, 1.616, 0.53, 0.159, 1.261, 0.109)
  }
  for (let j = 0; j < 7; j++) {
    const x = -4.96 + j * 0.456
    for (let n = 0; n < 3 + (j % 4); n++)
      k.cyl(n % 2 ? '#e9d9b9' : tan, x, 1.263 + n * 0.029, 0.657, 0.149, 0.028, 0.164, 17)
  }
  k.box('#c2bb9f', -3.711, 1.158, 0.656, 4.66, 0.092, 0.441)
  k.box('#f6d3a6', -3.441, 2.183, 0.673, 4.19, 0.068, 0.071)
  s.lamp([-2.626, 2.046, 0.786], 0xffdc9b, 1.48, 0.92, 2.67)
  k.box('#3c665e', -3.413, 2.835, 0.283, 4.143, 0.818, 0.432)
  print(
    s,
    -3.44,
    2.824,
    0.512,
    4.059,
    0.758,
    (c, w, h) => {
      c.fillStyle = '#efd7a0'
      c.fillRect(0, 0, w, h)
      c.font = 'bold ' + h * 0.249 + 'px Impact,sans-serif'
      const items = [
        'HOT COFFEE     .95',
        'CHERRY PIE     2.90',
        'BEEF MELT    5.50',
        'CHILE DOG     2.85',
        'FRIES      1.25',
        'MILKSHAKE    2.95',
      ]
      c.fillStyle = '#8d3e29'
      for (const [i, line] of items.entries())
        c.fillText(line, (0.026 + (i % 3) * 0.326) * w, (0.381 + 0.389 * Math.floor(i / 3)) * h, 0.285 * w)
      patina(c, w, h)
    },
    { lit: 0.29, bright: 0.72 },
  )
  for (let i = 0; i < 5; i++) {
    const z = 0.9 + i * 0.705
    k.cyl(metal, -1.906, 0.448, z, 0.067, 0.665, 0.054, 17)
    k.cyl(ash, -1.906, 0.194, z, 0.198, 0.051, 0.163, 22)
    k.cyl(metal, -1.906, 0.734, z, 0.222, 0.085, 0.241, 20)
    k.cyl(red, -1.906, 0.799, z, 0.251, 0.153, 0.239, 24)
    ring(k, cream, -1.906, 0.842, z, 0.245, 0.009)
  }
  bevel(k, '#754330', -2.79, 0.65, 2.421, 1.11, 1.055, 4.062, 0.055)
  bevel(k, '#7f9e90', -2.79, 1.171, 2.421, 1.245, 0.116, 4.201, 0.05)
  k.box(metal, -2.176, 1.158, 2.421, 0.036, 0.054, 4.17)
  k.bar(metal, [-2.13, 0.403, 0.578], [-2.13, 0.403, 4.367], 0.032)
  for (let j = 0; j < 4; j++) {
    const z = 1.02 + 0.825 * j
    mug(k, -2.353, 1.241, z, cream, j % 2 ? 1 : -1)
    if (j % 2 === 0) condiments(k, -2.92, 1.269, z)
  }
  s.group('service', k, 'lacquer')
}
function jukebox(s: SetDesign) {
  const x = -1.713,
    z = 0.222,
    k = new Kit(),
    dark = '#692719'
  bevel(k, dark, x, 0.718, z, 0.597, 1.068, 0.472, 0.084)
  k.cyl(dark, x, 1.23, z, 0.291, 0.415, 0.291, 28, 0, PI / 2)
  for (const r of [0.283, 0.251, 0.201]) {
    const tone = r === 0.283 ? '#dd9e4e' : r === 0.251 ? '#ffcf72' : '#a62614'
    for (const d of [-1, 1]) k.cyl(tone, x + d * r, 0.779, z + 0.225, 0.015, 0.883)
    const arch = []
    for (let j = 0; j <= 12; j++) {
      const angle = (PI * j) / 12
      arch.push([x + r * Math.cos(angle), 1.221 + r * Math.sin(angle), z + 0.225] as [number, number, number])
    }
    k.curve(tone, arch, 0.016, 18)
  }
  k.box('#a36331', x, 0.776, z + 0.246, 0.39, 0.72, 0.061)
  for (let j = 0; j < 11; j++)
    k.box('#634229', x - 0.168 + 0.034 * j, 0.706, z + 0.28, 0.011, 0.488, 0.021, 0, 0, 0)
  k.cyl(gold, x, 1.221, z + 0.227, 0.173, 0.076, 0.173, 24, 0, PI / 2)
  k.cyl('#3d6f69', x, 1.221, z + 0.275, 0.136, 0.034, 0.136, 24, 0, PI / 2)
  for (let j = 0; j < 9; j++) k.box(cream, x - 0.168 + j * 0.042, 1.069, z + 0.298, 0.026, 0.051, 0.035)
  s.shine(-1.716, 1.274, 0.492, 0.62, 0xff8a38, 0.19, 0.41)
  s.group('jukebox', k, 'lacquer')
}
export function diner(): Room {
  const s = setDesign([-1.39, 1.297, 4.62, -0.047, 1.51, 0.64, 44.53], [1.875, 1.933, 1.31])
  walls(s, {
    left: 1.142,
    right: 5.973,
    bottom: 0.766,
    top: 2.78,
    ink: '#d89e6c',
    trim: '#3e6b63',
    street: 'central',
    height: 3.46,
    panes: 4,
    blind: 3,
  })
  const k = new Kit()
  for (let i = 0; i < 23; i++)
    for (let j = 0; j < 12; j++) {
      k.box(
        (i + j) % 2 === 0 ? '#d7c293' : '#54423b',
        -5.66 + i * 0.516,
        0.146,
        0.264 + j * 0.51,
        0.512,
        0.022,
        0.507,
      )
    }
  k.box(walnut, 0, 0.591, 0.065, 11.8, 1.14, 0.111)
  for (const y of [1.146, 1.244, 2.794]) k.box(mint, 0, y, 0.083, 12, 0.06, 0.131)
  for (const x of [-3.57, 1.832, 4.015]) lampShade(s, k, x, 2.31, 1.265, 0.249, mint, gold, 1.06)
  s.group('linoleum', k)
  sign(s)
  service(s)
  booths(s)
  jukebox(s)
  return s.room
}

import * as T from 'three'
import { Kit, PI, canvasTexture } from './kit.ts'
import {
  ash,
  bevel,
  cream,
  framed,
  gold,
  mint,
  mug,
  plant,
  print,
  ring,
  setDesign,
  southwest,
  walnut,
  wood,
} from './localRoomSet.ts'
import type { SetDesign } from './localRoomSet.ts'
import { curtain, paper, telephone, newsprint } from './localRoomThings.ts'
import { walls } from './localRoomWindow.ts'
import type { Room } from './rooms.ts'

function bedding(s: SetDesign) {
  const k = new Kit(),
    x = -1.215
  const ink = '#673823'
  bevel(k, '#81472d', x, 0.864, 0.134, 1.999, 1.211, 0.188, 0.067)
  k.box('#563426', x, 1.462, 0.134, 2.014, 0.048, 0.215)
  for (const side of [-1, 1]) {
    bevel(k, ink, x + 0.956 * side, 0.849, 0.154, 0.137, 1.323, 0.172, 0.061)
    k.ball(gold, x + 0.968 * side, 1.521, 0.137, 0.079, 0.041, 0.083)
  }
  for (let i = 0; i < 17; i++)
    k.box(i % 2 ? '#8d4e33' : '#87482c', x - 0.81 + 0.101 * i, 1.024, 0.221, 0.099, 0.709, 0.04)
  k.box(ink, x, 0.427, 1.257, 1.91, 0.511, 2.273)
  bevel(k, '#e7ca93', x, 0.688, 1.275, 1.955, 0.276, 2.338, 0.108)
  bevel(k, '#efdebb', x, 0.773, 1.269, 1.961, 0.132, 2.398, 0.062)
  const bed = s.group('bed', k)
  for (const i of [-1, 1]) {
    const pillow = new T.SphereGeometry(1, 32, 18)
    const p = pillow.getAttribute('position')
    for (let n = 0; n < p.count; n++) {
      const x = p.getX(n),
        y = p.getY(n),
        z = p.getZ(n)
      const smooth = (value: number) => Math.sign(value) * Math.abs(value) ** 0.46
      const seam = 0.015 * Math.sin(x * 27 + z * 6) * Math.abs(z) ** 2
      p.setXYZ(
        n,
        smooth(x) * 0.464,
        smooth(y) * (0.125 - 0.038 * Math.exp(-6 * (x * x + z * z))) + seam,
        smooth(z) * 0.327,
      )
    }
    pillow.computeVertexNormals()
    const pad = new T.Mesh(
      pillow,
      new T.MeshStandardMaterial({ color: i > 0 ? '#eedfbe' : '#e9d4ac', roughness: 1 }),
    )
    pad.position.set(x + i * 0.429, 0.989, 0.608 + i * 0.039)
    pad.rotation.set(0.32, 0.063 * i, -i * 0.052)
    pad.castShadow = true
    pad.receiveShadow = true
    bed.add(pad)
  }
  // Roll both edges over the mattress. The slowly varying ripple is woven
  // into the blanket geometry; it keeps its seams when the camera moves.
  const cloth = new T.PlaneGeometry(1, 1, 63, 51)
  const p = cloth.getAttribute('position'),
    uv = cloth.getAttribute('uv')
  for (let i = 0; i < p.count; i++) {
    const u = (uv.getX(i) - 0.5) * 2
    const v = 1 - uv.getY(i)
    const sag = Math.max(0, Math.abs(u) - 0.771)
    const end = Math.max(0, v - 0.815)
    const fold =
      0.024 * Math.sin(u * 27 + v * 4) * Math.pow(Math.abs(u), 4) + Math.sin(8 * u + v * 15) * 0.008
    const posX = u * 1.32 - Math.sign(u) * sag * 1.18
    const posZ = 1.075 + v * 1.708 - end * 1.5 + 0.023 * Math.sin(u * 6 + v * 2)
    const posY = 0.867 - Math.hypot(sag * 1.71, end * 1.84) + fold + 0.035 * Math.exp(-750 * (v - 0.024) ** 2)
    p.setXYZ(i, x + posX, posY, posZ)
  }
  cloth.computeVertexNormals()
  const blanket = new T.Mesh(
    cloth,
    new T.MeshStandardMaterial({ map: canvasTexture(836, 658, southwest), roughness: 1, side: T.DoubleSide }),
  )
  blanket.receiveShadow = true
  blanket.castShadow = true
  bed.add(blanket)
  const folded = new Kit()
  bevel(folded, '#f7e8c5', x, 0.914, 1.102, 2.04, 0.108, 0.227, 0.054)
  bevel(folded, '#d0b597', x - 0.381, 0.957, 1.779, 0.562, 0.085, 0.353, 0.039, -0.04)
  print(s, x - 0.381, 1.01, 1.779, 0.533, 0.351, newsprint, { tilt: -PI * 0.5, roll: -0.04 })
  s.group('turned-down-sheet', folded)
}
function alarm(s: SetDesign, k: Kit, x: number, y: number, z: number) {
  bevel(k, '#3c2720', x, y + 0.069, z, 0.253, 0.131, 0.157, 0.028)
  k.box('#6a4f3c', x, y + 0.071, z + 0.075, 0.216, 0.093, 0.026)
  for (let i = 0; i < 4; i++)
    bevel(k, '#9a8469', x - 0.056 + i * 0.039, y + 0.139, z, 0.023, 0.021, 0.066, 0.006)
  const map = print(
    s,
    x,
    y + 0.074,
    z + 0.089,
    0.209,
    0.084,
    (c, w, h) => {
      c.fillStyle = '#241411'
      c.fillRect(0, 0, w, h)
    },
    { lit: 0.89, bright: 1.61, width: 256 },
  ).material.map!
  const c = (map.image as HTMLCanvasElement).getContext('2d')!
  const numbers = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
  let old = -1
  s.act((_, __cue, minute) => {
    if (old === minute % 1440) return
    old = minute % 1440
    const text = String(Math.floor(old / 60)).padStart(2, '0') + String(old % 60).padStart(2, '0')
    c.fillStyle = '#160f0e'
    c.fillRect(0, 0, 256, 103)
    for (let i = 0; i < 4; i++) {
      const offset = 11 + i * 55 + (i > 1 ? 17 : 0),
        parts = numbers[Number(text[i])]
      const segments = [
        [6, 10, 33, 6],
        [39, 17, 6, 29],
        [39, 54, 6, 29],
        [6, 84, 33, 6],
        [0, 54, 6, 29],
        [0, 17, 6, 29],
        [6, 47, 33, 6],
      ]
      for (const [j, box] of segments.entries()) {
        const [x, y, w, h] = box
        c.fillStyle = parts.includes('abcdefg'[j]) ? '#ff6237' : '#411d16'
        c.fillRect(x + offset, y, w, h)
      }
    }
    c.fillStyle = '#ff5933'
    for (const d of [-1, 1]) c.fillRect(124, 46 + d * 16, 8, 8)
    map.needsUpdate = true
  })
}
function lamp(s: SetDesign) {
  const x = 0.241,
    z = 0.363,
    k = new Kit()
  k.cyl(walnut, x, 0.952, z, 0.17, 0.031, 0.172, 30)
  k.cyl(gold, x, 0.968, z, 0.146, 0.042, 0.13, 28)
  k.ball('#337671', x, 1.154, z, 0.133, 0.23, 0.131)
  for (let j = 0; j < 3; j++) ring(k, j % 2 ? '#b5442f' : gold, x, 1.097 + j * 0.041, z, 0.134, 0.008)
  k.cyl('#ad7440', x, 1.369, z, 0.061, 0.105, 0.062, 18)
  k.cyl('#bd8351', x, 1.479, z, 0.025, 0.127, 0.027, 12)
  for (const [r, y] of [
    [0.306, 1.464],
    [0.219, 1.909],
  ])
    ring(k, '#6d3827', x, y, z, r, 0.009)
  k.cyl(gold, x, 1.927, z, 0.019, 0.131, 0.018)
  k.ball(ash, x, 1.995, z, 0.039)
  k.bar(gold, [x + 0.097, 1.603, z + 0.018], [x + 0.097, 1.278, z + 0.024], 0.004)
  k.ball(gold, x + 0.097, 1.27, z + 0.024, 0.011, 0.019, 0.011)
  const fabric = canvasTexture(768, 256, (c, w, h) => {
    for (let i = 0; i < 48; i++) {
      const center = (i * w) / 48
      const grad = c.createLinearGradient(center, 0, center + w / 48, 0)
      grad.addColorStop(0, '#dea770')
      grad.addColorStop(0.43, '#ffdfa0')
      grad.addColorStop(1, '#c78655')
      c.fillStyle = grad
      c.fillRect(center, 0, w / 48, h)
    }
    const fall = c.createLinearGradient(0, 0, 0, h)
    fall.addColorStop(0, '#7e391fc8')
    fall.addColorStop(0.51, '#ffcc5c19')
    fall.addColorStop(1, '#9b471e78')
    c.fillStyle = fall
    c.fillRect(0, 0, w, h)
    for (const y of [5, 246]) {
      c.fillStyle = '#7c4023'
      c.fillRect(0, y, w, 4)
    }
  })
  const mat = new T.MeshStandardMaterial({
    map: fabric,
    emissiveMap: fabric,
    emissive: 0xffffdd,
    emissiveIntensity: 0.57,
    roughness: 0.93,
    side: T.DoubleSide,
  })
  const lamp = new T.Mesh(new T.CylinderGeometry(0.219, 0.306, 0.442, 48, 1, true), mat)
  lamp.position.set(x, 1.687, z)
  s.scene.add(lamp)
  s.act((_, cue) => (mat.emissiveIntensity = 0.46 + 0.88 * cue.night))
  s.glow(new T.CylinderGeometry(0.294, 0.294, 0.004, 42), [x, 1.468, z], 0xffc84f, 0.95, 0.84)
  s.shine(x, 1.644, z + 0.211, 1.345, 0xffb861, 0.113, 0.249)
  s.group('bedside-lamp', k, 'lacquer')
}

function nightstand(s: SetDesign) {
  const k = new Kit(),
    x = 0.304,
    z = 0.519
  k.box('#633926', x, 0.536, z, 0.932, 0.736, 0.731)
  for (const y of [0.381, 0.701]) {
    bevel(k, '#865235', x, y, z + 0.39, 0.869, 0.273, 0.094, 0.028)
    k.box('#633a25', x, y, z + 0.444, 0.781, 0.206, 0.042)
    k.box('#a67045', x, y, z + 0.479, 0.738, 0.168, 0.041)
    k.bar(gold, [x - 0.098, y, z + 0.549], [x + 0.098, y, z + 0.549], 0.015)
    for (const side of [-1, 1])
      k.bar(gold, [x + 0.098 * side, y, z + 0.461], [x + 0.098 * side, y, z + 0.542], 0.011)
  }
  bevel(k, '#a46737', x, 0.897, z, 0.992, 0.074, 0.878, 0.026)
  print(s, x, 0.939, z, 0.948, 0.841, wood('#995c39'), { tilt: -PI * 0.5 })
  telephone(s, 0.359, 0.939, 0.733, '#e1cfaf', -0.09)
  alarm(s, k, -0.012, 0.942, 0.563)
  s.contact(0.359, 0.939, 0.743, 0.496, 0.364, 0.91)
  s.contact(-0.012, 0.939, 0.563, 0.451, 0.31)
  s.contact(0.241, 0.939, 0.363, 0.47, 0.393)
  paper(s, 0.653, 0.941, 0.472, 0.176, 0.258, 0.252, 'LOCAL CALLS')
  s.group('nightstand', k, 'lacquer')
}

export function room(): Room {
  const s = setDesign([1.19, 1.253, 3.457, 0.464, 1.301, 0.375, 39.2], [0.251, 1.486, 0.63])
  walls(s, {
    left: 1.053,
    right: 3.892,
    bottom: 0.916,
    top: 2.836,
    height: 3.12,
    street: 'highway',
    trim: '#73452e',
    ink: '#ce986b',
    panes: 2,
    blind: 7,
  })
  const k = new Kit()
  for (const y of [1.367, 1.434]) k.box('#925636', -2.483, y, 0.088, 6.92, 0.053, 0.055)
  framed(s, k, -1.105, 2.065, 0.082, 1.412, 0.891)
  k.box('#8a583d', 2.49, 2.95, 0.172, 3.57, 0.119, 0.31)
  curtain(s, 0.929, 1.626, 0.293, 0.516, 2.58, '#814939', 0.46)
  curtain(s, 3.749, 1.626, 0.293, 0.815, 2.58, '#7c4431', 0.68)
  bevel(k, walnut, 2.062, 0.506, 0.664, 1.639, 0.78, 0.696, 0.041)
  plant(k, 1.523, 0.924, 0.509, 0.862, '#836246')
  mug(k, 1.813, 0.918, 0.721, mint, 1, 1.21)
  bevel(k, '#a2633d', 1.805, 0.328, 1.643, 1.218, 0.212, 0.622, 0.066, -0.12)
  bevel(k, '#69422f', 1.805, 0.477, 1.643, 1.218, 0.113, 0.622, 0.061, -0.12)
  for (const d of [-1, 1])
    k.box('#b79051', 1.805 + d * 0.396, 0.406, 1.945 + d * 0.045, 0.149, 0.115, 0.061, -0.12)
  k.box(cream, -2.603, 1.142, 0.253, 0.951, 0.231, 0.512)
  s.group('dresser', k)
  s.lamp([1.383, 1.837, 1.169], 0x99bff8, 0.36, 1.93, 3.054)
  s.lamp([-1.137, 1.932, 0.934], 0xf9ae65, 0.462, 0.83, 2.63)
  bedding(s)
  nightstand(s)
  lamp(s)
  return s.room
}

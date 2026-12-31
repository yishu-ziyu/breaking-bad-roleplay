import * as T from 'three'
import { Kit, PI, TAU, seed } from './kit.ts'
import { ash, cream, walnut, gold, print, bevel, ring, patina, vista } from './localRoomSet.ts'
import type { SetDesign, Paint } from './localRoomSet.ts'

export function lampShade(
  s: SetDesign,
  k: Kit,
  x: number,
  y: number,
  z: number,
  outer: number,
  shade: string,
  brass: string,
  wire = 1.12,
) {
  k.cyl(brass, x, y + wire * 0.5 + 0.164, z, 0.011, wire)
  k.cyl(brass, x, y + 0.181, z, 0.056, 0.152, 0.042, 18)
  k.cyl(gold, x, y + 0.129, z, 0.087, 0.052, 0.084, 16)
  k.cyl(shade, x, y, z, outer, 0.24, 0.086, 32)
  ring(k, brass, x, y - 0.119, z, outer, 0.014)
  for (let i = 0; i < 13; i++) {
    const a = (i * TAU) / 13
    k.bar(
      brass,
      [x + 0.089 * Math.cos(a), y + 0.113, z + 0.089 * Math.sin(a)],
      [x + outer * Math.cos(a), y - 0.108, z + outer * Math.sin(a)],
      0.0028,
    )
  }
  s.glow(
    new T.CylinderGeometry(outer - 0.021, outer - 0.016, 0.028, 32),
    [x, y - 0.128, z],
    0xffcd73,
    1.45,
    1.1,
  )
  s.glow(new T.SphereGeometry(1, 17, 12), [x, y - 0.136, z], 0xffdb88, 1.85, 1.15).scale.set(
    0.075,
    0.084,
    0.075,
  )
  s.shine(x, y - 0.185, z + 0.08, outer * 3.69, 0xffac5d, 0.33, 0.33)
}

export function wallClock(s: SetDesign, k: Kit, x: number, y: number, z: number, r: number, trim: string) {
  k.cyl(trim, x, y, z, r, 0.094, r, 28, 0, PI * 0.5)
  k.cyl(cream, x, y, z + 0.054, r * 0.89, 0.028, r * 0.89, 34, 0, PI * 0.5)
  ring(k, gold, x, y, z + 0.076, r * 0.93, 0.006, 0)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    k.box(
      '#613b29',
      x + 0.73 * r * Math.sin(a),
      y + 0.73 * r * Math.cos(a),
      z + 0.075,
      0.011,
      i % 3 === 0 ? 0.059 : 0.036,
      0.016,
      0,
      0,
      -a,
    )
  }
  for (const h of [true, false]) {
    const kit = new Kit()
    kit.box(ash, 0, h ? r * 0.19 : r * 0.335, 0, h ? 0.018 : 0.011, h ? r * 0.48 : r * 0.74, 0.012)
    const hand = kit.done({ dynamic: true, shadow: false })
    hand.position.set(x, y, z + (h ? 0.086 : 0.092))
    s.scene.add(hand)
    s.act((_, _c, m) => (hand.rotation.z = -TAU * ((m % (h ? 720 : 60)) / (h ? 720 : 60))))
  }
  k.cyl('#733c28', x, y, z + 0.104, 0.014, 0.014, 0.014, 10, 0, PI * 0.5)
}
export function paper(
  s: SetDesign,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle: number,
  heading: string,
  accent = '#685239',
) {
  print(
    s,
    x,
    y,
    z,
    w,
    h,
    (c, W, H) => {
      c.fillStyle = '#edddb7'
      c.fillRect(0, 0, W, H)
      c.fillStyle = accent
      c.font = 'bold ' + H * 0.092 + 'px Georgia'
      c.fillText(heading, W * 0.09, H * 0.14, W * 0.81)
      const rand = seed(2559)
      c.fillRect(0.09 * W, H * 0.183, 0.82 * W, H * 0.009)
      for (let j = 0; j < 11; j++) {
        const py = H * (0.26 + j * 0.056)
        for (const dx of [0.091, 0.53]) {
          c.fillStyle = accent
          c.fillRect(dx * W, py, W * (rand() * 0.21 + 0.15), 0.016 * H)
        }
      }
      c.strokeStyle = '#a35b3d'
      c.lineWidth = 2
      c.beginPath()
      for (let j = 0; j < 18; j++) c.lineTo(W * (0.57 + j * 0.018), H * (0.88 + rand() * 0.077))
      c.stroke()
      patina(c, W, H, 1000)
    },
    { width: 300, tilt: -PI / 2, roll: angle },
  )
}

export function telephone(s: SetDesign, x: number, y: number, z: number, ink: string, yaw = 0) {
  const k = new Kit(),
    cord = '#36291f'
  bevel(k, cord, 0, 0.019, 0, 0.284, 0.038, 0.204, 0.015)
  bevel(k, ink, 0, 0.069, 0, 0.287, 0.078, 0.199, 0.015, 0, 0.17)
  k.box('#826c49', 0.031, 0.111, -0.028, 0.152, 0.025, 0.118, 0, 0.17)
  k.box('#c3af78', 0.037, 0.119, -0.077, 0.143, 0.025, 0.026, 0, 0.17)
  for (let i = 0; i < 12; i++) {
    const px = 0.022 + (i % 3) * 0.034,
      py = Math.floor(i / 3)
    const pz = -0.047 + py * 0.025
    bevel(k, '#e7d6b4', px, 0.133 - pz * 0.17, pz, 0.025, 0.013, 0.018, 0.003, 0, 0.17)
    k.box('#795f45', px, 0.14 - pz * 0.17, pz, 0.008, 0.003, 0.005, 0, 0.17)
  }
  for (const d of [-1, 1]) {
    bevel(k, ink, -0.082, 0.155 - d * 0.015, d * 0.092, 0.071, 0.076, 0.079, 0.024, 0, 0.17)
    k.cyl(ink, -0.082, 0.139 - 0.018 * d, 0.099 * d, 0.039, 0.036, 0.04, 19, 0, 0.17)
    k.cyl(ash, -0.082, 0.121 - 0.018 * d, 0.099 * d, 0.034, 0.01, 0.035, 16, 0, 0.17)
    for (let j = 0; j < 5; j++)
      k.bar('#6d5842', [0.036 + j * 0.012, 0.097, 0.048], [0.036 + j * 0.012, 0.09, 0.085], 0.0018)
  }
  bevel(k, ink, -0.082, 0.178, 0, 0.05, 0.035, 0.19, 0.016, 0, 0.17)
  const wire = new T.CatmullRomCurve3([
    new T.Vector3(-0.082, 0.128, 0.139),
    new T.Vector3(-0.017, 0.034, 0.184),
    new T.Vector3(0.143, 0.024, 0.151),
    new T.Vector3(0.211, 0.022, 0.044),
    new T.Vector3(0.151, 0.044, -0.02),
  ])
  const points = []
  for (let i = 0; i <= 179; i++) {
    const t = i / 179,
      a = t * PI * 56
    const p = wire.getPoint(t),
      v = wire.getTangent(t)
    p.y += Math.cos(a) * 0.008
    p.x += v.z * Math.sin(a) * 0.008
    p.z -= v.x * Math.sin(a) * 0.008
    points.push(p)
  }
  const handset = new T.TubeGeometry(new T.CatmullRomCurve3(points), 182, 0.0029, 5)
  k.add(handset, cord, [0, 0, 0], [1, 1, 1])
  handset.dispose()
  const phone = s.group('telephone', k, 'lacquer')
  phone.position.set(x, y, z)
  phone.rotation.y = yaw
  return phone
}

export function curtain(
  s: SetDesign,
  cx: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color: string,
  offset = 0,
) {
  const geometry = new T.PlaneGeometry(w, h, 52, 11)
  const p = geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w,
      v = p.getY(i) / h,
      fall = 0.52 - v
    const arc = (u + 0.43) * 34 + offset
    const sweep = Math.sin(v * 4.5 + 1.49)
    p.setXYZ(
      i,
      u * w * (1 + fall * 0.22) + 0.013 * sweep,
      v * h + 0.015 * Math.sin(arc) * fall,
      Math.sin(arc) * (0.054 + 0.011 * sweep) + 0.007 * Math.sin(arc * 2.1),
    )
  }
  geometry.computeVertexNormals()
  const cloth = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: 0.97 }),
  )
  cloth.position.set(cx, y, z)
  cloth.castShadow = true
  cloth.receiveShadow = true
  s.scene.add(cloth)
  s.act((t) => {
    const wind = Math.sin(t * 0.47 + offset) * 0.008
    cloth.rotation.z = wind
    cloth.position.x = cx + wind * (h * 0.5)
  })
  return cloth
}
export const newsprint: Paint = (c, w, h) => {
  c.fillStyle = '#e1d2aa'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#4f311d'
  c.font = '800 ' + h * 0.128 + 'px Georgia'
  c.textAlign = 'center'
  c.fillText('The New Mexican', w * 0.5, h * 0.143, w * 0.9)
  c.fillRect(w * 0.056, h * 0.178, 0.889 * w, h * 0.012)
  c.save()
  c.translate(0.057 * w, 0.236 * h)
  vista(c, w * 0.46, h * 0.46)
  c.restore()
  const rand = seed(67875)
  for (let i = 0; i < 13; i++) {
    const rows = i > 9 ? [0.055, 0.305, 0.55, 0.752] : [0.55, 0.752]
    for (const dx of rows) c.fillRect(dx * w, h * (0.23 + i * 0.053), w * (0.11 + rand() * 0.082), 0.019 * h)
  }
  patina(c, w, h)
}

export function steam(s: SetDesign, x: number, y: number, z: number) {
  const ribbon = new T.Group()
  const mat = new T.MeshBasicMaterial({
    color: 0xfff0d8,
    transparent: true,
    opacity: 0.095,
    depthWrite: false,
    side: T.DoubleSide,
  })
  for (let j = 0; j < 2; j++) {
    const curve = new T.CatmullRomCurve3(
      [0, 1, 2, 3, 4, 5].map(
        (i) =>
          new T.Vector3(0.018 * j + 0.018 * Math.sin(i * 2.07 + j), 0.042 * i, 0.01 * Math.cos(i * 1.6 + j)),
      ),
    )
    const mesh = new T.Mesh(new T.TubeGeometry(curve, 19, 0.0036 + j * 0.001, 4), mat)
    ribbon.add(mesh)
  }
  s.scene.add(ribbon)
  ribbon.position.set(x, y, z)
  s.act((t) => {
    ribbon.rotation.y = t * 0.49
    ribbon.scale.x = 1 + Math.cos(t * 1.97) * 0.33
    ribbon.scale.y = 0.91 + Math.sin(t * 1.34) * 0.13
    mat.opacity = 0.105 + Math.sin(t * 1.2) * 0.042
  })
}
export function pegBoard(k: Kit, x: number, y: number, z: number, w: number, h: number, edge = walnut) {
  k.box(edge, x, y, z, w, h, 0.081)
  for (const d of [-1, 1]) {
    k.box('#633920', x + w * 0.498 * d, y, z + 0.031, 0.064, h, 0.075)
    k.box('#65412b', x, y + h * 0.494 * d, z + 0.031, w, 0.065, 0.076)
  }
}

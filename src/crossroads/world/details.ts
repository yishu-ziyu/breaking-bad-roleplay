import * as T from 'three'
import { Kit, seed, TAU, PI, disposeTree } from './kit.ts'
import type { XYZ } from './kit.ts'

function glasses(k: Kit, index: number) {
  const vintage = index === 7
  const round = index === 4
  const ink = vintage ? '#41291f' : round ? '#722a19' : '#5c4b3d'
  const gold = '#e9bb75'
  const depth = vintage ? 34 : round ? 30 : 32
  const ear = vintage ? -84 : round ? -70 : -79
  const span = round ? 21 : 25
  const frame = vintage ? 1.8 : round ? 1.23 : 0.92
  for (const d of [-1, 1]) {
    const path = new T.CurvePath<T.Vector3>()
    const pts: T.Vector3[] = []
    for (let j = 0; j < 48; j++) {
      const a = (j * TAU) / 48,
        expand = round ? 0.86 : 0.56
      const u = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** expand
      const v = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** expand
      pts.push(
        new T.Vector3(
          d * (33 + u * span * (0.965 + v * 0.049)),
          v * (round ? 19.5 : 16.75) - 1.65 + u * 1.2,
          depth - u * 4 + v,
        ),
      )
    }
    path.add(new T.CatmullRomCurve3(pts, true))
    const rim = new T.TubeGeometry(path, 64, frame, 7, true)
    k.add(rim, ink, [0, 0, 0], [1, 1, 1])
    rim.dispose()
    const end = 33 + span
    k.bar(ink, [d * (end - 2), 6, depth - 4], [d * (end + 5), 7, depth - 6], 2.25)
    k.ball(gold, d * (end + 2), 7.25, depth - 3.87, 1.52, 0.85, 0.84)
    k.bar(ink, [d * (end + 4), 7, depth - 6], [d * 70, 5, ear + 12], frame * 1.67, frame)
    k.bar(ink, [d * 70, 5, ear + 12], [d * 73, -8, ear - 13], frame, frame * 1.6)
    k.bar(ink, [d * (33 - span + 2), 5, depth + 4], [d * 6, 9, depth + 5], frame * 1.19)
    const glass = new T.Mesh(
      new T.CircleGeometry(1, 48),
      new T.MeshPhysicalMaterial({
        color: 0x9fc0b7,
        transparent: true,
        opacity: 0.095,
        metalness: 0.33,
        roughness: 0.15,
        depthWrite: false,
      }),
    )
    glass.position.set(d * 33, -1.65, depth)
    glass.rotation.set(-0.051, d * 0.152, 0.045 * d)
    glass.scale.set(span, round ? 19.5 : 16.7, 1)
    k.g.add(glass)
  }
  k.bar(ink, [-6.2, 9, depth + 5], [6.2, 9, depth + 5], frame * 1.24)
}

function earrings(k: Kit, index: number) {
  const y = [-42, 0, -44, 0, -37, -44, -42, 0, -39, 0, -43, 0][index]
  if (!y) return
  const z = [-68, 0, -65, 0, -66, -78, -68, 0, -67, 0, -63, 0][index]
  const gold = index === 4 || index === 5 ? '#ece6cf' : '#e7b35b'
  for (const d of [-1, 1]) {
    const x = d * (index === 10 ? 73 : 77)
    k.ball(gold, x, y, z, 3.15, 3.5, 3.2)
    if (index === 8 || index === 2) {
      const radius = index === 8 ? 16.4 : 10.3
      const hoop = new T.TorusGeometry(radius, 1.29, 7, 34)
      k.add(hoop, gold, [x + d * 2, y - radius, z], [1, 1, 1], [0, 0.99 * d, 0])
      hoop.dispose()
    }
    if (index === 0 || index === 10) {
      k.bar(gold, [x, y, z], [x, y - 9, z], 1)
      k.ball(gold, x, y - 14, z, 4.8, 6, 4.82)
      k.ball('#368680', x + d * 0.6, y - 14, z + 1.5, 3.65, 4.77, 3.99)
    }
  }
}

// Hand-shaped hairlines. A dense cap and a second layer of individual curls
// avoid intersecting transparent cards when viewed against the sky.
function curls(k: Kit, index: number) {
  const rng = seed(847 + index)
  const short = index === 5
  const sx = short ? 80 : 101,
    sy = short ? 84 : 109,
    sz = short ? 104 : 114
  const centerZ = short ? -82 : -71
  const centerY = short ? 24 : 32
  const sample = (a: number, u: number): XYZ => {
    const q = Math.cos(a)
    const fade = 0.44 + Math.max(q, 0) ** 2.2 * 0.31 + Math.min(0, q) * 0.23
    const cut = Math.acos(Math.min(1, (fade - 0.57) * 2.15)) + 0.028 * Math.sin(a * 7 + 1)
    const phi = u * cut
    const volume = 1 + 0.02 * Math.sin(5 * a + phi) + 0.017 * Math.sin(4 * phi)
    return [
      volume * sx * Math.sin(a) * Math.sin(phi),
      centerY + sy * Math.cos(phi),
      centerZ + sz * q * Math.sin(phi),
    ]
  }
  const segments = 72,
    steps = 21
  const sheet = new T.BufferGeometry(),
    vs = [],
    indices = []
  for (let j = 0; j <= steps; j++)
    for (let i = 0; i <= segments; i++) {
      vs.push(...sample((i * TAU) / segments, j / steps))
      if (i < segments && j < steps) {
        const a = (segments + 1) * j + i,
          b = a + segments + 1
        indices.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  sheet.setAttribute('position', new T.Float32BufferAttribute(vs, 3))
  sheet.setIndex(indices)
  sheet.computeVertexNormals()
  k.add(sheet, '#231914', [0, 0, 0], [1, 1, 1])
  sheet.dispose()
  const coil = new T.IcosahedronGeometry(1, 0)
  const pos = coil.getAttribute('position')
  const ns = coil.getAttribute('normal')
  for (let i = 0; i < pos.count; i++) ns.setXYZ(i, pos.getX(i), pos.getY(i), pos.getZ(i))
  const start = k.positions.length
  const colors = short
    ? ['#251c19', '#231a1a', '#352623', '#2d201e']
    : ['#3f2c25', '#4d3b36', '#312221', '#322620', '#392b27']
  const count = short ? 1180 : 1590
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963
    const u = Math.pow((i + 0.5) / count, 0.56)
    const point = sample(a, u)
    const curl = (short ? 6.4 : 10.0) * (0.73 + rng() * 0.57) * (1 - 0.29 * Math.max(0, (u - 0.88) / 0.12))
    k.add(
      coil,
      colors[Math.floor(rng() * colors.length)],
      point,
      [curl, curl * 1.11, curl],
      [rng() * 0.4, a, rng()],
    )
  }
  coil.dispose()
  const v = new T.Vector3(),
    n = new T.Vector3(),
    center = new T.Vector3(0, centerY, centerZ)
  for (let i = start; i < k.positions.length; i += 3) {
    v.fromArray(k.positions, i).sub(center).normalize()
    n.fromArray(k.normals, i).lerp(v, 0.64).normalize().toArray(k.normals, i)
    const value = 0.78 + Math.abs(n.y) * 0.12
    for (let j = i; j < i + 3; j++) k.colors[j] *= value
  }
}
function ballCap(k: Kit) {
  const blue = '#265551',
    edge = '#c77539',
    cream = '#e4c78e'
  const crown = new T.SphereGeometry(1, 40, 18, 0, TAU, 0, PI * 0.505)
  k.add(crown, blue, [0, 39, -74], [96, 103, 123])
  crown.dispose()
  k.cyl(blue, 0, 35, -75, 95, 16, 96, 40)
  for (let i = 0; i < 6; i++) {
    const yaw = (i * TAU) / 6
    const point = (t: number): XYZ => [
      97 * Math.sin(t) * Math.sin(yaw),
      39 + 104 * Math.cos(t),
      -74 + 124 * Math.sin(t) * Math.cos(yaw),
    ]
    for (let j = 0; j < 12; j++) k.bar('#46736a', point((j * PI) / 24), point(((j + 1) * PI) / 24), 0.85)
  }
  k.ball(blue, 0, 143, -74, 7, 3, 7)
  const brim = new T.SphereGeometry(1, 32, 9)
  k.add(brim, blue, [0, 36, 38], [97, 7.5, 77], [0.115, 0, 0])
  k.add(brim, edge, [0, 33.2, 39.3], [97.5, 5.95, 76.8], [0.115, 0, 0])
  brim.dispose()
  k.box(cream, 0, 81, 38, 68, 32, 5, 0, -0.43)
  k.box(edge, 0, 81, 40, 55, 22, 5, 0, -0.43)
  for (let i = -1; i <= 1; i++) k.box(cream, i * 10, 81, 43, 4, 15, 2, 0, -0.43, -0.45)
}

function barrette(k: Kit) {
  // A brass and enamel pin holds the front of the braid clear of the lenses.
  const contour = (items: XYZ[]) => new T.CatmullRomCurve3(items.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const lock = (path: XYZ[], r: number, ink: string) => {
    const curve = contour(path)
    const samples = curve.getPoints(14)
    for (let i = 1; i < samples.length; i++)
      k.bar(ink, samples[i - 1].toArray(), samples[i].toArray(), r * (1 - (i - 1) / 15), r * (1 - i / 15), 5)
  }
  lock(
    [
      [21, 63, 26],
      [8, 54, 34],
      [-12, 49, 34],
      [-35, 44, 32],
      [-47, 38, 23],
      [-60, 21, 12],
    ],
    1.29,
    '#35211b',
  )
  lock(
    [
      [14, 59, 29],
      [0, 53, 33],
      [-20, 47, 34],
      [-41, 38, 26],
      [-58, 21, 15],
    ],
    0.69,
    '#35211b',
  )
  lock(
    [
      [37, 74, 8],
      [46, 53, 8],
      [56, 38, 0],
      [58, 26, -0.6],
      [63, 15, -6],
    ],
    1.36,
    '#241513',
  )
  lock(
    [
      [46, 68, 4],
      [53, 52, 4],
      [57, 42, 1],
      [62, 32, -2.8],
      [66, 20, -9],
    ],
    0.72,
    '#2a1814',
  )
  const rim = contour([
    [42, 80, 6],
    [54, 75, 2],
    [63, 72, -8],
    [69, 68, -19],
    [75, 64, -30],
  ])
  for (const [dy, r, ink] of [
    [0, 2.57, '#b98141'],
    [-0.29, 1.44, '#277874'],
  ] as const) {
    const path = new T.CatmullRomCurve3(
      rim.points.map((p) => p.clone().add(new T.Vector3(dy === 0 ? 0 : 1.46, dy, dy === 0 ? 0 : 1.01))),
    )
    const shape = new T.TubeGeometry(path, 18, r, 6, false)
    k.add(shape, ink, [0, 0, 0], [1, 1, 1])
    shape.dispose()
  }
  for (const end of [0, 1]) {
    const p = rim.getPoint(end)
    k.ball('#efc784', p.x, p.y, p.z, 2.83)
  }
}

export function details(index: number, eyes: T.Vector3, head: T.Vector3, bones: Record<string, T.Bone>) {
  const k = new Kit()
  if ([4, 7, 11].includes(index)) glasses(k, index)
  if (index === 2 || index === 5) curls(k, index)
  if (index === 3) ballCap(k)
  if (index === 4) barrette(k)
  earrings(k, index)
  const extras: T.Group[] = []
  if (k.positions.length) {
    const attachment = k.done({
      material: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.59, metalness: 0.12 }),
    })
    attachment.scale.setScalar(0.001)
    attachment.position.set(0, eyes.y - head.y, eyes.z - head.z)
    bones.head.add(attachment)
    extras.push(attachment)
  }
  wrists(index, bones, extras)
  return () => {
    for (const p of extras) {
      p.removeFromParent()
      disposeTree(p)
    }
  }
}

const down = new T.Vector3(0, -1, 0)
const bronze = '#d69b54',
  brass = '#f7d794',
  steel = '#a4b1ab'
function mount(k: Kit, bone: T.Bone, next: T.Bone, endClearance: number, extras: T.Group[]) {
  const model = k.done({
    material: new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.34,
      roughness: 0.51,
    }),
  })
  const direction = next.position.clone().normalize()
  model.quaternion.setFromUnitVectors(down, direction)
  model.position.copy(next.position).addScaledVector(direction, -endClearance)
  model.scale.setScalar(0.001)
  bone.add(model)
  extras.push(model)
}

function wristwatch(k: Kit, index: number, r: number) {
  const gold = index === 0
  const band = index === 3 ? '#215754' : gold ? '#66372c' : '#283332'
  const metal = gold ? bronze : steel
  const dial = gold ? '#f6ddb0' : '#232622'
  const hand = gold ? '#312b29' : '#fbe8b7'
  const wt = index === 0 ? 14 : 18
  const strap = new T.CylinderGeometry(1, 1, 1, 30)
  k.add(strap, band, [0, 0, 0], [r, wt, r + 3])
  for (const h of [wt * 0.38, -wt * 0.38]) k.add(strap, metal, [0, h, 0], [r + 0.4, 0.67, r + 3.4])
  strap.dispose()
  const a = gold ? 14.7 : 17.7
  k.cyl(metal, r, 0, 0, a, 6, a, 32, 0, 0, PI / 2)
  k.cyl(dial, r + 3.5, 0, 0, a - 1.9, 1, a - 1.9, 32, 0, 0, PI / 2)
  k.cyl(metal, r, 0, -a - 0.2, 1.6, 3, 1.6, 12, 0, PI / 2)
  for (let i = 0; i < 12; i++) {
    const u = (TAU * i) / 12
    const length = i % 3 === 0 ? 2.3 : 1.12
    k.box(hand, r + 4.1, Math.sin(u) * (a - 4), Math.cos(u) * (a - 4), 0.45, 0.76, length, 0, -u)
  }
  k.bar(hand, [r + 4.3, 0, 0], [r + 4.3, 7, 4], 0.68, 0.47)
  k.bar(hand, [r + 4.3, 0, 0], [r + 4.3, -4, 9], 0.67, 0.48)
  k.ball(metal, r + 4.7, 0, 0, 1.28)
}
function wrists(index: number, b: Record<string, T.Bone>, extras: T.Group[]) {
  const k = new Kit()
  let at = 0.027
  if (index === 0 || index === 3 || index === 5) {
    wristwatch(k, index, index === 0 ? 30 : index === 5 ? 28 : 27)
    at = index === 0 ? 0.015 : 0.026
  }
  if (index === 2 || index === 4 || index === 8 || index === 10) {
    const strands = index === 4 ? 1 : 3
    const rad = index === 10 ? 31 : index === 4 ? 23.8 : 25
    const colors =
      index === 8
        ? ['#733021', '#ea7030', '#925137']
        : index === 2
          ? [bronze, brass, bronze]
          : ['#177577', brass, steel]
    const unit = new T.TorusGeometry(1, index === 4 ? 0.101 : 0.061, 7, 27)
    for (let i = 0; i < strands; i++) {
      const radius = rad + i * 0.57
      k.add(unit, colors[i], [0, i * 5.5, 0], [radius, radius + 2, radius], [PI * 0.5, 0, 0.073 * i])
    }
    unit.dispose()
    if (index === 4) {
      k.ball(brass, rad, 0, 0, 3.5, 3.85, 3.85)
      k.ball('#208579', rad + 2, 0, 0, 2.7, 2.8, 2.8)
    }
    at = index === 10 ? 0.007 : 0.017
  }
  if (k.positions.length) mount(k, b['lowerarm01.L'], b['wrist.L'], at, extras)
  if ([0, 1, 6, 7, 9, 10].includes(index)) {
    const jewelry = new Kit()
    const r = index % 2 ? 9.75 : 8.67
    jewelry.cyl(index === 9 ? steel : brass, 0, 0, 0, r, index % 2 ? 5 : 3.6, r, 24)
    if (index === 0 || index === 6) {
      jewelry.ball(bronze, r, 0, 0, 2.65, 2.9, 2.9)
      jewelry.ball(index === 6 ? '#be664a' : '#407e72', r + 1.35, 0, 0, 2.19, 2.32, 2.32)
    }
    const next = b['finger4-2.L']
    mount(jewelry, b['finger4-1.L'], next, next.position.length() * 0.66, extras)
  }
}

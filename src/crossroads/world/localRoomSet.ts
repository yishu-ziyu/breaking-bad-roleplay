import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Kit, canvasTexture, disposeTree, seed, select, PI } from './kit.ts'
import type { Ink, XYZ } from './kit.ts'
import { hourOf } from './direction.ts'
import type { LocationShot, LightCue } from './direction.ts'
import type { Room } from './rooms.ts'

export type Paint = (ctx: CanvasRenderingContext2D, width: number, height: number) => void
type Beat = (seconds: number, cue: LightCue, minute: number) => void
export const ash = '#3c302b',
  cream = '#f7dfac',
  walnut = '#78432d',
  mint = '#3a7973',
  copper = '#ad4a2f',
  gold = '#d69a56'

/** Dimensions and light placement are in metres. Front-facing walls look along +Z. */
export function bevel(
  k: Kit,
  ink: Ink,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.02,
  yaw = 0,
  pitch = 0,
  roll = 0,
) {
  const shape = new RoundedBoxGeometry(w, h, d, 2, r)
  k.add(shape, ink, [x, y, z], [1, 1, 1], [pitch, yaw, roll])
  shape.dispose()
}
export function ring(
  k: Kit,
  ink: Ink,
  x: number,
  y: number,
  z: number,
  r: number,
  t: number,
  pitch = PI / 2,
  yaw = 0,
) {
  const torus = new T.TorusGeometry(r, t, 6, 26)
  k.add(torus, ink, [x, y, z], [1, 1, 1], [pitch, yaw, 0])
  torus.dispose()
}
export function patina(c: CanvasRenderingContext2D, w: number, h: number, count = 8000) {
  const r = seed(w * 37 + h)
  for (let i = 0; i < count; i++) {
    c.fillStyle = r() < 0.44 ? '#611f100e' : '#f9f2bf12'
    c.fillRect(r() * w, r() * h, 0.6 + 2.2 * r(), 0.7 + r() * 1.3)
  }
}

export function setDesign(camera: LocationShot, practical: XYZ) {
  const scene = new T.Scene()
  const beats: Beat[] = []
  function act(t: Beat) {
    beats.push(t)
  }
  function group(name: string, kit: Kit, finish?: 'chrome' | 'vinyl' | 'lacquer' | 'static') {
    const mat =
      finish && finish !== 'static'
        ? new T.MeshStandardMaterial({
            vertexColors: true,
            metalness: finish === 'chrome' ? 0.52 : 0.06,
            roughness: finish === 'vinyl' ? 0.44 : finish === 'chrome' ? 0.3 : 0.55,
          })
        : undefined
    const g = kit.done({ material: mat, shadow: finish !== 'static' })
    scene.add(g)
    g.name = name
    return g
  }

  const halo = canvasTexture(96, 96, (ctx, w, h) => {
    const radius = w / 2,
      glow = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius)
    for (const [p, a] of [
      [0, 0.9],
      [0.17, 0.37],
      [0.49, 0.106],
      [0.95, 0],
    ])
      glow.addColorStop(p, 'rgba(255,238,212,' + a + ')')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)
  })
  function shine(x: number, y: number, z: number, d: number, ink: Ink, base: number, night: number) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        color: ink,
        map: halo,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    scene.add(sprite)
    sprite.position.set(x, y, z)
    sprite.scale.setScalar(d)
    act((_, c) => (sprite.material.opacity = base + night * c.night))
    return sprite
  }
  function contact(x: number, y: number, z: number, w: number, d: number, weight = 0.71) {
    const mat = new T.MeshBasicMaterial({
      map: halo,
      color: 0x29120a,
      transparent: true,
      opacity: weight,
      depthWrite: false,
    })
    const mesh = new T.Mesh(new T.PlaneGeometry(w, d), mat)
    mesh.rotateX(-PI / 2)
    mesh.position.set(x, y + 0.0018, z)
    scene.add(mesh)
  }
  function glow(g: T.BufferGeometry, pos: XYZ, ink: Ink, base = 1, night = 0.4) {
    const bright = new T.Color(ink)
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ color: ink, side: T.DoubleSide }))
    scene.add(mesh)
    mesh.position.set(...pos)
    act((_, c) => mesh.material.color.copy(bright).multiplyScalar(base + c.night * night))
    return mesh
  }
  function lamp(pos: XYZ, ink: Ink, day: number, extra: number, distance: number) {
    const light = new T.PointLight(ink, day, distance, 1.7)
    scene.add(light)
    light.position.set(...pos)
    act((_, c) => (light.intensity = day + c.night * extra))
    return light
  }

  const dome = new T.HemisphereLight(0xfffff3, 0xf1b495, 1.93)
  const soft = new T.DirectionalLight(0xffe2b7, 1.16)
  soft.position.set(-4, 3, 3.89)
  const sun = new T.DirectionalLight(0xffe2b1, 4.12)
  sun.position.set(4.8, 5.7, -4)
  sun.target.position.set(-0.55, 0.52, 2.5)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(1024)
  Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.4, bottom: -4.4, near: 0.3, far: 17 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00028
  sun.shadow.normalBias = 0.006
  sun.shadow.radius = 2
  scene.add(dome, sun, sun.target, soft)
  lamp(practical, 0xffb259, 1.91, 3.66, 4.61).name = 'practical'
  const daySky = new T.Color(0xe7edf8),
    blue = new T.Color(0x8194c6),
    soil = new T.Color(0xefc1a5),
    shade = new T.Color(0x997165)
  const sunWhite = new T.Color(0xffebc4),
    amber = new T.Color(0xffac54),
    lunar = new T.Color(0x779fe5)
  act((_, { night, gold }) => {
    dome.color.copy(daySky).lerp(blue, night * 0.94)
    dome.groundColor.copy(soil).lerp(shade, night * 0.65)
    dome.intensity = 1.78 - night * 0.64
    soft.intensity = 1.05 + gold * 0.14
    soft.color
      .copy(sunWhite)
      .lerp(amber, gold * 0.44)
      .lerp(blue, night * 0.48)
    sun.color
      .copy(sunWhite)
      .lerp(amber, gold * 0.91)
      .lerp(lunar, night)
    sun.intensity = (4.78 + gold * 1.26) * (1 - night) + night * 1.47
    sun.position.y = 5.8 - gold * 2.88
  })
  let dead = false
  const room: Room = {
    scene,
    camera,
    update(t, minute) {
      if (dead) return
      const cue = hourOf(minute)
      for (const animate of beats) animate(t, cue, minute)
    },
    dispose() {
      if (dead) return
      dead = true
      disposeTree(scene)
      sun.shadow.dispose()
      scene.clear()
      beats.length = 0
    },
  }
  return { scene, group, act, sun, soft, shine, glow, lamp, room, contact }
}
export type SetDesign = ReturnType<typeof setDesign>

export function print(
  s: SetDesign,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  fn: Paint,
  opts: {
    yaw?: number
    tilt?: number
    roll?: number
    lit?: number
    bright?: number
    transparent?: boolean
    rough?: number
    width?: number
  } = {},
) {
  const width = opts.width ?? Math.max(128, Math.min(896, Math.round(w * 260)))
  const height = Math.max(64, Math.min(1024, Math.round((width * h) / w)))
  const map = canvasTexture(width, height, fn)
  const lit = opts.lit != null || opts.bright != null
  const material = new T.MeshStandardMaterial({
    map,
    roughness: opts.rough ?? 0.87,
    alphaTest: opts.transparent ? 0 : 0.24,
    transparent: opts.transparent ?? false,
    side: T.DoubleSide,
    emissive: lit ? 0xffffff : 0x000000,
    emissiveMap: lit ? map : null,
    emissiveIntensity: opts.lit ?? 0,
  })
  if (lit) s.act((_, c) => (material.emissiveIntensity = (opts.lit ?? 0) + (opts.bright ?? 0) * c.night))
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material)
  mesh.position.set(x, y, z)
  mesh.rotation.set(opts.tilt ?? 0, opts.yaw ?? 0, opts.roll ?? 0, 'YXZ')
  mesh.receiveShadow = true
  s.scene.add(mesh)
  return mesh
}

export function wood(ink: string, light = '#ffeabc17', lines = 44): Paint {
  return (c, w, h) => {
    const rand = seed(38766)
    c.fillStyle = ink
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < lines; i++) {
      const y = rand() * h,
        frequency = rand() * 7
      c.beginPath()
      c.moveTo(-1, y)
      for (let j = 0; j <= w; j += 6) c.lineTo(j, y + Math.sin((j / w + rand() * 0.01) * frequency) * 2.1)
      c.lineTo(w + 1, y + 1)
      c.lineWidth = rand() * 3 + 0.7
      c.strokeStyle = rand() < 0.46 ? light : '#35130919'
      c.stroke()
    }
    patina(c, w, h, 4000)
  }
}

export function southwest(c: CanvasRenderingContext2D, w: number, h: number) {
  const bands = ['#a04630', '#cd8252', '#ebba6d', '#794936', '#48736c', '#325956', '#e2ba85', '#854632']
  const rand = seed(65498)
  for (let i = 0; i < 18; i++) {
    c.fillStyle = bands[Math.floor((i + 0.5) % bands.length)]
    c.fillRect(0, Math.floor((h * i) / 18), w, Math.ceil(h / 18) + 1)
    c.fillStyle = rand() > 0.58 ? '#e0b972' : '#632c1f'
    c.fillRect(0, Math.floor((h * i) / 18), w, 3.4)
  }
  for (const y of [0.25, 0.72]) {
    for (let i = -1; i < 13; i++) {
      for (const n of [1, 0.65, 0.29]) {
        const dx = (i * w) / 11,
          dy = y * h
        c.fillStyle = n === 1 ? '#273b36' : n === 0.65 ? '#dfaf65' : '#b6422b'
        c.beginPath()
        c.moveTo(dx, dy - h * 0.1 * n)
        c.lineTo(dx + w * 0.042 * n, dy)
        c.lineTo(dx, dy + h * 0.1 * n)
        c.lineTo(dx - w * 0.042 * n, dy)
        c.closePath()
        c.fill()
      }
    }
  }
  for (let j = 0; j < h; j += 3) {
    c.fillStyle = '#39190f19'
    c.fillRect(0, j, w, 1)
  }
  patina(c, w, h)
}

export function vista(c: CanvasRenderingContext2D, w: number, h: number) {
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#417081')
  sky.addColorStop(0.39, '#cab993')
  sky.addColorStop(0.63, '#f4ad63')
  sky.addColorStop(1, '#a74124')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffecab'
  c.beginPath()
  c.arc(0.69 * w, 0.34 * h, 0.145 * h, 0, 2 * PI)
  c.fill()
  for (let j = 0; j < 3; j++) {
    const r = seed(921 + 41 * j)
    c.fillStyle = ['#ac5c3b', '#773d32', '#53302a'][j]
    c.beginPath()
    c.moveTo(-1, h)
    for (let i = 0; i <= 45; i++) {
      const base = (0.41 + j * 0.145 + 0.065 * Math.sin(i * 0.36 + j * 3) + r() * 0.042) * h
      c.lineTo((i * w) / 45, base)
      if (i === 8 + j * 13 || i === 10 + j * 13) {
        c.lineTo((i * w) / 45, 0.211 * h + j * h * 0.112)
        c.lineTo(((i + 1) * w) / 45, 0.211 * h + j * h * 0.115)
      }
    }
    c.lineTo(w, h)
    c.fill()
  }
  c.strokeStyle = '#efbf77'
  c.lineWidth = 0.024 * h
  c.beginPath()
  c.moveTo(0.47 * w, 0.633 * h)
  c.bezierCurveTo(0.31 * w, 0.8 * h, 0.75 * w, 0.77 * h, 0.83 * w, h)
  c.stroke()
  c.fillStyle = '#332a25'
  for (const [u, v, scale] of [
    [0.12, 0.88, 0.34],
    [0.21, 0.87, 0.17],
    [0.91, 0.96, 0.26],
  ]) {
    const x = u * w,
      y = v * h,
      sz = h * scale
    c.fillRect(x, y - sz, 0.098 * sz, sz)
    for (const d of [-1, 1]) {
      const t = y - (0.47 + 0.058 * d) * sz
      c.fillRect(x + 0.04 * sz, t, 0.26 * sz * d, 0.075 * sz)
      c.fillRect(x + 0.26 * d * sz, t, 0.086 * sz, -0.32 * sz)
    }
  }
  patina(c, w, h, 9500)
}

export function framed(
  s: SetDesign,
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  art: Paint = vista,
) {
  bevel(k, '#5e331e', x, y, z, w, h, 0.064, 0.011)
  k.box('#b98549', x, y, z + 0.034, w - 0.035, h - 0.035, 0.012)
  k.box('#ead09f', x, y, z + 0.044, w - 0.061, h - 0.061, 0.011)
  print(s, x, y, z + 0.053, w - 0.14, h - 0.14, art)
}
export function mug(k: Kit, x: number, y: number, z: number, color: string, side = 1, size = 1) {
  const r = size * 0.048
  k.cyl(color, x, y + r * 1.1, z, r * 0.84, r * 2.2, r, 18)
  ring(k, cream, x, y + r * 2.21, z, r, 0.003)
  k.cyl('#391d11', x, y + r * 2.18, z, r * 0.93, 0.004, r * 0.93, 20)
  k.curve(
    color,
    [
      [x + side * r * 0.83, y + r * 0.42, z],
      [x + side * r * 1.74, y + r * 0.63, z],
      [x + side * r * 1.77, y + r * 1.53, z],
      [x + side * r * 0.93, y + r * 1.71, z],
    ],
    r * 0.12,
  )
}
export function plant(k: Kit, x: number, y: number, z: number, scale: number, ceramic = '#a45831') {
  const rand = seed(7658)
  k.cyl(ceramic, x, y + 0.083 * scale, z, 0.084 * scale, 0.174 * scale, 0.128 * scale, 12)
  k.cyl(ceramic, x, y + 0.181 * scale, z, 0.14 * scale, 0.036 * scale, 0.14 * scale, 12)
  k.cyl('#452d1c', x, y + 0.201 * scale, z, 0.124 * scale, 0.01)
  for (let i = 0; i < 19; i++) {
    const rad = (i % 5) * 0.046 * scale,
      dx = Math.cos(i * 2.39),
      dz = Math.sin(i * 2.39)
    const v = (0.42 + rand() * 0.13) * scale - rad
    const a: XYZ = [x, y + 0.194 * scale, z],
      b: XYZ = [x + dx * rad * 0.76, y + v * 0.92, z + dz * rad * 0.76]
    const c: XYZ = [x + dx * rad * 1.29, y + v * 1.23, z + dz * rad * 1.29]
    const leaf = select(['#46693d', '#60824b', '#687d48', '#70854e', '#4c5c35'], rand())
    k.bar(leaf, a, b, 0.011 * scale, 0.043 * scale, 5)
    k.bar(leaf, b, c, 0.043 * scale, 0.001 * scale, 5)
  }
}

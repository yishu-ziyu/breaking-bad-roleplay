import * as T from 'three'
export type XYZ = [number, number, number]
export type Ink = string | number
export const PI = Math.PI,
  TAU = PI * 2
export function seed(n: number) {
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
export const select = <T>(list: T[], r: number) => list[Math.floor(r * list.length)]
const geoCache = new Map<string, T.BufferGeometry>()
function geometry(id: string, create: () => T.BufferGeometry) {
  if (!geoCache.has(id)) geoCache.set(id, create())
  return geoCache.get(id)!
}
const block = geometry('box', () => new T.BoxGeometry())
const pebble = geometry('stone', () => new T.DodecahedronGeometry(1, 0))
const lump = geometry('lump', () => new T.IcosahedronGeometry(1, 0))
const sphere = geometry('ball', () => new T.SphereGeometry(1, 10, 7))
const tmp = new T.Vector3(),
  v0 = new T.Vector3(),
  up = new T.Vector3(0, 1, 0)
const rotation = new T.Quaternion(),
  matrix = new T.Matrix4(),
  normals = new T.Matrix3(),
  tint = new T.Color(),
  eul = new T.Euler()
export function canvasTexture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function paintMat() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.89, metalness: 0.025 })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 abqPos;\n' +
      shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n abqPos = position;')
    shader.fragmentShader =
      'varying vec3 abqPos;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec3 cell = fract(floor(abqPos * 23.0) * vec3(.1031,.11369,.13787));
    cell += dot(cell,cell.yzx+19.19);
    float dust = fract((cell.x+cell.y)*cell.z);
    diffuseColor.rgb *= (0.952 + 0.095 * dust);
    `,
      )
  }
  return m
}
export class Kit {
  positions: number[] = []
  colors: number[] = []
  normals: number[] = []
  indices: number[] = []
  g = new T.Group()
  add(geo: T.BufferGeometry, ink: Ink, pos: XYZ, scale: XYZ, angles: XYZ = [0, 0, 0], q?: T.Quaternion) {
    if (!q) rotation.setFromEuler(eul.set(...angles, 'YXZ'))
    matrix.compose(tmp.set(...pos), q || rotation, v0.set(...scale))
    normals.getNormalMatrix(matrix)
    const points = geo.getAttribute('position'),
      ns = geo.getAttribute('normal'),
      offset = this.positions.length / 3
    tint.set(ink)
    for (let i = 0; i < points.count; i++) {
      tmp.fromBufferAttribute(points, i).applyMatrix4(matrix)
      this.positions.push(tmp.x, tmp.y, tmp.z)
      v0.fromBufferAttribute(ns, i).applyNormalMatrix(normals)
      this.normals.push(v0.x, v0.y, v0.z)
      const depth = 0.94 + 0.1 * Math.min(0.8, Math.max(-0.78, points.getY(i))) + 0.03 * v0.y
      this.colors.push(tint.r * depth, tint.g * depth, tint.b * depth)
    }
    if (geo.index) {
      const is = geo.index.array
      for (let i = 0; i < is.length; i++) this.indices.push(is[i] + offset)
    } else for (let i = 0; i < points.count; i++) this.indices.push(offset + i)
  }
  box(ink: Ink, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, pitch = 0, roll = 0) {
    this.add(block, ink, [x, y, z], [w, h, d], [pitch, yaw, roll])
  }
  ball(ink: Ink, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) {
    this.add(sphere, ink, [x, y, z], [rx, ry, rz])
  }
  rock(ink: Ink, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, simple = false) {
    this.add(simple ? lump : pebble, ink, [x, y, z], [w, h, d], [0.17, yaw, 0.14])
  }
  cyl(
    ink: Ink,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    r2 = r,
    sides = 12,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    const ratio = Math.round((r2 / r) * 100) / 100
    this.add(
      geometry('c' + ratio + '-' + sides, () => new T.CylinderGeometry(ratio, 1, 1, sides)),
      ink,
      [x, y, z],
      [r, h, r],
      [pitch, yaw, roll],
    )
  }
  bar(ink: Ink, a: XYZ, b: XYZ, r: number, r2 = r, sides = 6) {
    tmp.set(...b).sub(v0.set(...a))
    const length = tmp.length()
    if (length < 0.001) return
    const ratio = Math.round((r2 / r) * 40) / 40
    rotation.setFromUnitVectors(up, tmp.normalize())
    this.add(
      geometry('b' + ratio + '-' + sides, () => new T.CylinderGeometry(ratio, 1, 1, sides)),
      ink,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [r, length, r],
      undefined,
      rotation,
    )
  }
  curve(ink: Ink, points: XYZ[], r = 0.019, segments = 12) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const tube = new T.TubeGeometry(curve, segments, r, 5, false)
    this.add(tube, ink, [0, 0, 0], [1, 1, 1])
    tube.dispose()
  }
  sign(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    angle: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    lit = false,
    pitch = 0,
  ) {
    const width = Math.min(1024, Math.max(128, Math.round(w * 99))),
      height = Math.round((width * h) / w)
    const tex = canvasTexture(width, Math.min(1024, height), draw)
    const m = new T.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.38,
      roughness: 0.75,
      side: T.DoubleSide,
      emissive: lit ? 0xffffff : 0x000000,
      emissiveMap: lit ? tex : null,
      emissiveIntensity: lit ? 0.34 : 0,
    })
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), m)
    mesh.position.set(x, y, z)
    mesh.rotation.set(pitch, angle, 0, 'YXZ')
    mesh.receiveShadow = true
    this.g.add(mesh)
    return mesh
  }
  label(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    angle: number,
    word: string,
    color: string,
    bg?: string,
    lit = false,
    font = 'Impact, "Arial Narrow", sans-serif',
  ) {
    return this.sign(
      x,
      y,
      z,
      w,
      h,
      angle,
      (c, cw, ch) => {
        if (bg) {
          c.fillStyle = bg
          c.fillRect(0, 0, cw, ch)
        }
        c.font = '900 ' + ch * 0.84 + 'px ' + font
        c.fillStyle = color
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText(word, cw * 0.5, ch * 0.54, cw * 0.94)
      },
      lit,
    )
  }
  done(options: { dynamic?: boolean; shadow?: boolean; material?: T.Material } = {}) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.indices)
    const mesh = new T.Mesh(geometry, options.material || paintMat())
    mesh.receiveShadow = true
    mesh.castShadow = options.shadow !== false
    this.g.add(mesh)
    if (!options.dynamic) mesh.matrixAutoUpdate = false
    this.positions = []
    this.normals = []
    this.colors = []
    this.indices = []
    return this.g
  }
}
export function ovalShadow(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  alpha = 0.42,
) {
  const texture = canvasTexture(64, 64, (c) => {
    const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, 'rgba(32,17,20,1)')
    grad.addColorStop(0.55, 'rgba(36,17,24,.60)')
    grad.addColorStop(1, 'rgba(28,13,20,0)')
    c.fillStyle = grad
    c.fillRect(0, 0, 64, 64)
  })
  const m = new T.MeshBasicMaterial({ map: texture, transparent: true, opacity: alpha, depthWrite: false })
  const plane = new T.Mesh(new T.PlaneGeometry(w, d), m)
  plane.position.set(x, y, z)
  plane.rotation.x = -PI / 2
  parent.add(plane)
  return plane
}
export function disposeTree(root: T.Object3D) {
  const seen = new Set<unknown>()
  root.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line || o instanceof T.Sprite) {
      if (!seen.has(o.geometry)) {
        o.geometry.dispose()
        seen.add(o.geometry)
      }
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
        if (seen.has(mat)) continue
        seen.add(mat)
        for (const t of Object.values(mat))
          if (t instanceof T.Texture && !seen.has(t)) {
            t.dispose()
            seen.add(t)
          }
        mat.dispose()
      }
    }
  })
}

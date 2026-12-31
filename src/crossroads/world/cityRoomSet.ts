import * as T from 'three'
import { Kit, PI, TAU, canvasTexture, disposeTree, seed, select } from './kit.ts'
import type { XYZ } from './kit.ts'
import { hourOf } from './direction.ts'
import type { LightCue, LocationShot } from './direction.ts'
import type { Room } from './rooms.ts'

type Motion = (seconds: number, minute: number, light: LightCue) => void
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void

export const walnut = '#784630',
  edge = '#ba7a4e',
  brass = '#b98b4c',
  iron = '#373635',
  tin = '#918e7d',
  paper = '#fff1cd',
  white = '#f6ebcf',
  teal = '#285b59',
  blue = '#43565c',
  ink = '#222424',
  red = '#bd4326'

export function print(
  c: CanvasRenderingContext2D,
  word: string,
  x: number,
  y: number,
  h: number,
  width: number,
  color: string,
  align: CanvasTextAlign = 'center',
  face = 'Impact, "Arial Narrow", sans-serif',
) {
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.font = 'bold ' + h + 'px ' + face
  c.fillText(word, x, y, width)
}
export function group(
  parent: T.Object3D,
  k: Kit,
  x: number,
  y: number,
  z: number,
  yaw = 0,
  pitch = 0,
  roll = 0,
  shadow = true,
) {
  const g = k.done({ shadow })
  g.position.set(x, y, z)
  g.rotation.set(pitch, yaw, roll, 'YXZ')
  parent.add(g)
  return g
}

// A high desert horizon outside real windows. Slats, jambs and furnishings
// in the set cast the travelling shadows. Distant terrain never occludes them.
function panorama(scene: T.Scene, r: () => number) {
  const uniforms = { night: { value: 0 }, gold: { value: 0 } }
  const sky = new T.Mesh(
    new T.SphereGeometry(174, 30, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec3 bearing;
      void main(){bearing=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
      fragmentShader: `
      varying vec3 bearing;
      uniform float night,gold;
      void main(){
        vec3 ray=normalize(bearing);
        vec3 low=mix(vec3(2.4,1.8,1.17),vec3(2.4,1.13,.29),gold);
        vec3 blue=mix(vec3(.23,.79,1.14),vec3(.41,.49,.57),gold);
        float h=smoothstep(-.02,.38,ray.y);
        vec3 base=mix(low,blue,pow(h,.55));
        vec3 dusk=mix(vec3(.16,.082,.087),vec3(.011,.036,.098),pow(h,.26));
        float angle=atan(ray.x,-ray.z);
        float bend=.013*sin(angle*4.)+.012*cos(angle*12.);
        float cloudY=ray.y+.032*ray.x;
        float haze=(1.-smoothstep(.008,.019+bend*.28,abs(cloudY-.224-bend*.72)))*smoothstep(-.37,.33,sin(angle*8.+.65));
        haze+=(1.-smoothstep(.003,.013,abs(cloudY-.255-bend*.95)))*smoothstep(.21,.57,cos(angle*9.-.2));
        base=mix(base,vec3(1.82,1.52,1.11),.39*haze);
        float radius=length(ray.xy-vec2(.223,.196));
        float sun=(1.-smoothstep(.038,.043,radius))*gold;
        base+=vec3(1.99,1.23,.47)*gold*.034/(.019+radius)+vec3(3.2,2.17,1.2)*sun;
        gl_FragColor=vec4(mix(base,dusk,night),1.);
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -8
  scene.add(sky)
  const peaks = new Kit()
  for (let layer = 0; layer < 2; layer++) {
    const distance = layer ? 75 : 107
    for (let i = 0; i < 84; i++) {
      const a = (i * TAU) / 84
      const height = (layer ? 4.3 : 8.7) + 2.15 * Math.sin(a * 5.6) + r() * 4.37
      const x = Math.sin(a) * distance,
        z = -Math.cos(a) * distance
      const col = select(layer ? ['#b96745', '#a8593f', '#c17447'] : ['#ae745b', '#cb8463', '#cd997a'], r())
      peaks.rock(col, x, -0.7, z, 10 + r() * 6, height, 10 + r() * 4, a, true)
      if (i % 3 === 0) peaks.cyl(col, x, 1, z, 8, height * 1.45, 3.5, 7)
    }
  }
  scene.add(peaks.done({ shadow: false }))
  return (cue: LightCue) => {
    uniforms.night.value = cue.night
    uniforms.gold.value = cue.gold
  }
}

export class Stage {
  scene = new T.Scene()
  set = new Kit()
  lit = new Kit()
  motion: Motion[] = []
  rng: () => number
  private camera: LocationShot
  private sun = new T.DirectionalLight()
  private origin: XYZ
  private ambient: T.HemisphereLight
  private bounce: T.DirectionalLight
  private outside: (cue: LightCue) => void
  private fog = new T.FogExp2('#ecc9a2', 0.011)
  private closed = false
  private gel: number
  private spot?: T.Texture
  constructor(camera: LocationShot, sunlight: XYZ, random: number, gain = 1) {
    const scene = this.scene
    this.camera = camera
    this.origin = sunlight
    this.gel = gain
    this.rng = seed(random)
    this.outside = panorama(scene, this.rng)
    scene.fog = this.fog
    this.ambient = new T.HemisphereLight('#eee8ce', '#b2876e', 1.4)
    this.bounce = new T.DirectionalLight('#ffddae', 0.77)
    this.bounce.position.set(-0.32, 4.35, 5.36)
    const sun = this.sun
    sun.name = 'window-sun'
    sun.castShadow = true
    sun.target.position.set(0, 1.25, 1.65)
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, {
      left: -5.4,
      right: 5.4,
      bottom: -3.85,
      top: 3.85,
      near: 0.15,
      far: 30,
    })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.004
    sun.shadow.bias = -0.00018
    sun.shadow.radius = 1.06
    scene.add(sun, sun.target, this.ambient, this.bounce)
    const grain = new T.BufferGeometry()
    const motes = new Float32Array(96 * 3)
    for (let i = 0; i < motes.length; i += 3) {
      motes[i] = this.rng() * 6 - 2.7
      motes[i + 1] = this.rng() * 3
      motes[i + 2] = this.rng() * 3
    }
    grain.setAttribute('position', new T.BufferAttribute(motes, 3))
    const dust = new T.Points(
      grain,
      new T.PointsMaterial({
        color: 0xffe4b2,
        size: 0.0085,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    scene.add(dust)
    this.motion.push((t, _m, cue) => {
      dust.position.set(Math.sin(t * 0.165) * 0.17, Math.sin(t * 0.23) * 0.067, 0)
      dust.material.opacity = 0.035 + 0.2 * cue.daylight
    })
  }
  light(color: string, x: number, y: number, z: number, power: number, reach: number, night = 1) {
    const light = new T.PointLight(color, power, reach, 2)
    light.position.set(x, y, z)
    this.scene.add(light)
    this.motion.push((_s, _m, cue) => {
      light.intensity = power * (1 + (night - 1) * cue.night)
    })
    return light
  }
  art(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    draw: Draw,
    opts: {
      yaw?: number
      pitch?: number
      roll?: number
      light?: number
      quality?: number
      flat?: boolean
    } = {},
  ) {
    const cw = opts.quality || Math.min(850, Math.max(180, Math.round(w * 380)))
    const ch = Math.min(990, Math.max(48, Math.round((cw * h) / w)))
    const map = canvasTexture(cw, ch, draw)
    const mat = opts.flat
      ? new T.MeshBasicMaterial({ map, alphaTest: 0.38 })
      : new T.MeshStandardMaterial({
          map,
          roughness: 0.75,
          alphaTest: 0.38,
          emissive: 0xffffff,
          emissiveMap: map,
          emissiveIntensity: opts.light || 0,
        })
    const picture = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    picture.rotation.set(opts.pitch || 0, opts.yaw || 0, opts.roll || 0, 'YXZ')
    picture.position.set(x, y, z)
    picture.receiveShadow = !opts.flat
    this.scene.add(picture)
    return picture
  }
  glass(x: number, y: number, z: number, w: number, h: number, angle = 0, tint = '#9fcccb', opacity = 0.105) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: tint,
        opacity,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    )
    mesh.position.set(x, y, z)
    mesh.rotation.y = angle
    this.scene.add(mesh)
    return mesh
  }
  // A small reflected pool under practical lamps, or a soft contact shadow.
  pool(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    col: string,
    opacity: number,
    pitch = -PI / 2,
    yaw = 0,
    dark = false,
  ) {
    if (!this.spot)
      this.spot = canvasTexture(128, 128, (c) => {
        const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
        for (const [i, v] of [
          [0, 1],
          [0.19, 0.8],
          [0.5, 0.26],
          [0.78, 0.06],
          [1, 0],
        ])
          g.addColorStop(i, 'rgba(255,255,255,' + v + ')')
        c.fillStyle = g
        c.fillRect(0, 0, 128, 128)
      })
    const patch = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: col,
        map: this.spot,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: dark ? T.NormalBlending : T.AdditiveBlending,
      }),
    )
    patch.position.set(x, y, z)
    patch.rotation.set(pitch, yaw, 0, 'YXZ')
    this.scene.add(patch)
    return patch
  }
  contact(x: number, y: number, z: number, w: number, h: number, opacity = 0.68) {
    return this.pool(x, y, z, w, h, '#27170f', opacity, -PI / 2, 0, true)
  }
  focus(mark: T.Object3D) {
    mark.name = 'identifier'
  }
  // Lower floor, left return wall and off-camera wall behind the viewer.
  shell(wall: string, tile: string, height = 3.33) {
    const k = this.set
    k.box(tile, 0, -0.062, 2.8, 11, 0.12, 8)
    const rng = this.rng
    for (let ix = 0; ix < 16; ix++)
      for (let iz = 0; iz < 11; iz++) {
        const shade = new T.Color(tile).multiplyScalar(0.91 + 0.14 * rng())
        k.box(shade.getHex(), ix * 0.65 - 4.84, 0, iz * 0.65, 0.646, 0.006, 0.646)
      }
    k.box(wall, 0, height + 0.085, 2.9, 11, 0.16, 8.34)
    k.box(wall, -4.9, height * 0.5, 3, 0.15, height, 8.02)
    k.box(wall, 0, height * 0.5, 6.78, 10, height, 0.15)
    for (let i = 0; i < 9; i++) {
      k.box('#8d846f', i * 1.12 - 4.48, height - 0.009, 2.92, 0.015, 0.024, 7.34)
      k.box('#918775', 0, height - 0.01, i * 0.82, 10, 0.024, 0.015)
    }
  }
  // Jambs are actual shadow casters. Positive Z is the viewer's direction.
  window(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw: number,
    frame: string,
    count: number,
    blinds = 0,
  ) {
    const k = new Kit()
    for (const d of [-1, 1]) {
      k.box(frame, w * d * 0.5, 0, 0, 0.079, h + 0.16, 0.138)
      k.box(frame, 0, h * d * 0.5, 0, w, 0.077, 0.137)
    }
    for (let i = 1; i < count; i++) k.box(frame, -w * 0.5 + (i * w) / count, 0, 0, 0.056, h, 0.092)
    k.box(frame, 0, h * 0.31, 0, w, 0.033, 0.078)
    k.box('#d3b58c', 0, -h * 0.5, 0.068, w + 0.21, 0.074, 0.27)
    if (blinds > 0) {
      k.box(frame, 0, h * 0.5 - 0.046, 0.108, w + 0.03, 0.089, 0.127)
      const n = Math.ceil((h * blinds) / 0.079)
      for (let j = 0; j < n; j++) {
        k.box(
          j % 7 === 6 ? '#ae9c76' : '#d7c596',
          0,
          h / 2 - 0.128 - j * 0.079,
          0.113,
          w - 0.018,
          0.013,
          0.095,
          0,
          -0.27,
        )
      }
      for (const n of [-1, 1]) {
        const v = w * 0.387 * n
        k.cyl(frame, v, 0.5 * h * (1 - blinds), 0.16, 0.004, h * blinds)
      }
    }
    group(this.scene, k, x, y, z, yaw)
    this.glass(x, y, z, w, h, yaw)
  }
  sideWindow(x: number, wall: string, lower: string, height = 3.33, blinds = 0.36) {
    const k = this.set
    k.box(wall, x, 0.46, 3.2, 0.14, 0.92, 7.4)
    k.box(wall, x, (height + 2.88) * 0.5, 3.2, 0.14, height - 2.88, 7.4)
    k.box(wall, x, 1.91, -0.104, 0.14, 2, 0.78)
    k.box(wall, x, 1.91, 5.89, 0.14, 2, 2.72)
    k.box(lower, x - 0.08, 0.56, 3.2, 0.053, 0.62, 7.36)
    this.window(x, 1.9, 2.41, 4.28, 1.97, -PI / 2, '#afa586', 3, blinds)
    const k2 = new Kit()
    k2.box('#bda77c', 23, -1.5, 0, 40, 1, 55)
    for (let i = 0; i < 12; i++) {
      const z = i * 4.8 - 40
      const h = 1.5 + this.rng() * 3
      const x = 15 + this.rng() * 7
      k2.box(select(['#986042', '#cc9064', '#c0ac80'], this.rng()), x, h * 0.5 - 1, z, 4.14, h, 4.57)
      k2.box(white, x, h - 1, z, 4.39, 0.15, 4.77)
      for (let j = 0; j < 3; j++) k2.box('#375759', x - 2.09, h - 1.67, z - 1.4 + j * 1.33, 0.05, 0.6, 0.95)
      if (i % 3 === 0) {
        k2.cyl('#674535', x - 3, 1, z, 0.105, 7)
        k2.box('#725137', x - 3, 4.09, z, 0.135, 0.105, 2.09)
      }
    }
    this.scene.add(k2.done({ shadow: false }))
  }
  strip(x: number, y: number, z: number, w: number, d: number) {
    const k = this.set
    k.box('#817363', x, y, z, w + 0.06, 0.095, d + 0.08)
    k.box(white, x, y - 0.028, z, w + 0.032, 0.089, d + 0.062)
    this.lit.box('#ffebbd', x, y - 0.076, z, w, 0.025, d)
    for (let j = -1; j <= 1; j++) k.box('#c6c5af', x + j * w * 0.25, y - 0.09, z, 0.012, 0.013, d)
  }
  finish(portraitCamera: LocationShot): Room {
    const { scene, sun, ambient, bounce } = this
    const [x, y, z] = this.origin
    scene.add(this.set.done())
    const emit = new T.MeshBasicMaterial({ vertexColors: true })
    if (this.lit.positions.length) scene.add(this.lit.done({ material: emit, shadow: false }))
    const sunWarm = new T.Color('#ffbb70'),
      moon = new T.Color('#bed5ff')
    const horizon = new T.Color('#474664'),
      shade = new T.Color('#473248'),
      violet = new T.Color('#4f4453')
    const update = (s: number, minute: number) => {
      if (this.closed) return
      const cue = hourOf(minute)
      const { night, gold } = cue
      this.outside(cue)
      sun.position.set(x, y - 0.92 * gold, z + 0.86 * cue.sun)
      sun.color.set('#ffebb8').lerp(sunWarm, gold).lerp(moon, night)
      sun.intensity = (5.5 + gold * 0.81) * (1 - 0.936 * night) * this.gel
      ambient.color.set('#ede5d6').lerp(horizon, night * 0.83)
      ambient.groundColor.set('#a88573').lerp(shade, night * 0.86)
      ambient.intensity = (0.97 + 0.16 * gold - 0.12 * night) * this.gel
      bounce.color
        .set('#fff0d2')
        .lerp(sunWarm, 0.3 * gold)
        .lerp(moon, 0.82 * night)
      bounce.intensity = (0.65 - 0.39 * night) * this.gel
      emit.color.setScalar(1.33 + night * 0.47)
      this.fog.color.set('#ebc296').lerp(violet, night)
      this.fog.density = 0.0098 + 0.0018 * gold
      for (const fn of this.motion) fn(s, minute, cue)
    }
    update(0, 1052)
    return {
      scene,
      camera: this.camera,
      portraitCamera,
      update,
      dispose: () => {
        if (this.closed) return
        this.closed = true
        sun.shadow.dispose()
        disposeTree(scene)
        scene.clear()
        this.motion.length = 0
      },
    }
  }
}

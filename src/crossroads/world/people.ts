import * as T from 'three'
import { Kit, PI, TAU, seed, ovalShadow, paintMat } from './kit.ts'
import { palette, places } from '../setting.ts'

export type Person = ReturnType<typeof person>
const skin = ['#bb7652', '#df9c70', '#a56041', '#e7ae7c', '#93563a', '#d59874']
const hair = ['#432a22', '#322524', '#452f28', '#8d5336', '#372724', '#c5ac8c']
const trousers = ['#3a485c', '#2e393f', '#503933', '#343741', '#375462', '#675139']
export function person(index: number, player = false) {
  const g = new T.Group(),
    body = new Kit(),
    jacket = palette[index % palette.length],
    face = skin[index % skin.length],
    pants = trousers[index % trousers.length]
  const material = paintMat()
  const core = new T.Group()
  g.add(core)
  body.ball(pants, 0, 0.91, 0.003, 0.218, 0.143, 0.156)
  body.cyl(jacket, 0, 1.191, 0, 0.189, 0.504, 0.234, 10)
  body.ball(jacket, 0, 1.411, 0, 0.249, 0.106, 0.186)
  body.cyl('#5d4134', 0, 0.983, 0, 0.209, 0.05, 0.202, 10)
  body.cyl(face, 0, 1.51, 0, 0.087, 0.157, 0.095, 9)
  body.ball(face, 0, 1.69, 0.013, 0.146, 0.201, 0.158)
  body.ball(face, 0, 1.67, 0.163, 0.039, 0.041, 0.047)
  body.ball(hair[index % hair.length], 0, 1.787, -0.025, 0.159, 0.131, 0.167)
  body.ball(hair[index % hair.length], 0, 1.726, -0.097, 0.144, 0.128, 0.092)
  if (player || index === 0 || index === 4) {
    const cap = player ? (index === 5 ? '#8f5034' : index === 2 ? '#f9f5d6' : '#f8db91') : jacket
    body.cyl(cap, 0, 1.834, 0.011, 0.177, 0.084, 0.155)
    body.ball(cap, 0, 1.865, 0.003, 0.154, 0.058, 0.154)
    body.ball(cap, 0, 1.803, 0.14, 0.162, 0.021, 0.169)
    body.box('#56382c', 0, 1.711, 0.129, 0.255, 0.062, 0.062)
  } else if (index % 2) {
    body.ball(hair[index % hair.length], 0, 1.681, -0.15, 0.1, 0.175, 0.083)
  }
  if (player) {
    body.box('#dfc189', 0, 1.201, -0.214, 0.32, 0.37, 0.143)
    body.box('#805538', 0, 1.28, -0.298, 0.35, 0.166, 0.058)
    body.box('#ad612a', 0, 1.113, -0.295, 0.27, 0.136, 0.056)
    body.box('#f8c866', 0, 1.208, -0.339, 0.055, 0.092, 0.028)
    for (const d of [-1, 1]) body.box('#805742', d * 0.133, 1.353, 0.079, 0.047, 0.341, 0.221, 0, 0.53)
    body.box('#d0a563', 0, 1.153, 0.19, 0.032, 0.345, 0.032)
    if (index === 0) {
      for (const d of [-1, 1]) body.box('#f7db9e', 0, 1.22 + d * 0.09, -0.333, 0.3, 0.043, 0.024)
      body.box('#96512a', -0.21, 0.954, 0.04, 0.158, 0.192, 0.194)
    } else if (index === 1) {
      body.box('#363535', 0, 1.207, 0.239, 0.27, 0.182, 0.117)
      body.cyl('#252829', 0, 1.21, 0.341, 0.079, 0.093, 0.081, 12, 0, PI / 2)
      body.cyl('#587684', 0, 1.21, 0.39, 0.056, 0.013, 0.056, 12, 0, PI / 2)
    } else if (index === 2) {
      body.box('#f0e0c7', 0, 1.26, -0.317, 0.29, 0.24, 0.078)
      body.box('#238882', 0, 1.26, -0.362, 0.06, 0.166, 0.02)
      body.box('#238882', 0, 1.26, -0.362, 0.17, 0.057, 0.02)
    } else if (index === 3) {
      body.box('#b6915e', -0.27, 1.03, 0.095, 0.072, 0.39, 0.278, 0, -0.28)
      body.box('#eef2df', -0.311, 1.03, 0.095, 0.019, 0.29, 0.218, 0, -0.28)
    } else if (index === 4) {
      for (const d of [-1, 1]) body.ball('#49392c', d * 0.166, 1.698, 0.008, 0.043, 0.088, 0.083)
    } else if (index === 5) {
      body.box('#ac3a1d', 0, 1.488, 0.008, 0.43, 0.085, 0.33)
      body.box('#c1512e', 0.094, 1.351, -0.301, 0.078, 0.32, 0.046, 0.06, 0, -0.141)
    }
  } else {
    body.bar('#e8d7b4', [-0.081, 1.46, 0.142], [0.03, 1.29, 0.2], 0.017)
    body.bar('#e8d7b4', [0.081, 1.46, 0.142], [0.03, 1.29, 0.2], 0.017)
  }
  core.add(body.done({ material }))
  const limbs = [-1, 1].map((d) => {
    const upper = new Kit(),
      fore = new Kit(),
      thigh = new Kit(),
      shin = new Kit()
    upper.bar(jacket, [0, 0, 0], [d * 0.043, -0.291, -0.033], 0.104, 0.079, 8)
    upper.ball(jacket, 0, 0, 0, 0.1, 0.115, 0.101)
    fore.bar(face, [0, 0.014, 0], [d * 0.009, -0.264, 0.043], 0.066, 0.044, 8)
    fore.ball(face, d * 0.009, -0.311, 0.063, 0.052, 0.084, 0.061)
    thigh.bar(pants, [0, 0, 0], [0, -0.41, 0.021], 0.119, 0.092, 8)
    thigh.ball(pants, 0, -0.416, 0.021, 0.094, 0.101, 0.086)
    shin.bar(pants, [0, 0, 0], [0, -0.38, -0.02], 0.09, 0.072, 8)
    shin.box('#3e3026', 0, -0.418, 0.046, 0.169, 0.124, 0.287)
    shin.box('#b7a68d', 0, -0.476, 0.042, 0.174, 0.035, 0.302)
    const arm = upper.done({ material }),
      elbow = fore.done({ material }),
      leg = thigh.done({ material }),
      knee = shin.done({ material })
    arm.position.set(d * 0.226, 1.391, 0)
    elbow.position.set(d * 0.043, -0.291, -0.033)
    arm.add(elbow)
    leg.position.set(d * 0.106, 0.915, 0)
    knee.position.set(0, -0.41, 0.021)
    leg.add(knee)
    core.add(arm, leg)
    return { arm, elbow, leg, knee, d }
  })
  ovalShadow(g, 0, 0.035, 0.02, 1.15, 0.85, 0.67)
  function pose(phase: number, speed: number, seconds: number) {
    const swing = Math.sin(phase)
    const running = Math.max(0, speed - 0.55) * 2.2
    for (const { arm, elbow, leg, knee, d } of limbs) {
      const step = d > 0 ? phase : phase + PI
      leg.rotation.x = -(0.09 + swing * d * 0.68) * speed
      knee.rotation.x = 0.039 + (0.38 + 0.18 * running) * Math.max(0, 1 + Math.cos(step)) * speed
      arm.rotation.x = swing * d * 0.67 * speed + 0.072 + Math.sin(seconds * 2 + d) * 0.04
      arm.rotation.z = d * (0.079 + 0.054 * speed)
      elbow.rotation.x = -0.23 - speed * (0.36 + 0.94 * running)
    }
    core.rotation.x = 0.033 + speed * 0.15
    core.rotation.z = Math.cos(phase) * speed * 0.044
    core.position.y = Math.abs(Math.sin(phase)) * 0.077 * speed + 0.009 * Math.sin(seconds * 2.3)
  }
  return { g, pose }
}

export function inhabitants(scene: T.Scene) {
  const r = seed(447)
  const crowd = Array.from({ length: 12 }, (_, i) => {
    const p = person((i + 3) % 6)
    p.g.scale.setScalar(0.86 + r() * 0.113)
    scene.add(p.g)
    const horizontal = i < 7,
      side = i % 2 ? -1 : 1
    return { ...p, horizontal, side, rate: 0.68 + r() * 0.52, offset: r() * 100, length: horizontal ? 24 : 19 }
  })
  const owners = places.map((site, i) => {
    const p = person(i + 1)
    scene.add(p.g)
    p.g.position.set(site.x + 0.71, 0, site.z + 0.36)
    p.g.rotation.y = -1.71
    return { ...p, site }
  })
  function tick(time: number) {
    for (const p of crowd) {
      const range = p.length * 2,
        t = (time * p.rate + p.offset) % (range * 2),
        u = range * 0.5 - Math.abs(t - range)
      p.g.position.set(p.horizontal ? u : p.side * 4.06, 0, p.horizontal ? p.side * 4.31 : u)
      p.g.rotation.y = (t < range ? 0 : PI) + (p.horizontal ? PI / 2 : 0)
      p.pose(time * p.rate * 5.25, 0.45, time + p.offset)
    }
    for (const [i, p] of owners.entries()) {
      p.g.rotation.y = -1.93 + Math.sin(time * 0.67 + i) * 0.26
      p.pose(0, 0, time + i * 3)
    }
  }
  return { tick, owners }
}

export function atmosphere(scene: T.Scene) {
  const birds = new T.Group()
  const wings: T.Group[] = []
  const r = seed(453)
  for (let i = 0; i < 6; i++) {
    const bird = new T.Group()
    bird.position.set((r() - 0.5) * 6, r() * 2, (r() - 0.5) * 4)
    for (const d of [-1, 1]) {
      const wing = new Kit()
      wing.rock('#52494a', d * 0.221, 0, 0, 0.256, 0.032, 0.094, 0, true)
      const w = wing.done({ shadow: false })
      bird.add(w)
      wings.push(w)
    }
    birds.add(bird)
  }
  scene.add(birds)
  const particles = new T.BufferGeometry()
  const p = new Float32Array(280 * 3)
  for (let i = 0; i < p.length; i += 3) {
    p[i] = r() * 56 - 28
    p[i + 1] = r() * 6
    p[i + 2] = r() * 42 - 21
  }
  particles.setAttribute('position', new T.BufferAttribute(p, 3))
  const dust = new T.Points(
    particles,
    new T.PointsMaterial({
      color: 0xffe9ba,
      size: 1.6,
      sizeAttenuation: false,
      depthWrite: false,
      transparent: true,
      opacity: 0.62,
    }),
  )
  scene.add(dust)
  return (t: number) => {
    dust.position.x = Math.sin(t * 0.27) * 2.24
    dust.position.y = Math.cos(t * 0.54) * 0.46
    birds.position.set(16 * Math.cos(t * 0.185), 7 + Math.sin(t * 0.4), 12 * Math.sin(t * 0.185))
    birds.rotation.y = -t * 0.185
    wings.forEach(
      (wing, i) => (wing.rotation.z = Math.sin(t * 5.8 + Math.floor(i / 2) * 0.78) * (i % 2 ? 1 : -1) * 0.53),
    )
  }
}

export function marker(parent: T.Object3D, color: number, radius: number) {
  const ring = new T.Mesh(
    new T.RingGeometry(radius - 0.065, radius, 48),
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.91, side: T.DoubleSide, depthWrite: false }),
  )
  ring.rotation.x = -PI / 2
  ring.position.y = 0.094
  parent.add(ring)
  return ring
}
export function billboardLight(color: number, radius: number) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 64
  const c = cv.getContext('2d')!
  const gradient = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.31, 'rgba(255,255,255,.32)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = gradient
  c.beginPath()
  c.arc(32, 32, 32, 0, TAU)
  c.fill()
  const map = new T.CanvasTexture(cv)
  const light = new T.Sprite(
    new T.SpriteMaterial({ map, color, blending: T.AdditiveBlending, opacity: 0.74, depthWrite: false }),
  )
  light.scale.set(radius, radius, 1)
  return light
}

import * as T from 'three'
import type { StageCue, State } from '../story.ts'
import { places } from '../setting.ts'
import type { Site } from '../setting.ts'
import { Kit, PI, seed, TAU, canvasTexture, disposeTree } from './kit.ts'
import type { XYZ } from './kit.ts'
import { billboardLight, person } from './people.ts'

const anchors: Record<Site, XYZ> = {
  motel: [-12.2, -9.38, -0.25],
  yard: [12.9, -7.47, -0.38],
  station: [11.4, 7.4, 2.86],
  diner: [-10.07, 8.71, 2.92],
  wash: [17.4, 6.55, 2.71],
  radio: [-17.68, 7.83, -2.87],
}
const colors = { cool: '#62bfee', warm: '#ffc35a', red: '#f45936', jade: '#5ed7bc' }
const surfaces = { cool: '#1e3950', warm: '#743c21', red: '#88271e', jade: '#1f5346' }
const metal = '#4e4840'
function imageFor(cue: StageCue, caption = true) {
  const r = seed(3906)
  return canvasTexture(640, 390, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, w * 0.27, h)
    grad.addColorStop(0, '#111427')
    grad.addColorStop(0.62, surfaces[cue.tone])
    grad.addColorStop(1, '#10172a')
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
    if (cue.pattern === 'map') {
      c.lineWidth = 1
      c.strokeStyle = '#ddd2a751'
      for (let i = 0; i < 21; i++) {
        c.beginPath()
        c.moveTo(i * 32, 0)
        c.lineTo(i * 32, h)
        c.moveTo(0, i * 32)
        c.lineTo(w, i * 32)
        c.stroke()
      }
      for (let i = 0; i < 25; i++) {
        c.beginPath()
        c.strokeStyle = '#dfb1756e'
        c.ellipse(390, 184, 32 + i * 16, 22 + i * 9, 0.28 + i * 0.01, 0, TAU)
        c.stroke()
      }
      c.strokeStyle = '#ffe397'
      c.lineWidth = 7
      c.beginPath()
      c.moveTo(0, 288)
      c.bezierCurveTo(172, -33, 289, 410, 640, 58)
      c.stroke()
      c.fillStyle = '#e86336'
      c.beginPath()
      c.arc(360, 207, 24, 0, TAU)
      c.fill()
    } else if (cue.pattern === 'film') {
      const gray = c.createRadialGradient(300, 167, 16, 321, 196, 242)
      gray.addColorStop(0, '#e3d1ac')
      gray.addColorStop(1, '#6e685a')
      c.fillStyle = gray
      c.fillRect(28, 10, 584, 370)
      for (let x = 0; x < w; x += 33) {
        c.fillStyle = '#fff8d2'
        c.fillRect(x, 4, 22, 12)
        c.fillRect(x, 374, 22, 12)
      }
      c.save()
      c.beginPath()
      c.rect(27, 18, 586, 354)
      c.clip()
      c.fillStyle = '#f9efd1'
      c.beginPath()
      c.arc(435, 114, 77, 0, TAU)
      c.fill()
      for (let j = 0; j < 3; j++) {
        c.fillStyle = ['#b2a792', '#887b69', '#695f51'][j]
        c.beginPath()
        c.moveTo(0, h)
        for (let n = 0; n <= 18; n++) {
          const xx = n * 37
          c.lineTo(xx, 137 + j * 46 + Math.sin(xx * 0.014 + j * 1.5) * 32 + r() * 23)
        }
        c.lineTo(w, h)
        c.fill()
      }
      c.fillStyle = '#3b342c'
      for (const x of [79, 562]) {
        c.fillRect(x, 101, 5, 170)
        c.fillRect(x - 30, 111, 65, 4)
      }
      c.strokeStyle = '#453c32'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(56, 113)
      c.quadraticCurveTo(360, 196, 582, 113)
      c.stroke()
      for (const [x, scale] of [
        [154, 0.77],
        [330, 1.26],
        [444, 1.12],
      ]) {
        c.save()
        c.translate(x, 306)
        c.scale(scale, scale)
        c.fillStyle = '#29271f'
        c.beginPath()
        c.ellipse(0, -158, 20, 26, 0, 0, TAU)
        c.fill()
        c.beginPath()
        c.moveTo(-5, -141)
        c.lineTo(9, -141)
        c.lineTo(35, -123)
        c.lineTo(53, -19)
        c.lineTo(37, -14)
        c.lineTo(22, -81)
        c.lineTo(33, 12)
        c.lineTo(-34, 12)
        c.lineTo(-25, -81)
        c.lineTo(-37, -14)
        c.lineTo(-52, -19)
        c.lineTo(-38, -123)
        c.closePath()
        c.fill()
        c.restore()
      }
      for (let i = 0; i < 3500; i++) {
        c.fillStyle = i % 2 === 0 ? '#fffbdb35' : '#302c212e'
        c.fillRect(r() * w, r() * h, 1 + r() * 1.5, r() * 3)
      }
      for (let j = 0; j < 4; j++) {
        c.fillStyle = '#ede2c970'
        c.fillRect(30 + r() * (w - 60), 0, 0.55 + r(), h)
      }
      c.restore()
    } else {
      for (let i = 0; i < 2900; i++) {
        const u = r() * w,
          v = h * 0.79 - u * 0.39 + (r() + r() + r() - 1.5) * 104
        c.beginPath()
        c.fillStyle = i % 5 ? '#babdeb52' : '#7ea8eb94'
        c.arc(u, v, 0.15 + r() ** 3 * 2.55, 0, TAU)
        c.fill()
      }
      c.strokeStyle = '#ffecb294'
      c.lineWidth = 1.9
      c.beginPath()
      for (let i = 0; i < 8; i++) {
        const x = 80 + i * 68,
          y = 79 + r() * 156
        if (i === 0) c.moveTo(x, y)
        else c.lineTo(x, y)
      }
      c.stroke()
      for (let i = 0; i < 331; i++) {
        c.fillStyle = i % 7 ? '#fffbdb' : '#b8e4ff'
        c.beginPath()
        c.arc(w * r(), h * r(), r() ** 4 * 3.6 + 0.65, 0, TAU)
        c.fill()
      }
    }
    if (caption && cue.caption) {
      c.fillStyle = '#171b22b8'
      c.fillRect(0, 297, w, 90)
      c.textAlign = 'center'
      c.fillStyle = '#fff6d4'
      c.font = '700 46px "Songti SC", serif'
      c.fillText(cue.caption, w / 2, 359, w - 50)
    }
  })
}
function display(cue: StageCue, gather: boolean) {
  const g = new T.Group(),
    k = new Kit(),
    glows: T.Sprite[] = [],
    extras: ReturnType<typeof person>[] = []
  const [x, z, yaw] = anchors[cue.site]
  g.position.set(x, 0.025, z)
  g.rotation.y = yaw
  const ink = colors[cue.tone],
    color = new T.Color(ink).getHex()
  function glow(x: number, y: number, z: number, size = 0.54) {
    const o = billboardLight(color, size)
    glows.push(o)
    o.position.set(x, y, z)
    g.add(o)
  }
  function pole(x: number, h: number, z = 0) {
    k.cyl(metal, x, h / 2, z, 0.043, h)
    for (let i = 0; i < 3; i++)
      k.bar(
        metal,
        [x, 0.58, z],
        [x + 0.38 * Math.cos((i * TAU) / 3), 0.019, z + 0.39 * Math.sin((i * TAU) / 3)],
        0.033,
      )
  }
  function sideSign(x: number, z: number, width: number, h: number, value: string) {
    const w = width
    k.box(surfaces[cue.tone], x, h, z, w, 0.86, 0.16)
    k.box(ink, x, h + 0.36, z, w + 0.032, 0.065, 0.2)
    for (const d of [-1, 1]) {
      k.label(
        x,
        h,
        z + 0.087 * d,
        w - 0.13,
        0.67,
        d === 1 ? 0 : PI,
        value,
        '#fff5c4',
        surfaces[cue.tone],
        true,
        '"PingFang SC", sans-serif',
      )
    }
  }
  function crowd(n: number) {
    for (let i = 0; i < n; i++) {
      const p = person(i + 2)
      const distance = 1.37 + 0.43 * (i % 2)
      const a = -0.94 + (i * 2.17) / Math.max(n - 1, 1)
      p.g.position.set(Math.sin(a) * distance, 0, Math.cos(a) * distance)
      p.g.rotation.y = PI + a
      p.g.scale.setScalar(0.84 + 0.035 * (i % 4))
      g.add(p.g)
      extras.push(p)
    }
  }
  if (cue.kind === 'screen') {
    for (const x of [-1.84, 1.84]) pole(x, 3.72)
    const tex = imageFor(cue)
    const mesh = new T.Mesh(
      new T.PlaneGeometry(3.56, 2.27),
      new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }),
    )
    mesh.position.set(0, 2.35, 0.077)
    g.add(mesh)
    k.box('#2d3034', 0, 2.35, 0, 3.73, 2.41, 0.107)
    for (const d of [-1, 1]) k.box('#f4e3bb', 0, 2.35 + d * 1.18, 0, 3.84, 0.086, 0.21)
    pole(-0.54, 1.19, 2.27)
    k.box('#393435', -0.54, 1.287, 2.27, 0.81, 0.31, 0.58)
    k.cyl('#eee1af', -0.54, 1.31, 1.93, 0.135, 0.148, 0.135, 12, 0, PI * 0.5)
    glow(-0.54, 1.31, 1.78, 0.96)
    const beam = new T.Mesh(
      new T.ConeGeometry(1.38, 2.1, 28, 1, true),
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        blending: T.AdditiveBlending,
        opacity: 0.108,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
    beam.position.set(-0.26, 1.81, 1.04)
    beam.rotation.set(1.92, -0.28, 0, 'YXZ')
    g.add(beam)
    if (cue.site === 'motel') {
      const pool = new T.Mesh(
        new T.PlaneGeometry(6.38, 4.56),
        new T.MeshBasicMaterial({
          map: imageFor(cue, false),
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
        }),
      )
      pool.position.copy(g.worldToLocal(new T.Vector3(-17.6, 0.27, -9.8)))
      pool.rotation.set(-PI / 2, -yaw, 0, 'YXZ')
      g.add(pool)
    }
  } else if (cue.kind === 'gathering' || cue.kind === 'lights') {
    for (const d of [-1, 1]) pole(2.39 * d, 3.86)
    k.curve(
      '#523c33',
      [
        [-2.39, 3.81, 0],
        [0, 3.32, 0],
        [2.39, 3.81, 0],
      ],
      0.025,
    )
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * 0.38,
        y = 3.19 + 0.079 * x * x
      k.cyl('#634c30', x, y + 0.09, 0, 0.037, 0.17)
      k.ball(i % 2 === 0 ? '#fff2aa' : ink, x, y, 0, 0.097, 0.137, 0.096)
      glow(x, y, 0, 0.91)
    }
    if (cue.kind === 'lights' && gather) {
      crowd(4)
      k.cyl('#8e5230', 0, 0.39, 0.24, 0.16, 0.74)
      k.cyl('#d9b784', 0, 0.76, 0.24, 1.01, 0.094, 1.01, 20)
      for (let j = 0; j < 5; j++) {
        const a = (j * TAU) / 5
        k.cyl('#f7ebd9', 0.7 * Math.cos(a), 0.85, 0.24 + 0.7 * Math.sin(a), 0.154, 0.059, 0.19)
        k.cyl('#b86f36', 0.7 * Math.cos(a), 0.887, 0.24 + 0.7 * Math.sin(a), 0.122, 0.024)
      }
    }
    if (cue.kind === 'gathering') {
      crowd(4)
      sideSign(0, 0, 3.61, 2.68, cue.caption || '临时集会')
    }
  } else if (cue.kind === 'press') {
    for (const x of [-1.47, 1.43]) {
      pole(x, 1.55, 1.21)
      k.box('#343739', x, 1.73, 1.21, 0.47, 0.43, 0.79)
      k.cyl('#312f2c', x, 1.73, 0.749, 0.173, 0.31, 0.176, 12, 0, PI / 2)
      k.box('#b73a26', x, 1.99, 1.25, 0.18, 0.126, 0.18)
    }
    k.box('#524b43', 0, 0.712, 0.02, 1.25, 1.44, 0.72)
    sideSign(0, 0.35, 1.6, 1.07, cue.caption || '现场连线')
    for (let j = 0; j < 3; j++) k.bar('#514e48', [-0.4 + j * 0.39, 1.42, 0], [-0.44 + j * 0.4, 1.75, 0.12], 0.046)
    crowd(1)
  } else if (cue.kind === 'barrier') {
    for (let i = -2; i <= 2; i++) {
      k.cyl('#cf561d', i, 0.45, 0, 0.206, 0.88, 0.033, 7)
      k.cyl('#fbe7c2', i, 0.58, 0, 0.115, 0.12, 0.079)
      k.box('#46342c', i, 0.035, 0, 0.56, 0.07, 0.56)
    }
    for (const d of [-1, 1]) pole(d * 1.72, 1.46)
    k.box('#f0ae3b', 0, 1.31, 0, 3.71, 0.241, 0.054)
    for (let i = 0; i < 12; i++) k.box('#584634', -1.69 + i * 0.305, 1.31, 0.039, 0.105, 0.265, 0.03, 0, 0, -0.42)
    if (cue.caption) sideSign(0, 0.065, 2.47, 0.96, cue.caption)
  } else if (cue.kind === 'aid') {
    k.box('#fff0d3', 0, 2.54, 0, 3.61, 0.15, 2.46)
    for (const d of [-1, 1]) for (const a of [-1, 1]) k.cyl('#ac9071', d * 1.72, 1.25, a * 1.14, 0.048, 2.5)
    for (const d of [0, PI / 2]) k.box('#338578', 0, 2.64, 0, 1.29, 0.08, 0.4, d)
    k.box('#e3bf85', 0, 0.54, 0, 2.7, 1.06, 0.97)
    sideSign(0, 0.58, 2.6, 0.75, cue.caption || '临时救护点')
    glow(-1.56, 2.61, 0.98)
  } else if (cue.kind === 'sign') {
    for (const d of [-1, 1]) pole(d * 1.28, 2.03)
    sideSign(0, 0, 3.32, 2.24, cue.caption || '临时通知')
    for (const d of [-1, 1]) glow(d * 1.31, 2.76, 0, 0.82)
  }
  g.add(k.done())
  function tick(t: number) {
    glows.forEach((l, i) => (l.material.opacity = 0.7 + 0.19 * Math.sin(t * 2.91 + i * 0.449)))
    extras.forEach((p, i) => p.pose(0, 0, t + i))
  }
  return { g, tick }
}
export function stages(scene: T.Scene) {
  const memory = new Map<Site, { key: string; stage: ReturnType<typeof display> }>()
  function sync(s: State | null) {
    for (const site of places) {
      const prior = memory.get(site.id)
      const spec = s?.sets?.[site.id]
      const gather = !!s && s.site === site.id && /聚在|人群|坐下|队人|围着|聚会|晚餐|热饭/.test(s.scene.story)
      const key = spec ? JSON.stringify([spec, gather]) : undefined
      if (prior?.key === key) continue
      if (prior) {
        scene.remove(prior.stage.g)
        disposeTree(prior.stage.g)
        memory.delete(site.id)
      }
      if (spec && key) {
        const stage = display(spec, gather)
        memory.set(site.id, { key, stage })
        scene.add(stage.g)
      }
    }
  }
  return { sync, tick: (t: number) => memory.forEach(({ stage }) => stage.tick(t)) }
}

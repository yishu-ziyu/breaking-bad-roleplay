import * as T from 'three'
import { canvasTexture, Kit, PI, seed, select, TAU } from './kit.ts'
import { buildings, parked } from './path.ts'

function surface() {
  return canvasTexture(2560, 1920, (c, w, h) => {
    const r = seed(87453),
      scale = w / 64
    c.save()
    c.translate(w / 2, h / 2)
    c.scale(scale, scale)
    function rect(x: number, z: number, b: number, d: number, ink: string) {
      c.fillStyle = ink
      c.fillRect(x - b / 2, z - d / 2, b, d)
    }
    function spot(x: number, z: number, b: number, d: number, color: string) {
      c.save()
      c.translate(x, z)
      c.scale(b, d)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, color)
      g.addColorStop(1, 'rgba(124,82,64,0)')
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    const road = '#756f6b',
      curb = '#d6b794'
    rect(0, 0, 66, 50, '#d8aa72')
    for (let i = 0; i < 1300; i++)
      spot(
        r() * 64 - 32,
        r() * 48 - 24,
        0.6 + r() * 4,
        0.35 + r() * 3,
        select(['#f5d9a036', '#ad744022', '#e6ca9925', '#c27c4f49'], r()),
      )
    for (const [x, z, b, d] of [
      [-15, -12, 21.7, 16.8],
      [14, -12, 20.9, 15],
      [-15, 12, 22, 15.4],
      [15, 12.5, 22, 17],
    ]) {
      rect(x, z, b + 0.35, d + 0.35, '#ae8c67')
      rect(x, z, b, d, select(['#b39c80', '#bca184', '#b29c86', '#ab957a'], r()))
      for (let i = 0; i < 165; i++)
        spot(
          x + (r() - 0.5) * b,
          z + (r() - 0.5) * d,
          0.42 + r() * 1.35,
          0.4 + r() * 0.9,
          select(['#fbd59927', '#7f674726', '#93634f35', '#5e433325'], r()),
        )
    }
    rect(-15.9, -11.6, 13, 11.6, '#d8b68b')
    rect(16.6, -13.46, 22.3, 16.3, '#c69261')
    for (let i = 0; i < 350; i++)
      spot(
        16 + (r() - 0.5) * 20,
        -13 + (r() - 0.5) * 16,
        0.4 + r() * 1.2,
        0.2 + r() * 1.1,
        select(['#e8c88369', '#9c68344f', '#53362d39'], r()),
      )
    for (const [x, z] of [
      [-6, -9],
      [-5.4, 8],
      [19, 8],
      [-25, 9],
      [22, -11],
      [7, 10],
      [-11, 7],
      [-7, -12],
    ]) {
      c.save()
      c.translate(x, z)
      for (let i = 0; i < 7; i++) {
        c.beginPath()
        c.strokeStyle = 'rgba(78,60,54,' + (0.08 + r() * 0.08) + ')'
        c.lineWidth = 0.09 + r() * 0.15
        c.arc(0, 0, 3 + i * 0.065, -2, 1.3)
        c.stroke()
      }
      c.restore()
    }
    for (let i = 0; i < 5; i++) {
      rect(-24.3 + i * 2.7, 7.27, 0.066, 3.7, '#eed7a5')
      rect(-22.65 + i * 2.7, -9.4, 0.064, 3.4, '#e9cfab')
    }
    rect(0, 0, 65, 9.47, curb)
    rect(0, 0, 8.8, 49, curb)
    for (let i = -32; i < 33; i++) {
      rect(i * 1.45, 0, 0.024, 9.48, '#a5876a')
      rect(0, i * 1.45, 8.8, 0.023, '#aa8a72')
    }
    rect(0, 0, 65, 7.64, '#504b49')
    rect(0, 0, 7.14, 50, '#504b49')
    rect(0, 0, 65, 7.3, road)
    rect(0, 0, 6.8, 50, road)
    for (let i = 0; i < 1000; i++) {
      const x = (r() - 0.5) * 66,
        z = r() * 7.2 - 3.6
      spot(x, z, r() * 3, 0.16 + r() * 0.6, select(['#29263529', '#d1b09b16', '#e5bf9131', '#45434620'], r()))
      spot(z * 0.9, x, 0.2 + r() * 0.5, 0.38 + r() * 2, select(['#4b3e4226', '#dcc6ac17', '#87706632'], r()))
    }
    for (const d of [-1, 1]) {
      rect(18 * d, 3.29, 25.4, 0.064, '#dfd5bba6')
      rect(18 * d, -3.29, 25.4, 0.064, '#dfd5bba6')
      rect(3.1, 15 * d, 0.06, 18.5, '#dfd5bba6')
      rect(-3.1, 15 * d, 0.06, 18.5, '#dfd5bba6')
      for (const sign of [-1, 1]) {
        rect(18 * d, 0.11 * sign, 25.5, 0.091, '#f1bb49')
        for (let i = 6; i < 23; i += 2.5) rect(0.11 * sign, i * d, 0.08, 1.5, '#f0bc53')
        rect(4.4 * d, 4.4 * sign, 0.65, 0.65, '#c9976c')
      }
      for (let j = -5; j <= 5; j++) {
        rect(d * 4.45, 0.6 * j, 1.13, 0.27, '#eee5cdda')
        rect(0.56 * j, d * 4.65, 0.255, 1.2, '#e6dbbfc9')
      }
      rect(5.57 * d, -1.7 * d, 0.15, 3.14, '#eae0c9bd')
      rect(1.63 * d, 5.82 * d, 2.91, 0.15, '#eae0c9bd')
      for (let i = -2; i <= 2; i++) rect(0, 2.5 * d + i * 0.045, 64, 0.023, '#41383833')
    }
    for (let i = 0; i < 180; i++) {
      let x = r() * 58 - 29,
        z = r() * 38 - 19
      if (r() > 0.5) z = r() * 7 - 3.5
      c.strokeStyle = 'rgba(55,42,40,' + (0.08 + r() * 0.29) + ')'
      c.lineWidth = 0.012 + r() * 0.034
      c.beginPath()
      c.moveTo(x, z)
      const dx = r() * 0.27 - 0.14
      for (let j = 0; j < 7; j++) {
        x += dx + r() * 0.28 - 0.14
        z += r() * 0.26 - 0.08
        c.lineTo(x, z)
      }
      c.stroke()
    }
    // Contact darkening grounds each structure even in flat dusk light.
    for (const [x, z, b, d] of buildings) {
      c.save()
      c.shadowBlur = scale * 0.48
      c.shadowColor = '#392623c9'
      rect(x, z, b, d, '#77553b')
      c.restore()
    }
    for (const p of parked) {
      c.save()
      c.translate(p.x, p.z)
      c.rotate(-p.angle)
      spot(0, 0, 1.55, p.kind === 'van' ? 4.4 : 3, '#2d1f22f2')
      c.restore()
    }
    for (let i = 0; i < 19000; i++) {
      const x = r() * 62 - 31,
        z = r() * 46 - 23
      const ink = r() < 0.5 ? '#48352936' : '#f9dba244'
      rect(x, z, 0.015 + r() * 0.077, 0.015 + r() * 0.045, ink)
    }
    c.restore()
    const pixels = c.getImageData(0, 0, w, h),
      a = pixels.data
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4,
          dx = Math.abs(x - w / 2) / scale,
          dz = Math.abs(y - h / 2) / scale
        const edge = Math.max(dx - 29.5, dz - 22.3, (dx + dz - 47.2) * 0.72)
        const salt = (r() - 0.47) * 21
        for (let j = 0; j < 3; j++) a[idx + j] += salt
        if (edge > -0.9) {
          const step = 13
          const band = Math.sin(Math.floor(x / step) * 152.43 + Math.floor(y / step) * 342.53) * 450.354
          if (edge > -0.8 + (band - Math.floor(band)) * 1.38 + Math.sin((x + y) * 0.009) * 0.14) a[idx + 3] = 0
        }
      }
    c.putImageData(pixels, 0, 0)
  })
}

export function land(scene: T.Scene) {
  const r = seed(23437)
  const floor = new T.Mesh(
    new T.PlaneGeometry(64, 48),
    new T.MeshStandardMaterial({ map: surface(), roughness: 1, alphaTest: 0.55 }),
  )
  floor.rotation.x = -PI / 2
  floor.receiveShadow = true
  floor.castShadow = true
  scene.add(floor)
  const ground = new T.Mesh(
    new T.PlaneGeometry(460, 460),
    new T.ShadowMaterial({ opacity: 0.21, transparent: true, color: 0x583b31 }),
  )
  ground.rotation.x = -PI / 2
  ground.position.y = -0.18
  ground.receiveShadow = true
  scene.add(ground)
  const k = new Kit()
  for (const d of [-1, 1])
    for (const side of [-1, 1]) {
      for (let i = 0; i < 22; i++) {
        k.box(i < 3 ? '#b15d45' : '#dbc4a4', d * (4.38 + i * 1.14), 0.065, side * 3.8, 1.132, 0.13, 0.17)
        if (i < 15)
          k.box(i < 3 ? '#b15d45' : '#dbc4a4', 3.55 * side, 0.065, d * (4.5 + i * 1.17), 0.17, 0.13, 1.15)
      }
      for (let i = 0; i < 6; i++) k.box('#423d3a', d * (6.6 + i * 0.105), 0.011, side * 3.58, 0.053, 0.022, 0.22)
      k.cyl('#756359', d * 8.1, 0.014, 1.68 * side, 0.32, 0.022, 0.32, 16)
      k.cyl('#56504b', d * 8.1, 0.027, 1.68 * side, 0.29, 0.008, 0.29, 16)
      for (let i = 0; i < 4; i++)
        k.box('#82776a', d * 8.1 + 0.11 * i - 0.16, 0.034, 1.68 * side, 0.032, 0.005, 0.39)
    }
  const stones = [
    '#9c5f40',
    '#c77b47',
    '#cd9461',
    '#af7951',
    '#9d7148',
    '#d7a476',
    '#eac799',
    '#bb9166',
    '#cfa677',
  ]
  for (let j = 0; j < 1100; j++) {
    const sign = r() < 0.5 ? 1 : -1,
      flip = j % 2 === 0
    const x = flip ? (r() - 0.5) * 60 : (28 + (r() - 0.25) * 3.5) * sign
    const z = flip ? (20.5 + r() * 3.4) * sign : (r() - 0.5) * 46
    if (Math.abs(x) + Math.abs(z) > 49.2 || Math.min(Math.abs(x), Math.abs(z)) < 4) continue
    const f = 0.023 + r() ** 3 * 0.19
    k.rock(select(stones, r()), x, f * 0.1 - 0.02, z, f * 1.45, f * 0.83, f, r() * PI, true)
  }
  for (let i = 0; i < 180; i++) {
    const x = (r() - 0.5) * 52,
      z = (r() - 0.5) * 42
    if (Math.abs(z) < 5 || Math.abs(x) < 5) continue
    const f = 0.02 + r() * 0.055
    k.rock(select(stones, r()), x, 0.008, z, f * 1.3, f * 0.5, f, r() * TAU, true)
  }
  scene.add(k.done())
  return ground
}

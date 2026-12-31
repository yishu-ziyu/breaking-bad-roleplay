import * as T from 'three'
import { Kit, PI, seed, select, canvasTexture } from './kit.ts'
import { cactus, shrub, vent, condenser, windowPane, roof } from './props.ts'
import { vehicle } from './vehicles.ts'

// The surroundings emerge as the camera leaves the tabletop. The centre remains
// the same physical mesh in both views, with the original point of interest intact.
export function outskirts(scene: T.Scene) {
  const group = new T.Group()
  const texture = canvasTexture(2304, 2304, (ctx, width) => {
    const r = seed(4676)
    ctx.save()
    ctx.translate(width / 2, width / 2)
    ctx.scale(15, 15)
    function rect(col: string, x: number, y: number, w: number, h: number) {
      ctx.fillStyle = col
      ctx.fillRect(x - w / 2, y - h / 2, w, h)
    }
    rect('#c79563', 0, 0, 155, 155)
    for (let j = 0; j < 5100; j++) {
      const x = r() * 139 - 69.5,
        y = r() * 139 - 69.5
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, 1 + r() * 6)
      gradient.addColorStop(0, select(['#672f1829', '#f1ca8e49', '#8a44342c', '#88533e39', '#b9693147'], r()))
      gradient.addColorStop(1, 'transparent')
      ctx.fillStyle = gradient
      ctx.fillRect(x - 8, y - 8, 16, 16)
    }
    for (let n = -1; n <= 1; n++) {
      const horizontal = n * 26,
        vertical = n * 33
      rect('#a78b74', 0, horizontal, 156, 9.1)
      rect('#bfa384', vertical, 0, 8.7, 156)
      rect('#726d67', 0, horizontal, 156, 7.34)
      rect('#757069', vertical, 0, 6.76, 156)
      for (const s of [-1, 1]) {
        rect('#cbc2a8', s * 3.08 + vertical, 0, 0.08, 156)
        rect('#dad1b6', 0, horizontal + s * 3.34, 156, 0.08)
        rect('#cd9948', 0, horizontal + s * 0.1, 156, 0.103)
        for (let y = -77; y < 77; y += 2.5) rect('#cd9947', vertical + s * 0.1, y, 0.089, 1.5)
      }
    }
    for (const x of [-33, 0, 33])
      for (const z of [-26, 0, 26]) {
        if (!z && !x) continue
        rect('#726d67', x, z, 8.8, 8.8)
        for (let j = -4; j <= 4; j++) {
          rect('#dfd7c288', x + j * 0.68, z - 4, 0.31, 1.24)
          rect('#dfd7c288', x + j * 0.68, z + 4, 0.31, 1.24)
          rect('#dfd7c288', x - 4, z + j * 0.68, 1.24, 0.31)
          rect('#dfd7c288', x + 4, z + j * 0.68, 1.24, 0.31)
        }
      }
    for (let i = 0; i < 24000; i++) {
      const x = r() * 130 - 65,
        z = r() * 130 - 65
      rect(r() > 0.54 ? '#f7ddad47' : '#5f392936', x, z, r() * 0.21, r() * 0.17)
    }
    ctx.restore()
    const pixels = ctx.getImageData(0, 0, width, width),
      p = pixels.data
    for (let n = 0; n < p.length; n += 4) {
      const grit = (r() - 0.5) * 15
      p[n] += grit
      p[n + 1] += grit
      p[n + 2] += grit
    }
    ctx.putImageData(pixels, 0, 0)
  })
  const earth = new T.Mesh(
    new T.PlaneGeometry(153.6, 153.6),
    new T.MeshStandardMaterial({ map: texture, roughness: 1, transparent: true, depthWrite: true }),
  )
  earth.rotateX(-PI * 0.5)
  earth.position.y = -0.098
  earth.receiveShadow = true
  earth.renderOrder = -3
  group.add(earth)
  function block(k: Kit, x: number, z: number, w: number, d: number, h: number, ink: string) {
    k.box('#584538', x, 0.12, z, w + 0.35, 0.24, d + 0.25)
    k.box(ink, x, h * 0.5, z, w, h, d)
    k.box('#d5b097', x, 0.49, z, w + 0.1, 0.63, d + 0.11)
    roof(k, x, h, z, w + 0.34, d + 0.34, '#c39171', '#99836c')
    for (let m = 0; m < Math.floor((w - 1) / 2.3); m++) {
      const u = x - w / 2 + 1.53 + m * 2.3
      windowPane(k, u, 1.97, z - d / 2 - 0.03, 1.35, 1.45, PI, m % 3 === 0)
      windowPane(k, u, 1.97, z + d / 2 + 0.03, 1.35, 1.45, 0, m % 3 === 0)
      if (h > 5.65) windowPane(k, u, 4.91, z + d / 2 + 0.03, 1.35, 1.27)
    }
    const side = x > 0 ? -1 : 1
    for (let j = 0; j < 3; j++)
      windowPane(k, x + side * (w * 0.5 + 0.035), 1.88, z + (j - 1) * d * 0.27, 1.44, 1.35, (side * PI) / 2)
    condenser(k, x - 0.93, h + 0.11, z + 1, 0.86)
    vent(k, x + w * 0.32, h + 0.12, z - 0.81, 0.22)
  }
  const r = seed(9274)
  const colors = ['#d79562', '#bd805a', '#d3a476', '#c48867', '#ce673e', '#9d7060', '#cea572']
  const k = new Kit()
  for (const d of [-1, 1]) {
    for (const b of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const x = d * (11.75 + 11.03 * i),
          z = b * (36.44 + r() * 2.61)
        block(k, x, z, 8.32 + r() * 1.1, 6.28 + r() * 2.5, 3.79 + Math.floor(r() * 2) * 3, select(colors, r()))
        if (i === 0)
          k.label(
            x,
            3.12,
            z - b * 4.77,
            7.89,
            0.89,
            b < 0 ? 0 : PI,
            b > 0 ? 'T R A D I N G' : 'P A W N',
            '#fce8b5',
            d > 0 ? '#6c5747' : '#9d3e28',
          )
        const t = d * (42 + r() * 3)
        block(k, t, b * (10 + i * 9.1), 7.92 + r() * 1.36, 7.18, 3.69 + r() * 2.98, select(colors, r()))
        for (let f = 0; f < 5; f++)
          k.box('#c09568', d * (39 + f * 2.1), 0.024, b * (21.82 - 1.5 * r()), 1.87, 0.094, 0.26)
      }
      const xx = 25.4 * d,
        zz = 22.17 * b
      for (let m = 0; m < 5; m++) k.box('#a16c4b', xx + d * (m * 0.65), 0.49, zz, 0.586, 0.94 + r() * 0.58, 0.12)
      k.box('#714534', xx + 1.21 * d, 0.85, zz - 0.05, 3.42, 0.08, 0.16)
      k.cyl('#c08d56', d * 29, 1.11, b * 4.27, 0.075, 2.22)
      k.cyl('#af3920', d * 29, 2.36, b * 4.27, 0.493, 0.086, 0.493, 8, 0.52, PI * 0.5)
      for (let j = 0; j < 9; j++) {
        const x = (5 + r() * 24.8) * d,
          z = (30.3 + r() * 3.1) * b
        shrub(k, x, z, 0.28 + r() * 0.41)
      }
      for (let j = 0; j < 3; j++)
        cactus(k, d * (37.49 + r() * 1.36), b * (4.71 + j * 7.16), 1.38 + r() * 1.41, r() * 3.14)
    }
  }
  for (const side of [-1, 1]) {
    for (let t = 0; t < 95; t++) {
      const x = (48 + r() * 18) * side,
        z = (r() - 0.5) * 114
      const h = 1.5 + r() ** 2 * 6.81
      k.rock(
        select(['#9b5c41', '#a06042', '#bb7756', '#ac6947', '#dc8d54'], r()),
        x,
        h * 0.18,
        z,
        r() * 4 + 1,
        h,
        r() * 4 + 1,
        r() * PI,
        true,
      )
      k.rock(
        select(['#c27a52', '#c89765', '#925739', '#bf744b'], r()),
        z,
        h * 0.18,
        x,
        r() * 4 + 1,
        h * 0.69,
        r() * 3 + 1,
        r() * PI,
        true,
      )
    }
  }
  for (const [x, z] of [
    [9.3, -22.02],
    [-13.24, 21.78],
    [28.6, -15.9],
    [-28.5, 13.3],
  ]) {
    for (const dx of [-1, 1]) k.cyl('#67503d', x + dx * 2.1, 2.72, z, 0.1, 5.42)
    k.box('#cbb883', x, 5.15, z, 6.71, 2.73, 0.23)
    for (const sx of [-1, 1]) {
      const ground = x > 0 ? '#356554' : '#9c3c1e'
      k.label(
        x,
        5.45,
        z + sx * 0.142,
        6.51,
        1.76,
        sx === 1 ? 0 : PI,
        x > 20 ? 'OSUNA' : x > 0 ? 'TUCUMCARI' : x < -20 ? 'MESA' : 'VACANCY',
        '#ffde9c',
        ground,
      )
      k.label(
        x,
        4.24,
        z + sx * 0.154,
        6.49,
        0.65,
        sx === 1 ? 0 : PI,
        x > 20
          ? 'E X I T     1 7'
          : x > 0
            ? 'E A S T     1 6 1    M I'
            : x < -20
              ? 'D R I V E    I N'
              : 'P O O L    ·    A C',
        '#fcdfb1',
        '#3c3e35',
      )
    }
  }
  const region = k.done()
  region.position.y = -0.105
  group.add(region)
  const cars = [
    [-38.7, -13.91, 0],
    [-23.5, 32.17, 1.63],
    [12.4, 31.64, 1.55],
    [19.06, -31.76, 1.4],
    [38.51, 17.7, 0],
  ].map(([x, z, angle], i) => {
    const car = vehicle(['#ab6535', '#baab81', '#5f8177', '#b8472d', '#8d765c'][i], i % 2 ? 'truck' : undefined)
    car.position.set(x, -0.079, z)
    car.rotation.y = angle
    group.add(car)
    return car
  })
  group.visible = false
  scene.add(group)
  return (fraction: number) => {
    group.visible = fraction > 0.006
    if (!group.visible) return
    earth.material.opacity = Math.min(1, fraction * 2.25)
    region.scale.y = Math.max(0.001, fraction)
    for (const car of cars) car.scale.y = fraction
  }
}

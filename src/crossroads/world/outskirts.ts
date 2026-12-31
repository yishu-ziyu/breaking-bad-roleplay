import * as T from 'three'
import { Kit, PI, seed, select, canvasTexture } from './kit.ts'
import { cactus, shrub, vent, condenser, windowPane, roof, tree, pot } from './props.ts'
import { vehicle } from './vehicles.ts'
import { outerLots } from './walkLandmarks.ts'
import { billboards, outskirtsCars } from './path.ts'

// The surroundings emerge as the camera leaves the tabletop. The centre remains
// the same physical mesh in both views, with the original point of interest intact.
export function outskirts(scene: T.Scene) {
  const group = new T.Group()
  const lots = outerLots()
  const island = { value: 0 }
  const fan = lots.mesa.getObjectByName('mesa-fan')!
  for (const lot of Object.values(lots)) group.add(lot)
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
    for (const sign of [-1, 1]) {
      // Gravel driveways, patched asphalt, saw cuts and sidewalk ramps.
      for (let i = 0; i < 60; i++) {
        const s = i * 1.41 - 41.8
        for (const curb of [-1, 1]) {
          rect('#71554363', s, sign * 26 + curb * 4.12, 0.031, 0.89)
          rect('#70524160', sign * 33 + curb * 3.91, s, 0.85, 0.034)
        }
      }
      for (let j = 0; j < 8; j++) {
        rect('#52423635', sign * 33 + 1.67 + j * 0.052, 0, 0.034, 45)
        rect('#59474428', 0, sign * 26 - 1.59 + j * 0.046, 72, 0.034)
      }
      for (const opposite of [-1, 1]) {
        if (sign === 1 && opposite < 0) continue
        rect('#b29a7f', sign * 43.7, opposite * 14.68, 12.85, 18.79)
        for (let i = 0; i < 24; i++) {
          rect('#916d4f85', sign * (38.3 + r() * 10), opposite * (7.13 + r() * 15), 0.38 * r(), 0.16 * r())
        }
      }
    }
    for (let j = 0; j < 430; j++) {
      const x = 40 + r() * 10,
        z = -4.72 - r() * 12.27
      rect(r() > 0.62 ? '#95614877' : '#f4ab658a', x, z, 0.026 + r() * 0.28, 0.16 * r())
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
  // One surface serves two lenses. Only trim the distant sand while the
  // whole town is on the table, so every door stays in exactly the same place.
  earth.material.onBeforeCompile = (shader) => {
    shader.uniforms.island = island
    shader.fragmentShader =
      'uniform float island;\n' +
      shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `
        #include <alphatest_fragment>
        if (island > 0.) {
          vec2 p = abs((vMapUv - .5)*153.6-vec2(.9,0.));
          vec2 stamp = floor(vMapUv*357.);
          float grain = fract(sin(dot(stamp,vec2(17.721,23.784)))*49671.143);
          float bound = max(max(p.x-49.7,p.y-44.25),(p.x+p.y-71.8)*.68);
          if (bound > (1.-island)*100.+(grain-.5)*1.75+.32*sin(stamp.x*.14+stamp.y*.18)) discard;
        }
      `,
      )
  }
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
    const side = x > 0 ? -1 : 1,
      face = x + side * w * 0.5,
      far = x - side * w * 0.5
    const tone =
      x > 0
        ? z > 15
          ? '#a9432d'
          : '#336d6a'
        : z < -15
          ? '#93432d'
          : z < 0
            ? '#377e7e'
            : z > 15
              ? '#296657'
              : '#aa3d27'
    const word =
      x > 0
        ? z > 15
          ? 'R I O'
          : 'GLASS'
        : z < -15
          ? 'PRINT'
          : z < 0
            ? 'LAUNDRY'
            : z > 15
              ? 'PANADERIA'
              : 'T I R E S'
    k.box(tone, face + side * 0.066, 2.98, z, 0.26, 0.92, d + 0.14)
    k.box('#f8ce92', face + side * 0.095, 3.46, z, 0.33, 0.13, d + 0.19)
    k.label(face + side * 0.216, 3.0, z, 5.3, 0.75, (side * PI) / 2, word, '#ffe7b4', tone, true)
    for (let j = 0; j < 3; j++) {
      const zz = z + (j - 1) * d * 0.27
      windowPane(k, far - side * 0.04, 1.91, zz, 1.32, 1.59, (-side * PI) / 2)
      if (j !== 1) windowPane(k, face + side * 0.053, 1.47, zz, 1.59, 1.69, (side * PI) / 2, j === 2)
      if (h > 5.65) {
        windowPane(k, far - side * 0.049, 4.89, zz, 1.29, 1.35, (-side * PI) / 2)
        windowPane(k, face + side * 0.053, 4.89, zz, 1.32, 1.49, (side * PI) / 2, j === 0)
      }
    }
    k.box(tone, face + side * 0.027, 1.27, z, 0.13, 2.54, 1.4)
    k.box('#385565', face + side * 0.13, 1.52, z, 0.09, 1.64, 1.08)
    k.box('#f6d8a7', face + side * 0.21, 1.2, z + 0.35, 0.066, 0.16, 0.081)
    for (let i = 0; i < 16; i++) {
      k.box(
        i % 2 ? tone : '#efd4a7',
        face + side * 0.67,
        2.55,
        z - 3.01 + 0.4 * i,
        1.31,
        0.105,
        0.395,
        0,
        0,
        -side * 0.23,
      )
      k.box(i % 2 ? tone : '#efd4a7', face + side * 1.26, 2.33, z - 3.01 + 0.4 * i, 0.052, 0.21, 0.395)
    }
    for (const b of [-1, 1]) {
      k.box(tone, x, h + 0.21, z + b * (d * 0.5 + 0.09), w + 0.37, 0.18, 0.17)
      k.box(tone, x + b * (w * 0.5 + 0.09), h + 0.21, z, 0.17, 0.18, d + 0.41)
    }
    for (let i = 0; i < 4; i++) {
      k.box(i % 2 ? '#685748' : '#9f8b78', x - 2 + 0.45 * i, h + 0.328, z + 2.3, 1.07, 0.09, 0.123, 0.06 * i)
    }
    if (z > 15 && x > 0) {
      k.box('#b54727', face + side * 0.42, 5.7, z + 0.61, 0.69, 4.98, 1.37)
      for (let i = 0; i < 3; i++) {
        k.label(
          face + side * 0.79,
          7.28 - 1.55 * i,
          z + 0.61,
          1.28,
          1.37,
          (side * PI) / 2,
          'RIO'[i],
          '#ffe097',
          '#b54727',
          true,
        )
      }
    }
    if (z < 0 && Math.abs(z) < 16) {
      k.cyl('#925739', x - 2, h + 1.2, z - 2.2, 0.78, 2.15, 0.78, 12)
      for (const y of [h + 0.68, h + 1.81]) k.cyl('#493933', x - 2, y, z - 2.2, 0.804, 0.093)
      k.cyl('#b04a2d', x - 2, h + 2.58, z - 2.2, 1.04, 0.61, 0.07, 12)
    }
    tree(k, far - side * 0.67, z + d * 0.32, 3.76, true)
    pot(k, face + side * 0.91, z - 2.65, 0.82)
    condenser(k, x - 0.79, h + 0.36, z + 0.29, 0.86)
    vent(k, x + w * 0.32, h + 0.35, z - 0.81, 0.22)
  }
  const r = seed(9274)
  const colors = ['#d79562', '#bd805a', '#ce673e', '#d3a476', '#bf7954', '#d8b483']
  const k = new Kit()
  for (const d of [-1, 1]) {
    for (const b of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        if (d > 0 && b < 0) continue
        const t = d * (43.55 + r() * 0.56)
        block(k, t, b * (10 + i * 9.1), 8.41 + r() * 0.49, 7.18, 4.02 + r() * 2.45, select(colors, r()))
        if (i === 0) tree(k, d * 39.23, b * 5.82, 4.11, true)
        for (let f = 0; f < 5; f++)
          k.box('#c09568', d * (39 + f * 2.1), 0.024, b * (21.82 - 1.5 * r()), 1.87, 0.094, 0.26)
      }
      const xx = 25.4 * d,
        zz = 22.17 * b
      for (let m = 0; m < 5; m++)
        k.box('#a16c4b', xx + d * (m * 0.65), 0.49, zz, 0.586, 0.94 + r() * 0.58, 0.12)
      k.box('#714534', xx + 1.21 * d, 0.85, zz - 0.05, 3.42, 0.08, 0.16)
      k.cyl('#c08d56', d * 29, 1.11, b * 4.27, 0.075, 2.22)
      k.cyl('#af3920', d * 29, 2.36, b * 4.27, 0.493, 0.086, 0.493, 8, 0.52, PI * 0.5)
      for (let j = 0; j < 9; j++) {
        const x = (5 + r() * 24.8) * d,
          z = (30.3 + r() * 3.1) * b
        if (Math.abs(x) > 27 || Math.abs(x) < 6) shrub(k, x, z, 0.28 + r() * 0.41)
      }
      for (let j = 0; j < 3; j++)
        cactus(k, d * (37.49 + r() * 1.36), b * (4.71 + j * 7.16), 1.38 + r() * 1.41, r() * 3.14)
    }
  }
  const ridge = new Kit()
  for (const side of [-1, 1]) {
    for (let t = 0; t < 95; t++) {
      const x = (48 + r() * 18) * side,
        z = (r() - 0.5) * 114
      if (Math.abs(z) < 6.95 || Math.abs(Math.abs(z) - 26) < 5.8 || Math.abs(Math.abs(z) - 33) < 5.7) continue
      const h = 1.5 + r() ** 2 * 6.81
      ridge.rock(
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
      ridge.rock(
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
  const edges = ridge.done()
  edges.position.y = -0.105
  group.add(edges)
  for (const [x, z] of billboards) {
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
  const cars = outskirtsCars.map(([x, z, angle], i) => {
    const car = vehicle(
      ['#ab6535', '#baab81', '#5f8177', '#b8472d', '#8d765c'][i],
      i % 2 ? 'truck' : undefined,
    )
    car.position.set(x, -0.079, z)
    car.rotation.y = angle
    group.add(car)
    return car
  })
  group.visible = false
  scene.add(group)
  function expand(fraction: number, postcard = false) {
    group.visible = fraction > 0.006
    if (!group.visible) return
    edges.visible = !postcard
    island.value = postcard ? 1 : 0
    earth.material.opacity = Math.min(1, fraction * 2.25)
    region.scale.y = Math.max(0.001, fraction)
    for (const lot of Object.values(lots)) lot.scale.y = region.scale.y
    for (const car of cars) car.scale.y = fraction
  }
  return Object.assign(expand, { lots, fan, region })
}

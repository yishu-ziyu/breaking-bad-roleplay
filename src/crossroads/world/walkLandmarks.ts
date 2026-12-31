import * as T from 'three'
import { Kit, PI, TAU, seed, select } from './kit.ts'
import { condenser, roof, windowPane, cactus, shrub, pot, tree, vent } from './props.ts'
import type { CoreSite, Site } from '../setting.ts'

const warm = '#f5d7a1',
  adobe = '#d58b56',
  brick = '#a6462a',
  sandstone = '#c37045',
  teal = '#2c7676',
  glass = '#355b60',
  chalk = '#f8e8c4',
  charcoal = '#4c4541'

function doors(k: Kit, x: number, z: number, front: number, ink = teal) {
  k.box(charcoal, x, 1.34, z, 2.2, 2.67, 0.23)
  for (const s of [-1, 1]) {
    k.box(ink, x + s * 0.51, 1.31, z + front * 0.11, 0.99, 2.52, 0.16)
    k.box(glass, x + s * 0.51, 1.49, z + front * 0.21, 0.79, 1.86, 0.05)
    k.box('#688a85', x + s * 0.51, 2.07, z + front * 0.25, 0.73, 0.67, 0.03)
    k.box(chalk, x + s * 0.125, 1.14, z + front * 0.29, 0.044, 0.58, 0.055)
    k.box('#8f8268', x + s * 0.51, 0.22, z + front * 0.21, 0.9, 0.29, 0.07)
  }
}
function shelter(
  k: Kit,
  x: number,
  z: number,
  width: number,
  depth: number,
  direction: number,
  ink: string,
  h = 2.9,
) {
  for (const dx of [-1, 1]) {
    const p = x + dx * (width / 2 - 0.24)
    k.box(ink, p, h / 2, z + direction * (depth - 0.29), 0.145, h, 0.15)
    k.bar(
      ink,
      [p, h - 0.72, z + direction * (depth - 0.29)],
      [p, h - 0.07, z + direction * (depth - 0.86)],
      0.071,
    )
  }
  k.box(warm, x, h, z + direction * depth * 0.5, width, 0.15, depth)
  k.box(ink, x, h + 0.14, z + direction * depth * 0.5, width + 0.13, 0.23, depth + 0.12)
  k.box(chalk, x, h - 0.045, z + direction * depth, width + 0.16, 0.11, 0.08)
  for (let a = -width * 0.45; a < width * 0.46; a += 0.24)
    k.box('#ffffff', x + a, h + 0.25, z + direction * depth * 0.5, 0.025, 0.022, depth * 0.93)
}

function cottonwood() {
  const k = new Kit()
  for (const i of [0, 1]) {
    const x = -11.75 - i * 11.03,
      z = -38.3,
      front = z + 3.6
    const wood = i ? '#436446' : '#284e51'
    k.box('#b28c64', x, 0.059, z, 10.73, 0.14, 10.94)
    k.box(i ? '#dbae78' : '#cd7844', x, 1.73, z, 9.27, 3.47, 7.2)
    k.box('#945738', x, 0.26, z, 9.36, 0.51, 7.32)
    k.box(warm, x, 3.26, z, 9.48, 0.28, 7.4)
    k.box('#eac391', x, 0.1, front + 0.95, 9.34, 0.23, 2.22)
    k.box('#c8a170', x, 0.024, front + 2.54, 1.9, 0.09, 3.4)
    k.box('#75432d', x, 1.39, front + 0.03, 1.63, 2.71, 0.17)
    k.box(wood, x, 1.37, front + 0.15, 1.36, 2.53, 0.1)
    k.box('#4c8780', x, 1.92, front + 0.215, 1.02, 0.83, 0.048)
    k.box(warm, x, 1.12, front + 0.29, 0.21, 0.15, 0.085)
    for (const side of [-1, 1]) {
      windowPane(k, x + 2.8 * side, 1.83, front, 1.98, 1.42, 0, i === 0)
      windowPane(k, x + side * 4.655, 1.64, z, 0.97, 1.26, (side * PI) / 2, true)
      for (const t of [-1, 1]) k.box(wood, x + side * 2.8 + t * 1.28, 1.85, front + 0.12, 0.41, 1.63, 0.11)
      pot(k, x + side * 1.28, front + 1.48, 0.85, 0.2)
      tree(k, x + side * 4.06, front + 1.78, i ? 3.7 : 4.45, i === 1)
      for (let m = 0; m < 6; m++) {
        const post = x + side * (1.47 + m * 0.53)
        k.box(wood, post, 0.44, -32.21, 0.42, 0.86, 0.098)
        k.box(warm, post, 0.94, -32.21, 0.45, 0.13, 0.13)
      }
    }
    shelter(k, x, front, 4.02, 1.69, 1, wood, 2.68)
    if (i === 1) {
      roof(k, x, 3.57, z, 9.65, 7.64, '#efd097', '#9a7861')
      for (let j = 0; j < 9; j++)
        k.cyl('#905131', x - 4 + j, 3.34, front + 0.24, 0.1, 0.38, 0.1, 8, 0, PI / 2)
      condenser(k, x - 1.5, 3.72, z + 0.75)
    } else {
      for (const sign of [-1, 1]) {
        const slope = sign * 0.31
        k.box('#974129', x, 4.14, z + sign * 2.01, 9.99, 0.18, 4.32, 0, slope)
        for (let j = 0; j < 47; j++) {
          k.box(
            j % 4 ? '#b94e31' : '#c6673d',
            x - 4.89 + j * 0.211,
            4.25,
            z + sign * 2.01,
            0.135,
            0.103,
            4.37,
            0,
            slope,
          )
        }
      }
      k.box(adobe, x + 3.05, 4.25, z - 1.51, 0.95, 2.13, 0.88)
      k.box('#996e4e', x + 3.05, 5.34, z - 1.51, 1.19, 0.21, 1.08)
      k.cyl('#594435', x + 3.05, 5.57, z - 1.51, 0.19, 0.3)
      k.cyl('#8c3826', x, 4.97, z, 0.16, 10.1, 0.16, 9, 0, 0, PI / 2)
    }
    k.label(x, 2.95, front + 1.78, 1.2, 0.37, 0, i ? '3 7 0 9' : '3 7 0 7', chalk, wood)
  }
  k.box('#6c4a34', -8.49, 0.57, -31.44, 0.12, 1.21, 0.12)
  k.box('#405662', -8.49, 1.23, -31.44, 0.45, 0.33, 0.72)
  k.cyl('#495a60', -8.49, 1.39, -31.44, 0.22, 0.72, 0.22, 12, 0, PI / 2)
  k.box('#bd4026', -8.23, 1.52, -31.42, 0.048, 0.42, 0.07)
  k.box('#d45c30', -8.23, 1.72, -31.33, 0.051, 0.12, 0.28)
  return k.done()
}

function highSchool() {
  const k = new Kit(),
    x = 11.75,
    z = -38.24
  k.box('#bca17a', 16.5, 0.035, z, 23, 0.12, 11.82)
  k.box(brick, x, 3.55, z, 9.95, 7.09, 8.3)
  k.box('#995132', x, 1.75, z, 10.04, 3.5, 8.41)
  for (const y of [0.37, 3.56, 6.94]) k.box('#f1cc8d', x, y, z, 10.27, 0.26, 8.53)
  roof(k, x, 7.1, z, 10.34, 8.6, '#cd7044', '#857665')
  for (const side of [-1, 1]) {
    for (const level of [0, 1]) {
      const y = 1.99 + level * 3.21
      for (const dx of [2.21, 3.89]) {
        windowPane(k, x + dx * side, y, -34.04, 1.31, 1.65, 0, dx === 2.21 && level === 1)
        windowPane(k, x + dx * side, y, -42.43, 1.31, 1.65, PI)
      }
      for (let j = 0; j < 4; j++)
        windowPane(k, x + side * 5.02, y, z + 1.94 * j - 2.89, 1.42, 1.61, (side * PI) / 2, j === 0)
    }
    k.box(sandstone, x + side * 1.42, 4.14, -34.06, 0.32, 8.27, 0.82)
    k.box('#f1cd95', x + side * 1.42, 8.26, -34.06, 0.55, 0.24, 1.08)
    condenser(k, x + side * 2.42, 7.22, z - 0.32, 0.92)
  }
  k.box('#cda06b', x, 3.86, -34.18, 2.82, 7.71, 0.77)
  k.box(warm, x, 7.9, -34.18, 3, 0.45, 0.78)
  k.cyl('#674631', x, 6.03, -33.73, 0.99, 0.21, 0.99, 26, 0, PI / 2)
  k.cyl(chalk, x, 6.03, -33.6, 0.86, 0.12, 0.86, 26, 0, PI / 2)
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    k.box(
      '#78442f',
      x + Math.sin(a) * 0.706,
      6.03 + Math.cos(a) * 0.706,
      -33.529,
      0.055,
      0.123,
      0.042,
      0,
      0,
      -a,
    )
  }
  for (const hour of [true, false]) {
    const hand = new Kit()
    hand.box('#321f18', 0, hour ? 0.205 : 0.32, 0, hour ? 0.092 : 0.057, hour ? 0.46 : 0.68, 0.046)
    const arm = hand.done({ dynamic: true })
    arm.position.set(x, 6.03, hour ? -33.513 : -33.47)
    arm.name = hour ? 'school-hour' : 'school-minute'
    k.g.add(arm)
  }
  k.cyl('#42261d', x, 6.03, -33.418, 0.093, 0.09, 0.093, 10, 0, PI / 2)
  doors(k, x, -33.73, 1, '#296a61')
  shelter(k, x, -33.78, 4.48, 1.55, 1, '#346863')
  k.label(x, 3.88, -33.41, 6.43, 0.93, 0, 'M E S A   H I G H', chalk, '#285856', true)
  for (const dx of [-1.74, 1.74]) shrub(k, x + dx, -32.29, 0.75)
  tree(k, 5.73, -36.52, 5.4)
  k.cyl('#b09c7c', 6.6, 3.75, -31.76, 0.055, 7.55, 0.032)
  k.cyl('#755942', 6.6, 0.19, -31.76, 0.32, 0.39, 0.2)
  k.ball('#e7ae4c', 6.6, 7.55, -31.76, 0.11)
  k.box('#e0c565', 7.63, 6.63, -31.76, 2.04, 1.24, 0.046)
  k.label(7.64, 6.62, -31.72, 1.93, 1.1, 0, '✳', '#ab331e', '#eed05b')
  k.box('#64847b', 22.63, 0.16, -37.38, 9.82, 0.22, 8.79)
  for (const side of [-1, 1]) {
    k.box(chalk, 22.63 + side * 4.28, 0.286, -37.38, 0.066, 0.02, 7.96)
    k.box(chalk, 22.63, 0.286, -37.38 + side * 3.97, 8.59, 0.019, 0.075)
  }
  k.box('#b16343', 22.63, 0.29, -39.61, 3.11, 0.05, 3.55)
  k.cyl('#ecdfb9', 22.63, 0.31, -37.81, 1.27, 0.023, 1.27, 36)
  k.cyl('#b26344', 22.63, 0.33, -37.81, 1.18, 0.02, 1.18, 36)
  k.box('#404947', 22.63, 1.75, -41.68, 0.11, 3.5, 0.12)
  k.box('#f8e5b6', 22.63, 3.45, -41.23, 1.85, 1.11, 0.16)
  k.box('#bf6643', 22.63, 3.41, -41.124, 0.71, 0.59, 0.041)
  k.box('#d9c8a2', 22.63, 3.41, -41.077, 0.575, 0.44, 0.04)
  const hoop = new T.TorusGeometry(0.26, 0.025, 5, 20)
  k.add(hoop, '#c54020', [22.63, 3.08, -40.88], [1, 1, 1], [PI / 2, 0, 0])
  hoop.dispose()
  for (let i = 0; i < 9; i++) {
    const a = (i * TAU) / 9
    k.bar(
      chalk,
      [22.63 + Math.sin(a) * 0.26, 3.08, -40.88 + Math.cos(a) * 0.26],
      [22.63 + Math.sin(a + 0.4) * 0.18, 2.7, -40.88 + Math.cos(a + 0.4) * 0.18],
      0.011,
    )
  }
  specialVehicle(k, 20.35, -31.82, true)
  return k.done()
}

function specialVehicle(k: Kit, x: number, z: number, bus: boolean) {
  const ink = bus ? '#e7a130' : '#f7ebcd',
    accent = bus ? '#3e3c32' : '#bd4431'
  const len = bus ? 7.4 : 5.53
  k.box('#343334', x, 0.56, z, len - 0.25, 0.56, 1.91)
  k.box(ink, x, 0.98, z, len, 1.02, 2.16)
  k.box(ink, x + 0.42, 1.82, z, len - 0.85, 1.56, 2.19)
  k.box(ink, x + 0.42, 2.62, z, len - 0.81, 0.2, 2.27)
  k.box('#39454c', x - len / 2 + 0.82, 1.91, z, 0.12, 0.84, 1.97, 0, 0, -0.1)
  k.box('#62717a', x - len / 2 + 0.748, 2.05, z, 0.056, 0.33, 1.78, 0, 0, -0.1)
  k.box('#423a34', x - len / 2, 0.88, z, 0.1, 0.57, 1.04)
  for (const side of [-1, 1]) {
    for (const d of [-1, 1]) {
      const xx = x + (len / 2 - 1.15) * d
      k.cyl('#2a2725', xx, 0.43, z + side * 1.05, 0.44, 0.29, 0.44, 14, 0, PI / 2)
      k.cyl('#8c887b', xx, 0.43, z + side * 1.23, 0.26, 0.052, 0.26, 12, 0, PI / 2)
    }
    k.box(accent, x, 1.21, z + side * 1.096, len - 0.03, 0.2, 0.05)
    k.box(accent, x + 0.42, 2.48, z + side * 1.116, len - 0.87, 0.088, 0.04)
    k.box(chalk, x - len / 2 - 0.05, 0.96, z + 0.81 * side, 0.08, 0.21, 0.34)
    const count = bus ? 8 : 2
    for (let i = 0; i < count; i++) {
      const xx = x - len / 2 + 1.3 + i * 0.783
      k.box('#373638', xx, 1.94, z + 1.11 * side, 0.72, 0.85, 0.041)
      k.box('#496471', xx, 1.91, z + 1.14 * side, 0.64, 0.69, 0.032)
      k.box('#84999d', xx, 2.092, z + 1.17 * side, 0.62, 0.22, 0.024)
    }
    if (!bus) {
      k.box(accent, x + 1.02, 1.95, z + side * 1.12, 0.23, 0.81, 0.062)
      k.box(accent, x + 1.02, 1.95, z + side * 1.12, 0.85, 0.23, 0.063)
      k.box('#dc492e', x - 1.18, 2.78, z + side * 0.62, 0.4, 0.165, 0.75)
    }
  }
  k.box('#979285', x - 0.39, 2.82, z, 1.24, 0.19, 1.22)
  if (bus) k.label(x - len / 2 + 0.77, 2.48, z, 1.86, 0.4, -PI / 2, 'SCHOOL BUS', '#332719', '#f7b02f')
}

function medicalCenter() {
  const k = new Kit()
  k.box('#bda489', 16.91, 0.021, 37.6, 22.31, 0.15, 11.97)
  k.box('#efe2be', 11.75, 4.6, 38.2, 9.9, 9.16, 8.35)
  k.box('#dccba9', 22.5, 2.8, 38.2, 9.65, 5.62, 8.4)
  k.box('#756a55', 17.34, 2.33, 38.2, 3.47, 4.6, 4.3)
  roof(k, 16.85, 4.68, 38.26, 3.5, 4.67, warm, '#6d6c68')
  for (const i of [0, 1]) {
    const x = i ? 22.5 : 11.75,
      h = i ? 5.67 : 9.2
    roof(k, x, h, 38.2, 10.23, 8.64, '#e7e2cb', '#a39f90')
    for (const sign of [-1, 1]) {
      condenser(k, x + 2.07 * sign, h + 0.14, 35.51, 1.04)
      condenser(k, x + 2.07 * sign, h + 0.14, 37.41, 1.04)
      vent(k, x + sign * 2.54, h + 0.09, 40.17, 0.157)
      for (let j = 0; j < 3 - i; j++) {
        const y = j * 3 + 1.48
        k.box(teal, x, y, 38.2 + sign * 4.21, 9.95, 1.58, 0.11)
        for (let a = -2; a <= 2; a++) {
          const dx = x + a * 1.86
          k.box(glass, dx, y, 38.2 + sign * 4.32, 1.68, 1.41, 0.09)
          k.box((a + j) % 3 ? '#99b6ab' : '#e5bc70', dx, y + 0.412, 38.2 + sign * 4.39, 1.62, 0.48, 0.06)
          k.box('#d0d6b7', dx, y, 38.2 + sign * 4.47, 0.045, 1.42, 0.05)
        }
        for (let n = -1; n <= 1; n++)
          windowPane(k, x + 5.01 * sign, y, 38.2 + n * 2.34, 1.82, 1.46, PI * 0.5 * sign, j === 1)
      }
    }
  }
  k.box(chalk, 8.33, 5.04, 33.93, 3.08, 10.02, 0.82)
  k.box(teal, 8.35, 7.45, 33.46, 2.69, 4.46, 0.13)
  k.box('#fff1ce', 8.35, 7.74, 33.35, 0.57, 2.16, 0.09)
  k.box('#fff1ce', 8.35, 7.74, 33.35, 2.16, 0.57, 0.09)
  k.box(warm, 9.81, 1.6, 33.56, 4.4, 3.22, 0.67)
  doors(k, 9.81, 33.24, -1)
  shelter(k, 9.81, 33.2, 5.58, 1.87, -1, teal)
  k.label(9.81, 3.19, 31.25, 5.57, 0.65, PI, 'M E D I C A L', chalk, teal, true)
  k.label(22.51, 3.21, 33.56, 7.34, 0.93, PI, 'EMERGENCY', chalk, '#b7382c', true)
  for (const x of [6.75, 12.75, 18.62, 26.22]) {
    tree(k, x, 32.95, 3.6, true)
    shrub(k, x - 0.55, 32.42, 0.79)
  }
  for (let i = 0; i < 8; i++) k.box('#eee2c9', 17.21 + 1.39 * i, 0.111, 31.95, 0.071, 0.024, 2.99)
  specialVehicle(k, 14.56, 31.61, false)
  return k.done()
}

function civicCenter() {
  const k = new Kit(),
    x = -11.75,
    z = 38.2
  k.box('#c69b6c', -16.8, 0.032, z, 22.57, 0.18, 11.28)
  for (let i = -3; i <= 3; i++) k.box('#998065', -17.65, 0.14, z + i * 1.26, 20.2, 0.034, 0.031)
  k.box('#cf774e', x, 3.28, z, 9.92, 6.42, 8.31)
  k.box('#e19762', x, 2.01, z, 10.02, 3.87, 8.44)
  roof(k, x, 6.54, z, 10.3, 8.67, '#f6d596', '#a77e57')
  for (const d of [-1, 1]) {
    for (const i of [-1, 0, 1]) {
      windowPane(k, x + 5.02 * d, 2.08, z + i * 2.31, 1.23, 2.57, (d * PI) / 2, i === 1)
      windowPane(k, x + 5.02 * d, 4.98, z + i * 2.31, 1.31, 1.58, (d * PI) / 2)
    }
    for (let j = 1; j <= 3; j++) {
      windowPane(k, x + (j * 1.26 + 0.45) * d, 4.99, z - 4.19, 0.78, 1.51, PI, j === 2)
      windowPane(k, x + (j * 1.26 + 0.45) * d, 4.99, z + 4.19, 0.78, 1.51, 0, j === 1)
      windowPane(k, x + (j * 1.26 + 0.45) * d, 2.23, z + 4.31, 0.75, 1.73, 0, j === 3)
    }
    k.box('#ad5b39', x + 4.97 * d, 3.3, z + 4.22, 0.51, 6.47, 0.74)
    k.box(warm, x + 4.97 * d, 6.54, z + 4.22, 0.61, 0.32, 0.84)
  }
  for (let q = 0; q < 4; q++)
    k.box(
      q % 2 ? '#d7bb97' : '#f1cf97',
      x,
      0.115 + q * 0.152,
      33.27 + q * 0.142,
      9.84 - q * 0.12,
      0.15,
      2.78 - q * 0.33,
    )
  doors(k, x, 33.93, -1, '#78442d')
  doors(k, x, 42.49, 1, '#78442d')
  shelter(k, x, 42.55, 3.38, 1.28, 1, teal)
  k.label(x, 3.41, 42.7, 3.28, 0.52, 0, 'S A N D I A', '#ffe1a4', '#8e4b32', true)
  k.box(warm, x, 6.46, z + 4.38, 10.3, 0.24, 0.49)
  k.box('#b6623f', x, 1.97, z + 4.26, 3.28, 3.78, 0.21)
  for (let i = 0; i < 6; i++) {
    const dx = x - 4.35 + i * 1.74
    k.box('#c19163', dx, 0.56, 32.7, 0.59, 0.71, 0.59)
    k.cyl(warm, dx, 2.38, 32.7, 0.214, 3.34, 0.19, 9)
    for (const y of [0.95, 3.94]) k.cyl(chalk, dx, y, 32.7, 0.29, 0.16, 0.28, 12)
  }
  k.box('#ad623c', x, 4.22, 33.13, 10.13, 0.56, 2.01)
  k.box(chalk, x, 4.49, 33.13, 10.4, 0.13, 2.17)
  k.label(x, 4.14, 32.08, 6.68, 0.72, PI, 'C I V I C   P L A Z A', chalk, '#84432f', true)
  for (const side of [-1, 1]) {
    tree(k, x + 5.17 * side, 33.77, 4.82)
    pot(k, x + 3.42 * side, 32.32, 1.06, 0.23)
  }
  for (let j = 0; j < 4; j++)
    k.box(j % 2 ? '#d79852' : '#965536', x, 7.56 + j * 0.59, 38.25, 4.53 - j * 0.78, 0.66, 4.48 - j * 0.77)
  k.cyl(teal, x, 9.99, 38.25, 0.93, 1.41, 0.12, 8)
  k.cyl('#774525', x, 10.64, 38.25, 0.071, 2)
  k.ball('#ddae45', x, 11.72, 38.25, 0.16)
  const fx = -22.78,
    fz = 37.24
  k.cyl('#b07353', fx, 0.33, fz, 2.77, 0.57, 2.71, 16)
  k.cyl(chalk, fx, 0.67, fz, 2.89, 0.19, 2.89, 16)
  k.cyl('#458487', fx, 0.796, fz, 2.59, 0.113, 2.59, 16)
  k.cyl('#ba8252', fx, 1.29, fz, 0.56, 1.71, 0.29, 10)
  k.cyl(warm, fx, 2.13, fz, 0.64, 0.47, 1.31, 14)
  k.cyl('#477974', fx, 2.37, fz, 1.2, 0.056, 1.2, 14)
  for (let j = 0; j < 9; j++) {
    const a = (j * TAU) / 9
    k.curve(
      '#bbdbbd',
      [
        [fx, 2.32, fz],
        [fx + 0.49 * Math.sin(a), 2.78, fz + 0.49 * Math.cos(a)],
        [fx + 1.58 * Math.sin(a), 1.62, fz + 1.58 * Math.cos(a)],
        [fx + 1.83 * Math.sin(a), 0.81, fz + 1.83 * Math.cos(a)],
      ],
      0.024,
      8,
    )
  }
  for (const d of [-1, 1]) {
    tree(k, fx + d * 3.77, 40.13, 5.3)
    tree(k, fx + d * 3.73, 33.61, 4.61, true)
  }
  return k.done()
}

function mesa() {
  const k = new Kit(),
    r = seed(3514)
  for (const [x, z, size] of [
    [45.1, -11.21, 5.25],
    [41.46, -16.73, 4.21],
    [48.35, -17.36, 6.35],
  ]) {
    const layers = ['#955035', '#c57341', '#d88955', '#a55232', '#c66b3b', '#da8f58', '#873e29', '#b86c43']
    for (let j = 0; j < 7; j++) {
      const h = (0.06 + r() * 0.16) * size,
        radius = (0.87 - 0.081 * j) * size
      k.cyl(
        layers[j],
        x + 0.14 * j,
        (0.067 + 0.101 * j) * size,
        z + size * 0.028 * j,
        radius,
        h + 0.26,
        radius * 0.9,
        7,
        0.27 * j,
      )
    }
    for (let n = 0; n < 19; n++) {
      const a = n * 2.65
      const rock = size * (0.05 + r() * 0.14)
      k.rock(
        select(layers, r()),
        x + Math.cos(a) * 0.83 * size,
        rock * 0.41,
        z + Math.sin(a) * 0.71 * size,
        rock,
        rock * 1.29,
        rock * 0.84,
        r() * PI,
        true,
      )
    }
  }
  for (let i = 0; i < 21; i++) {
    const z = -5.81 - r() * 9.9
    if (z < -6.76) shrub(k, 38.3 + r() * 8.66, z, 0.42 + r() * 0.45)
  }
  for (const [x, z, h] of [
    [41.95, -7.22, 2.85],
    [48.29, -5.83, 3.21],
    [39.75, -12.09, 2.21],
  ])
    cactus(k, x, z, h, r())
  const x = 40.45,
    z = -8.92
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      k.bar('#8c6650', [x + i * 1.13, 0, z + j * 1.13], [x + i * 0.24, 7, z + j * 0.24], 0.105, 0.07)
      for (let q = 0; q < 4; q++) {
        const lo = 1.07 - q * 0.22,
          hi = lo - 0.22,
          y = q * 1.56 + 0.49
        k.bar('#805241', [x + i * lo, y, z + j * lo], [x - i * hi, y + 1.56, z + j * hi], 0.039)
        k.bar('#a47655', [x + i * lo, y, z + j * lo], [x + i * lo, y, z - j * lo], 0.043)
      }
    }
  }
  k.box('#885639', x, 6.89, z, 1.61, 0.12, 1.61)
  k.cyl('#766451', x, 7.74, z, 0.24, 1.85, 0.14, 9)
  k.box('#a4422a', x + 0.29, 8.65, z - 1.7, 0.15, 1.39, 1.36, -0.38)
  k.bar('#7d4e38', [x, 8.6, z], [x + 0.4, 8.61, z - 1.88], 0.083)
  k.box('#976742', 44.18, 1.88, -5.61, 4.23, 1.27, 0.135, -0.56)
  k.label(44.13, 1.88, -5.53, 4.15, 1.17, -0.56, 'E A S T   M E S A', '#f1cf96', '#805032')
  for (const d of [-1, 1]) k.box('#7a4931', 44.18 + d * 1.19, 1.1, -5.61 + 0.75 * d, 0.14, 2.18, 0.14)
  const wheel = new Kit()
  for (let j = 0; j < 16; j++) {
    const a = (j * TAU) / 16
    const u = Math.sin(a),
      v = Math.cos(a)
    wheel.bar('#5e4e40', [0, 0, 0], [u * 2.25, v * 2.25, 0], 0.029)
    wheel.box(j % 2 ? '#bb7951' : '#d9aa77', u * 1.72, v * 1.72, 0, 0.47, 1.08, 0.073, 0.19, 0, -a)
  }
  wheel.cyl('#745241', 0, 0, 0, 0.25, 0.59, 0.25, 13, 0, PI / 2)
  for (const radius of [1.21, 2.29]) {
    const hoop = new T.TorusGeometry(radius, 0.041, 5, 31)
    wheel.add(hoop, '#735344', [0, 0, 0], [1, 1, 1])
    hoop.dispose()
  }
  const fan = wheel.done({ dynamic: true })
  const tower = k.done()
  fan.position.set(x - 0.14, 8.6, z + 0.48)
  fan.rotation.y = -0.56
  fan.name = 'mesa-fan'
  tower.add(fan)
  return tower
}

export function outerLots() {
  const lots: Record<Exclude<Site, CoreSite>, T.Group> = {
    home: cottonwood(),
    school: highSchool(),
    clinic: medicalCenter(),
    civic: civicCenter(),
    mesa: mesa(),
  }
  for (const [id, object] of Object.entries(lots)) {
    object.name = id
    object.userData.place = id
    object.position.y = -0.098
  }
  return lots
}

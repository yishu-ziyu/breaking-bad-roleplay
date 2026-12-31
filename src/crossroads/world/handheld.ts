import * as T from 'three'
import type { PropKind } from '../ensemble.ts'
import { Kit, disposeTree } from './kit.ts'

// All dimensions below are in millimetres. The local origin is the centre
// of the grasp (at the top of a key ring, rather than in the hanging keys).
function handset(k: Kit) {
  const shell = '#27282a',
    trim = '#8d8778',
    cream = '#efebd8',
    screen = '#407b75'
  k.box(trim, 0, -32, 0, 46, 68, 14)
  k.box(shell, 0, -32, 0, 48, 63, 12)
  k.box(shell, 0, -32, 1, 44, 65, 14)
  k.box('#44413a', 0, -33, -6.5, 38, 49, 2)
  k.box('#18191a', 0, -34, -7, 32, 46, 2)
  k.bar(trim, [-24, 1, 1], [24, 1, 1], 5, 5, 14)
  k.ball('#b5b2a5', 0, -12, 8, 10, 9, 2.1)
  k.ball('#3e4344', 0, -12, 9, 6.5, 6, 1.6)
  for (const d of [-1, 1]) k.box(d < 0 ? '#76a980' : '#ae5341', d * 15, -13, 9, 8, 5, 2)
  for (let r = 0; r < 4; r++)
    for (let j = -1; j <= 1; j++) {
      k.box('#585954', j * 12, -26 - r * 9, 8.6, 10, 6.5, 2.3)
      k.box(cream, j * 12, -26 - r * 9, 10, 2.8, 1.4, 0.8)
    }
  k.box(trim, 0, 33, 1, 45, 63, 13)
  k.box(shell, 0, 33, 2, 47, 59, 11)
  k.box(shell, 0, 33, 3, 43, 63, 12)
  k.box('#c3b59e', 0, 32, -4.1, 39, 52, 3.4)
  k.box('#393633', 0, 32, -5.8, 34, 47, 2.1)
  k.box('#1d2024', 0, 31, -7, 24, 14, 1)
  k.box(screen, 0, 31, -7.6, 18, 8, 0.9)
  k.ball(trim, 0, 49, -7, 5, 5, 1.8)
  k.ball('#1c2a2a', 0, 49, -8, 3.2, 3.2, 1.5)
  k.box(screen, 0, 31, 9, 36, 40, 1)
  k.box('#93d6ad', 0, 31, 9.5, 32, 34, 1)
  k.box(trim, 0, 58, 9, 15, 3, 1)
  k.box('#31514c', 0, 32, 10, 15, 2, 1)
  for (let i = 0; i < 4; i++) k.box('#29554d', -13 + 2 * i, 43, 10, 1, 1 + i, 0.7)
}
function tea(k: Kit) {
  k.cyl('#f3e6c5', 0, 2, 0, 29, 119, 38, 28)
  k.cyl('#96462e', 0, 1, 0, 32.5, 55, 37, 28)
  for (const y of [-23, 22]) k.cyl('#f3b96b', 0, y, 0, y < 0 ? 33.3 : 37.2, 2, undefined, 28)
  k.ball('#f1c370', 0, 4, 34.7, 12, 12, 2)
  for (let j = 0; j < 3; j++) k.box('#96462e', 0, 1 - j * 3, 37, 24, 1.6, 1)
  k.cyl('#522d1c', 0, 60, 0, 40, 7, 40, 28)
  k.cyl('#41261f', 0, 67, 0, 39, 8, 34, 28)
  k.cyl('#6e4130', 0, 71, 0, 31, 4, 31, 28)
  k.box('#1f1510', 0, 73, 25, 13, 2, 4)
}
function keys(k: Kit) {
  const ring = new T.TorusGeometry(14, 1.6, 6, 24)
  k.add(ring, '#cab994', [0, 0, 0], [1, 1, 1])
  k.add(ring, '#857253', [0.4, 0, -2], [1, 1, 1])
  ring.dispose()
  for (const d of [-1, 1]) {
    const brass = d < 0 ? '#dbb363' : '#a59f91'
    k.ball(brass, d * 7, -21, d * 4, 11, 10, 3)
    k.bar(brass, [d * 8, -23, d * 4], [d * 23, -61, d * 4], 3.7, 3.2, 7)
    for (let j = 0; j < 4; j++)
      k.box(brass, d * (17 + j * 1.7), -44 - 4 * j, d * 4, 11 + (j % 2) * 3, 2.9, 3, 0, 0, 0.36 * d)
  }
  k.box('#284d4b', 0, -45, -1, 21, 47, 6, 0, 0, 0.11)
  k.ball('#a1b5a7', -1, -48, 2, 5, 5, 1)
}
function mail(k: Kit, photo: boolean, closed: boolean) {
  const w = photo ? 95 : closed ? 171 : 141,
    h = photo ? 115 : closed ? 87 : 112
  const paper = closed ? '#d7ae70' : '#f4ead6'
  k.box(paper, 0, 0, 0, w, h, closed ? 4 : 1.6)
  for (const d of [-1, 1]) {
    if (photo) {
      k.box('#9b613b', 0, 8, d * 1, 84, 83, 0.5)
      k.box('#edbb77', 0, 23, d * 1.28, 84, 51, 0.5)
      k.ball('#ffecaf', 18, 27, d * 1.75, 9, 9, 0.35)
      k.box('#5b5242', -20, 2, d * 1.72, 22, 27, 0.5)
      k.box('#584132', -20, 17, d * 1.84, 29, 5, 0.5)
      k.box('#dec696', -20, 6, d * 2.07, 8, 6, 0.5)
      k.bar('#776146', [2, -29, d * 1.76], [16, 21, d * 1.76], 1)
    } else if (closed) {
      if (d === 1) {
        k.box('#eaebc0', 46, 24, 2.4, 27, 20, 1)
        k.box('#59766c', 46, 24, 2.8, 23, 16, 1)
        for (let j = 0; j < 3; j++) k.box('#734329', -9, -5 - j * 6, 2.3, 43 - j * 8, 1.2, 0.9)
      } else for (const s of [-1, 1]) k.bar('#a7784c', [s * 84, 40, -2], [0, -10, -2], 1)
    } else {
      k.box('#eadbc2', 0, 0, d * 0.8, w * 0.99, h * 0.96, 0.9)
      k.box('#6d7262', -31, 36, d * 1.3, 48, 4, 0.8)
      for (let j = 0; j < 8; j++) k.box('#97867a', -8, 22 - j * 7, d * 1.4, 92 - (j % 3) * 14, 1.1, 0.7)
      k.box('#c04a2e', 41, -35, d * 1.5, 29, 9, 1, 0, 0, -0.14)
    }
  }
}
function notes(k: Kit) {
  for (let i = 0; i < 5; i++)
    k.box(i % 2 ? '#8d9667' : '#c6ca9b', i * 0.34, 0, i * 2 - 4, 142, 61, 2, 0, 0, (i - 2) * 0.016)
  k.box('#b77a3c', 0, 0, 0, 13, 64, 12)
  for (const d of [-1, 1]) {
    for (const side of [-1, 1]) {
      k.box('#788560', side * 36, 0, d * 5.1, 53, 49, 0.7)
      k.box('#bcc18e', side * 35, 0, d * 5.4, 47, 43, 0.7)
      k.ball('#637855', side * 31, 0, d * 5.75, 15, 18, 0.9)
    }
    k.box('#c79665', 0, 0, d * 6, 12, 62, 0.7)
  }
}
function parcel(k: Kit, bag: boolean, plain: boolean) {
  if (bag) {
    k.box('#b88955', 0, -145, 0, 171, 198, 82)
    k.box('#805231', 0, -47, 0, 163, 3.5, 75)
    k.box('#c6955d', 0, -54, 0, 175, 11, 86)
    for (const d of [-1, 1]) {
      k.bar('#926641', [-45, -48, d * 30], [-29, 0, d * 3], 3)
      k.bar('#926641', [45, -48, d * 30], [29, 0, d * 3], 3)
      k.bar('#b17d49', [-29, 0, d * 3], [29, 0, d * 3], 3)
    }
  } else {
    k.box(plain ? '#b38452' : '#793724', 0, 0, 0, 118, 61, 87)
    k.box(plain ? '#b88b59' : '#b25638', 0, 23, 0, 121, 17, 91)
    k.box(plain ? '#745343' : '#dbbc7d', -8, 0, 0, plain ? 3 : 11, 65, 92)
    if (plain) k.box('#825634', 0, 0, 0, 123, 65, 3)
    else k.box('#dbc179', 33, -2, 44, 28, 12, 3)
  }
}
export function handheld(kind: PropKind) {
  const k = new Kit()
  switch (kind) {
    case 'phone':
      handset(k)
      break
    case 'cup':
      tea(k)
      break
    case 'keys':
      keys(k)
      break
    case 'envelope':
    case 'paper':
    case 'photo':
      mail(k, kind === 'photo', kind === 'envelope')
      break
    case 'cash':
      notes(k)
      break
    default:
      parcel(k, kind === 'bag', kind === 'other')
  }
  const model = k.done({
    material: new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.64,
      metalness: kind === 'keys' ? 0.4 : 0.05,
    }),
  })
  model.name = 'prop:' + kind
  model.scale.setScalar(0.001)
  return model
}
export function handObject() {
  let model: T.Group | undefined
  let previous: PropKind | undefined
  function clear() {
    if (model) {
      model.removeFromParent()
      disposeTree(model)
    }
    model = previous = undefined
  }
  function get(kind: PropKind | undefined, joint: T.Bone) {
    if (kind !== previous) {
      clear()
      if (kind) {
        model = handheld(kind)
        previous = kind
      }
    }
    if (model && model.parent !== joint) joint.add(model)
    return model
  }
  return { get, clear }
}

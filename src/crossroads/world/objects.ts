import * as T from 'three'
import type { Find, State } from '../story.ts'
import { Kit, PI, TAU, ovalShadow } from './kit.ts'
import { billboardLight, marker } from './people.ts'
import { activeFind, cluePoint } from './clue.ts'

export function makeObject(kind: Find['kind']) {
  const k = new Kit()
  if (kind === 'key') {
    const ring = new T.TorusGeometry(0.142, 0.031, 7, 24)
    k.add(ring, '#e29936', [-0.226, 0.047, 0], [1, 1, 1], [PI / 2, 0, 0])
    ring.dispose()
    k.box('#e4a655', 0.143, 0.045, 0, 0.531, 0.061, 0.094)
    for (let i = 0; i < 3; i++)
      k.box('#d09a3b', 0.196 + 0.084 * i, 0.046, 0.083, 0.052, 0.057, i === 1 ? 0.104 : 0.166)
    k.box('#327e7a', -0.36, 0.074, -0.123, 0.26, 0.035, 0.38, 0.23)
    k.box('#ffe3a0', -0.35, 0.095, -0.133, 0.19, 0.015, 0.11, 0.24)
  } else if (kind === 'tape') {
    k.box('#352e29', 0, 0.067, 0, 0.884, 0.131, 0.59)
    k.box('#f6cf86', 0, 0.141, -0.035, 0.79, 0.023, 0.39)
    k.box('#c85633', 0, 0.156, -0.174, 0.774, 0.013, 0.072)
    k.box('#382f29', 0, 0.166, 0.018, 0.594, 0.031, 0.148)
    for (const d of [-1, 1]) {
      k.cyl('#efdca4', d * 0.193, 0.178, 0.025, 0.078, 0.033, 0.078, 13)
      k.cyl('#37291f', d * 0.193, 0.205, 0.025, 0.042, 0.026, 0.042, 8)
    }
  } else if (kind === 'photo') {
    k.box('#ddceb1', 0, 0.025, 0, 0.75, 0.05, 0.86, -0.36)
    k.box('#fff7d5', 0, 0.063, 0, 0.73, 0.029, 0.85, 0.14)
    k.box('#60423c', 0, 0.09, -0.063, 0.63, 0.02, 0.606, 0.14)
    k.cyl('#f4b45e', 0.038, 0.103, -0.156, 0.109, 0.015, 0.109, 18)
    k.box('#273b33', -0.01, 0.12, 0.129, 0.61, 0.009, 0.17, 0.14)
  } else {
    k.box('#c18a44', 0, 0.056, 0, 0.89, 0.081, 0.633)
    k.box('#ffdd91', 0, 0.108, 0, 0.84, 0.042, 0.59)
    k.box('#f9eecb', 0.063, 0.142, -0.089, 0.75, 0.025, 0.57, -0.11)
    for (let i = 0; i < 4; i++)
      k.box('#a77d5d', 0.02, 0.17, -0.2 + 0.071 * i, 0.5 - (i % 2) * 0.13, 0.012, 0.021, -0.11)
    k.box('#be4432', 0.3, 0.169, 0.08, 0.135, 0.018, 0.128, -0.13)
  }
  const obj = k.done({ shadow: false })
  ovalShadow(obj, 0, 0.007, 0, 1.37, 1.16, 0.53)
  return obj
}
export function createFind(scene: T.Scene) {
  const group = new T.Group(),
    items = {
      photo: makeObject('photo'),
      tape: makeObject('tape'),
      note: makeObject('note'),
      key: makeObject('key'),
    }
  Object.values(items).forEach((item) => group.add(item))
  const halo = marker(group, 0xffdc6e, 0.67)
  const light = billboardLight(0xfdda62, 1.41)
  light.position.y = 0.2
  group.add(light)
  const glint = new Kit()
  for (let i = 0; i < 4; i++) glint.box('#fff5a7', 0, 0, 0, 0.027, 0.44, 0.037, i * 0.39, 0, (i * TAU) / 8)
  const shine = glint.done({ shadow: false, material: new T.MeshBasicMaterial({ color: 0xfffee4 }) })
  group.add(shine)
  scene.add(group)
  group.visible = false
  function update(s: State | null) {
    const item = activeFind(s),
      pt = s && cluePoint(s)
    if (!item || !pt) {
      group.visible = false
      return undefined
    }
    group.visible = true
    for (const [kind, prop] of Object.entries(items)) {
      prop.visible = kind === item.kind
      prop.rotation.y = 0.64
    }
    group.position.set(pt.x, 0.046, pt.z)
    return pt
  }
  function tick(t: number, tracking: boolean) {
    shine.rotation.y = t * 1.42
    shine.position.y = 0.61 + Math.sin(t * 3.56) * 0.14
    light.material.opacity = 0.32 + 0.17 * Math.sin(t * 4.27)
    halo.visible = tracking
    halo.scale.setScalar(1 + Math.sin(t * 3.1) * 0.11)
  }
  return { update, tick }
}

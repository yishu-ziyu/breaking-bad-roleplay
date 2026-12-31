import * as T from 'three'
import type { Trace } from '../changes.ts'
import type { district } from './lens.ts'
import { ground } from './aftermathParts.ts'
import { crowdPlan } from './gatheringPlan.ts'
import { streetPortraits } from './gatheringFigures.ts'
import type { Extra } from './gatheringPlan.ts'
import { hourOf } from './direction.ts'
import { disposeTree } from './kit.ts'

type CrowdHeader = {
  index: number
  pose: number
  n: number
  l: number
  delta: true
  eye: [number, number, number]
  q: [number, number, number, number]
  prop: [number, number, number]
}
export type Silhouette = CrowdHeader & { points: Int16Array; triangles: Uint16Array; zones: Uint8Array }
type Models = Map<number, Silhouette>
type World = ReturnType<typeof district>

// Coordinates and indices are stored as signed differences. Keeping the low
// and high bytes separate lets gzip compress the repeated high bytes.
function unpack(data: ArrayBuffer, offset: number, out: Int16Array | Uint16Array, stride: number) {
  const n = out.length
  const src = new Uint8Array(data, offset, 2 * n)
  for (let i = 0; i < n; i++) {
    const code = src[i] | (src[n + i] << 8)
    out[i] = (i < stride ? 0 : out[i - stride]) + ((code >> 1) ^ -(code & 1))
  }
}

// Compact colour-only versions of the same fully dressed adult meshes. Two
// baked stances per look. Each hand socket comes from the raised wrist rig.
export function gatherModels(data: ArrayBuffer): Models {
  const bytes = new DataView(data).getUint32(0, true)
  const shapes = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, bytes))) as CrowdHeader[]
  const models: Models = new Map()
  let ptr = 4 + bytes
  for (const s of shapes) {
    if (!s.delta || s.n > 65535 || s.l > 65535 || s.l % 3) throw Error('街景人物数据格式不匹配。')
    const points = new Int16Array(s.n * 3)
    unpack(data, ptr, points, 3)
    ptr += points.byteLength
    const triangles = new Uint16Array(s.l)
    unpack(data, ptr, triangles, 1)
    ptr += triangles.byteLength
    const zones = new Uint8Array(data, ptr, s.n)
    ptr += zones.byteLength + (s.n % 2)
    models.set(s.index * 2 + s.pose, { ...s, points, triangles, zones })
  }
  if (ptr !== data.byteLength || models.size !== 24) throw Error('街景人物资源不完整。')
  return models
}

let art: Promise<Models> | undefined
async function decode() {
  const mesh = import.meta.glob<string>('./gathering.mesh', { query: '?url&inline', import: 'default' })
  const url = await mesh['./gathering.mesh']()
  if (!url.startsWith('data:')) throw Error('未找到街景人物。')
  const raw = atob(url.slice(url.indexOf(',') + 1))
  const buf = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i)
  const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
  return gatherModels(await new Response(stream).arrayBuffer())
}
function models() {
  return (art ??= decode().catch((e) => {
    art = undefined
    throw e
  }))
}

function contacts(extras: Extra[]) {
  const shape = new T.BufferGeometry(),
    pos: number[] = [],
    color: number[] = [],
    indices: number[] = []
  for (const person of extras) {
    const { x, z } = person,
      y = ground(x, z) + 0.055
    const index = pos.length / 3
    pos.push(x, y, z)
    color.push(0.006, 0.003, 0.002, 0.63)
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7
      pos.push(x + Math.sin(a) * 0.49, y, z + Math.cos(a) * 0.409)
      color.push(0.006, 0.003, 0.002, 0)
      indices.push(index, index + 1 + i, index + 1 + ((i + 1) % 14))
    }
  }
  shape.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(color, 4))
  shape.setIndex(indices)
  const m = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true })
  return new T.Mesh(shape, m)
}

export function mountCrowd(
  world: World,
  changes: Trace[],
  occupied: number[],
  minute: number,
  invalidate: () => void,
  load: () => Promise<Models>,
) {
  const extras = crowdPlan(changes, occupied)
  const clock = { value: 0 }
  const root = new T.Group()
  root.name = 'Street gathering'
  let disposed = false
  async function prepare() {
    if (!extras.length) return
    const models = await load()
    if (disposed) return
    // One draw for all bodies, clothing and carried objects at a landmark,
    // one for their contact shadows. Distant sites can be culled separately.
    for (const site of new Set(extras.map((e) => e.site))) {
      const members = extras.filter((e) => e.site === site)
      const mesh = streetPortraits(members, models, clock, hourOf(minute).night)
      mesh.name = 'Gathering at ' + site
      root.add(mesh, contacts(members))
    }
    world.scene.add(root)
    world.renderer.shadowMap.needsUpdate = true
    invalidate()
  }
  function update(seconds: number) {
    if (!disposed) clock.value = seconds
  }
  function dispose() {
    if (disposed) return
    disposed = true
    if (root.children.length) {
      root.removeFromParent()
      disposeTree(root)
      root.clear()
      world.renderer.shadowMap.needsUpdate = true
    }
  }
  const ready = prepare().catch(() => dispose())
  return { update, dispose, ready }
}

export function gathering(
  world: World,
  changes: Trace[],
  occupied: number[],
  minute: number,
  invalidate: () => void,
) {
  return mountCrowd(world, changes, occupied, minute, invalidate, models)
}

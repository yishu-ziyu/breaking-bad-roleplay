import * as T from 'three'
import { MeshoptSimplifier as M } from 'three/examples/jsm/libs/meshopt_simplifier.module.js'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import { gzipSync, gunzipSync } from 'node:zlib'
import { dress, perform, freeActor } from '../../../src/crossroads/world/people.ts'
import { readRig } from '../../../src/crossroads/world/rig.ts'
// The two crowd poses use the live wardrobe, rig, facial motion and cup socket.
// No texture data or rendering context is needed. Keep the full cast untouched.
const { values } = parseArgs({
  options: { cast: { type: 'string' }, out: { type: 'string' } },
})
if (!values.out?.trim())
  throw Error('Pass --out <build directory> [--cast <directory of numbered .mesh files>]')
const cast = values.cast
  ? resolve(values.cast)
  : fileURLToPath(new URL('../../../src/crossroads/world/cast/', import.meta.url))
const destination = join(resolve(values.out), 'gathering.mesh')
if (existsSync(destination)) throw Error('gathering.mesh already exists. Choose a new --out directory.')
const budget = { footwear: 287, skin: 1470, hair: 731, outfit: 1124, eyes: 212, brows: 54 }

// Delta and zigzag encode each coordinate separately. High bytes go in a
// second plane. See src/crossroads/world/gathering.ts for the inverse.
function pack(array, stride) {
  const n = array.length,
    out = Buffer.alloc(n * 2)
  for (let i = 0; i < n; i++) {
    const d = ((array[i] - (array[i - stride] ?? 0)) << 16) >> 16
    const code = (d << 1) ^ (d >> 15)
    out[i] = code & 255
    out[n + i] = code >> 8
  }
  return out
}

// Assign a colour to every sewn piece before decimation. Distinct skirt,
// trouser and shirt hems survive even when a coarse triangle crosses the waist.
function wardrobe(points, indices) {
  const parent = Array.from({ length: points.length / 3 }, (_, i) => i)
  function group(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  for (let t = 0; t < indices.length; t += 3) {
    const r = group(indices[t])
    parent[group(indices[t + 1])] = r
    parent[group(indices[t + 2])] = r
  }
  const low = new Float32Array(parent.length).fill(2)
  for (let i = 0; i < parent.length; i++) low[group(i)] = Math.min(low[group(i)], points[3 * i + 1])
  return parent.map((_, i) => (low[group(i)] > 0.81 ? 2 : 3))
}
function bake(p, rig, i, pose) {
  const hand = i % 3 ? 'L' : 'R'
  const angle = (((i * 37) % 21) - 10) * 0.028
  perform(p, {
    time: 1.57 + i * 0.348,
    move: 0,
    stride: 0,
    talk: 0,
    mood: i % 2 ? 'still' : 'soft',
    pose: pose ? 'hold' : 'listen',
    progress: 1,
    gaze: angle,
    prop: pose ? 'cup' : undefined,
    hand,
    gesture: !pose && (i === 2 || i === 3 || i === 5 || i === 6) ? 0.8 + i * 0.052 : 0,
  })
  const b = p.body
  p.root.updateMatrixWorld(true)
  b.skeleton.update()
  const shape = b.geometry
  const position = shape.attributes.position,
    uv = shape.attributes.uv
  const pts = new Float32Array(rig.n * 3)
  const head = p.bones.head
  const eyes = p.bind['eye.L'].clone().sub(p.bind.head)
  eyes.x = 0
  const origin = head.localToWorld(eyes.clone())
  const q = head.getWorldQuaternion(new T.Quaternion())
  const rot = q.clone().invert()
  const v = new T.Vector3()
  for (let j = 0; j < rig.n; j++) b.getVertexPosition(j, v).toArray(pts, j * 3)
  const prop = p.root.getObjectByName('prop:cup')
  const a = prop ? prop.getWorldPosition(new T.Vector3()) : new T.Vector3()
  const idx = [],
    out = [],
    ids = []
  for (const g of rig.groups) {
    const total = budget[g.kind]
    if (!total) continue
    let f = rig.index.slice(g.start, g.start + g.count)
    if (g.kind === 'eyes') {
      const face = []
      for (let n = 0; n < f.length; n += 3) {
        if ((uv.getX(f[n]) + uv.getX(f[n + 1]) + uv.getX(f[n + 2])) / 3 < 0.88)
          face.push(f[n], f[n + 1], f[n + 2])
      }
      f = new Uint16Array(face)
    }
    // Weld UV seams in the colour-only LOD. Position welds are local to each part.
    const local = [],
      vtx = [],
      map = new Map(),
      source = []
    for (let j = 0; j < f.length; j++) {
      const n = f[j]
      const key = [0, 1, 2].map((a) => Math.round(pts[n * 3 + a] * 9000)).join(':')
      let id = map.get(key)
      if (id == null) {
        id = map.size
        map.set(key, id)
        vtx.push(pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2])
        source.push(n)
      }
      local.push(id)
    }
    const vec = new Float32Array(vtx)
    const panels = g.kind === 'outfit' ? wardrobe(vec, local) : null
    let [r] = M.simplify(new Uint32Array(local), vec, 3, Math.min(local.length, total * 3), 0.05, [
      'Permissive',
      'Prune',
      'RegularizeLight',
    ])
    if (r.length > total * 4.2)
      [r] = M.simplifySloppy(new Uint32Array(local), vec, 3, null, Math.min(local.length, total * 3), 0.08)
    const renumber = new Map()
    for (const n of r) {
      let num = renumber.get(n)
      if (num == null) {
        num = out.length / 3
        renumber.set(n, num)
        const orig = source[n]
        v.fromArray(vec, n * 3)
        out.push(...v.toArray().map((x) => Math.round(x * 14500)))
        const y = position.getY(orig) / p.eyeY
        let id = 0
        if (g.kind === 'skin') {
          const rel = v.clone().sub(origin).applyQuaternion(rot).multiplyScalar(1000)
          const lip = Math.abs(rel.y + (i % 2 ? 75 : 65)) < 5 && Math.abs(rel.x) < 19 && rel.z > 14
          id = lip ? 6 : 0
        }
        if (g.kind === 'eyes') id = 5
        if (g.kind === 'brows' || g.kind === 'hair') id = 1
        if (g.kind === 'footwear') id = 4
        if (g.kind === 'outfit') {
          id = panels[n]
          if (
            [7, 11].includes(i) &&
            Math.abs(position.getX(orig)) < 0.039 &&
            y > 0.808 &&
            position.getZ(orig) > 0.036
          )
            id = 7
          if (
            [7, 11].includes(i) &&
            Math.abs(position.getX(orig)) < 0.016 &&
            y > 0.794 &&
            position.getZ(orig) > 0.034
          )
            id = 8
          if (i === 1) id = 2
        }
        ids.push((Math.round(rig.ao[orig] / 17) << 4) | id)
      }
      idx.push(num)
    }
  }
  const round = (arr) => arr.toArray().map((x) => +x.toFixed(5))
  const meta = {
    index: i,
    pose,
    n: ids.length,
    l: idx.length,
    delta: true,
    eye: round(origin),
    q: round(q),
    prop: round(a),
  }

  if (ids.length > 65535) throw Error('Too many vertices for the 16-bit index buffer')
  const bytes = [pack(out, 3), pack(idx, 1), Buffer.from(ids)]
  if (ids.length % 2) bytes.push(Buffer.alloc(1))
  return { meta, bytes }
}

await M.ready
const packet = [],
  list = []
const texture = new T.Texture()
for (let i = 0; i < 12; i++) {
  const raw = gunzipSync(readFileSync(join(cast, i + '.mesh')))
  const rig = readRig(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  const person = dress(i, rig, () => texture)
  try {
    for (const pose of [0, 1]) {
      const part = bake(person, rig, i, pose)
      list.push(part.meta)
      packet.push(...part.bytes)
    }
  } finally {
    freeActor(person)
  }
}
texture.dispose()
let header = JSON.stringify(list)
if (header.length % 2) header += ' '
const first = Buffer.alloc(4)
first.writeUInt32LE(header.length)
const raw = Buffer.concat([first, Buffer.from(header), ...packet])
const mesh = gzipSync(raw, { level: 9 })
mkdirSync(resolve(values.out), { recursive: true })
writeFileSync(destination, mesh, { flag: 'wx' })
console.log('gathering.mesh', list.length, 'poses,', mesh.length, 'bytes')

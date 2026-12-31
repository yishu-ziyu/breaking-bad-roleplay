import * as T from 'three'
import type { Rig } from './rig.ts'
import { Chain, Frame, smooth, clamp } from './gesturesMotion.ts'
import type { Side } from './gesturesMotion.ts'

const X = new T.Vector3(1, 0, 0)
const TAU = 2 * Math.PI
const rollSamples = 48,
  maxHeel = 12,
  delta = 0.035

// Each pair of shoes has a different sole. Sample its support function once,
// then integrate the changing radius to roll heel to toe without sliding.
function contactProfile(rig: Rig, ankle: T.Vector3) {
  const y = new Float32Array(rollSamples)
  const z = new Float32Array(rollSamples)
  const footwear = rig.groups.find((g) => g.kind === 'footwear')!
  const vertices = new Set(rig.index.subarray(footwear.start, footwear.start + footwear.count))
  for (let k = 0; k < rollSamples; k++) {
    const a = delta * (k - maxHeel)
    const c = Math.cos(a),
      s = Math.sin(a)
    let h = 0
    for (const id of vertices) {
      const pos = rig.position
      if (pos[3 * id] < 0) continue
      h = Math.max(h, c * (ankle.y - pos[3 * id + 1] / 15000) + s * (pos[3 * id + 2] / 15000 - ankle.z))
    }
    y[k] = h
    if (k > 0) z[k] = z[k - 1] + delta * 0.5 * (y[k - 1] + h)
  }
  const origin = z[maxHeel]
  for (let k = 0; k < rollSamples; k++) z[k] -= origin
  return { y, z }
}
class Foot extends Chain {
  at: T.Vector3
  constructor(bones: Record<string, T.Bone>, rest: Record<string, T.Vector3>, s: Side) {
    super(bones, 'leg', s)
    this.at = rest['foot.' + s]
  }
  place(profile: ReturnType<typeof contactProfile>, phase: number, move: number, run: number, root: Frame) {
    this.start(root)
    const stance = 0.565 - 0.215 * run
    const distance = 1.32 + 1.08 * run
    let z = distance * (0.5 * stance - phase) - 0.031
    let pitch: number,
      rise = 0
    const lead = -0.21 - 0.09 * run
    const push = 0.63 + 0.32 * run
    if (phase < stance) {
      const t = phase / stance
      pitch = lead * (1 - smooth(t, 0, 0.22)) + push * smooth(t, 0.59, 1)
    } else {
      const t = (phase - stance) / (1 - stance)
      // Continue at ground velocity on both ends of the swing. Shorten the
      // return arc for a walk, fold the trailing leg when breaking into a run.
      const bend = t * (1 - t) * (1 - 2 * t)
      z = distance * (stance * (smooth(t) - 0.5) - (1 - stance) * bend) - 0.031
      const sweep = Math.sin(Math.PI * t)
      const early = smooth(t, 0, 0.36) * (1 - smooth(t, 0.36, 1))
      pitch = push + (lead - push) * smooth(t, 0.16, 0.95)
      rise = sweep * sweep * 0.064 + run * early * 0.172
      z -= run * early * 0.125
    }
    pitch *= move
    const sample = clamp(pitch / delta + maxHeel, 0, rollSamples - 1.01)
    const k = Math.floor(sample)
    const f = sample - k
    this.orientation.setFromAxisAngle(X, pitch)
    this.pole.set(0.14 * this.sign, 0, 1)
    this.target.set(
      this.at.x + move * (this.sign * (0.073 - 0.029 * run) - this.at.x),
      profile.y[k] + (profile.y[k + 1] - profile.y[k]) * f + move * rise,
      this.at.z + z * move + profile.z[k] + (profile.z[k + 1] - profile.z[k]) * f,
    )
    // Airborne targets that outrun the hip are already limited by the IK
    // reach. Never pull the pelvis towards a foot that hasn't landed yet.
    if (phase > stance) return 0
    const dx = this.origin.x - this.target.x,
      dz = this.origin.z - this.target.z
    const reach = this.span - 0.0018
    const maxHeight = Math.sqrt(Math.max(0, reach * reach - dx * dx - dz * dz))
    return this.origin.y - this.target.y - maxHeight
  }
}

export function locomotion(rig: Rig, bones: Record<string, T.Bone>, rest: Record<string, T.Vector3>) {
  const left = new Foot(bones, rest, 'L'),
    right = new Foot(bones, rest, 'R')
  const profile = contactProfile(rig, left.at)
  const hips = new Frame()
  return (stride: number, move: number, run: number) => {
    hips.set(bones.root)
    const phase = (((stride / TAU - 0.25) % 1) + 1) % 1
    const minimumLeft = left.place(profile, phase, move, run, hips)
    const minimumRight = right.place(profile, (phase + 0.5) % 1, move, run, hips)
    const bounce = (0.5 - 0.5 * Math.cos(2 * stride - 0.68 * run)) * move
    const heightCorrection = clamp((0.855 - left.span) * 0.16, 0, 0.024)
    const drop = Math.max(
      minimumLeft,
      minimumRight,
      0.008 + move * (0.007 + 0.025 * run) + bounce * (0.057 + 0.009 * run + heightCorrection),
    )
    bones.root.position.y -= drop
    hips.point.y -= drop
    left.origin.y -= drop
    right.origin.y -= drop
    left.solve(hips)
    right.solve(hips)
  }
}

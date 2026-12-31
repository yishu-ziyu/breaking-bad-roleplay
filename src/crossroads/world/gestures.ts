import * as T from 'three'
import type { Acting, PlayerFigure, Pose } from './people.ts'
import { handObject } from './handheld.ts'
import { Chain, Frame, clamp, smooth } from './gesturesMotion.ts'
import type { Side } from './gesturesMotion.ts'
import type { PropKind } from '../ensemble.ts'

const turn = new T.Quaternion()
const half = Math.PI * 0.5
const by = new T.Vector3(0, 1, 0)
const bx = new T.Vector3(1, 0, 0)
const bz = new T.Vector3(0, 0, 1)
const reachSet = new Set<Pose>(['offer', 'hold', 'call', 'refuse', 'point'])

class Arm extends Chain {
  shoulder = new Frame()
  palm = new T.Vector3()
  axis = new T.Vector3()
  cross = new T.Vector3()
  align = new T.Matrix4()
  lift = new T.Vector3()
  scale: number
  thumb: T.Bone[]
  fingers: T.Bone[][]
  clavicle: T.Bone
  constructor(bones: Record<string, T.Bone>, side: Side) {
    super(bones, 'arm', side)
    this.clavicle = bones['clavicle.' + side]
    const phalanges = (i: number) => [1, 2, 3].map((n) => bones['finger' + i + '-' + n + '.' + side])
    this.fingers = [2, 3, 4, 5].map(phalanges)
    this.thumb = phalanges(1)
    this.scale = this.fingers[1][0].position.length() * 10
  }
  // Point -Y at the fingertips and the inside of the hand towards the
  // specified palm normal. This naturally mirrors thumb and knuckles.
  aim(x: number, y: number, z: number, px: number, py: number, pz: number) {
    this.axis.set(-x * this.sign, -y, -z).normalize()
    this.palm.set(-px, -py * this.sign, -pz * this.sign).normalize()
    this.cross.crossVectors(this.palm, this.axis).normalize()
    this.palm.crossVectors(this.axis, this.cross)
    this.align.makeBasis(this.palm, this.axis, this.cross)
    this.orientation.setFromRotationMatrix(this.align)
  }
  relax(a: Acting, pressure: number, sideLead: boolean, breath: number, slot: number) {
    const d = this.sign,
      walk = clamp(a.move),
      speed = clamp(a.run ?? 0)
    const swing = d * walk * Math.sin(a.stride)
    const talk = clamp(a.talk)
    const phase = slot * 1.37 + a.time
    const tic = Math.sin(phase * 2.52) + 0.42 * Math.sin(phase * 4.37)
    const reach =
      (1 - walk) *
      ((a.gesture ?? 0) * (sideLead ? 0.94 : 0.18) + talk * (sideLead ? 0.18 : 0.074) * (0.71 + 0.27 * tic))
    const stiffness = pressure * (1 - walk)
    this.clavicle.rotation.set(0, 0, d * (breath * 0.65 + stiffness * 0.042 + talk * 0.015 * tic))
    this.upper.rotation.set(
      0.031 + (0.292 + 0.254 * speed) * swing - 0.47 * reach - 0.026 * walk - 0.079 * walk * speed,
      d * (0.037 + 0.14 * walk * speed),
      d * (0.1 + 0.04 * walk + 0.07 * stiffness + 0.03 * reach),
    )
    this.lower.rotation.set(
      -0.16 -
        walk * (0.166 + 0.94 * speed) +
        0.23 * speed * swing -
        (0.66 + 0.11 * tic) * reach -
        0.14 * stiffness -
        0.045 * tic * (1 - walk),
      -d * (0.11 + reach * 0.41 + speed * walk * 0.24),
      d * (0.021 + 0.034 * reach),
    )
    this.end.rotation.set(
      -0.023 + 0.037 * tic * reach - 0.043 * swing,
      d * (-0.124 + 0.54 * reach),
      d * (0.044 - 0.116 * reach),
    )
  }
  grasp(weight: number, pose: Pose, kind: PropKind | undefined, tension: number) {
    const d = this.sign
    const open = pose === 'refuse' || pose === 'speak' || (!kind && (pose === 'offer' || pose === 'hold'))
    const closed = kind === 'keys' || kind === 'bag'
    const flat = kind === 'photo' || kind === 'envelope' || kind === 'paper' || kind === 'cash'
    const phone = kind === 'phone',
      cup = kind === 'cup'
    const bent = kind === 'box' || kind === 'other'
    for (let f = 0; f < 4; f++) {
      const straight = open || (pose === 'point' && f === 0) || bent
      const inflect = pose === 'speak' ? f * 0.069 : 0
      const relax = 0.03 + 0.013 * f + tension * 0.28
      const curl = straight
        ? 0.54 - 0.04 * f - inflect
        : flat
          ? 0.22
          : closed
            ? -0.51
            : phone
              ? 0.145
              : cup
                ? -0.23
                : -0.77
      const middle = straight
        ? 0.21 - inflect * 0.81
        : flat
          ? -0.08
          : closed
            ? -0.9
            : phone
              ? -0.28
              : cup
                ? -0.6
                : -0.84
      const tip = straight ? 0.11 : flat ? -0.22 : closed ? -0.52 : phone ? -0.49 : cup ? -0.38 : -0.53
      const gather = (f - 1.3) * (straight ? -0.065 : -0.108)
      const spread = weight * (pose === 'refuse' ? 0.038 : -0.032)
      const bones = this.fingers[f]
      bones[0].rotation.set(gather + spread * (f - 1), d * 0.048, d * ((1 - weight) * -relax + weight * curl))
      bones[1].rotation.z = d * (-relax * (1 - weight) + weight * middle)
      bones[2].rotation.z = d * (-relax * 0.43 * (1 - weight) + weight * tip)
    }
    const pinch = flat || closed ? 1 : 0
    const point = pose === 'point' ? weight : 0
    this.thumb[0].rotation.set(
      0.07 + (open ? 0.05 : 0.13) * weight,
      d * (0.07 - pinch * 0.45 * weight),
      d * (0.49 - weight * (open ? 0.19 : 0.47)),
    )
    this.thumb[1].rotation.set(
      0.13 - pinch * 0.18 * weight,
      d * (-0.1 - pinch * 0.22 * weight),
      d * (0.28 - weight * (open ? 0.12 : 0.17)),
    )
    this.thumb[0].rotation.x += 0.71 * point
    this.thumb[0].rotation.y -= 0.08 * d * point
    this.thumb[1].rotation.x += 0.31 * point
    this.thumb[2].rotation.z = d * (0.036 + weight * (phone ? 0.62 : 0.39) + 0.41 * point)
  }
  placeObject(item: T.Group, kind: PropKind, fraction: number, time: number) {
    const d = this.sign
    item.quaternion.identity()
    if (kind === 'phone') {
      item.position.set(-0.042 * d, -0.087, 0.007)
      item.quaternion.setFromAxisAngle(by, -d * half).multiply(turn.setFromAxisAngle(bz, Math.PI))
    } else if (kind === 'box' || kind === 'other') {
      item.position.set(-0.052 * d, -0.099, 0.002)
      item.quaternion.setFromAxisAngle(bz, d * half)
    } else {
      // Start with the label facing out across the back of the knuckles.
      item.quaternion.setFromAxisAngle(bz, d * half).multiply(turn.setFromAxisAngle(bx, half))
      if (kind === 'keys' || kind === 'bag') {
        const wiggle = Math.sin(time * 3.4) * (0.029 + 0.18 * (1 - fraction))
        item.quaternion.multiply(turn.setFromAxisAngle(bz, d * wiggle))
        item.position.set(-0.048 * d, -0.113, 0.008)
      } else if (kind === 'cup') item.position.set(-0.061 * d, -0.095, 0.003)
      else {
        item.position.set(-0.048 * d, -(kind === 'photo' ? 0.138 : 0.153), 0.021)
        item.quaternion.premultiply(turn.setFromAxisAngle(bz, -d * 0.16))
      }
    }
    item.position.multiplyScalar(this.scale)
    item.scale.setScalar(0.001 * this.scale)
  }
  private wristFrame = new T.Quaternion()
  private upright = new T.Vector3()
  private localUp = new T.Vector3()
  steady(item: T.Group, kind: PropKind, chest: Frame, a: Acting) {
    if (kind !== 'cup' && kind !== 'bag' && kind !== 'keys' && kind !== 'box' && kind !== 'other') return
    this.wristFrame
      .copy(chest.q)
      .multiply(this.clavicle.quaternion)
      .multiply(this.upper.quaternion)
      .multiply(this.lower.quaternion)
      .multiply(this.end.quaternion)
      .invert()
    const travel = clamp(a.progress ?? 1)
    const pulse = Math.sin(Math.PI * travel)
    const loose = kind === 'bag' || kind === 'keys'
    const bob = loose ? 0.021 * Math.sin(a.time * 2.82) : 0.003
    this.upright
      .set(bob, 1, loose ? pulse * 0.187 * Math.sin(travel * 8.7) : pulse * 0.032)
      .normalize()
      .applyQuaternion(this.wristFrame)
    this.localUp.copy(by).applyQuaternion(item.quaternion)
    item.quaternion.premultiply(turn.setFromUnitVectors(this.localUp, this.upright))
  }
  act(
    p: PlayerFigure,
    a: Acting,
    pose: Pose,
    kind: PropKind | undefined,
    spine: Frame,
    face: Frame,
    item: T.Group | undefined,
    weight: number,
  ) {
    const { sign: d } = this,
      { eyeY, bind, index } = p
    const t = a.time
    const offering = pose === 'offer',
      calling = pose === 'call'
    const step = clamp(a.progress ?? 1)
    const impulse = Math.sin(Math.PI * step)
    const ease = 0.015 * Math.sin(3.17 * t + index * 0.7) + 0.009 * Math.cos(2.13 * t)
    const height = Math.min(0.253, eyeY - bind['upperarm01.L'].y)
    const length = this.span
    const branch = Math.sin(t * 2.21 + index)
    this.clavicle.rotation.z += d * (0.075 + (calling ? 0.055 : 0)) * weight
    this.clavicle.rotation.y -= d * (offering ? 0.24 : calling ? 0.148 : 0.103) * weight
    this.shoulder.set(this.clavicle, spine)
    this.start(this.shoulder)
    this.pole.set(0.49 * d, -1, -0.16)
    if (calling && item) {
      this.aim(-0.075, 0.665, -0.743, -1, -0.05, 0.06)
      this.orientation.premultiply(face.q)
      this.target.copy(bind['eye.L']).sub(bind.head)
      this.target.x = d * (index === 0 || index === 6 || index === 10 ? 0.096 : 0.0875)
      this.target.y -= 0.054 + 0.006 * impulse
      this.target.z -= 0.011
      this.target.applyQuaternion(face.q).add(face.point)
      this.lift.copy(item.position).applyQuaternion(this.orientation)
      this.target.sub(this.lift)
      this.pole.set(0.12 * d, -1, 0.75)
    } else {
      const sway = spine.point.x
      const beat = 0.007 * branch * clamp(a.talk) + 0.01 * impulse
      let x: number,
        y = offering ? 0.061 : 0.12,
        z = offering ? 0.775 : 0.46
      if (pose === 'speak') {
        const insist = a.mood === 'anger' || a.mood === 'resolve'
        const retreat = a.mood === 'wary' || a.mood === 'shock'
        const tendency = index % 4
        x = retreat ? 0.165 : 0.094 + 0.059 * (tendency / 3) + 0.031 * branch
        z = retreat ? 0.404 : insist ? 0.68 : 0.5
        y = retreat ? 0.094 : 0.051 + 0.024 * tendency + 0.023 * branch
        if (retreat) this.aim(-0.59, 0.68, 0.47, -0.31, 0.13, 0.97)
        else if (insist) this.aim(-0.52, 0.38, 0.83, -0.83, 0.08, -0.47)
        else if (tendency === 2 || tendency === 1) this.aim(-0.62, 0.74, 0.32, -0.25, 0.15, -0.89)
        else this.aim(-0.71, 0.51, 0.47, 0.56, 0.78, 0.33)
      } else if (pose === 'refuse') {
        x = 0.17 + ease + impulse * 0.062
        z = 0.604
        y = 0.059
        this.aim(0.13, 0.988, 0.06, 0.06, 0.02, 1)
        this.pole.set(0.35 * d, -1, -0.14)
      } else if (pose === 'point') {
        x = 0.118 + 0.025 * branch
        y = 0.009
        z = 0.92
        this.aim(-0.182, 0.09, 1, -1, 0.24, 0.13)
      } else if (kind === 'cup' || kind === 'keys' || kind === 'bag') {
        x = offering ? 0.145 : 0.108
        y = kind === 'bag' ? -0.033 + 0.012 * branch : kind === 'keys' ? 0.011 : 0.052
        this.aim(-0.65, 0, 0.77, -0.77, 0, -0.65)
      } else if (kind === 'box' || kind === 'other' || !kind) {
        x = offering ? 0.111 : 0.098
        y = 0.083
        this.aim(-0.44, 0.025, 0.897, 0.06, 1, 0)
      } else if (kind === 'phone') {
        x = 0.165
        z = offering ? 0.8 : 0.48
        y = 0.095
        this.aim(-0.17, 0.86, 0.482, -0.83, 0.42, -0.7)
      } else {
        x = 0.122
        this.aim(-0.78, 0.17, 0.65, -0.56, 0.29, -0.73)
      }
      this.target.set(sway + x * d, eyeY - height - y + beat + ease * 0.32, z * length + this.origin.z + beat)
    }
    this.solve(this.shoulder, weight)
  }
}

export function gestures(bones: Record<string, T.Bone>) {
  const hips = new Frame(),
    trunk = new Frame(),
    chest = new Frame(),
    neck = new Frame(),
    head = new Frame()
  const left = new Arm(bones, 'L'),
    right = new Arm(bones, 'R')
  const model = handObject()
  function update(p: PlayerFigure, a: Acting, breath: number, pressure: number) {
    const pose = a.pose ?? (a.mood === 'phone' ? 'call' : a.prop ? 'hold' : a.talk ? 'speak' : 'listen')
    const main = a.hand === 'R' || (!a.hand && p.root.rotation.y > 0.22) ? right : left
    const other = main === left ? right : left
    const kind = pose === 'call' ? 'phone' : a.prop
    const free = pose === 'point' || pose === 'refuse'
    const active = free ? other : main
    const item = model.get(kind, active.end)
    const step = clamp(a.progress ?? 1)
    const wt = smooth(step, 0.05, 0.77) * (1 - clamp(a.move))
    // One emphasis per utterance. Timing follows the speaker's entrance
    // rather than an endless shoulder loop. The rest of the line can breathe.
    const elapsed = a.elapsed ?? 0
    const lead = 0.11 + 0.063 * (p.index % 5)
    const cue = smooth(elapsed, lead, lead + 0.61) * (1 - smooth(elapsed, lead + 1.035, lead + 1.94))
    const emphasis =
      pose === 'speak' && a.talk > 0 && a.mood !== 'dodge' && a.mood !== 'hurt'
        ? cue * smooth(a.talk, 0, 0.58) * (1 - clamp(a.move))
        : 0
    const release = free ? 1 - smooth(elapsed, 1.65, 2.97) : 1
    const tension = pressure * 0.34 + clamp(a.move) * (0.14 + 0.77 * (a.run ?? 0))
    main.relax(a, pressure, true, breath, p.index)
    other.relax(a, pressure, false, breath, p.index)
    hips.set(bones.root)
    trunk.set(bones.spine03, hips)
    chest.set(bones.spine01, trunk)
    neck.set(bones.neck01, chest)
    head.set(bones.head, neck)
    if (kind && item) active.placeObject(item, kind, step, a.time)
    for (const arm of [main, other]) {
      const held = arm === active ? kind : undefined
      const act =
        arm === main && reachSet.has(pose)
          ? pose
          : held
            ? 'hold'
            : emphasis > 0 && arm === main
              ? 'speak'
              : 'listen'
      const weight = act === 'speak' ? emphasis : wt
      const gesturePattern = p.index % 4
      const lineWeight = gesturePattern === 1 ? 0.76 : gesturePattern === 3 ? 0.69 : 0.95
      const w =
        act === 'listen'
          ? 0
          : act === 'speak'
            ? weight * lineWeight
            : arm === main
              ? weight * release
              : weight
      arm.grasp(held ? 1 : w, act, held, tension)
      if (w > 0) arm.act(p, a, act, held, chest, head, held ? item : undefined, w)
      if (held && item) arm.steady(item, held, chest, a)
    }
  }
  return { update, dispose: model.clear }
}

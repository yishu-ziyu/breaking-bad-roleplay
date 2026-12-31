import * as T from 'three'
import { geometry } from './rig.ts'
import type { Rig } from './rig.ts'
import { gestures } from './gestures.ts'
import { expression, tailor } from './gesturesFace.ts'
import { clamp, smooth } from './gesturesMotion.ts'
import { locomotion } from './gesturesGait.ts'
import type { Mood, PropKind } from '../ensemble.ts'
import { details } from './details.ts'
import { fabric } from './costume.ts'
import type { Pose } from './direction.ts'

export type PlayerFigure = ReturnType<typeof dress>
export type { Pose }
export type Acting = {
  /** Active play time in seconds. */
  time: number
  /** Locomotion and run blends in [0, 1]. */
  move: number
  run?: number
  /** Gait phase, advancing by PI radians for each step. */
  stride: number
  mood: Mood
  talk: number
  /** Horizontal attention relative to the torso, in radians. */
  gaze?: number
  /** Positive angles look down towards a shorter partner in a shared shot. */
  tiltToPartner?: number
  intensity?: number
  gesture?: number
  pose?: Pose
  prop?: PropKind
  /** Gesture attack in [0, 1]. Omit elapsed for a still or a reduced-motion shot. */
  progress?: number
  elapsed?: number
  line?: string
  hand?: 'L' | 'R'
}
type LoadMap = (name: string) => T.Texture

export function dress(index: number, rig: Rig, map: LoadMap) {
  const root = new T.Group()
  const shape = geometry(rig)
  const bones: Record<string, T.Bone> = {}
  const bind: Record<string, T.Vector3> = {}
  const joints: T.Bone[] = []
  const [, , ex, eyeY, ez] = rig.joints.find((j) => j[0] === 'eye.L')!
  const center = new T.Vector3(ex, eyeY, ez)
  tailor(shape, rig, index, center)
  const body = new T.SkinnedMesh(
    shape,
    rig.groups.map((g) => fabric(index, g, map, center)),
  )
  body.castShadow = true
  body.receiveShadow = true
  body.frustumCulled = false
  for (const [name, parent, x, y, z] of rig.joints) {
    const bone = new T.Bone()
    bone.name = name
    const pos = (bind[name] = new T.Vector3(x, y, z))
    bone.position.copy(pos)
    if (parent >= 0) {
      bone.position.sub(bind[rig.joints[parent][0]])
      joints[parent].add(bone)
    } else body.add(bone)
    bones[name] = bone
    joints.push(bone)
  }
  body.updateMatrixWorld(true)
  body.bind(new T.Skeleton(joints))
  root.add(body)
  const releaseDetails = details(index, center, bind.head, bones)
  const gait = locomotion(rig, bones, bind)
  const hands = gestures(bones)
  return { index, root, body, bones, bind, eyeY, releaseDetails, gait, hands, phase: (index * 1.83) % 7 }
}
export function freeActor(p: PlayerFigure) {
  p.root.removeFromParent()
  p.hands.dispose()
  p.releaseDetails()
  p.body.skeleton.dispose()
  p.body.geometry.dispose()
  p.body.material.forEach((m) => m.dispose())
}

// All rotations are relative to an individual rest pose, in metres. Both
// shoulders counter-rotate the hips. Feet lift on the return half of each step.
export function perform(p: PlayerFigure, a: Acting) {
  const { bones: b, index, bind, phase: ph } = p
  const time = a.time,
    step = clamp(a.progress ?? 1)
  const walk = clamp(a.move),
    stride = a.stride,
    run = clamp(a.run ?? 0)
  const talking = clamp(a.talk)
  const strength = clamp(a.intensity ?? 1) * (0.52 + 0.48 * smooth(step, 0, 0.68))
  const mood = (m: Mood) => (a.mood === m ? strength : 0)
  const warm = mood('soft') * 0.49 + mood('smile'),
    angry = mood('anger'),
    fear = mood('wary')
  const shy = mood('dodge'),
    down = mood('hurt'),
    stun = mood('shock'),
    firm = mood('resolve')
  const age = index === 7 || index === 10 ? 1 : 0
  const cycle = Math.sin(stride),
    sway = walk * Math.cos(stride)
  const quiet = 1 - walk
  const phasing = time * (1.49 + 0.087 * (index % 4)) + ph
  const pulse = Math.sin(phasing + 0.19 * Math.sin(0.643 * time))
  const breath = (pulse + 0.108 * Math.sin(2 * phasing)) * 0.0102 * quiet
  const beat = Math.sin(3.83 * time + ph)
  const glance = Math.sin(time * 0.85 + ph) * 0.011
  const lean = fear * 0.045 + down * 0.105 + angry * 0.061 - firm * 0.032 + age * 0.042
  const nod = talking * (0.024 * Math.sin(5.9 * time + ph) + 0.017 * Math.sin(3.1 * time + ph))
  const shift = quiet * (0.011 * Math.sin(0.75 * time + ph) + 0.005 * Math.sin(0.357 * time + ph * 0.7))
  const side = index % 2 ? 1 : -1
  const gaze = clamp(a.gaze ?? 0, -1.32, 1.32) + glance
  const oldTilt = age * 0.034
  const attention = clamp(a.tiltToPartner ?? 0,-.44,.44)
  const headTurn = a.pose === 'leave' ? side * smooth(step, 0.08, 0.82) : 0
  const refusal = a.pose === 'refuse' ? Math.sin(step * Math.PI) * Math.sin(step * 10.5) : 0
  const receiver = a.pose === 'call' || (!a.pose && a.mood === 'phone')
  const phone = receiver
    ? (a.hand === 'R' || (!a.hand && p.root.rotation.y > 0.22) ? -1 : 1) * smooth(step, 0.44, 0.83)
    : 0
  const reading = a.pose === 'offer' || a.pose === 'hold' ? Math.sin(Math.PI * smooth(step, 0, 0.87)) : 0
  const startle = stun * Math.sin(Math.PI * smooth(step, 0.04, 0.86))
  const listen = a.pose === 'listen' ? 0.046 * Math.sin(Math.PI * smooth(step, 0.24, 0.86)) : 0
  b.root.position.copy(bind.root)
  b.root.position.y += breath * 0.13
  b.root.position.x += -0.028 * sway + shift * 0.76
  b.root.rotation.set(0.014, -walk * cycle * (0.125 + 0.068 * run), sway * 0.025 - shift * 0.52)
  p.gait(stride, walk, run)
  b.spine03.rotation.set(
    0.011 + lean * 0.55 + walk * 0.055 - startle * 0.038,
    shift * 1.8 + headTurn * 0.24,
    -shift * 1.48 + side * 0.008,
  )
  b.spine01.rotation.set(
    -0.018 + lean * 0.48 + breath + run * walk * 0.115,
    cycle * (0.23 + 0.12 * run) * walk + 0.014 * beat * quiet + headTurn * 0.31,
    -0.03 * sway + shift * 1.12 - 0.026 * phone,
  )
  b.neck01.rotation.set(
    attention * .21 + lean * 0.35 + nod * 0.61 + breath,
    -glance + 0.21 * gaze - 0.093 * walk * cycle,
    side * 0.016 - 0.026 * phone,
  )
  const avert = shy * (0.23 + 0.132 * Math.cos(time * 1.74)) + fear * 0.055
  b.head.rotation.set(
    attention * .44 + 0.006 -
      oldTilt -
      lean * 0.65 +
      down * 0.162 +
      angry * 0.08 +
      shy * 0.15 -
      stun * 0.073 +
      nod +
      glance +
      reading * 0.088 +
      listen -
      startle * 0.075 -
      0.108 * run * walk,
    gaze * 0.53 + avert * side + glance * 1.6 + headTurn * 0.42 + refusal * 0.108,
    -0.012 + glance + 0.064 * warm * side - 0.048 * fear * side - shift * 0.91 - 0.074 * phone,
  )
  p.hands.update(p, a, breath, angry * 0.84 + firm * 0.39 + fear * 0.34)
  expression(p, a, reading, headTurn, talking, strength)
}

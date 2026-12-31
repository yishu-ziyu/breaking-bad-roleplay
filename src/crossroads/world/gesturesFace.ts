import * as T from 'three'
import type { Acting, PlayerFigure } from './people.ts'
import type { Rig } from './rig.ts'
import { clamp, smooth } from './gesturesMotion.ts'

// Rest measurements in mm, relative to each character's eyes: closed lip
// seam and upper incisors. The variation is important for elderly faces.
const seams = [65.1, 75.8, 63.4, 71.8, 67.3, 75.2, 65.1, 75.6, 65.2, 77.8, 62.1, 78.7]
const depths = [22.5, 19.2, 27.9, 20.4, 15.8, 23.7, 22.3, 14.8, 21.5, 18.3, 21.8, 17.5]
export function mouthLine(index: number) {
  return new T.Vector2(seams[index], depths[index])
}

export function tailor(shape: T.BufferGeometry, rig: Rig, index: number, center: T.Vector3) {
  const pos = shape.getAttribute('position'),
    vertexColor = shape.getAttribute('color')
  const morphs = shape.morphAttributes.position!
  const lower = morphs.find((g) => g.name === 'talk')!
  const smile = morphs.find((g) => g.name === 'smile')!
  const blink = morphs.find((g) => g.name === 'blink')!
  const brow = morphs.find((g) => g.name === 'brow')!
  const range = (kind: string) => {
    const g = rig.groups.find((g) => g.kind === kind)!
    return new Set(rig.index.subarray(g.start, g.start + g.count))
  }
  const shortSleeve = index === 2 || index === 3 || index === 4 || index === 5 || index === 8
  const forearm = new T.Vector3()
  const locate = (name: string) => {
    const [, , x, y, z] = rig.joints.find((j) => j[0] === name)!
    return new T.Vector3(x, y, z)
  }
  const shoulder = locate('upperarm01.L')
  const axis = locate('lowerarm01.L').sub(shoulder).normalize()

  // A rounded vowel needs lip compression as well as jaw rotation. Build
  // the extra morph in bind space once, never moving a texture in screen space.
  const purse = new T.BufferAttribute(new Float32Array(rig.n * 3), 3)
  purse.name = 'purse'
  const close = seams[index]
  for (const i of range('skin')) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    if (shortSleeve && Math.abs(x) > 0.12 && y > shoulder.y - 0.24) {
      // Remove sleeve overlap through its seam allowance. No change to the
      // uncovered elbows or the shared mesh used by other instances.
      forearm.set(Math.abs(x), y, z).sub(shoulder)
      const h = forearm.dot(axis)
      const fit = 0.32 * (1 - smooth(h, 0.064, index === 3 || index === 5 ? 0.193 : 0.136))
      forearm.addScaledVector(axis, -h)
      if (forearm.length() < 0.102)
        pos.setXYZ(i, x - Math.sign(x) * fit * forearm.x, y - fit * forearm.y, z - fit * forearm.z)
    }
    if (shortSleeve && Math.abs(x) > 0.081 && y > shoulder.y - 0.044) {
      pos.setY(
        i,
        pos.getY(i) -
          0.015 * smooth(Math.abs(x), 0.081, 0.13) * smooth(y, shoulder.y - 0.044, shoulder.y + 0.027),
      )
    }
    if (y < center.y - 0.14) continue
    const lx = x * 1000,
      ly = (y - center.y) * 1000,
      lz = (z - center.z) * 1000
    const mouth = ly + close
    const radial = Math.hypot(lx / 33, mouth / 19)
    const front = smooth(lz, depths[index] - 5, depths[index] + 5)
    const lip = (1 - smooth(radial, 0.38, 1.35)) * front
    const corner = (1 - smooth(Math.hypot((Math.abs(lx) - 18) / 14, mouth / 12), 0, 1.5)) * front
    if (lip > 0.001) {
      purse.setXYZ(i, -0.00039 * lx * lip, -0.000044 * mouth * lip, 0.0045 * lip)
      // Keep the bottom lip rounded when the hinge opens.
      lower.setZ(i, lower.getZ(i) * (1 - 0.35 * lip))
    }
    const tilt = (index % 3 === 1 ? -1 : 1) * Math.sign(lx)
    const cheek =
      (1 - smooth(Math.hypot((Math.abs(lx) - 41) / 15, (ly + 27) / 15), 0.38, 1.94)) * smooth(lz, -13, 8)
    smile.setXYZ(
      i,
      smile.getX(i) * (1 + 0.24 * tilt),
      smile.getY(i) * (1 + 0.23 * tilt) + corner * 0.0014 + cheek * 0.0023,
      smile.getZ(i) + cheek * 0.0009,
    )
    const rim = smooth(-blink.getY(i), 0.005, 0.0105)
    if (rim > 0) {
      const shade = 1 - rim * (index % 2 === 0 ? 0.63 : 0.42)
      vertexColor.setXYZ(
        i,
        vertexColor.getX(i) * shade,
        vertexColor.getY(i) * shade,
        vertexColor.getZ(i) * shade,
      )
    }
  }
  for (const i of range('teeth')) {
    const dy = lower.getY(i)
    pos.setY(i, pos.getY(i) - (dy < -0.002 ? 0.0038 : 0.00405))
    if (dy < -0.002) lower.setY(i, dy * 1.18)
  }
  for (const i of range('brows')) {
    // Hairline lift varies from one brow to the other.
    const outside = Math.sign(pos.getX(i)) * (index % 2 === 0 ? 1 : -1)
    const inner = 1 - smooth(Math.abs(pos.getX(i)), 0.015, 0.05)
    pos.setY(i, pos.getY(i) + inner * (index % 2 === 0 ? 0.0019 : 0.00079))
    brow.setY(i, brow.getY(i) * (1 + 0.33 * outside))
  }
  if (index === 0 || index === 10) {
    // Fit the bangs to the forehead arc and lower the side locks. Preserve
    // the part at the crown and the separate contour on the far cheek.
    for (const i of range('hair')) {
      const x = pos.getX(i),
        y = pos.getY(i) - center.y,
        z = pos.getZ(i) - center.z
      const fringe =
        smooth(z, -0.064, 0.018) *
        (1 - smooth(index === 0 ? x : -x, 0.02, 0.066)) *
        (1 - 0.32 * smooth(y, 0.05, 0.095))
      const low = 1 - smooth(y, 0.01, 0.048)
      const radius = Math.hypot(x / 0.092, (y - 0.017) / 0.112, (z + 0.075) / 0.119)
      const ratio = 1 - (1 - 1 / Math.max(1, radius) ** 0.82) * fringe
      pos.setXYZ(
        i,
        x * ratio,
        center.y + 0.017 + (y - 0.017) * ratio - fringe * (0.006 + low * 0.036),
        center.z - 0.075 + (z + 0.075) * ratio - fringe * 0.0045,
      )
    }
  }
  morphs.push(purse)
}

const cadence = [0.95, 0.9, 0.84, 1.11, 1.04, 0.93, 1.02, 0.81, 1.13, 0.88, 0.87, 1.06]
// Per-rig eye corrections align the iris with the lid opening at rest.
const eyePitch = [0.045, 0.024, 0.043, 0.068, 0.054, 0.057, 0.057, 0.014, 0.057, 0.021, 0.014, 0.065]
const eyeSpread = [0.019, 0.094, 0.014, 0.128, 0.037, 0.116, 0.023, 0.03, 0.026, 0.079, 0.02, 0.063]
const softLids = [0.042, 0.013, 0.065, 0.022, 0.032, 0.047, 0.022, 0.025, 0.063, 0.023, 0.038, 0.036]
const pulse = (x: number, n: number, width: number) => Math.exp(-(((x - n) / width) ** 2))

const breaks = /[，、。！？：；…—,.!?:;\s]/
// This follows the displayed line's timing, not a recorded voice. Treat
// adjacent punctuation as one unbroken breath even at the fastest pace.
function delivery(line: string | undefined, elapsed: number | undefined) {
  if (!line || elapsed === undefined) return { silence: 0, question: 0, hesitate: 0 }
  const length = clamp(line.length * 0.15 + 0.23, 0.95, 4.95) - 0.18
  const cursor = Math.min(line.length - 0.001, Math.max(0, ((elapsed - 0.18) / length) * line.length))
  const pos = Math.floor(cursor),
    fraction = cursor - pos
  const letter = line[pos]
  const up = breaks.test(line[pos - 1] ?? '') ? 1 : smooth(fraction, 0, 0.17)
  const down = breaks.test(line[pos + 1] ?? '') ? 1 : 1 - smooth(fraction, 0.82, 1)
  const silence = breaks.test(letter) ? up * down : 0
  const untilQuestion = line.slice(pos, pos + 3).search(/[？?]/)
  const question = untilQuestion === 1 ? 0.18 : untilQuestion === 2 ? 0.095 : 0
  return { silence, question, hesitate: letter === '…' || letter === '—' ? silence : 0 }
}

export function expression(
  p: PlayerFigure,
  a: Acting,
  read: number,
  turned: number,
  talk: number,
  energy: number,
) {
  const t = a.time,
    f = p.phase,
    id = p.index
  const play = t * cadence[id]
  const side = id % 2 ? 1 : -1
  const mood = a.mood
  const weight = (v: Acting['mood']) => (mood === v ? energy : 0)
  const nervous = weight('wary'),
    joy = weight('smile'),
    sad = weight('hurt'),
    shock = weight('shock')
  const avoid = weight('dodge'),
    rage = weight('anger'),
    gentle = weight('soft')
  const held = weight('resolve')
  const { silence, question, hesitate } = delivery(a.line, a.elapsed)
  const pauseGlance = hesitate * talk
  const duration = 3.35 + (id % 5) * 0.343
  const at = (play + 0.69 * f + 0.37 * Math.sin(t * 0.43 + f)) % duration
  const blink = smooth(at, 0.536, 0.596) * (1 - smooth(at, 0.627, 0.732))
  const doubled = (nervous + avoid) * pulse(at, 0.965, 0.049)
  const shift = 0.026 * Math.tanh(8 * Math.sin(0.75 * play + f)) + 0.012 * Math.sin(4 * t + 0.31 * f)
  const gaze = a.gaze ?? 0
  const dart = (0.16 * nervous + 0.28 * avoid) * side * (0.4 + 0.6 * Math.sin(play * 2 + 1.42 * f))
  const glanceDown =
    pauseGlance * 0.046 + read * 0.14 + sad * (0.1 + 0.035 * Math.sin(play * 1.52 + f)) + avoid * 0.11
  for (const name of ['L', 'R'] as const) {
    const d = name === 'L' ? 1 : -1
    p.bones['eye.' + name].rotation.set(
      eyePitch[id] + (a.tiltToPartner??0)*.35 + glanceDown - 0.011 * Math.sin(play * 1.44 + f) + 0.028 * blink - 0.013 * talk,
      gaze * 0.32 + shift + dart + turned * 0.061 - eyeSpread[id] * d,
      0,
    )
  }
  // Irregular Chinese syllable lengths, a moment of lip contact at each
  // closure, a softer breath between clauses. Silent characters stay silent.
  const phase = play * 4.11 + f + 0.108 * Math.sin(t * 4.7 + f) + 0.067 * Math.sin(play * 6.53)
  const syllable = phase % 1,
    count = Math.floor(phase)
  const pause = a.line ? 1 - silence : 1 - 0.99 * smooth(Math.sin(play * 2.14 + f), 0.878, 0.985)
  const vowel = smooth(syllable, 0.018, 0.37) * (1 - smooth(syllable, 0.49, 1))
  const pitch = (1 + Math.sin(count * 4.814 + f)) * 0.5
  const volume = 0.4 + 0.655 * pitch * pitch
  const lips = talk * pause * (0.017 + 0.983 * vowel)
  const inflection = Math.sin(4.27 * play + f)
  const shapes = p.body.morphTargetInfluences!,
    targets = p.body.morphTargetDictionary!
  const squint = 0.1 * gentle + 0.12 * joy + 0.093 * rage + 0.076 * avoid + 0.054 * sad - 0.12 * shock
  const narrow = Math.max(-0.04, softLids[id] + squint + 0.012 * Math.sin(2.38 * play))
  shapes[targets.blink] = narrow + (1 - narrow) * Math.max(blink, doubled)
  shapes[targets.talk] = 0.224 * shock + 0.033 * sad + lips * volume
  shapes[targets.purse] = 0.14 * held + 0.12 * nervous + 0.23 * rage + lips * (0.17 + 0.62 * (1 - pitch))
  shapes[targets.smile] =
    (0.65 + 0.085 * Math.sin(play * 2.84 + f)) * joy +
    gentle * 0.31 +
    talk * inflection * 0.065 -
    0.136 * rage -
    0.205 * sad
  shapes[targets.brow] =
    question * talk +
    shock * 0.87 +
    avoid * 0.21 +
    talk * Math.max(0, inflection) * 0.28 +
    0.04 * Math.sin(play * 1.7 + f) +
    nervous * 0.09
  shapes[targets.frown] = rage * 0.96 + nervous * 0.37 + held * 0.38 + sad * 0.18
  shapes[targets.inner] = pauseGlance * 0.13 + sad * 0.95 + nervous * 0.26 + gentle * 0.158 + avoid * 0.205
}

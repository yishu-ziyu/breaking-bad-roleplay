import * as T from 'three'

export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v))
export function smooth(v: number, start = 0, end = 1) {
  const u = clamp((v - start) / (end - start))
  return u * u * (3 - 2 * u)
}
export const sides = ['L', 'R'] as const
export type Side = (typeof sides)[number]

// Joint frames live in the actor's own coordinates. Turning the character or
// moving the camera never dislodges either the feet or a hand at the ear.
export class Frame {
  point = new T.Vector3()
  q = new T.Quaternion()
  set(joint: T.Bone, parent?: Frame) {
    this.point.copy(joint.position)
    this.q.copy(joint.quaternion)
    if (parent) {
      this.point.applyQuaternion(parent.q).add(parent.point)
      this.q.premultiply(parent.q)
    }
    return this
  }
}

// Closed-form two-link solve. The pole picks the side of the target axis
// swept by the knee or elbow. Use the actual limb lengths for this body.
export class Chain {
  upper: T.Bone
  lower: T.Bone
  end: T.Bone
  side: Side
  sign: number
  origin = new T.Vector3()
  target = new T.Vector3()
  pole = new T.Vector3()
  orientation = new T.Quaternion()
  private a: number
  private b: number
  private u = new T.Vector3()
  private v = new T.Vector3()
  private ray = new T.Vector3()
  private first = new T.Quaternion()
  private second = new T.Quaternion()
  private inverse = new T.Quaternion()
  private delta = new T.Quaternion()
  private twist = new T.Quaternion()
  private identity = new T.Quaternion()
  private arm: boolean
  private hinge = new T.Vector3()
  private yAxis = new T.Vector3()
  private zAxis = new T.Vector3()
  private axes = new T.Matrix4()
  private upperRestBasis = new T.Quaternion()
  private lowerRestBasis = new T.Quaternion()
  private upRest: T.Vector3
  private lowRest: T.Vector3
  constructor(bones: Record<string, T.Bone>, type: 'leg' | 'arm', side: Side) {
    this.arm = type === 'arm'
    this.side = side
    this.sign = side === 'L' ? 1 : -1
    this.upper = bones['upper' + type + '01.' + side]
    this.lower = bones['lower' + type + '01.' + side]
    this.end = bones[(type === 'leg' ? 'foot.' : 'wrist.') + side]
    this.a = this.lower.position.length()
    this.b = this.end.position.length()
    this.upRest = this.lower.position.clone().normalize()
    this.lowRest = this.end.position.clone().normalize()
    if (this.arm) {
      this.hingeRotation(this.upperRestBasis, this.upRest, this.hinge.set(1, 0, 0)).invert()
      this.hingeRotation(this.lowerRestBasis, this.lowRest, this.hinge.set(1, 0, 0)).invert()
    }
  }
  start(parent: Frame) {
    this.origin.copy(this.upper.position).applyQuaternion(parent.q).add(parent.point)
  }
  private hingeRotation(q: T.Quaternion, axis: T.Vector3, x: T.Vector3) {
    this.yAxis.copy(axis).negate()
    this.zAxis.crossVectors(x, this.yAxis).normalize()
    this.hinge.crossVectors(this.yAxis, this.zAxis)
    return q.setFromRotationMatrix(this.axes.makeBasis(this.hinge, this.yAxis, this.zAxis))
  }
  private roll(q: T.Quaternion, end: T.Quaternion, v: T.Vector3, weight: number) {
    const diff = this.delta.copy(q).invert().premultiply(end)
    const parallel = diff.x * v.x + diff.y * v.y + diff.z * v.z
    this.twist.set(parallel * v.x, parallel * v.y, parallel * v.z, diff.w).normalize()
    q.premultiply(this.twist.slerp(this.identity, 1 - weight))
  }
  get span() {
    return this.a + this.b
  }
  solve(parent: Frame, weight = 1) {
    const { a, b, ray, pole, u, v, first, second, inverse, upper, lower, end } = this
    ray.subVectors(this.target, this.origin)
    const d = clamp(ray.length(), Math.abs(a - b) + 0.0001, a + b - 0.0001)
    ray.normalize()
    pole.addScaledVector(ray, -pole.dot(ray)).normalize()
    const along = (a * a - b * b + d * d) / (2 * d)
    u.copy(ray)
      .multiplyScalar(along)
      .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
    v.copy(ray).multiplyScalar(d).sub(u).normalize()
    u.normalize()
    if (this.arm) {
      // Retain the elbow's hinge plane while the hand rises. A shortest-
      // arc rotation flips its twist near the ear when the forearm turns up.
      this.hinge.crossVectors(v, u).normalize()
      this.hingeRotation(first, u, this.hinge).multiply(this.upperRestBasis)
      this.hingeRotation(second, v, this.hinge).multiply(this.lowerRestBasis)
      this.roll(second, this.orientation, v, 0.72)
    } else {
      first.setFromUnitVectors(this.upRest, u)
      second.setFromUnitVectors(this.lowRest, v)
    }
    inverse.copy(parent.q).invert().multiply(first)
    upper.quaternion.slerp(inverse, weight)
    inverse.copy(first).invert().multiply(second)
    lower.quaternion.slerp(inverse, weight)
    inverse.copy(second).invert().multiply(this.orientation)
    end.quaternion.slerp(inverse, weight)
  }
}

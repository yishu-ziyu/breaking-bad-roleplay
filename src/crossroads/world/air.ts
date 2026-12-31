import * as T from 'three'
import { Kit, PI, TAU, seed } from './kit.ts'

export function atmosphere(scene: T.Scene) {
  const birds = new T.Group()
  const wings: T.Group[] = []
  const r = seed(453)
  for (let i = 0; i < 6; i++) {
    const bird = new T.Group()
    bird.position.set((r() - 0.5) * 6, r() * 2, (r() - 0.5) * 4)
    for (const d of [-1, 1]) {
      const wing = new Kit()
      wing.rock('#52494a', d * 0.221, 0, 0, 0.256, 0.032, 0.094, 0, true)
      const w = wing.done({ shadow: false })
      bird.add(w)
      wings.push(w)
    }
    birds.add(bird)
  }
  scene.add(birds)
  const particles = new T.BufferGeometry()
  const p = new Float32Array(280 * 3)
  for (let i = 0; i < p.length; i += 3) {
    p[i] = r() * 56 - 28
    p[i + 1] = r() * 6
    p[i + 2] = r() * 42 - 21
  }
  particles.setAttribute('position', new T.BufferAttribute(p, 3))
  const dust = new T.Points(
    particles,
    new T.PointsMaterial({
      color: 0xffe9ba,
      size: 1.6,
      sizeAttenuation: false,
      depthWrite: false,
      transparent: true,
      opacity: 0.62,
    }),
  )
  scene.add(dust)
  return (t: number) => {
    dust.position.x = Math.sin(t * 0.27) * 2.24
    dust.position.y = Math.cos(t * 0.54) * 0.46
    birds.position.set(16 * Math.cos(t * 0.185), 7 + Math.sin(t * 0.4), 12 * Math.sin(t * 0.185))
    birds.rotation.y = -t * 0.185
    wings.forEach(
      (wing, i) => (wing.rotation.z = Math.sin(t * 5.8 + Math.floor(i / 2) * 0.78) * (i % 2 ? 1 : -1) * 0.53),
    )
  }
}

export function marker(parent: T.Object3D, color: number, radius: number) {
  const ring = new T.Mesh(
    new T.RingGeometry(radius - 0.065, radius, 48),
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.91, side: T.DoubleSide, depthWrite: false }),
  )
  ring.rotation.x = -PI / 2
  ring.position.y = 0.094
  parent.add(ring)
  return ring
}
export function billboardLight(color: number, radius: number) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 64
  const c = cv.getContext('2d')!
  const gradient = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.31, 'rgba(255,255,255,.32)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = gradient
  c.beginPath()
  c.arc(32, 32, 32, 0, TAU)
  c.fill()
  const map = new T.CanvasTexture(cv)
  const light = new T.Sprite(
    new T.SpriteMaterial({ map, color, blending: T.AdditiveBlending, opacity: 0.74, depthWrite: false }),
  )
  light.scale.set(radius, radius, 1)
  return light
}

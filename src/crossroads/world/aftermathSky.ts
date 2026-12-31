import * as T from 'three'
import { place } from '../setting.ts'
import { cameraAngles } from './direction.ts'
import { Kit, PI, seed, TAU } from './kit.ts'
import { ground, chrome, flare, gold, iron, lots, red, teal, white } from './aftermathParts.ts'
import type { SetPiece } from './aftermathParts.ts'

// One transparent batch of camera-facing puffs. Each puff follows the same
// crosswind but expands, curls and fades independently as it rises.
export function smoke(s: SetPiece) {
  const r = seed(607)
  const k = new Kit()
  s.group.position.set(...lots[s.site].vent)
  const low = lots[s.site].vent[1] < 0.3
  if (low && s.site !== 'mesa') {
    k.box('#5c5b51', 0, 0.337, 0, 0.76, 0.81, 0.59)
    k.box('#393939', 0, 0.713, 0, 0.86, 0.107, 0.67)
    for (let i = 0; i < 5; i++) k.box('#2f3231', 0, 0.163 + 0.098 * i, 0.302, 0.54, 0.038, 0.043)
    for (let i = 0; i < 2; i++) k.box('#302a26', i * 0.34 - 0.17, 0.646, 0.036, 0.151, 0.287, 0.417)
  }
  const top = low && s.site !== 'mesa' ? 0.778 : 0
  for (let j = 0; j < 27; j++) {
    const a = r() * TAU,
      u = r() * (top ? 0.33 : 0.62)
    k.rock(
      j % 7 ? '#4d4542' : '#c6652b',
      Math.cos(a) * u,
      0.042 + top,
      Math.sin(a) * u,
      0.108,
      0.116,
      0.169,
      a,
      true,
    )
  }
  s.group.add(k.done())
  const embers = flare(s, [0, 0.174 + top, 0], 0xff782c, 1.085, 0.53, 2.15)
  const count = 21
  const cloud = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry(1, 1)
  cloud.setAttribute('position', plane.getAttribute('position'))
  cloud.setAttribute('uv', plane.getAttribute('uv'))
  cloud.setIndex(plane.getIndex())
  cloud.setAttribute(
    'phase',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: count }, (_, i) => i / count),
      1,
    ),
  )
  cloud.instanceCount = count
  cloud.boundingBox = new T.Box3(new T.Vector3(-2.5, -0.04, -2.9), new T.Vector3(5, 9.8, 3.6))
  cloud.boundingSphere = cloud.boundingBox.getBoundingSphere(new T.Sphere())
  const tick = { value: 0 }
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tick, night: { value: s.night } },
    vertexShader: `
      attribute float phase;
      uniform float tick;
      varying vec2 st;
      varying float heat, alpha;
      void main(){
        float u=fract(phase+tick*.134);
        float a=phase*41.34+tick*.73;
        vec3 point=vec3(2.27*u*u+.45*sin(a)*u, .26+7.24*u, .81*u+cos(a)*u*.59);
        vec4 eye=modelViewMatrix*vec4(point,1.);
        float radius=.86+3.74*u;
        eye.xy+=position.xy*radius;
        gl_Position=projectionMatrix*eye;
        st=mat2(cos(a),-sin(a),sin(a),cos(a))*(uv-.5);
        heat=1.-u;
        alpha=(1.-smoothstep(.21,1.,u))*smoothstep(0.,.105,u);
      }
    `,
    fragmentShader: `
      uniform float night;
      varying vec2 st;
      varying float heat,alpha;
      void main(){
        vec2 q=st*17.;
        float ragged=.46+.033*sin(q.x*2.4)*sin(q.y*1.7)+.06*sin(q.x+q.y);
        float f=1.-smoothstep(.083,ragged,length(st));
        vec3 C=mix(vec3(.231,.206,.194),vec3(.014,.013,.015),heat*heat*(3.-2.*heat))+vec3(.084,.091,.112)*night;
        gl_FragColor=vec4(C,alpha*f*.545);
        #include <colorspace_fragment>
      }
    `,
  })
  const plume = new T.Mesh(cloud, material)
  plume.position.y = top
  s.group.add(plume)
  s.animate.push((t) => {
    tick.value = t
    embers.material.opacity = 0.38 + 0.18 * s.night + 0.085 * Math.sin(5.6 * t) + 0.041 * Math.sin(7 * t)
  })
}

// The walking camera looks down. Project a small silhouette onto the road
// without enabling another shadow pass for the entire city on every frame.
function underWing() {
  const edge = [
    [0, 3.14],
    [0.24, 2.83],
    [0.33, 2.11],
    [0.34, 0.62],
    [3.4, -0.42],
    [3.34, -1.02],
    [0.32, -0.31],
    [0.15, -2.19],
    [1.37, -2.52],
    [1.27, -2.91],
    [0, -2.68],
  ]
  const outline = new T.Shape()
  outline.moveTo(0, -3.14)
  for (const [x, z] of edge) outline.lineTo(x, -z)
  for (const [x, z] of edge.reverse()) outline.lineTo(-x, -z)
  const shade = new T.Mesh(
    new T.ShapeGeometry(outline),
    new T.MeshBasicMaterial({
      color: 0x231819,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  shade.name = 'flight-shadow'
  shade.rotation.x = -PI / 2
  return shade
}

export function flyover(s: SetPiece) {
  const k = new Kit()
  const plane = new T.Group(),
    shadow = underWing()
  s.group.add(plane, shadow)
  // Fuselage, wing roots, tail plane and two underslung engines.
  k.cyl(white, 0, 0, 0, 0.336, 4.42, 0.356, 14, 0, PI / 2)
  k.cyl(white, 0, 0, 2.49, 0.354, 0.57, 0.201, 14, 0, PI / 2)
  k.ball(white, 0, -0.021, 2.716, 0.208, 0.221, 0.297)
  k.ball('#2c484d', 0, 0.157, 2.47, 0.306, 0.14, 0.216)
  k.cyl(white, 0, 0.058, -2.64, 0.113, 0.95, 0.35, 12, 0, PI / 2 + 0.12)
  k.box(teal, 0, 0.47, -2.56, 0.117, 1.19, 0.707, 0, -0.39)
  k.box(gold, 0, 0.815, -2.72, 0.128, 0.193, 0.668, 0, -0.39)
  for (const d of [-1, 1]) {
    k.bar(teal, [d * 0.331, -0.009, 2.13], [d * 0.331, -0.009, -2.11], 0.044)
    k.box('#ede7d5', d * 1.31, 0, -0.083, 2.18, 0.132, 0.901, 0.31 * d, 0, d * 0.034)
    k.box(white, d * 2.79, 0.076, -0.544, 1.07, 0.091, 0.599, 0.3 * d, 0, d * 0.085)
    k.box(red, d * 3.32, 0.217, -0.731, 0.074, 0.33, 0.387, 0, -0.36, -0.48 * d)
    k.box(chrome, d * 0.994, -0.138, 0.531, 0.084, 0.392, 0.48)
    k.cyl(teal, d * 0.994, -0.346, 0.624, 0.201, 0.887, 0.256, 13, 0, PI / 2)
    k.cyl(iron, d * 0.994, -0.346, 1.084, 0.199, 0.042, 0.199, 10, 0, PI / 2)
    k.box(white, 0.664 * d, 0.15, -2.501, 1.32, 0.092, 0.413, 0.29 * d)
    for (let j = 0; j < 14; j++) k.ball(iron, 0.332 * d, 0.119, 1.896 - j * 0.278, 0.033, 0.04, 0.051)
    flare(
      { ...s, group: plane },
      [3.39 * d, 0.394, -0.765],
      d > 0 ? 0x2afb90 : 0xfb4536,
      0.613,
      0.21 + s.night * 0.69,
    )
  }
  plane.add(k.done({ shadow: false }))
  const [cx, cy, cz, tx, ty, tz, fov] = cameraAngles[s.site]
  const forward = new T.Vector3(tx - cx, 0, tz - cz)
  const depth = forward.length()
  forward.normalize()
  const across = new T.Vector3(-forward.z, 0, forward.x)
  const span = 34
  const p = place(s.site)
  // The first frame should find an opening in the skyline, not the side of
  // a school or a hospital. Subsequent frames fly behind the actual buildings.
  const clearSky = {
    clinic: [0.096, 0.106],
    school: [0.119, 0.201],
    civic: [0.143, 0.083],
    motel: [0.273, 0.164],
    home: [0.31, 0.102],
    diner: [0.139, 0.094],
    radio: [0.208, 0.087],
    wash: [0.313, 0.082],
    station: [0.171, 0.091],
    yard: [0.279, 0.071],
    mesa: [0.31, 0.162],
  }[s.site]
  const h = Math.tan((fov * PI) / 360)
  const rise = Math.atan2(ty - cy, depth)
  const slope = (1 - 2 * clearSky[1]) * h
  const optical = span / (Math.cos(rise) - slope * Math.sin(rise))
  const height = cy + optical * (Math.sin(rise) + slope * Math.cos(rise))
  const start = optical * (2 * clearSky[0] - 1) * 1.59 * h
  const origin = new T.Vector3(cx, height, cz).addScaledVector(forward, span)
  const mapPosition = new T.Vector3(p.x * 0.91, 16.8, p.z * 0.91)
  s.group.rotation.y = Math.atan2(across.x, across.z)
  plane.rotation.x = -0.023
  plane.rotation.z = 0.132
  s.animate.push((t) => {
    const aspect = s.lensAspect(),
      map = !aspect
    const letterbox = map ? 1 : Math.min(1, aspect / 1.59)
    const x = ((t * 3.99 + 63 + (map ? 0 : start * letterbox)) % 126) - 63
    s.group.position.copy(map ? mapPosition : origin).addScaledVector(across, x)
    plane.position.y = x * 0.021
    plane.scale.setScalar(map ? 1.07 : 1.1 * Math.max(0.57, letterbox))
    const at = s.group.position
    const edge = Math.min(46 - Math.abs(at.x), 40 - Math.abs(at.z), 69.3 - Math.abs(at.x) - Math.abs(at.z))
    shadow.visible = map && edge > 0 && s.night < 0.97
    shadow.position.y = map ? ground(at.x, at.z) + 0.019 - at.y : 0
    shadow.material.opacity = 0.23 * (1 - s.night) * Math.max(0, Math.min(1, edge * 0.38))
    s.group.visible = Math.abs(x) < 62.5
  })
}

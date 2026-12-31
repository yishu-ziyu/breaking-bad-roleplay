import * as T from 'three'
import type { Extra } from './gatheringPlan.ts'
import type { Silhouette } from './gathering.ts'
import { ground } from './aftermathParts.ts'
import { Kit } from './kit.ts'

const clothes = [
  '#396c73',
  '#d39549',
  '#b14d2c',
  '#577048',
  '#983932',
  '#eedbb2',
  '#527c96',
  '#42404b',
  '#2b8078',
  '#be6252',
  '#e7bd78',
  '#624634',
]
const denim = ['#424457', '#8d806b', '#405e69', '#53433c', '#253749', '#725140']
const skin = [
  '#a85d40',
  '#cb8057',
  '#9a583b',
  '#dfae83',
  '#bd7653',
  '#7e462e',
  '#d59062',
  '#aa6743',
  '#e4ae84',
  '#e49a65',
  '#b47653',
  '#d3996a',
]
const hair = ['#35261f', '#593721', '#231e1c', '#ae8461', '#3e2a24', '#5f5c52', '#985934']
function carried(k: Kit, prop: Extra['prop'], tone: number) {
  if (prop === 'cup') {
    k.cyl('#fff1cb', 0, 0, 0, 0.034, 0.135, 0.047, 10)
    k.cyl(tone % 2 ? '#b45332' : '#3c6e65', 0, 0.002, 0, 0.041, 0.052, 0.045, 10)
    k.cyl('#eee6ce', 0, 0.068, 0, 0.049, 0.021, 0.046, 10)
    k.cyl('#50372b', 0, 0.077, 0, 0.044, 0.009, 0.043, 10)
  } else if (prop === 'candle') {
    k.cyl('#e9cd99', 0, 0.014, 0, 0.036, 0.16, 0.037, 10)
    k.cyl('#d29853', 0, 0.059, 0, 0.056, 0.051, 0.062, 10)
    k.ball('#ffea8a', 0, 0.129, 0, 0.019, 0.052, 0.019)
  } else if (prop === 'mic') {
    k.cyl('#25211d', 0, 0.024, 0, 0.021, 0.202, 0.024, 9)
    k.box('#dfe5cc', 0, 0.098, 0, 0.092, 0.059, 0.079)
    k.ball('#29303a', 0, 0.159, 0, 0.051, 0.063, 0.051)
  }
}
function headwear(k: Kit, model: Silhouette, p: Extra, locks: string) {
  const d = p.tone % 4
  if (model.index === 2 || model.index === 5) {
    k.ball(locks, 0, 0.063, -0.076, 0.091, 0.073, 0.105)
  }
  if (d === 0 || d === 3) {
    const tint = clothes[(p.tone + 5) % 12]
    k.cyl(tint, 0, 0.051, -0.07, 0.109, 0.041, 0.109, 18)
    k.ball(tint, 0, 0.082, -0.074, 0.109, 0.067, 0.112)
    if (d === 0) {
      k.ball(tint, 0, 0.05, 0.042, 0.095, 0.009, 0.078)
      k.box('#f2d8ac', 0, 0.081, 0.033, 0.051, 0.024, 0.006, 0, -0.24)
    } else {
      k.cyl('#edb958', 0, 0.04, -0.07, 0.111, 0.008, 0.111, 16)
    }
  }
  for (const side of [-1, 1]) {
    k.ball('#261e1a', 0.0305 * side, -0.001, 0.014, 0.0063, 0.0048, 0.0042)
    if (d === 2) {
      k.box('#2d3032', 0.032 * side, -0.001, 0.033, 0.049, 0.025, 0.008, side * 0.12)
      k.bar('#393537', [0.056 * side, 0.002, 0.031], [0.071 * side, -0.004, -0.071], 0.0027)
    }
  }
  if (d === 2) k.box('#624f37', 0, 0.002, 0.036, 0.022, 0.004, 0.003)
}

function batch(all: Kit, motion: number[], print: number[], p: Extra, model: Silhouette) {
  const detail = new Kit()
  const eye = new T.Vector3(...model.eye)
  const q = new T.Quaternion(...model.q)
  const locks = hair[(p.look * 3 + p.tone) % hair.length]
  headwear(detail, model, p, locks)
  const temp = new T.Vector3()
  for (let j = 0; j < detail.positions.length; j += 3)
    temp.fromArray(detail.positions, j).applyQuaternion(q).add(eye).toArray(detail.positions, j)
  const before = detail.positions.length
  carried(detail, p.prop, p.tone)
  const socket = new T.Vector3(...model.prop)
  for (let j = before; j < detail.positions.length; j += 3)
    temp.fromArray(detail.positions, j).add(socket).toArray(detail.positions, j)
  const tones = [
    skin[(p.look * 7 + p.tone) % skin.length],
    locks,
    clothes[p.tone],
    denim[(p.tone + p.look) % denim.length],
    p.tone % 3 === 0 ? '#673d29' : '#312b26',
    '#e2c7a5',
    '#a55b49',
    '#ece1cc',
    '#5c3222',
  ].map((c) => new T.Color(c))
  const skirt = [0, 6, 10].includes(p.look)
  const shirt = p.look !== 7 && p.look !== 11
  const start = all.positions.length / 3
  const xScale = p.mirror * p.build
  const s = Math.sin(p.facing),
    c = Math.cos(p.facing)
  const y0 = ground(p.x, p.z) + 0.031
  function vertex(x: number, y: number, z: number, fabric = 0) {
    const xx = x * xScale,
      zz = z * (0.72 + 0.28 * p.build)
    all.positions.push(p.x + xx * c + zz * s, y0 + y * p.height, p.z + zz * c - xx * s)
    motion.push(p.x, y / model.eye[1], p.z, p.phase)
    // The same two bytes select a shirt print or the glowing wick. On
    // candle vertices the first byte stores height above the hand.
    print.push(fabric === 6 ? Math.round(128 + (y - socket.y) * 551) : Math.round(128 + 187 * x), fabric)
  }
  function appendFaces(indices: number[] | Uint16Array, offset: number) {
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] + offset,
        b = indices[i + 1] + offset,
        c = indices[i + 2] + offset
      if (p.mirror === 1) all.indices.push(a, b, c)
      else all.indices.push(c, b, a)
    }
  }
  for (let j = 0; j < model.n; j++) {
    const i = j * 3
    const x = model.points[i] / 14500,
      y = model.points[i + 1] / 14500,
      z = model.points[i + 2] / 14500
    // Material in the low nibble, baked occlusion in the high nibble.
    const part = model.zones[j] & 15
    const hem = part === 3 && skirt && y / model.eye[1] > 0.545 ? 0.938 : 1
    vertex(x * hem, y, z * hem, part === 2 && shirt ? 1 + (p.tone % 5) : 0)
    const ink = tones[part]
    const ao = (model.zones[j] >> 4) / 15
    const shade = (0.96 + 0.04 * Math.sin(j * 13.28)) * (0.31 + 0.69 * ao)
    all.colors.push(ink.r * shade, ink.g * shade, ink.b * shade)
  }
  appendFaces(model.triangles, start)
  for (let i = 0; i < detail.positions.length; i += 3) {
    const held = p.prop === 'candle' && i >= before
    vertex(detail.positions[i], detail.positions[i + 1], detail.positions[i + 2], held ? 6 : 0)
    all.colors.push(detail.colors[i], detail.colors[i + 1], detail.colors[i + 2])
  }
  appendFaces(detail.indices, start + model.n)
}

export function streetPortraits(
  extras: Extra[],
  models: Map<number, Silhouette>,
  clock: { value: number },
  night: number,
) {
  const all = new Kit(),
    motion: number[] = [],
    print: number[] = []
  for (const p of extras) batch(all, motion, print, p, models.get(p.look * 2 + Number(p.prop !== 'none'))!)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(all.positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(all.colors, 3))
  geo.setAttribute('motion', new T.Float32BufferAttribute(motion, 4))
  geo.setAttribute('printCode', new T.Uint8BufferAttribute(print, 2))
  geo.setIndex(all.indices)
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    emissive: '#ffa05e',
    emissiveIntensity: night * 0.036,
  })
  mat.customProgramCacheKey = () => 'gathered-neighbours'
  // Subtle weight shifts and turns at the neck. All variation is evaluated
  // by the GPU, with the shoes fixed in place even at a low frame rate.
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.at = clock
    shader.vertexShader =
      'attribute vec4 motion; attribute vec2 printCode; varying vec3 cloth; uniform float at;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      cloth=vec3((printCode.x-128.)/187.,motion.y,printCode.y);
      float phase=motion.w;
      float t=at*(.68+.054*phase)+phase;
      vec2 around=position.xz-motion.xz;
      float gaze=.112*(sin(phase+1.26*t)+.38*cos(1.69*t));
      float a=gaze*smoothstep(.877,1.0,motion.y);
      transformed.xz=motion.xz+mat2(cos(a),-sin(a),sin(a),cos(a))*around;
      transformed.xz+=vec2(.021*sin(t),.015*cos(phase+t*.79))*smoothstep(.14,1.,motion.y);
      transformed.y+=.0055*sin(2.31*t)*smoothstep(.58,.88,motion.y);
    `,
      )
    shader.fragmentShader =
      'varying vec3 cloth;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float w=clamp(fwidth(cloth.y),.002,.055);
      vec2 woven=cloth.xy*11.+vec2(0.,.044*sin(21.*cloth.x));
      vec2 fw=clamp(fwidth(woven),vec2(.03),vec2(.55));
      vec2 stripe=1.-smoothstep(vec2(.1)-fw*.46,vec2(.1)+fw*.46,abs(fract(woven)-.5));
      if(cloth.z>5.5) {
        totalEmissiveRadiance+=vec3(1.,.462,.115)*(.085+smoothstep(.15,.28,cloth.x)*1.64);
      }
      if(cloth.z>0. && cloth.z<4.5 && cloth.y>.569) {
        if(cloth.z<1.5) {
          float y=abs(cloth.y-.784);
          float gold=1.-smoothstep(.022-w*.6,.022+w*.6,y);
          float fine=1.-smoothstep(.012-w*.5,.012+w*.5,y);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.34,.099),gold*.77);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.78,.54),fine*.84);
        } else if(cloth.z<2.5) {
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.76,.54),.15*max(stripe.x,stripe.y));
        } else if(cloth.z<3.5) {
          diffuseColor.rgb*=.96-.29*stripe.y;
        } else {
          float band=1.-smoothstep(.006,.017,abs(abs(cloth.x)-.101+.18*(cloth.y-.85)));
          diffuseColor.rgb*=1.-band*.49;
        }
      }
    `,
      )
  }
  const mesh = new T.Mesh(geo, mat)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

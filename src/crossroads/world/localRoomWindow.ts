import * as T from 'three'
import { Kit, PI, seed, select } from './kit.ts'
import { cactus, tree, shrub, palm } from './props.ts'
import { vehicle } from './vehicles.ts'
import type { SetDesign } from './localRoomSet.ts'
import { ash, cream, walnut, print, patina } from './localRoomSet.ts'

type Street = 'cottonwood' | 'central' | 'courtyard' | 'highway'

function horizon(s: SetDesign) {
  const uniforms = { day: { value: 1 }, gold: { value: 0 }, late: { value: 0 } }
  const sky = new T.Mesh(
    new T.PlaneGeometry(116, 48),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
    varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
      fragmentShader: `
    varying vec2 st;
    uniform float day,gold,late;
    float hash(vec2 p){return fract(sin(dot(p,vec2(129.41,55.14)))*10433.43);}
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    float cloud(vec2 p){return .56*noise(p)+.24*noise(p*2.2)+.13*noise(p*4.3)+.075*noise(p*8.1);}
    void main(){
      float z=smoothstep(.42,.73,st.y);
      vec3 high=mix(vec3(.045,.109,.229),mix(vec3(.32,.79,1.09),vec3(.35,.36,.53),gold),day);
      vec3 low=mix(vec3(.226,.173,.233),mix(vec3(1.92,1.75,1.1),vec3(2.34,1.28,.45),gold),day);
      vec3 tint=mix(low,high,z);
      vec2 vapor=vec2(st.x*23.+.0017*late,st.y*72.);
      float n=cloud(vapor+cloud(vapor*.79)*.35);
      tint+=smoothstep(.55,.77,n)*day*vec3(.54,.45,.36);
      tint+=smoothstep(.996,.9999,hash(floor(st*vec2(2950.,1215.))))*(1.-day)*.92;
      for(int i=0;i<3;i++){
        float t=float(i);
        float ridge=.51-.035*t+.092*cloud(vec2(st.x*(34.+t*9.),t*7.1))+.009*noise(vec2(st.x*273.,t*13.24));
        vec3 red=mix(vec3(.039,.041,.089),mix(vec3(.46,.34,.32),vec3(.66,.24,.066),gold),day);
        vec3 color=mix(low,red,.48+.22*t);
        tint=mix(tint,color,1.-smoothstep(ridge-.0003,ridge,st.y));
      }
      float suburbs=1.-step(.456+floor(noise(vec2(floor(st.x*208.),13.))*7.)*.0018,st.y);
      vec3 stucco=mix( vec3(.028,.041,.058), vec3(.46,.32,.18),day);
      vec2 w=st*vec2(620.,411.);
      vec2 local=fract(w)-.5;
      stucco+=step(.792,hash(floor(w)))*(1.-smoothstep(.09,.32,length(local)))*vec3(4.,1.35,.29)*(1.-day);
      tint=mix(tint,stucco,suburbs);
      gl_FragColor=vec4(tint,1.);
      #include <colorspace_fragment>
    }
    `,
    }),
  )
  sky.position.set(0, 3.56, -23.8)
  s.scene.add(sky)
  s.act((t, c) => {
    uniforms.day.value = c.daylight
    uniforms.gold.value = c.gold
    uniforms.late.value = t
  })
}

function exterior(s: SetDesign, street: Street) {
  horizon(s)
  const k = new Kit()
  const r = seed(1471)
  k.box('#c09267', 0, -0.16, -8, 52, 0.29, 16)
  for (let i = -3; i <= 3; i++) {
    const x = i * 6.5
    const height = r() * 1.72 + 1.34
    k.box(select(['#b57549', '#eaaf70', '#ac6a46', '#d4925d'], r()), x, height / 2, -17, 5.3, height, 2.72)
    k.box('#815045', x, height + 0.085, -17, 5.61, 0.2, 2.88)
    for (const d of [-1, 1]) k.box('#405655', x + 1.37 * d, 1.03, -15.62, 1.37, 0.84, 0.12)
    if (i % 2 === 0) tree(k, x + 2.27, -13.91, 3.45 + r() * 1.51, true)
  }
  for (const x of [-6.3, 4.68, 15.6]) {
    k.cyl('#87563e', x, 2.62, -10.65, 0.088, 5.53, 0.066, 8)
    k.box('#784b38', x, 4.65, -10.65, 1.34, 0.123, 0.128)
    for (const side of [-1, 1]) {
      const px = x + 0.53 * side
      k.cyl('#385655', px, 4.8, -10.65, 0.043, 0.189, 0.042, 7)
      k.curve(
        '#412920',
        [
          [px, 4.91, -10.65],
          [px + 5.43, 4.26, -10.58],
          [px + 11, 4.9, -10.65],
        ],
        0.012,
        15,
      )
    }
  }
  if (street === 'courtyard') {
    k.box('#bd7951', 0, 2.34, -9.2, 24, 4.8, 1.47)
    k.box('#a33b25', 0, 4.83, -8.98, 24, 0.32, 2.65)
    for (let i = -3; i < 4; i++) {
      const x = i * 3.22
      k.box('#8c3929', x, 1.54, -8.33, 1.12, 3.04, 0.22)
      k.box('#287079', x, 1.45, -8.19, 1.01, 2.79, 0.07)
      k.box(cream, x - 1.53, 1.68, -8.43, 1.58, 1.39, 0.15)
      k.box('#465e62', x - 1.53, 1.68, -8.28, 1.38, 1.24, 0.084)
      k.cyl(cream, x + 0.92, 2.45, -7.19, 0.112, 4.89)
    }
    for (const x of [-2.51, 4.78, 8.32]) palm(k, x, -6.78, 5.38, r() * PI)
    k.box('#f2e1b6', 2, 0.085, -4.05, 8, 0.167, 4.44)
    k.box('#4c9393', 2, 0.18, -4.05, 7.64, 0.037, 4.05)
    for (let i = 0; i < 68; i++)
      k.box('#75bbbd', r() * 7.1 - 1.56, 0.2, -2.34 - r() * 3.48, 0.041 + r() * 0.44, 0.008, 0.032, r() * 0.2)
    for (let i = 0; i < 19; i++) k.cyl('#568182', 9 - i * 0.52, 0.56, -1.36, 0.026, 1.19, 0.026, 7)
    k.box('#689b95', 4.5, 1.11, -1.36, 9.6, 0.075, 0.057)
    s.shine(2.87, 2.57, -6.78, 2.6, 0xffba62, 0.05, 0.64)
  } else {
    k.box('#716963', 0, 0.012, -5.86, 42, 0.025, 4.68)
    for (let i = 0; i < 17; i++) k.box('#ecd78d', i * 2.54 - 20, 0.03, -5.86, 1.64, 0.022, 0.073)
    k.box('#c6ac8a', 0, 0.064, -3.11, 42, 0.128, 0.78)
    if (street === 'cottonwood') {
      for (let j = 0; j < 20; j++) {
        k.box(j % 2 ? '#ca9c6c' : '#d7a66e', j * 0.53 - 2.5, 0.61, -2.27, 0.491, 1.17, 0.079)
        k.box('#dca66a', j * 0.53 - 2.5, 1.208, -2.27, 0.51, 0.12, 0.13)
      }
      tree(k, 2.52, -2.7, 3.51)
      cactus(k, 0.5, -1.41, 1.3, 0.25)
    } else {
      for (const p of [-4.45, 3.62, 13.29]) palm(k, p, -8.52, 4.16 + 0.69 * r(), r() * 3)
      if (street === 'central') {
        const z = -7.73
        k.box('#793c29', 9.88, 2.32, z, 0.23, 4.69, 0.24)
        k.box('#ad3923', 9.88, 3.25, z, 2.32, 1.52, 0.25)
        k.box('#975332', 9.88, 2.12, z, 2.01, 0.58, 0.22)
        const sign = print(
          s,
          9.88,
          3.25,
          z + 0.14,
          2.27,
          1.47,
          (c, w, h) => {
            c.fillStyle = '#b44320'
            c.fillRect(0, 0, w, h)
            c.lineWidth = 6
            c.strokeStyle = '#ffdd9a'
            c.strokeRect(9, 9, w - 18, h - 18)
            c.fillStyle = '#ffe5b3'
            c.font = '800 ' + h * 0.59 + 'px Impact, sans-serif'
            c.textAlign = 'center'
            c.textBaseline = 'middle'
            c.fillText('MOTEL', w * 0.5, h * 0.51, w * 0.84)
            patina(c, w, h)
          },
          { lit: 0.17, bright: 1.96 },
        )
        s.act(
          (t, c) => (sign.material.emissiveIntensity = 0.17 + 1.56 * c.night + 0.051 * Math.sin(t * 0.79)),
        )
        s.shine(9.82, 3.17, z + 0.38, 4.2, 0xff5626, 0.06, 0.53)
      }
    }
    const car = vehicle(
      street === 'highway' ? '#bd4b2c' : '#edbe70',
      street === 'cottonwood' ? 'truck' : undefined,
    )
    car.scale.setScalar(0.86)
    car.rotation.y = -PI / 2
    car.position.set(5, 0.052, -5.16)
    s.scene.add(car)
    const headlamp = s.shine(0, 0, 0, 0.97, 0xffcd86, 0.04, 0.76)
    s.act((t) => {
      car.position.x = 15 - ((t * 2.67 + 7.1) % 34)
      headlamp.position.set(car.position.x - 1.8, 0.82, -4.56)
    })
  }
  for (const x of [-2.57, 3.4, 6.23, -5.78]) {
    shrub(k, x, -1.29, 0.43 + r() * 0.42)
  }
  // Exterior geometry receives desert light but doesn't turn the back wall
  // into a giant shadow caster over the people and fixtures in the kitchen.
  s.group('beyond-the-window', k, 'static')
}

type FrameOptions = {
  left: number
  right: number
  bottom: number
  top: number
  ink: string
  trim: string
  street: Street
  height?: number
  panes?: number
  blind?: number
}
export function walls(
  s: SetDesign,
  {
    left: a,
    right: b,
    bottom: y0,
    top: y1,
    ink,
    trim,
    street,
    height = 3.34,
    panes = 2,
    blind = 0,
  }: FrameOptions,
) {
  exterior(s, street)
  const k = new Kit()
  const w = b - a,
    h = y1 - y0,
    cx = (a + b) / 2
  const mid = (y0 + y1) / 2
  k.box(ink, (a - 7) / 2, height * 0.5, -0.067, a + 7, height, 0.133)
  k.box(ink, (b + 7) / 2, height * 0.5, -0.067, 7 - b, height, 0.133)
  k.box(ink, cx, y0 / 2, -0.067, w, y0, 0.133)
  k.box(ink, cx, height * 0.5 + y1 * 0.5, -0.067, w, height - y1, 0.133)
  for (const d of [-1, 1]) {
    k.box(ink, 6.12 * d, height * 0.5, 3.81, 0.3, height, 8.32)
    k.box(walnut, 5.94 * d, height - 0.17, 3.63, 0.12, 0.21, 7.5)
    k.box(walnut, 5.95 * d, 0.1, 3.63, 0.1, 0.2, 7.48)
  }
  k.box('#e9d8b6', 0, height + 0.054, 3.46, 13, 0.14, 7.2)
  k.box(walnut, 0, height - 0.06, 0.03, 12.04, 0.092, 0.121)
  k.box('#784f31', 0, 0.065, 3.86, 12, 0.129, 7.8)
  k.box('#79593f', 0, 0.154, 0.12, 12, 0.095, 0.089)
  for (const p of [a, b]) {
    k.box(trim, p, mid, 0.024, 0.14, h + 0.17, 0.116)
    k.box(ash, p, mid, -0.054, 0.07, h, 0.11)
  }
  for (const y of [y0, y1]) k.box(trim, cx, y, 0.041, w + 0.19, 0.121, 0.14)
  k.box(trim, cx, y0 - 0.047, 0.144, w + 0.249, 0.071, 0.2)
  k.box('#74533d', cx, y0 - 0.11, 0.119, w + 0.19, 0.052, 0.195)
  for (let j = 1; j < panes; j++) k.box(trim, a + (j * w) / panes, mid, 0.027, 0.055, h, 0.08)
  if (blind > 0) {
    k.box('#9e7856', cx, y1 - 0.09, 0.117, w - 0.1, 0.082, 0.112)
    for (let i = 0; i < blind; i++) {
      const y = y1 - 0.19 - i * 0.074
      k.box('#dfbd84', cx, y, 0.125, w - 0.07, 0.018, 0.127, 0, -0.4)
    }
    for (const x of [a + 0.21, b - 0.21]) {
      k.cyl('#64513b', x, y1 - 0.12 - blind * 0.037, 0.179, 0.0042, 0.11 + blind * 0.074)
      k.cyl('#a88358', x + 0.036, y1 - 0.173 - blind * 0.037, 0.181, 0.0035, 0.258 + blind * 0.074)
      k.ball(ash, x + 0.036, y1 - 0.319 - blind * 0.074, 0.183, 0.011, 0.024, 0.011)
    }
  }
  s.sun.position.x = cx + 2.39
  s.sun.target.position.x = cx - 2.79
  s.group('walls', k)
  const rnd = seed(881726)
  const motes = new Float32Array(204 * 3)
  for (let i = 0; i < motes.length; i += 3) {
    motes[i] = cx - 3.7 + rnd() * 5.4
    motes[i + 1] = rnd() * height
    motes[i + 2] = 0.11 + rnd() * 3.1
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(motes, 3))
  const dust = new T.Points(
    geometry,
    new T.PointsMaterial({
      color: 0xffdf9f,
      transparent: true,
      opacity: 0.28,
      size: 1.22,
      sizeAttenuation: false,
      depthWrite: false,
    }),
  )
  s.scene.add(dust)
  s.act((t, c) => {
    dust.position.set(Math.sin(t * 0.153) * 0.36, Math.sin(0.157 * t) * 0.21, 0)
    dust.material.opacity = 0.12 + 0.16 * c.daylight + 0.08 * c.gold
  })
}

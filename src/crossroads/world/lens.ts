import * as T from 'three'
import { land } from './ground.ts'
import { blocks } from './buildings.ts'
import { scenery } from './props.ts'
import { motorPool } from './vehicles.ts'
import { disposeTree } from './kit.ts'
import { outskirts } from './outskirts.ts'
import { atmosphere } from './air.ts'

export function district(container: HTMLElement) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  })
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  // CPU rasterizers can take seconds per full-resolution shadow pass. Use
  // the same meshes and interaction model, with a smaller drawing buffer.
  const software =
    !!info &&
    /swiftshader|llvmpipe|softpipe|software rasterizer|lavapipe/i.test(
      gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    )
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-38, 38, 28, -28, 0.1, 380)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = software ? T.BasicShadowMap : T.PCFShadowMap
  renderer.setClearColor(0xeee8db, 0)
  const canvas = renderer.domElement
  canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;'
  canvas.setAttribute('aria-label', '可漫游的三维街区')
  container.appendChild(canvas)
  const sky = new T.HemisphereLight(0xc4d3f6, 0xf1b48f, 1.29)
  const sun = new T.DirectionalLight(0xffdda5, 4.8)
  sun.position.set(-51, 34, 29)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(software ? 768 : 3072)
  Object.assign(sun.shadow.camera, { left: -39, right: 39, bottom: -37, top: 37, near: 0.1, far: 134 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00021
  sun.shadow.normalBias = 0.027
  sun.shadow.radius = 2.3
  const back = new T.DirectionalLight(0xd8e6ff, 0.38)
  back.position.set(11, 11, -19)
  scene.add(sky, sun, back)
  const shadow = land(scene)
  shadow.material.opacity = 0.312
  const lots = blocks(scene)
  const street = scenery(scene)
  const fleet = motorPool(scene)
  const expandTown = outskirts(scene)
  const animateSky = atmosphere(scene)
  const v = new T.Vector3()
  const cut = { value: new T.Vector3(0, 0, 1000) }
  const eye = { value: new T.Vector3(0, 0, 1000) }
  // Keep façades intact while gently opening a small aperture directly over the player.
  const prepared = new Set<T.Material>()
  for (const group of [...Object.values(lots), ...Object.values(expandTown.lots), expandTown.region, street, ...fleet.still, scene.getObjectByName('lines')!]) {
    group.traverse((o) => {
      if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
      const m = o.material as T.MeshStandardMaterial
      if (prepared.has(m)) return
      prepared.add(m)
      const prior = m.onBeforeCompile.bind(m)
      m.customProgramCacheKey = () => (m.vertexColors ? 'courtyard-ink' : 'courtyard-sign')
      m.onBeforeCompile = (shader, r) => {
        prior(shader, r)
        shader.uniforms.cutView = cut
        shader.uniforms.eyeView = eye
        shader.vertexShader =
          'varying vec3 abqView;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n abqView = mvPosition.xyz;',
          )
        shader.fragmentShader =
          'varying vec3 abqView;uniform vec3 cutView;uniform vec3 eyeView;\n' +
          shader.fragmentShader.replace(
            '#include <alphatest_fragment>',
            `
        #include <alphatest_fragment>
        if (abqView.z>cutView.z+0.30){
          vec2 difference=abqView.xy-cutView.xy;
          float d=length(difference*vec2(1.,.78));
          float threshold=smoothstep(.86,1.48,d);
          float noise=fract(52.982*(fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
          if(threshold < noise) discard;
        }
        if(abqView.z>eyeView.z+.34 && length(abqView.xy-eyeView.xy)<.57)discard;
        `,
          )
      }
    })
  }
  let person: T.Vector3 | undefined, lookAtNpc: T.Vector3 | undefined
  function focus(pos?: T.Vector3, npc?: T.Vector3) {
    person = pos
    lookAtNpc = npc
    if(!pos) cut.value.set(0,0,1000)
    if(!npc) eye.value.set(0,0,1000)
  }
  function draw(
    x: number,
    z: number,
    height: number,
    azimuth: number,
    pitch: number,
    shiftX = 0,
    shiftY = 0,
    y = 1,
  ) {
    const width = container.clientWidth,
      h = container.clientHeight
    if (!width || !h) return
    const w = (height * width) / h
    camera.left = -w * (0.5 + shiftX)
    camera.right = w * (0.5 - shiftX)
    camera.top = height * (0.5 + shiftY)
    camera.bottom = -height * (0.5 - shiftY)
    camera.position.set(
      x + 94 * Math.sin(azimuth) * Math.cos(pitch),
      y + 94 * Math.sin(pitch),
      z + 94 * Math.cos(azimuth) * Math.cos(pitch),
    )
    camera.lookAt(v.set(x, y, z))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (person) cut.value.copy(person).setY(1.03).applyMatrix4(camera.matrixWorldInverse)
    else cut.value.set(0, 0, 1000)
    if (lookAtNpc)
      eye.value
        .copy(lookAtNpc)
        .setY(lookAtNpc.y > 0.16 ? lookAtNpc.y : 1.47)
        .applyMatrix4(camera.matrixWorldInverse)
    else eye.value.set(0, 0, 1000)
    renderer.render(scene, camera)
  }
  function resize() {
    const w = container.clientWidth,
      h = container.clientHeight
    renderer.setPixelRatio(
      software
        ? Math.min(0.78, Math.sqrt(374000 / Math.max(1, w * h)))
        : Math.max(0.8, Math.min(window.devicePixelRatio, 1.7, Math.sqrt(2700000 / Math.max(1, w * h)))),
    )
    renderer.setSize(w, h, false)
  }
  resize()
  function dispose() {
    disposeTree(scene)
    sun.shadow.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
  return { camera, scene, renderer, software, sky, back, sun, lots, shadow, fleet, draw, resize, dispose, focus, expandTown, animateSky }
}

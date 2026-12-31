import * as T from 'three'
import { wardrobe } from './wardrobe.ts'
import { perform, freeActor } from './people.ts'
import type { PlayerFigure } from './people.ts'
import { movieScreen, desertSky } from './film.ts'
import { aftermath } from './aftermath.ts'
import { gathering } from './gathering.ts'
import type { Trace } from '../changes.ts'
import type { Inside, Room } from './rooms.ts'
import { buildRoom } from './roomFactory.ts'
import { streetLamps } from './walkLamps.ts'
import { hourOf, blocking, ease, cameraAngles, clamp } from './direction.ts'
import type { LightCue, Pose } from './direction.ts'
import { pairLayout } from './conversation.ts'
import type { district } from './lens.ts'
import type { Mood, PropKind } from '../ensemble.ts'
import type { Site } from '../setting.ts'

export type World=ReturnType<typeof district>
export type Exposure={
  key:string
  look:number
  site:Site|'cover'
  minute:number
  inside?:Inside
  street?:Trace[]
  occupied?:number[]
  line?:string
  mood:Mood
  pose?:Pose
  prop?:PropKind
  reduced:boolean
  paused?:boolean
  pending?:boolean
  close?:boolean
  listener?:number
}
const sunColor = new T.Color('#ffd5a1'),neutral=new T.Color('#ffead5'),dusk=new T.Color('#f69a52')
const lunar=new T.Color('#83abea'),ambient=new T.Color('#e1c9ab'),cool=new T.Color('#9ab0dd')
const lightWell=new T.Color('#fbefdb'),ink=new T.Color('#6c6381')
const fogDay=new T.Color('#edcfab'), fogNight=new T.Color('#40364a')

function studioLights(software:boolean) {
  const key=new T.DirectionalLight(0xffe1b4,3.64)
  const rim=new T.DirectionalLight(0xffb871,5.2)
  const dome=new T.HemisphereLight(0xdee9ff,0xffddca,1.47)
  const fill=new T.DirectionalLight(0xffe3bc,.51)
  key.position.set(-1.23,2.47,.99)
  key.target.position.set(0,1.55,.065)
  key.castShadow=!software
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-.60,right:.6,top:.70,bottom:-.64,near:.4,far:4.5})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.radius=3.4
  key.shadow.normalBias=.0012
  key.shadow.bias=-.00016
  rim.position.set(.86,.54,-.83)
  fill.position.set(.66,.41,1.2)
  function light(lum:LightCue) {
    const {night,gold}=lum
    key.color.copy(neutral).lerp(sunColor,gold).lerp(dusk,.37*night)
    key.intensity=3.83-.69*night+.35*gold
    dome.color.copy(cool).lerp(ink,night)
    dome.groundColor.copy(ambient).lerp(ink,.74*night)
    dome.intensity=1.365-.66*night
    fill.color.copy(lightWell).lerp(lunar,.82*night)
    fill.intensity=.49-.08*night
    rim.color.copy(sunColor).lerp(dusk,.78*gold).lerp(lunar,.75*night)
    rim.intensity=6.4+5.12*gold-.76*night
    rim.position.set(.76-.33*gold,.39+.25*lum.sun,-.89)
  }
  return {lights:[key,key.target,rim,dome,fill],key,light,reverse:fill}
}

export function studio(world:World,onError:(message:string)=>void) {
  const {renderer,scene}=world
  const canvas=renderer.domElement
  const {software}=world
  const set=wardrobe()
  const actors=new T.Scene()
  const figures=new Map<number,Promise<PlayerFigure|undefined>>()
  const photos=new Map<number,string>()
  const lighting=studioLights(software)
  const {key}=lighting
  actors.add(...lighting.lights)
  const film=movieScreen(software)
  const sky=desertSky()
  const outside=new T.PerspectiveCamera(40,1,.12,225)
  const head=new T.PerspectiveCamera(25,1,.08,9)
  const fog=new T.FogExp2(0xe5c1a1,.021)
  const hi=renderer.extensions.has('EXT_color_buffer_float') && !software
  const frame=(samples=0)=>new T.WebGLRenderTarget(4,4,{
    samples,type:hi?T.HalfFloatType:T.UnsignedByteType,format:T.RGBAFormat,
    generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,
  })
  const plate=frame()
  const cast=frame(software?0:2)
  const photoMat=new T.WebGLRenderTarget(208,208)
  photoMat.texture.colorSpace=T.SRGBColorSpace
  const backgroundStore={fog:scene.fog,sky:world.sky.color.clone(),ground:world.sky.groundColor.clone(),
    sun:world.sun.color.clone(),sunPosition:world.sun.position.clone(),back:world.back.color.clone(),
    fill:world.sky.intensity, power:world.sun.intensity, rim:world.back.intensity}
  let width=0,height=0,drawing=false,closing=false,disposed=false,active=false,scheduled=0
  let tick=0,elapsed=0,last=0,lastStreet=-1,force=true,actorAge=0
  let view:Exposure={key:'',look:0,site:'cover',minute:18*60+15,mood:'still',reduced:false}
  let model:PlayerFigure|undefined
  let practical:ReturnType<typeof streetLamps>|undefined
  let changed:ReturnType<typeof aftermath>|undefined
  let extras:ReturnType<typeof gathering>|undefined
  let room:Room|undefined
  let listener:PlayerFigure|undefined
  let pointerX=0,pointerY=0,pan=0,tilt=0
  const space=new T.Vector2()
  const lightSky=new T.Color('#bdc8dd'), lightEarth=new T.Color('#f7b687')
  function shape() {
    renderer.getDrawingBufferSize(space)
    const w=space.x,h=space.y
    if (!w || !h || w===width && h===height) return
    width=w;height=h
    const scale=software?.64:Math.min(.88,Math.sqrt(1200000/(w*h)))
    plate.setSize(Math.ceil(w*scale),Math.ceil(h*scale))
    cast.setSize(w,h)
    outside.aspect=w/h
    force=true
  }
  function load(index:number) {
    if(!figures.has(index)) {
      const figure=set.make(index)
      figures.set(index,figure)
      void figure.catch(()=>{
        figures.delete(index)
        onError('这个人物没有正常显示。请重新打开游戏。')
      })
    }
    return figures.get(index)!
  }
  function advanceBackground(dt:number,cue:LightCue,short:boolean) {
    const {night,gold}=cue
    const [x,y,z,px,py,pz,fov]=(short?room?.portraitCamera:undefined)||room?.camera||cameraAngles[view.site]
    const idle=view.reduced?0:1
    const drift=(idle*Math.sin(tick*.12)*.082+pan*.24)*(room?.18:1)
    outside.position.set(x+drift,y+tilt*(room?.025:.11),z)
    outside.fov=fov*(short?1.13:1)
    outside.lookAt(px+pan*(room?.022:.14),py+idle*Math.sin(tick*.32)*(room?.005:.017),pz+drift*.28)
    outside.updateProjectionMatrix()
    outside.updateMatrixWorld()
    if(room){
      room.update(tick,view.minute)
      renderer.setRenderTarget(plate)
      renderer.render(room.scene,outside)
      return
    }
    world.focus()
    world.expandTown(1)
    sky.light(outside,plate.width,plate.height,tick,cue,-pan*.018)
    world.animateSky(tick)
    practical?.update(tick)
    changed?.update(tick)
    extras?.update(tick)
    world.sky.color.copy(lightSky).lerp(ink,night*.94)
    world.sky.groundColor.copy(lightEarth).lerp(ink,night*.97)
    world.sky.intensity=1.46-night*.7
    world.sun.color.copy(neutral).lerp(sunColor,gold*.84).lerp(lunar,night)
    world.sun.position.set(-53,37-16*gold,32)
    world.sun.intensity=4.16-night*3.62
    world.back.color.copy(lightWell).lerp(dusk,gold*.82).lerp(sunColor,night*.91)
    world.back.intensity=.68+gold*.34-night*.41
    fog.color.copy(fogDay).lerp(fogNight,night)
    fog.density=.018+.010*gold
    for(const car of world.fleet.moving) {
      car.travel+=dt*car.speed*idle
      if(car.travel>68) car.travel-=136
      car.car.scale.setScalar(1)
      car.car.position.set(car.travel*car.d,.02,car.z)
      car.car.visible=Math.abs(car.travel)<67 && Math.hypot(car.car.position.x-x,car.z-z)>5.35
    }
    renderer.setRenderTarget(plate)
    renderer.render(scene,outside)
  }
  function frameAt(now:number) {
    if(!active||disposed||drawing) return
    if(!scheduled && !view.reduced && !view.paused && !document.hidden) scheduled=requestAnimationFrame(onFrame)
    const frequency=software?(view.pending?3:5):view.pending?22:33
    if(!force && now-last<1000/frequency-2)return
    shape()
    if(!width||!height) return
    drawing=true
    try {
      const dt=last?Math.min(.118,(now-last)*.001):0
      last=now
      if(!view.reduced&&!view.paused){tick+=dt;elapsed+=dt;actorAge+=dt}
      pan+=(pointerX-pan)*(1-Math.exp(-dt*4.9))
      tilt+=(pointerY-tilt)*(1-Math.exp(-dt*5.7))
      const opening=view.site==='cover'
      const bodyMotion=view.pose==='call'||view.pose==='offer'||view.pose==='hold'
      const spot=blocking(canvas.clientWidth,canvas.clientHeight,opening,!!view.close && !bodyMotion)
      const portrait=spot.portrait
      const cue=hourOf(view.minute)
      if(force || tick-lastStreet>(software?1.35:.077)) {
        advanceBackground(force?.0:Math.max(0,tick-lastStreet),cue,portrait)
        lastStreet=tick
      }
      lighting.light(cue)
      const pair=listener && listener.index===view.listener && !closing
        ? pairLayout(canvas.clientWidth,canvas.clientHeight) : null
      if(listener) listener.root.visible=!!pair
      if(pair) lighting.reverse.intensity=1.69-.54*cue.night
      if(model) {
        const {eyeY,index}=model
        const closeIn=view.reduced?0:ease(elapsed/8.2)
        const bodyHeight=(pair?.height??spot.height)*(1-(pair?.029:.055)*closeIn)
        const focal=bodyHeight/(2*Math.tan(25*Math.PI/360))
        const difference=pair&&listener?listener.eyeY-eyeY:0
        const focus=eyeY+difference*.49
        const tiltToPartner=-Math.atan2(difference,.48)
        const offsetX=pair?.speaker??spot.eyeX
        const offsetY=pair?.384:spot.eyeY
        head.setViewOffset(width,height,width*(.5-offsetX),height*(.5-offsetY),width,height)
        head.position.set(pan*.035,focus+(view.reduced?0:Math.sin(tick*.46)*.004)+tilt*.026,focal+.124)
        head.lookAt(0,focus,.125)
        head.updateProjectionMatrix()
        const awake=view.reduced||document.hidden?1:ease(elapsed/.69)
        const talkTime=clamp((view.line?.length||0)*.15+.23,.95,4.95)
        const said=(!view.line||view.reduced||document.hidden||view.paused)?0:ease((elapsed-.13)/.22)*(1-ease((elapsed-talkTime)/.26))
        const hold=view.pose==='call'||view.pose==='hold'
        const progress=view.reduced||document.hidden?1:clamp(elapsed/1.21)
        const weight=awake*(hold?1:1-.68*ease((elapsed-talkTime-.85)/1.8))
        const angle=pair?.695:opening?-.43:portrait?-.225:-.488
        model.root.position.set(pair?-.079:0,0,0)
        model.root.rotation.y=angle+pan*.061+(1-awake)*.08
        const act={
          time:view.reduced||document.hidden?1.075:tick,stride:0,move:0,
          mood:view.mood,talk:said,line:view.reduced?undefined:view.line,gaze:(pair?.405:opening?.187:.113)+pan*.04,tiltToPartner,
          intensity:.69+.31*weight,progress,elapsed:view.reduced||opening?undefined:elapsed,prop:view.prop,pose:view.pose,
          gesture:view.pose==='offer'?weight:0,
        }
        // When only the location changes, keep the cast and the clothes stable.
        if(index===view.look) perform(model,act)
        if(pair && listener) {
          // The camera looks across their shoulders, leaving one handspan
          // between them. Never supply the player with a reaction or a line.
          const separation=(pair.listener-pair.speaker)*bodyHeight*(width/height)
          listener.root.position.set(separation+.071,0,.049)
          listener.root.rotation.y=-1.126+pan*.035
          perform(listener,{time:act.time,move:0,stride:0,talk:0,gaze:-.34,tiltToPartner:-tiltToPartner,
            mood:'still',pose:'listen',intensity:.58,progress,elapsed:act.elapsed})
        }
      }
      renderer.setRenderTarget(cast)
      renderer.setClearColor(0x000000,0)
      renderer.render(actors,head)
      const alpha=model && !closing? (view.reduced||view.paused||document.hidden)?1:ease(actorAge/.30):0
      film.show(renderer,plate,cast,cue,tick,alpha,software?.004:opening?.0026:room?.0036:.0055)
      force=false
    } finally {
      renderer.setRenderTarget(null)
      drawing=false
    }
  }
  function onFrame(now:number) {scheduled=0;frameAt(now)}
  function refresh() {
    if(!active || disposed)return
    force=true
    // A suspended WebKit view may not receive another animation frame until
    // it becomes key. Paint an explicitly requested frame without starting a timer.
    if(document.hidden){
      if(scheduled)cancelAnimationFrame(scheduled)
      scheduled=0
      frameAt(performance.now())
    } else if(!scheduled) scheduled=requestAnimationFrame(onFrame)
  }
  function point(e:PointerEvent) {
    if(!active||view.reduced||view.paused||e.pointerType!=='mouse')return
    pointerX=clamp(e.clientX/Math.max(1,innerWidth)*2-1,-1,1)
    pointerY=clamp(e.clientY/Math.max(1,innerHeight)*2-1,-1,1)
  }
  window.addEventListener('pointermove',point,{passive:true})
  function show(next:Exposure) {
    if(disposed)return
    if(!active) {
      active=true
      scene.add(sky.sky)
      scene.fog=fog
      last=0
    }
    if(view.inside!==next.inside){
      room?.dispose()
      room=undefined
      if(next.inside) {
        try { room=buildRoom(next.inside) } catch {onError('没能载入室内，暂从街上看过去。')}
      }
    }
    if(!practical||view.minute!==next.minute) {
      practical?.dispose()
      practical=streetLamps(world,next.minute)
    }
    if(!changed||view.street!==next.street||view.minute!==next.minute||view.occupied?.join()!==next.occupied?.join()){
      changed?.dispose()
      extras?.dispose()
      changed=aftermath(world,next.street||[],next.minute)
      extras=gathering(world,next.street||[],next.occupied||[next.look],next.minute,refresh)
    }
    if(listener && next.listener!==listener.index){
      listener.root.removeFromParent()
      listener.root.visible=true
      listener=undefined
    }
    const swap=next.look!==view.look || !model
    if(next.key!==view.key || swap) elapsed=0
    view=next
    if(view.reduced) {pointerX=0;pointerY=0;pan=0;tilt=0}
    if(swap) {
      closing=true
      void load(next.look).then(p=>{
        if(!p||disposed||p.index!==view.look)return
        if(model && p!==model && model!==listener)model.root.removeFromParent()
        model=p
        p.root.visible=true
        actors.add(p.root)
        closing=false
        actorAge=0
        refresh()
      },()=>{})
    } else closing=false
    if(next.listener!==undefined && next.listener!==next.look && !listener){
      void load(next.listener).then(p=>{
        if(!p||disposed||p.index!==view.listener||p.index===view.look)return
        listener=p
        actors.add(p.root)
        refresh()
      },()=>{})
    }
    refresh()
  }
  function pause() {
    active=false
    cancelAnimationFrame(scheduled)
    scheduled=0
    last=0
    practical?.dispose()
    practical=undefined
    changed?.dispose()
    changed=undefined
    extras?.dispose()
    extras=undefined
    scene.fog=backgroundStore.fog
    sky.sky.removeFromParent()
    const b=backgroundStore
    world.sky.color.copy(b.sky);world.sky.groundColor.copy(b.ground)
    world.sun.color.copy(b.sun);world.sun.position.copy(b.sunPosition)
    world.back.color.copy(b.back);world.sky.intensity=b.fill
    world.sun.intensity=b.power;world.back.intensity=b.rim
    renderer.setRenderTarget(null)
    renderer.setClearColor(0xeee8db,0)
  }
  async function photo(index:number) {
    if(photos.has(index)) return photos.get(index)!
    const p=await load(index)
    if(!p || disposed)return ''
    if(photos.has(index)) return photos.get(index)!
    const previous=model
    const partner=listener
    if(previous && previous!==p)previous.root.removeFromParent()
    if(partner && partner!==p)partner.root.removeFromParent()
    actors.add(p.root)
    p.root.visible=true
    p.root.position.set(0,0,0)
    p.root.rotation.y=index%2===0?.16:-.19
    perform(p,{time:1.1,mood:'soft',move:0,stride:0,talk:0})
    const cam=new T.PerspectiveCamera(24,1,.06,5)
    cam.position.set(0,p.eyeY-.066,1.133)
    cam.lookAt(0,p.eyeY-.064,.115)
    lighting.light(hourOf(1000))
    const target=renderer.getRenderTarget()
    const c=renderer.getClearColor(new T.Color()),opacity=renderer.getClearAlpha()
    renderer.setRenderTarget(photoMat)
    renderer.setClearColor(0x624644,0)
    renderer.render(actors,cam)
    const size=photoMat.width,raw=new Uint8Array(size*size*4)
    renderer.readRenderTargetPixels(photoMat,0,0,size,size,raw)
    renderer.setRenderTarget(target);renderer.setClearColor(c,opacity)
    if(p!==previous && p!==partner)p.root.removeFromParent()
    if(previous)actors.add(previous.root)
    if(partner)actors.add(partner.root)
    const cv=document.createElement('canvas')
    cv.width=cv.height=size
    const ctx=cv.getContext('2d')!,data=ctx.createImageData(size,size)
    for(let y=0;y<size;y++)data.data.set(raw.subarray(y*size*4,(y+1)*size*4),(size-y-1)*size*4)
    ctx.putImageData(data,0,0)
    const result=cv.toDataURL('image/png')
    photos.set(index,result)
    refresh()
    return result
  }
  function dispose(){
    pause()
    room?.dispose()
    disposed=true
    window.removeEventListener('pointermove',point)
    for(const p of figures.values())void p.then(f=>{if(f)freeActor(f)},()=>{})
    key.shadow.dispose();cast.dispose();photoMat.dispose();plate.dispose()
    film.dispose();sky.dispose();set.dispose();figures.clear();photos.clear()
  }
  return {show,refresh,pause,photo,dispose}
}
export type Studio=ReturnType<typeof studio>

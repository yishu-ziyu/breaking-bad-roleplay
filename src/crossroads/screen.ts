import type { Exposure, Studio, World } from './world/studio.ts'
import { shotProp } from './world/shotProp.ts'
import { conversation } from './world/conversation.ts'
import { actor, through, inputLimit } from './life.ts'
import type { Inside } from './world/rooms.ts'
import type { Site } from './setting.ts'
import type { Action, Opening, Life, Prop } from './life.ts'
import type { IconName } from './marks.tsx'

export type Overlay = 'library'|'history'|'contact'|'join'|'settings'|'how'|'casting'|'people'|'clock'|'things'|'air'|'self'|'confirm'|null
export type Venue = 'title'|'stage'|'street'
export type Engine = { world: World; cinema: Studio; City:typeof import('./City.tsx').default }
export type Draft = { kind:'act'|'aside'|'call'; text:string; to?:string; item?:string }
export type Pending=Opening|Action
export const blank:Draft={kind:'act',text:''}
export const objectSymbols:Record<Prop['kind'],IconName>={
  paper:'file',envelope:'mail',keys:'keys',phone:'phone',photo:'grid',cash:'bag',bag:'bag',cup:'mug',box:'box',other:'star'
}
export function expose(w:Life|null,id:string,selected:number,appearance:number,waiting:Pending|null,reduced:boolean,paused:boolean,prior?:Life):Exposure {
  const base={reduced,paused,pending:!!waiting}
  if(!w) {
    return {...base,key:'cover-'+appearance,look:appearance,site:'cover',minute:1096,mood:waiting?'resolve':'soft',pose:'listen'}
  }
  const view=through(w)
  const {self,scene}=view
  const shot=scene.shots[Math.min(scene.shots.length-1,selected)]
  const speaker=shot.who||scene.shots.slice(0,selected).reverse().find(s=>s.who)?.who
  const focus=waiting ? self : speaker ? actor(w,speaker) : view.near[0] || self
  const aim=shotProp(view,selected,prior?through(prior):null,waiting)
  const speaking=waiting && waiting.kind!=='open' && ['aside','call','act'].includes(waiting.kind)
  return {...base,...aim,key:id+(waiting?'-try-':'-')+selected,look:focus.look,
    listener:waiting||w.ended?undefined:conversation(self,focus,shot,selected),
    site:self.at,minute:w.minute,inside:roomFor(scene.place,self.at),street:w.street,occupied:w.cast.map(c=>c.look),
    line:waiting?speaking?waiting.text:'':shot.line,mood:waiting?'resolve':shot.mood,
    close:!waiting&&(selected>0||shot.remote||['hurt','dodge','anger','wary','resolve'].includes(shot.mood)),
  }
}
export function safeRead(name:string) {
  try{return localStorage.getItem('abq.before-dark.v2.notebook.'+name)||''}catch{return ''}
}
export function safeWrite(name:string,text:string) {
  try {
    const k='abq.before-dark.v2.notebook.'+name
    if(text)localStorage.setItem(k,text)
    else localStorage.removeItem(k)
  } catch { /* A blocked storage partition should not break the active scene. */ }
}

// Add a prop or a recipient without replacing something the player has been writing.
export function combine(current:Draft,next:Partial<Draft>):Draft {
  const kind=next.kind??(next.item && current.kind==='call'?'act':current.kind)
  const to=kind==='act'?undefined:next.to||current.to
  const item=kind==='call'?undefined:next.item??current.item
  const prefix=next.text||''
  const add=prefix && !current.text.startsWith(prefix) && current.text.length+prefix.length<=inputLimit
  const text=add?prefix+current.text:current.text
  return {kind,text,...(to?{to}:{}),...(item?{item}:{})}
}

// Resolve only the art department's setting from the authored location.
// This never classifies player intentions, creates story facts or changes travel.
export function roomFor(place:string,site:Site):Inside|undefined {
  if(/停车场|路口|街角|室外|屋外|屋后|巷|公路|马路|门口|门廊|广场|车里|车上|公交站|泳池|球场|操场|人行道|路边|前院|后院|户外|天台|屋顶|沙漠|门外|街边|路旁|大楼外|校门|车旁|店外|台阶|院子|院外|车站|门前|外墙|外面|露天/.test(place))return
  if(/机场|机坪|航空公司|塔台|空管|航站|航务|运行席|候机/.test(place))return 'airport'
  if(/电台|直播间|播音|导播|广播室|录音室|KABQ/i.test(place))return 'radio'
  if(/办公室|经理室|警局|警署|派出所|会计室|会议室|值班室|法庭|警察局|银行|讯问室|审讯|律所|事务所|市政厅|法院|会客室|办事处|接待室|工会/.test(place))return 'office'
  if(/诊所|医院|病房|医务室|候诊|手术室|护理站|急诊|住院|护士|药房|门诊/.test(place))return 'clinic'
  if(/学校|高中|教室|实验室|器材室|化学室|储藏室|课室|教学楼/.test(place))return 'classroom'
  if(/卧室|卧房|床头|床边|客房|房间|\d+\s*号房|房内|套房|旅馆.{0,4}房/.test(place))return 'room'
  if(/餐厅|餐馆|餐吧|邻桌|酒馆|卡座|吧台|小吃店|咖啡店|咖啡馆|饭馆|后厨/.test(place))return 'diner'
  if(/前台|汽车旅馆|旅馆|酒店|大堂|宾馆/.test(place))return 'motel'
  if(/家中|家里|厨房|餐桌|客厅|住宅内|寓所|公寓|家门内|小砖房|砖房|住处|小屋|起居室|餐室|家$/.test(place))return 'kitchen'
  if(/柜台|过道|室内|走廊|大厅|休息室|洗手间/.test(place))return ({diner:'diner',motel:'motel',clinic:'clinic',radio:'radio',school:'classroom',home:'kitchen'} as Partial<Record<Site,Inside>>)[site] || 'office'
}
export function visibleCount(width:number,height:number,cuts:number,letters:number) {
  if(width<=740 || height>width*1.09 || height<675 || cuts>2) return 1
  if(letters>Math.min(154,(height-512)*.44*(Math.min(width/1120,1))))return 1
  return Math.max(1,cuts)
}

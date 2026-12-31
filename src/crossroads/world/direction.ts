import type { Site } from '../setting.ts'
import type { PropKind, Mood } from '../ensemble.ts'

export type Pose='listen'|'offer'|'hold'|'refuse'|'call'|'point'|'leave'|'speak'
export type LightCue=ReturnType<typeof hourOf>
export const clamp=(x:number,a=0,b=1)=>Math.min(Math.max(x,a),b)
export const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x))

// The story uses local time. Time spent composing or exploring doesn't advance it.
export function hourOf(minute:number) {
  const hour=minute%1440/60
  const daylight=ease((hour-5.3)/2.3)*(1-ease((hour-18.2)/2.15))
  const gold=Math.max(Math.exp(-(((hour-6.77)/1.51)**2)),Math.exp(-(((hour-18.31)/1.63)**2)))
  return {daylight,gold,night:1-daylight,sun:Math.sin((hour-6.46)*Math.PI/12.7)}
}
export function blocking(width:number,height:number,cover:boolean,close:boolean) {
  const portrait=width<740 || height>width*1.09
  const aspect=width/Math.max(1,height)
  const eyeX=portrait ? (cover?.62:.57) : clamp(.706+(.02/aspect),.68,.755)
  const eyeY=portrait ? (height<=650?.241:.235) : cover?.348:.333
  const metres=portrait ? (height<=650?.92:.91) : close?.577:cover?.708:.755
  return {portrait,eyeX,eyeY,height:metres}
}
export function intention(move:string,mood:Mood,remote:boolean,item?:PropKind):{pose:Pose;prop?:PropKind} {
  if(remote || mood==='phone' || /接起电话|举起听筒|贴到耳|拨电话|把听筒/.test(move)) return {pose:'call',prop:'phone'}
  if(item && /递|塞到|推给|交给|摊开|还给|向你伸|放到.*手/.test(move))return {pose:'offer',prop:item}
  if(/摆手|摇.*头|挡住|拒绝|别过脸|不给|躲开/.test(move))return {pose:'refuse'}
  if(/指向|指着|一指|指了指|点了点.*方向/.test(move))return {pose:'point'}
  if(item)return {pose:'hold',prop:item}
  if(/转身走|推门离开|头也不回/.test(move)) return {pose:'leave'}
  if(mood==='hurt' || mood==='dodge')return {pose:'listen'}
  return {pose:'speak'}
}
export type LocationShot = [number,number,number,number,number,number,number]
// Position, attention point, vertical field of view. The same meshes form the
// tabletop map and the streets seen behind the actors.
export const cameraAngles:Record<Site|'cover',LocationShot>={
  cover: [ -11.8, 1.52, 5.89,  -5.99, 5.32, -6.1, 53.6 ],
  motel: [ -10.65, 1.6, 4.81, -5.98, 4.16, -8.1, 48 ],
  diner: [ -2.24, 1.46, 2.76, -9.2, 3.42, 12.55, 42 ],
  station: [ 15.52, 1.59, -.62, 7.51, 3.8, 10.32, 45 ],
  radio: [ -13.36, 1.69, 2, -22.1, 3.72, 12.9, 41 ],
  wash: [ 17.31, 1.54, -.1, 22.5, 3.11, 11.5, 38 ],
  yard: [ 4.32, 1.52, -3.33, 14.93, 2.2, -13.1, 33 ],
  school: [ 16.21, 1.69, -24.17, 10.04, 3.44, -36.3, 39 ],
  clinic: [ 5.31, 1.6, 23.84, 11.93, 2.95, 35.74, 38 ],
  home: [ -14.6, 1.58, -24.26, -9.72, 2.6, -36.12, 41 ],
  civic: [ -6.12, 1.68, 24.32, -11.84, 3.95, 36.8, 44 ],
  mesa: [ 34.2, 1.37, -2.61, 48.4, 2.99, .99, 42 ],
}

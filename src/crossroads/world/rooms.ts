import type { Scene } from 'three'
import type { LocationShot } from './direction.ts'
export type Room = {
  scene: Scene
  camera: LocationShot
  portraitCamera?: LocationShot
  update:(seconds:number, minute:number)=>void
  dispose:()=>void
}
export type LocalRoom='kitchen'|'diner'|'motel'|'room'
export type CityRoom='clinic'|'classroom'|'airport'|'radio'|'office'
export type Inside=LocalRoom|CityRoom

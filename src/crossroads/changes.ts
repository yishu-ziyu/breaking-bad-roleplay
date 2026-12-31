import type { Site } from './setting.ts'
import { isSite } from './setting.ts'
import { check, clip, list, member, object, words } from './data.ts'

export const effects=['ambulance','patrol','shutter','vigil','gathering','smoke','plane','taxi','open','press'] as const
export type Effect = typeof effects[number]
export type Trace = {site:Site;effect:Effect;note:string}
const sharedSpace:Record<Effect,string>={
  ambulance:'vehicle',patrol:'vehicle',taxi:'vehicle',press:'vehicle',shutter:'door',open:'door',gathering:'pavement',
  vigil:'pavement',smoke:'smoke',plane:'sky'
}
const maximum=10
export function streetRecord(raw:unknown):Trace[] {
  return list(raw,maximum).map(v=>{
    const item=object(v)
    check(isSite(item.site))
    return {site:item.site,effect:member(item.effect,effects),note:words(item.note,90)}
  })
}
// Model-authored set changes describe public events only. An optional bad
// art hint is ignored, never interpreted as a story event or executable input.
export function updateStreet(before:Trace[]|undefined,raw:unknown,minutes:number):Trace[] {
  let active=(before||[]).filter(t=>minutes<1440||['open','shutter','vigil'].includes(t.effect))
  for (const item of Array.isArray(raw)?raw.slice(0,maximum):[]) {
    if(!item||typeof item!=='object') continue
    const {site,effect,note}=item
    if(!isSite(site))continue
    if(effect==='clear') {
      active=active.filter(t=>t.site!==site)
      continue
    }
    if(!effects.includes(effect)||typeof note!=='string'||!note.trim())continue
    active=active.filter(t=>t.site!==site || sharedSpace[t.effect]!==sharedSpace[effect as Effect])
    active.push({site,effect,note:clip(note.trim(),90).trimEnd()})
  }
  return active.slice(-maximum)
}
export function traces(street:Trace[]) {return street.length?{street}:{}}


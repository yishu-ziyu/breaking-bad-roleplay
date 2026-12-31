import type { Actor, Shot } from '../life.ts'
import { clamp } from './direction.ts'
type Subject=Pick<Actor,'id'|'look'|'status'>&{at:Actor['at']|undefined}

// Only frame the point-of-view character as a listener. No other bystander
// is implied by two people sharing a neighbourhood.
export function conversation(self:Subject, other:Subject, shot:Shot, index:number) {
  if(index!==0 || !shot.who || shot.remote || shot.who!==other.id || !shot.line
    || other.id===self.id || other.look===self.look || other.at!==self.at || other.status!=='active')return
  return self.look
}
export function pairLayout(width:number,height:number) {
  const aspect=width/Math.max(1,height)
  if(width<938 || aspect<1.31)return null
  const metres=clamp(1.37/aspect+.093,.869,1.115)
  const separation=clamp(.475/(metres*aspect),.244,.277)
  return {speaker:.752-separation*.5,listener:.752+separation*.5,height:metres}
}

import type {Actor} from './life.ts'

// Used only for the first model call. The timeline and every subsequent
// turn use the identity that came back, not the request to roll the dice.
export const chooseForMe='请随机创造一个与这座城有具体牵挂的平凡成年人。让我在生活里的一件小事上，有机会完全改变本会发生的历史。'
export function findBeginning(typed:string,self:Pick<Actor,'name'|'role'|'knows'>) {
  return typed || self.name+' · '+self.role+'。'+self.knows
}

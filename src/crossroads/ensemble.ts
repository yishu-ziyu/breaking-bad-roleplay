// Permanent casting slots. Appearance doesn't lock a player to a profession.
export const looks = [
  '女，三十多岁，黑发，石榴红衬衣',
  '男，四十多岁，晒黑，靛蓝衬衫',
  '女，五十来岁，深肤，鬈发，海绿上衣',
  '男，二十来岁，深色短发，浅色短袖',
  '女，二十多岁，亚裔，辫子，姜黄上衣',
  '男，三十多岁，深肤，工装',
  '女，四十多岁，栗发，浅褐外套',
  '男，六十多岁，银发，方框眼镜，西服',
  '女，二十多岁，马尾，红褐外套',
  '男，五十多岁，络腮胡，橄榄绿夹克',
  '女，六十多岁，银灰短发，靛蓝衬衣',
  '男，三十多岁，亚裔，深色西服',
] as const
export const isLook = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < looks.length
export const moods = ['still', 'wary', 'soft', 'anger', 'hurt', 'dodge', 'shock', 'smile', 'resolve', 'phone'] as const
export type Mood = typeof moods[number]
export const kinds = ['paper', 'envelope', 'keys', 'phone', 'photo', 'cash', 'bag', 'cup', 'box', 'other'] as const
export type PropKind = typeof kinds[number]
export function availableLook(suggested: number, occupied: number[]) {
  if (!occupied.includes(suggested)) return suggested
  return looks.findIndex((_, n) => !occupied.includes(n) && n%2===suggested%2)
}

import type { Point, Site } from '../setting.ts'
import type { State } from '../story.ts'
import { walkable } from './path.ts'

const spots: Record<Site, [number, number][]> = {
  yard: [
    [6.3, -9.6],
    [13.9, -6.15],
    [18.6, -6.93],
    [12.9, -9.5],
    [5.9, -6.8],
    [15.3, -12.1],
  ],
  motel: [
    [-13.05, -8.1],
    [-16.19, -5.4],
    [-6.25, -7.5],
    [-12.12, -11.07],
    [-19.4, -5.7],
    [-11, -8.4],
  ],
  diner: [
    [-5.6, 6.1],
    [-11.92, 9.41],
    [-9.9, 5.42],
    [-14.49, 9.69],
    [-6.33, 9.1],
    [-15.94, 7.36],
  ],
  station: [
    [10.74, 11.09],
    [13.31, 6.22],
    [5.13, 7.67],
    [10.4, 14.61],
    [11.15, 5.61],
    [10.37, 8.94],
  ],
  wash: [
    [23, 5.71],
    [18.08, 7.46],
    [25.89, 7.02],
    [23.91, 8.58],
    [21.97, 8.97],
    [26.95, 10.13],
  ],
  radio: [
    [-16.41, 6.5],
    [-24.41, 8.78],
    [-21.37, 5.49],
    [-17.07, 8.97],
    [-25.85, 9.97],
    [-22.21, 9.19],
  ],
}
export function activeFind(s: State | null) {
  const f = s?.scene.find
  if (!f || !s || s.ending || s.discoveries?.some((x) => x.site === f.site || x.title === f.title)) return
  return f
}
export function cluePoint(s: State): Point | undefined {
  const item = activeFind(s)
  if (!item) return
  const list = spots[item.site]
  for (let i = 0; i < list.length; i++) {
    const [x, z] = list[(s.seed + s.turn * 7 + i) % list.length]
    if (walkable({ x, z })) return { x, z }
  }
}

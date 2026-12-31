export type CoreSite = 'motel' | 'yard' | 'wash' | 'radio' | 'diner' | 'station'
export type Site = CoreSite | 'home' | 'school' | 'clinic' | 'civic' | 'mesa'
export type Point = { x: number; z: number }
export type Place = Point & { id: Site; title: string; sign: string; angle: number }
export const places: Place[] = [
  { id: 'motel', title: '日落旅馆', sign: 'Sunset Motel', x: -9, z: -6.6, angle: -0.52 },
  { id: 'yard', title: '西街车场', sign: 'Salvage', x: 9.4, z: -8.3, angle: -0.56 },
  { id: 'wash', title: '蓝浪洗车行', sign: 'Blue Wave', x: 20.6, z: 6.9, angle: 2.62 },
  { id: 'radio', title: 'KABQ 电台', sign: 'KABQ', x: -19.6, z: 7.6, angle: -2.71 },
  { id: 'diner', title: '流星餐厅', sign: 'Comet Diner', x: -7.9, z: 7.4, angle: 2.72 },
  { id: 'station', title: '66 号加油站', sign: 'Route 66', x: 8.2, z: 7.8, angle: 2.61 },
  { id: 'home', title: '棉白杨街', sign: 'Cottonwood', x: -11.3, z: -31, angle: 0.24 },
  { id: 'school', title: '公立高中', sign: 'High School', x: 11.5, z: -30.8, angle: -0.32 },
  { id: 'clinic', title: '社区医院', sign: 'Medical Center', x: 9.4, z: 31, angle: 3.47 },
  { id: 'civic', title: '市政广场', sign: 'Civic Plaza', x: -11.6, z: 30.95, angle: 2.76 },
  { id: 'mesa', title: '城东荒漠', sign: 'East Mesa', x: 41.6, z: -3.96, angle: -1.26 },
]
export const place = (id: Site) => places.find((p) => p.id === id)!
export const isSite = (s: unknown): s is Site => places.some((p) => p.id === s)

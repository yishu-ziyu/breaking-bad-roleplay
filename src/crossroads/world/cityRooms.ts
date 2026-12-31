import type { CityRoom, Room } from './rooms.ts'
import { airport } from './cityRoomAirport.ts'
import { clinic } from './cityRoomClinic.ts'
import { classroom } from './cityRoomSchool.ts'
import { office } from './cityRoomOffice.ts'
import { radio } from './cityRoomRadio.ts'

// Only the room in shot should allocate textures and geometry.
const sets: Record<CityRoom, () => Room> = { clinic, classroom, airport, radio, office }
export function cityRoom(id: CityRoom): Room {
  return sets[id]()
}

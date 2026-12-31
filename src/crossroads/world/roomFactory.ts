import type { Inside, Room } from './rooms.ts'
import { localRoom } from './localRooms.ts'
import { cityRoom } from './cityRooms.ts'

export function buildRoom(name:Inside):Room {
  if(name==='motel'||name==='diner'||name==='room'||name==='kitchen')return localRoom(name)
  return cityRoom(name)
}

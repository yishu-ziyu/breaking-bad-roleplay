import type { LocalRoom, Room } from './rooms.ts'
import { kitchen } from './localRoomKitchen.ts'
import { diner } from './localRoomDiner.ts'
import { motel } from './localRoomMotel.ts'
import { room } from './localRoomRoom.ts'

// Build only the room that is visible. Its owner disposes it on the next cut.
const locations: Record<LocalRoom, () => Room> = { kitchen, diner, motel, room }
export function localRoom(id: LocalRoom): Room {
  return locations[id]()
}

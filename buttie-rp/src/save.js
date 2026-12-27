import { Game, characters, friends, limit, returnWindowMs } from './village.js'
import { games } from './classGames.js'

export const saveKey = 'buttie-last-game-v1'
let temporary

// A solo copy contains just this player, Butko, the plush villagers and the
// current class game. Never copy other players, live tickets or pending events.
export function saveGame(s, yaw, pitch) {
  const { time, villagers } = s.frame
  const player = s.frame.players.find((p) => p.id === s.id)
  if (!player) return
  const mode = player.classroom?.mode
  const data = JSON.stringify({
    time,
    player,
    villagers,
    yaw,
    pitch,
    gallery: player.toys?.gallery ?? s.game?.gallery.get(player) ?? s.gallery,
    roomGame: mode ? s.frame.games?.[mode] : undefined,
    online: !s.local,
    bookmark: s.bookmark && { ...s.bookmark, until: Date.now() + returnWindowMs },
  })
  try {
    localStorage.setItem(saveKey, data)
    temporary = undefined
  } catch {
    // When storage is full, Continue can still work from this menu.
    temporary = data
  }
}

function placed(p) {
  return Number.isFinite(p?.x) && Number.isFinite(p?.z)
}

export function lastGame() {
  try {
    const data = JSON.parse(temporary ?? localStorage.getItem(saveKey))
    if (!data) return
    const { player, villagers, time, yaw, pitch, bookmark } = data
    if (
      ![time, yaw, pitch].every(Number.isFinite) ||
      time < 0 ||
      !placed(player) ||
      !placed(player.twin) ||
      !Number.isInteger(player.id) ||
      player.id < 1 ||
      player.id > limit ||
      !player.until ||
      !characters.includes(player.character) ||
      !Array.isArray(villagers) ||
      villagers.length !== friends.length ||
      !villagers.every(placed)
    )
      return
    const c = player.classroom
    if (c && (!placed(c) || (!Number.isFinite(c.until) && !Object.hasOwn(games, c.mode)))) return
    if (
      !data.online ||
      !(bookmark?.until > Date.now()) ||
      !/^save\.[0-9a-f-]{36}$/.test(bookmark.key) ||
      !/^(?:public-(?:v\d+-)?\d+|[A-HJ-NP-Z2-9]{6})$/.test(bookmark.room)
    )
      delete data.bookmark
    return data
  } catch {
    // A broken or unavailable save should never prevent a new game.
  }
}

export function restoreLocal({ player, time, villagers, roomGame, gallery }) {
  const game = new Game()
  game.time = time
  game.villagers = villagers
  player.dx = player.dz = player.turn = player.speed = 0
  // The first press after loading cannot be a double tap from before leaving.
  delete player.until.next
  game.players.set(player.id, player)
  if (gallery) game.gallery.set(player, gallery)
  const mode = player.classroom?.mode
  if (mode && Array.isArray(roomGame?.bots)) game.games[mode] = roomGame
  return game
}

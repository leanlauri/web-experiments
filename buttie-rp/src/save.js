import { Game, characters, friends, limit, returnWindowMs } from './village.js'
import { games } from './classGames.js'
import { dayLength, cycle } from './daylight.js'
import { countries } from './travel.js'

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
    dayLength,
    time,
    player,
    villagers,
    yaw,
    pitch,
    gallery:
      (player.visit === undefined ? player.toys?.gallery : undefined) ??
      s.game?.gallery.get(player) ??
      s.gallery,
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

// Older saves started 35 seconds into an 80-second day, with the same
// 40-second night. Keep the weekday and time since dawn or sunset. Move
// absolute timestamps together so a running activity keeps its duration.
function extendOldDay(data) {
  const { player, roomGame } = data
  const oldClock = Math.round(data.time * 1000) / 1000 + 35
  const day = Math.floor(oldClock / 120)
  const shift = 35 + day * (cycle - 120) + (oldClock % 120 >= 80 ? dayLength - 80 : 0)
  data.time += shift
  data.dayLength = dayLength
  function move(obj, ...keys) {
    for (const key of keys) if (Number.isFinite(obj?.[key])) obj[key] += shift
  }
  move(player, 'ballAt', 'thinking')
  if (player.finish) move(player, 'finish')
  move(player.until, ...Object.keys(player.until))
  move(player.toys, 'start', 'stackedAt', 'turnedAt', 'hungUntil')
  move(player.outing, 'start')
  move(player.sling, 'start')
  move(player.classroom, 'until')
  move(roomGame, 'start', 'since', 'moved', 'next')
  if (roomGame?.ready) move(roomGame.ready, ...Object.keys(roomGame.ready))
}

export function lastGame() {
  try {
    const data = JSON.parse(temporary ?? localStorage.getItem(saveKey))
    if (!data) return
    const { player, villagers, time, yaw, pitch, bookmark } = data
    if (player?.character === 'Ferendina') player.character = 'Ferrandina'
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
      (player.visit !== undefined && (!Number.isInteger(player.visit) || !friends[player.visit])) ||
      (player.trip !== undefined && !countries.includes(player.trip)) ||
      !Array.isArray(villagers) ||
      villagers.length !== friends.length ||
      !villagers.every(placed)
    )
      return
    villagers.forEach((v, i) => {
      v.name = friends[i][0]
    })
    const c = player.classroom
    if (c && (!placed(c) || (!Number.isFinite(c.until) && !Object.hasOwn(games, c.mode)))) return
    if (data.dayLength === undefined) extendOldDay(data)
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

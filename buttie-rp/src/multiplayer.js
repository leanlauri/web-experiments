import { appSwitchMs } from './village.js'

// Phones can discard a background page and load it again on return. Save
// only a short-lived claim in this tab, never in a link or shared storage.
const storageKey = 'buttie-away'
function saveVisit(visit) {
  try {
    if (visit) sessionStorage.setItem(storageKey, JSON.stringify(visit))
    else sessionStorage.removeItem(storageKey)
  } catch {
    // In-memory reconnects still work when browser storage is disabled.
  }
}

export function takeVisit() {
  try {
    const saved = sessionStorage.getItem(storageKey)
    if (!saved) return
    saveVisit(null)
    const { ticket, room, until } = JSON.parse(saved)
    if (!Number.isFinite(until) || until <= Date.now()) return
    if (!/^visit\.[0-9a-f-]{36}$/.test(ticket) || !/^(?:public-(?:v\d+-)?\d+|[A-HJ-NP-Z2-9]{6})$/.test(room))
      return
    return { ticket, room, code: room.startsWith('public-') ? '' : room }
  } catch {
    // Ignore unavailable or malformed session data.
  }
}

export function connectVillage(
  mode,
  { sendInput, onWall, onFrame, offline, refused, clearInput, welcome, bookmark },
) {
  const base = new URL('/buttie-rp/api/', import.meta.env.VITE_MULTIPLAYER_ORIGIN || location.href)
  base.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:'
  let socket, retry, timeout, ping, deadline
  let delay = 300
  let connected = false
  let away = false

  function stopSocket(leaving = false) {
    clearTimeout(timeout)
    clearInterval(ping)
    const previous = socket
    socket = null
    if (leaving && previous?.readyState === WebSocket.OPEN) {
      previous.send(JSON.stringify({ action: 'leave' }))
    }
    previous?.close(1000, leaving ? 'Leave village' : 'Reconnecting')
    connected = false
  }

  function connect() {
    clearTimeout(retry)
    const ticket = welcome?.ticket ?? bookmark?.key
    const path = ticket ? 'resume/' + (welcome?.room ?? bookmark.room) : mode
    const ws = (socket = new WebSocket(new URL(path, base), ticket ? [ticket] : []))
    let first = true

    function lost(event) {
      if (socket !== ws) return
      stopSocket()
      if (!welcome || event?.code === 4002) return refused(mode)
      offline()
      if (event?.code === 4001) {
        // The reservation expired or the Worker restarted. Try a fresh
        // place in the same private village, or find a new Quick Play slot.
        mode = welcome.code ? 'join/' + welcome.code : 'quick'
        welcome = null
      }
      if (!away) retry = setTimeout(connect, delay)
      delay = Math.min(delay * 2, 5000)
    }
    timeout = setTimeout(lost, 9500)
    ws.onclose = lost
    ws.onmessage = ({ data }) => {
      if (socket !== ws) return
      const packet = JSON.parse(data)
      deadline = Date.now() + 10000
      if (packet.artWall) return onWall(packet.artWall)
      if (packet.id) {
        bookmark = null
        welcome = packet
        connected = true
        if (away) remember()
        if (!ticket) sendInput(true)
        ping = setInterval(() => {
          if (away || document.hidden) return
          if (Date.now() > deadline) return lost()
          sendInput(false)
        }, 50)
        return
      }
      if (first) {
        clearTimeout(timeout)
        delay = 300
      }
      onFrame(packet, welcome, first && !ticket)
      first = false
    }
  }

  function remember() {
    if (welcome?.ticket)
      saveVisit({ ticket: welcome.ticket, room: welcome.room, until: Date.now() + appSwitchMs })
  }
  function pause() {
    if (away) return
    away = true
    remember()
    clearTimeout(retry)
    clearInput()
  }
  function wake() {
    if (document.hidden) return
    if (away) saveVisit(null)
    away = false
    if (!socket || socket.readyState >= WebSocket.CLOSING) {
      stopSocket()
      connect()
    } else if (connected) {
      // Some mobile sockets still look open after the radio has switched
      // networks. Ask for a frame now and replace a silent socket promptly.
      deadline = Date.now() + 1500
      sendInput(false)
    }
  }
  function visibility() {
    if (document.hidden) pause()
    else wake()
  }
  function leave() {
    window.removeEventListener('online', wake)
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', pause)
    window.removeEventListener('pageshow', wake)
    saveVisit(null)
    clearTimeout(retry)
    stopSocket(true)
  }
  connect()
  window.addEventListener('online', wake)
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', pause)
  window.addEventListener('pageshow', wake)
  if (document.hidden) pause()
  return {
    leave,
    send(input) {
      if (connected && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(input))
    },
  }
}

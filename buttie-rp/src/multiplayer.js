// One game session may span several WebSockets. The visit ticket stays in
// memory, scoped to this tab, and is never part of a URL or public frame.
export function connectVillage(mode, { sendInput, onFrame, offline, refused }) {
  const base = new URL('/buttie-rp/api/', import.meta.env.VITE_MULTIPLAYER_ORIGIN || location.href)
  base.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:'
  let socket, welcome, retry, timeout, ping, lastFrame
  let delay = 300
  let connected = false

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
    const ticket = welcome?.ticket
    const path = ticket ? 'resume/' + welcome.room : mode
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
      retry = setTimeout(connect, delay)
      delay = Math.min(delay * 2, 5000)
    }
    timeout = setTimeout(lost, 9500)
    ws.onclose = lost
    ws.onmessage = ({ data }) => {
      if (socket !== ws) return
      const packet = JSON.parse(data)
      lastFrame = Date.now()
      if (packet.id) {
        welcome = packet
        connected = true
        sendInput(!ticket)
        ping = setInterval(() => {
          if (!document.hidden && Date.now() - lastFrame > 10000) return lost()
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

  function wake() {
    if (document.hidden) return
    if (!socket) connect()
    else if (connected) {
      // Give a backgrounded tab a chance to receive a fresh snapshot.
      lastFrame = Date.now()
      sendInput(false)
    }
  }
  function pageHidden(event) {
    if (!event.persisted) leave()
  }
  function leave() {
    window.removeEventListener('online', wake)
    document.removeEventListener('visibilitychange', wake)
    window.removeEventListener('pagehide', pageHidden)
    clearTimeout(retry)
    stopSocket(true)
  }
  connect()
  window.addEventListener('online', wake)
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('pagehide', pageHidden)
  return {
    leave,
    send(input) {
      if (connected && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(input))
    },
  }
}

const cloudflare = new URL("https://webexperiments.createdinformed.com/axolotl-olivia/");
const source = new URL(import.meta.url);
const localWorker = ["localhost", "127.0.0.1", "[::1]"].includes(source.hostname) && source.port === "8788";
const base = localWorker || source.hostname.endsWith(".workers.dev") || source.origin === cloudflare.origin
  ? source : cloudflare;

export function connectToCove({ input, onWelcome, onState, onClose }) {
  const url = new URL("api/quick-join", base);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(url);
  const started = performance.now();
  let heardAt = started;
  let pingAt = started;
  let sentAt = 0;
  let lastInput;
  let slot;
  let joined = false;
  let closed = false;

  function send(message) {
    if (socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 4096) {
      socket.send(message);
      return true;
    }
    return false;
  }

  function sendInput() {
    if (!joined) return;
    const now = performance.now();
    const move = input();
    const message = JSON.stringify({ type: "move", ...move });
    if (message === lastInput && (!(move.turn || move.forward) || now - sentAt < 300)) return;
    if (send(message)) {
      lastInput = message;
      sentAt = now;
    }
  }

  function finish(message) {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    socket.close();
    onClose(message);
  }

  const timer = setInterval(() => {
    const now = performance.now();
    if (!joined && now - started > 8000) {
      finish("The cove took too long to respond. Try Quick Join again.");
      return;
    }
    if (joined && now - heardAt > 25000) {
      finish("Connection lost. Use Quick Join to play online again.");
      return;
    }
    if (now - pingAt >= 8000 && send("ping")) pingAt = now;
    sendInput();
  }, 50);

  socket.addEventListener("message", event => {
    if (closed) return;
    heardAt = performance.now();
    if (event.data === "pong") return;
    const data = JSON.parse(event.data);
    if (data.type === "welcome") {
      slot = data.slot;
      onWelcome(slot);
    }
    if (data.type === "state" && slot !== undefined) {
      joined = true;
      onState(data, heardAt);
    }
  });
  socket.addEventListener("close", () => finish(joined
    ? "Connection lost. Use Quick Join to play online again."
    : "Couldn’t reach the cove. Try Quick Join again."));

  return {
    build: upgrade => send(JSON.stringify({ type: "build", upgrade })),
    setProfile: ({ name, hue }) => send(JSON.stringify({ type: "profile", name, hue })),
    sendInput,
    close: () => finish(""),
  };
}

import { DurableObject } from "cloudflare:workers";
import { buildUpgrade, collect, createCove, createSwimmer, palette, swim, upgrades } from "../public/cove.js";

const TICK_MS = 50;
const INPUT_TIMEOUT_MS = 800;
const GAME_PATH = "/axolotl-olivia";
const idle = { turn: 0, forward: 0 };
const now = () => Date.now() / 1000;
const axis = (value) => Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === GAME_PATH || url.pathname === `${GAME_PATH}/index.html`) {
      url.pathname = `${GAME_PATH}/`;
      return Response.redirect(url, 308);
    }
    const mounted = url.pathname.startsWith(`${GAME_PATH}/`);
    if (mounted) url.pathname = url.pathname.slice(GAME_PATH.length);
    if (url.pathname === "/api/health") {
      return Response.json({ service: "axolotl-olivia" });
    }
    if (url.pathname === "/api/quick-join") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("Expected a WebSocket connection", { status: 426 });
      }
      return env.COVES.getByName("quick-join").fetch(request);
    }
    return env.ASSETS.fetch(mounted ? new Request(url, request) : request);
  },
};

function newRoom(id = crypto.randomUUID(), cove = createCove()) {
  return { id, cove, sockets: new Map(), inputs: new Map() };
}

export class Coves extends DurableObject {
  rooms = new Map();
  connections = new Map();
  moving = new Set();
  timer;
  lastTick;

  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    // A cove lives as long as at least one player is connected. Attachments
    // keep its progress available when Cloudflare hibernates the WebSockets.
    for (const ws of ctx.getWebSockets()) {
      const saved = ws.deserializeAttachment();
      if (!saved || ws.readyState !== WebSocket.OPEN) continue;
      const room = this.rooms.get(saved.id) ?? newRoom(saved.id, saved.cove);
      this.rooms.set(room.id, room);
      room.sockets.set(saved.slot, ws);
      this.connections.set(ws, { room, slot: saved.slot });
    }
    for (const room of this.rooms.values()) {
      room.cove.players = room.cove.players.filter(player => room.sockets.has(player.slot));
      for (const player of room.cove.players) player.swimming = false;
    }
  }

  fetch() {
    const room = [...this.rooms.values()].find(cove => cove.sockets.size === 1) ?? newRoom();
    this.rooms.set(room.id, room);
    const slot = room.sockets.has(0) ? 1 : 0;
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    room.sockets.set(slot, server);
    this.connections.set(server, { room, slot });
    room.cove.players.push(createSwimmer(slot));
    room.cove.players.sort((a, b) => a.slot - b.slot);
    this.save(room);
    server.send(JSON.stringify({ type: "welcome", slot }));
    this.broadcast(room);
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, message) {
    if (typeof message !== "string" || message.length > 256) return;
    const connection = this.connections.get(ws);
    if (!connection) return;
    const { room, slot } = connection;

    let action;
    try {
      action = JSON.parse(message);
    } catch {
      return;
    }
    if (action?.type === "build") {
      const upgrade = upgrades.find(item => item.id === action.upgrade);
      const notice = upgrade && buildUpgrade(room.cove, upgrade);
      if (!notice) return;
      this.save(room);
      this.broadcast(room, notice);
    }
    if (action?.type === "profile") {
      const name = typeof action.name === "string" ? action.name.trim().slice(0, 18) : "";
      if (!name || typeof action.hue !== "string" || !Object.hasOwn(palette, action.hue)) return;
      const player = room.cove.players.find(player => player.slot === slot);
      if (player.name === name && player.hue === action.hue) return;
      Object.assign(player, { name, hue: action.hue });
      this.save(room);
      this.broadcast(room);
    }
    if (action?.type === "move") {
      const turn = axis(action.turn);
      const forward = axis(action.forward);
      if (turn || forward) {
        room.inputs.set(slot, { turn, forward, expires: Date.now() + INPUT_TIMEOUT_MS });
        this.moving.add(room);
        if (this.timer === undefined) {
          this.lastTick = now();
          this.timer = setInterval(() => this.tick(), TICK_MS);
        }
      } else {
        room.inputs.delete(slot);
      }
    }
  }

  tick() {
    const time = now();
    const dt = Math.max(0, Math.min(.1, time - this.lastTick));
    this.lastTick = time;
    for (const room of this.moving) {
      let changed = false;
      let save = false;
      let notice;
      for (const player of room.cove.players) {
        const input = room.inputs.get(player.slot);
        const steering = input?.expires > time * 1000 ? input : undefined;
        if (!steering) room.inputs.delete(player.slot);
        const wasSwimming = player.swimming;
        if (!steering && !wasSwimming) continue;
        swim(player, steering ?? idle, dt);
        const pickup = collect(room.cove, player, time);
        notice = pickup?.notice ?? notice;
        save ||= Boolean(pickup) || (wasSwimming && !player.swimming);
        changed = true;
      }
      if (!room.inputs.size && room.cove.players.every(player => !player.swimming)) {
        this.moving.delete(room);
        save = true;
      }
      if (save) this.save(room);
      if (changed) this.broadcast(room, notice, time);
    }
    if (!this.moving.size) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  webSocketClose(ws) {
    const connection = this.connections.get(ws);
    if (!connection) return;
    const { room, slot } = connection;
    this.connections.delete(ws);
    room.sockets.delete(slot);
    room.inputs.delete(slot);
    room.cove.players = room.cove.players.filter(player => player.slot !== slot);
    if (!room.sockets.size) {
      this.rooms.delete(room.id);
      this.moving.delete(room);
      return;
    }
    this.save(room);
    this.broadcast(room);
  }

  webSocketError(ws) {
    this.webSocketClose(ws);
  }

  save(room) {
    for (const [slot, ws] of room.sockets) {
      if (ws.readyState === WebSocket.OPEN) ws.serializeAttachment({ id: room.id, slot, cove: room.cove });
    }
  }

  broadcast(room, notice, time = now()) {
    const { players, stash, built, deposits, treasures } = room.cove;
    const message = JSON.stringify({
      type: "state", players, stash, built, deposits, ready: treasures.map(item => item.ready), time, notice,
    });
    for (const ws of room.sockets.values()) {
      if (ws.readyState === WebSocket.OPEN) ws.send(message);
    }
  }
}

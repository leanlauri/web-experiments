import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";

const game = new URL(process.env.GAME_URL ?? "http://localhost:8788");
if (!game.pathname.endsWith("/")) game.pathname += "/";
const quickJoin = new URL("api/quick-join", game);
const endpoint = new URL(quickJoin);
endpoint.protocol = endpoint.protocol === "https:" ? "wss:" : "ws:";

function player(t) {
  const socket = new WebSocket(endpoint);
  let slot;
  let state;
  let failure;
  socket.addEventListener("message", ({ data }) => {
    if (data === "pong") return;
    const message = JSON.parse(data);
    if (message.type === "welcome") slot = message.slot;
    if (message.type === "state") state = message;
  });
  socket.addEventListener("error", () => { failure = new Error("WebSocket failed"); });
  socket.addEventListener("close", ({ code, reason }) => {
    failure = new Error(`WebSocket closed: ${code} ${reason}`);
  });
  t.after(() => socket.close());

  return {
    get slot() { return slot; },
    send: message => socket.send(JSON.stringify(message)),
    close: () => socket.close(),
    async until(predicate, description) {
      const end = Date.now() + 7000;
      while (Date.now() < end) {
        if (failure) throw failure;
        if (state && predicate(state)) return state;
        await delay(25);
      }
      assert.fail(`Timed out waiting for ${description}: ${JSON.stringify(state)}`);
    },
    async swimTo(x, y) {
      const send = () => {
        const swimmer = state.players.find(player => player.slot === slot);
        const dx = x - swimmer.x;
        const dy = y - swimmer.y;
        const bearing = Math.atan2(dy, dx) - swimmer.heading;
        const angle = Math.atan2(Math.sin(bearing), Math.cos(bearing));
        const turn = Math.max(-1, Math.min(1, angle * 4));
        const forward = Math.abs(angle) < .4 ? Math.min(1, Math.hypot(dx, dy) / 35) : 0;
        this.send({ type: "move", turn, forward });
      };
      send();
      const timer = setInterval(send, 50);
      try {
        return await this.until(({ players }) => players.some(player =>
          player.slot === slot && Math.hypot(x - player.x, y - player.y) < 8), `swim to ${x}, ${y}`);
      } finally {
        clearInterval(timer);
        if (socket.readyState === WebSocket.OPEN) this.send({ type: "move", turn: 0, forward: 0 });
      }
    },
  };
}

test("Quick Join pairs swimmers and keeps other coves separate", async t => {
  const response = await fetch(quickJoin, { headers: { Connection: "close" } });
  assert.equal(response.status, 426);
  await response.body.cancel();

  const first = player(t);
  await first.until(state => state.players.length === 1, "first swimmer");
  const second = player(t);
  await Promise.all([first, second].map(swimmer =>
    swimmer.until(state => state.players.length === 2, "two swimmers in the same cove")));
  assert.notEqual(first.slot, second.slot);

  const third = player(t);
  await third.until(state => state.players.length === 1, "a new cove when the first is full");
  const fourth = player(t);
  await fourth.until(state => state.players.length === 2, "a second pair of swimmers");

  const swimmer = second.slot === 0 ? second : first;
  const partner = swimmer === first ? second : first;
  swimmer.send({ type: "profile", name: "Nori", hue: "purple" });
  await partner.until(state => state.players[0].name === "Nori" && state.players[0].hue === "purple", "online character profile");
  partner.send({ type: "build", upgrade: "lamp" });
  for (const point of [[455, 540], [766, 537], [1130, 610], [1060, 395]]) {
    await swimmer.swimTo(...point);
  }
  await partner.until(state => state.players[0].bag.pearl >= 4 && state.ready[0] > state.time,
    "partner seeing collected pearls disappear");
  await swimmer.swimTo(220, 587);
  const deposit = await partner.until(state => state.stash.pearl >= 4, "partner seeing a shared deposit");

  partner.send({ type: "build", upgrade: "lamp" });
  swimmer.send({ type: "build", upgrade: "lamp" });
  const built = await swimmer.until(state => state.built.includes("lamp"), "shared lanterns");
  assert.deepEqual(built.built, ["lamp"]);
  assert.equal(built.stash.pearl, deposit.stash.pearl - 4);
  await partner.until(state => state.built.includes("lamp"), "partner seeing the same lanterns");

  fourth.close();
  await third.until(state => state.players.length === 1 && !state.built.length && !state.stash.pearl,
    "the other cove staying independent");
  third.close();
  swimmer.close();
  await partner.until(state => state.players.length === 1 && state.built.includes("lamp"),
    "partner keeping progress after a departure");

  // Give Cloudflare time to hibernate the idle Durable Object.
  await delay(11000);
  const replacement = player(t);
  await replacement.until(state => state.players.length === 2 && state.built.includes("lamp"),
    "a replacement joining the existing cove with its upgrades");
});

test("the server limits movement and stops on stale input", async t => {
  const swimmer = player(t);
  const initial = await swimmer.until(state => state.players.length > 0, "spawn");
  const start = initial.players.find(player => player.slot === swimmer.slot);
  swimmer.send({ type: "move", turn: 0, forward: 5000 });
  const stopped = await swimmer.until(({ players }) => players.some(player =>
    player.slot === swimmer.slot && player.x > start.x && !player.swimming), "a stop after input expires");
  const end = stopped.players.find(player => player.slot === swimmer.slot);
  assert.ok(Math.hypot(end.x - start.x, end.y - start.y) <= 220,
    "a stale input moves for at most one second at normal speed");
  assert.equal(end.heading, start.heading);
});

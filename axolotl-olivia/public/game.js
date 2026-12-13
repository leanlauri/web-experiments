import {
  WIDTH, HEIGHT, DEN, resources, types, total, upgrades, palette,
  createCove, createSwimmer, treasureY, swim, collect, canBuild, buildUpgrade,
} from "./cove.js";
import { connectToCove } from "./online.js";

const SAVE_KEY = "axolotl-olivia-den-v1";
const canvas = document.querySelector("#ocean");
const ctx = canvas.getContext("2d");
const $ = (selector) => document.querySelector(selector);

const local = createCove();
const profiles = [createSwimmer(0), createSwimmer(1)];
local.players.push(profiles[0]);
try {
  const save = JSON.parse(localStorage.getItem(SAVE_KEY));
  for (const type of types) {
    if (Number.isSafeInteger(save?.stash?.[type]) && save.stash[type] >= 0) local.stash[type] = save.stash[type];
  }
  if (Array.isArray(save?.built)) local.built = upgrades.map(({ id }) => id).filter(id => save.built.includes(id));
} catch {
  // The game remains playable when browser storage is unavailable.
}

const PROFILE_KEY = "axolotl-olivia-characters-v1";
try {
  const profiles = JSON.parse(localStorage.getItem(PROFILE_KEY));
  const hues = profiles.map((player, index) => {
    const profile = profiles?.[index];
    if (typeof profile?.name === "string" && profile.name.trim()) player.name = profile.name.trim().slice(0, 18);
    return Object.hasOwn(palette, profile?.hue) ? profile.hue : player.hue;
  });
  if (hues[0] !== hues[1]) profiles.forEach((player, index) => { player.hue = hues[index]; });
} catch {
  // Default characters are available without browser storage.
}
const settings = $("#characters");
const held = new Set();
const help = $("#instructions");
const thumbstick = $("#thumbstick");
const stick = { pointer: undefined, x: 0, y: 0 };
let coop = false;
let waterInput;
let noticeTimer;
const quickJoin = $("#quick-join");
const status = $("#online-status");
let online;
let pointer;

function currentCove() {
  return online?.receivedAt === undefined ? local : online.cove;
}

function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function path(g, shape, fill, stroke, width = 1) {
  const outline = new Path2D(shape);
  if (fill) {
    g.fillStyle = fill;
    g.fill(outline);
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.stroke(outline);
  }
}

function ellipse(g, x, y, rx, ry, color, rotation = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
}

function seaweed(g, x, y, size, color, bend = 0) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.rotate(bend);
  path(g, "M0 0 C-26 -28 -13 -65 -36 -88 C-8 -80 7 -49 1 -14 C1 -46 22 -64 12 -99 C38 -78 22 -32 6 0 Z", color);
  path(g, "M0 0 Q-9 -47 -26 -71 M3 -4 Q21 -46 20 -73", null, "#b2fbe63a", 1);
  g.restore();
}

function coral(g, x, y, scale, color) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  path(g, "M0 1 Q0 -19 8 -39 Q15 -53 12 -70 M5 -31 Q-15 -34 -20 -54 M10 -47 Q29 -53 31 -72 M-2 -16 Q-21 -19 -31 -31 M0 -11 Q21 -17 29 -34 M-18 -48 L-15 -62 M26 -62 L39 -67", null, color, 8);
  g.restore();
}

const reefRandom = random(451);
const reef = Array.from({ length: 115 }, (_, index) => ({
  x: reefRandom() * WIDTH,
  y: reefRandom() * HEIGHT,
  size: .16 + reefRandom() * .68,
  kind: index % 5,
  phase: reefRandom() * 6,
}));
const bubbles = Array.from({ length: 38 }, () => ({
  x: reefRandom(), y: reefRandom(), size: 1 + reefRandom() * 4,
}));

function sparkle(g, x, y, radius, color) {
  path(g, `M${x} ${y - radius} q2 ${radius - 2} ${radius} ${radius} q${2 - radius} 2 ${-radius} ${radius} q-2 ${2 - radius} ${-radius} ${-radius} q${radius - 2} -2 ${radius} ${-radius}Z`, color);
}

function paintDen(time, built) {
  const g = ctx;
  g.save();
  g.translate(DEN.x, DEN.y);
  const glow = g.createRadialGradient(0, 22, 10, 0, 22, 203);
  glow.addColorStop(0, "#ffdb914a");
  glow.addColorStop(1, "#ffdb9100");
  ellipse(g, 0, 22, 203, 203, glow);
  ellipse(g, 0, 87, 140, 26, "#0b384e8c");

  const stone = g.createLinearGradient(0, -100, 0, 88);
  stone.addColorStop(0, "#79aba9");
  stone.addColorStop(.57, "#4e8193");
  stone.addColorStop(1, "#305e77");
  path(g, "M-137 80 Q-142 61 -116 42 Q-121 15 -98 -6 Q-99 -37 -65 -44 Q-53 -78 -17 -79 Q24 -92 43 -66 Q68 -67 83 -42 Q110 -41 113 -10 Q138 6 130 38 Q154 62 133 81 Z", stone, "#a1cdbe72", 3);
  path(g, "M-110 41 L-73 28 L-63 -3 L-90 -13 M-65 -42 L-27 -31 L-18 -64 M41 -65 L38 -42 L76 -24 L106 -31 M92 5 L119 17 L111 46 L131 54 M-115 63 L-87 59 L-70 74", null, "#b8dbd255", 3);

  const entrance = g.createLinearGradient(0, -20, 0, 84);
  entrance.addColorStop(0, "#15394f");
  entrance.addColorStop(.56, "#1d4760");
  entrance.addColorStop(1, "#986b58");
  path(g, "M-67 80 L-58 36 Q-49 -27 -4 -26 Q52 -28 62 35 L73 80 Z", entrance, "#8dc0b8", 4);
  ellipse(g, 3, 69, 45, 9, "#f6bf8066");
  path(g, "M-43 69 Q-25 41 0 59 Q25 43 43 69 Q25 80 0 74 Q-23 81 -43 69Z", "#e7ac83", "#fac5a4", 2);
  ellipse(g, 0, 64, 9, 7, "#fff3da");

  if (built.includes("lamp")) {
    for (const x of [-62, 65]) {
      const lamp = g.createRadialGradient(x, 15, 1, x, 15, 63);
      lamp.addColorStop(0, "#fff0a9cc");
      lamp.addColorStop(1, "#fff0a900");
      ellipse(g, x, 15, 63, 63, lamp);
      path(g, `M${x} -11 V8`, null, "#ffe8b8", 2);
      ellipse(g, x, 15, 10, 11, "#ffecb6");
      sparkle(g, x + 13, 7 + Math.sin(time * 3) * 4, 5, "#fff9db");
    }
  }
  if (built.includes("garden")) {
    coral(g, -117, 82, .83, "#fb938e");
    coral(g, 115, 86, .87, "#efa3ca");
    coral(g, 140, 90, .53, "#f9ba92");
  }
  if (built.includes("canopy")) {
    for (let x = -72; x <= 72; x += 24) {
      seaweed(g, x, -47 + Math.abs(x) * .39, .53, "#57be96", Math.sin(time + x) * .12);
      seaweed(g, x + 5, -44 + Math.abs(x) * .39, .39, "#80de9d", -.35);
    }
  }
  g.fillStyle = "#17364d";
  g.beginPath();
  g.roundRect(-63, -114, 126, 31, 15);
  g.fill();
  g.font = "bold 16px Trebuchet MS, sans-serif";
  g.textAlign = "center";
  g.fillStyle = "#fff3d4";
  g.fillText("THE DEN", 0, -93);
  g.restore();
}

function paintTreasure(type) {
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = resources[type].color + "99";
  ctx.fillStyle = "#07364b87";
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  paintResource(ctx, type);
}

function paintResource(g, type) {
  if (type === "pearl") {
    const gradient = g.createRadialGradient(-4, -5, 0, 1, 2, 15);
    gradient.addColorStop(0, "#fff9ff");
    gradient.addColorStop(.48, "#f2caef");
    gradient.addColorStop(1, "#ab94de");
    ellipse(g, 0, 0, 12, 12, gradient);
    sparkle(g, 9, -10, 5, "#fff4ff");
  } else if (type === "coral") {
    coral(g, 0, 12, .34, "#ffa693");
  } else {
    seaweed(g, 0, 13, .26, "#80f3bc");
  }
}

function paintPlayer(player, time) {
  const { x, y, dir, hue, name } = player;
  const { color, shade, gill } = palette[hue];
  ctx.save();
  ctx.translate(x, y);
  const pulse = Math.sin(time * (player.swimming ? 12 : 3));
  ctx.scale(dir, 1);
  ctx.rotate(pulse * .035);

  path(ctx, `M-16 5 Q-36 -2 -63 ${-12 + pulse * 6} Q-63 10 -44 15 Q-26 19 -12 15 Z`, shade, "#854a795e", 2);
  path(ctx, `M-23 5 Q-47 -2 -57 ${-7 + pulse * 4}`, null, color, 1.7);
  ellipse(ctx, -11, 12, 27, 17, color);
  ellipse(ctx, -21, 27 + pulse * 2, 10, 4, shade, -.4);
  ellipse(ctx, 4, 25 - pulse * 2, 9, 4, shade, .15);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(13 + side * 21, 1);
    ctx.scale(-side, 1);
    path(ctx, "M0 0 Q6 -8 8 -16 M0 0 Q12 1 19 -8 M0 4 Q11 10 20 6", null, gill, 6);
    path(ctx, "M6 -7 L3 -13 M11 -1 L14 -9 M11 6 L17 12", null, shade, 2.5);
    ctx.restore();
  }
  ellipse(ctx, 14, 5, 24, 20, color);
  ellipse(ctx, 17, 9, 19, 14, color);
  ellipse(ctx, 6, 4, 2.7, 3.8, "#412d46");
  ellipse(ctx, 23, 4, 2.7, 3.8, "#412d46");
  ellipse(ctx, 7, 3, .8, 1, "#fff");
  ellipse(ctx, 24, 3, .8, 1, "#fff");
  ellipse(ctx, 1, 10, 3.5, 2, shade);
  ellipse(ctx, 28, 10, 3.5, 2, shade);
  path(ctx, "M11 10 Q15 15 19 10", null, "#6c4967", 1.45);
  ctx.restore();

  ctx.font = "bold 16px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#102e46";
  ctx.beginPath();
  ctx.roundRect(x - 32, y - 49, 64, 24, 12);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(name, x, y - 32);
}

const resourceImages = Object.fromEntries(types.map(type => {
  const icon = document.createElement("canvas");
  icon.width = icon.height = 34;
  const g = icon.getContext("2d");
  g.translate(17, 17);
  paintResource(g, type);
  return [type, icon.toDataURL()];
}));

function resourceMarkup(type, value) {
  const { label } = resources[type];
  return `<span class="resource" aria-label="${value} ${label}"><img src="${resourceImages[type]}" alt=""><span aria-hidden="true">${value}</span></span>`;
}

function updateHUD() {
  const cove = currentCove();
  const { players, stash, built, deposits } = cove;
  $("#pouches").replaceChildren(...players.map(player => {
    const pouch = document.createElement("div");
    pouch.className = "pouch";
    pouch.dataset.slot = player.slot;
    const name = document.createElement("strong");
    name.style.color = palette[player.hue].color;
    name.textContent = player.name;
    const counts = document.createElement("span");
    counts.className = "pouch-counts";
    counts.innerHTML = types.map(type => resourceMarkup(type, player.bag[type])).join("");
    pouch.append(name, counts);
    return pouch;
  }));
  $("#stash").innerHTML = types.map(type => resourceMarkup(type, stash[type])).join("");

  for (const upgrade of upgrades) {
    const button = document.querySelector(`[data-upgrade="${upgrade.id}"]`);
    const finished = built.includes(upgrade.id);
    button.disabled = Boolean(online && online.receivedAt === undefined) || !canBuild(cove, upgrade);
    button.textContent = finished ? "Built ✓" : "Build";
  }
  const allBuilt = built.length === upgrades.length;
  const carrying = players.some(player => total(player.bag) > 0);
  $("#objective").textContent = allBuilt ? "Your den is complete!" : carrying ? "Bring your treasure home" : "Swim through treasures to collect them";
  $("#subobjective").textContent = allBuilt ? "Keep exploring the cove together." :
    carrying ? "Follow the den marker." : deposits ? "Check the den below for upgrades." : "Bring your haul back to the den.";
}

function announce(message) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = message;
  noticeTimer = setTimeout(() => { $("#notice").textContent = ""; }, 2700);
}

function saveDen() {
  try {
    const { stash, built } = local;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ stash, built }));
  } catch {
    // Storage may be blocked for this browser session.
  }
}

function build(upgrade) {
  if (online) {
    online.connection.build(upgrade.id);
    return;
  }
  const notice = buildUpgrade(local, upgrade);
  if (!notice) return;
  saveDen();
  updateHUD();
  announce(notice);
}

for (const upgrade of upgrades) {
  const card = document.createElement("article");
  card.className = "upgrade";
  const cost = Object.entries(upgrade.cost).map(([type, amount]) => resourceMarkup(type, amount)).join(" ");
  card.innerHTML = `<img class="art" src="${resourceImages[upgrade.art]}" alt=""><div><h3>${upgrade.title}</h3>
    <p aria-label="Cost">${cost}</p></div><button type="button" data-upgrade="${upgrade.id}" aria-label="Build ${upgrade.title.toLowerCase()}">Build</button>`;
  card.querySelector("button").addEventListener("click", () => build(upgrade));
  $("#upgrades").append(card);
}

function clearControls() {
  held.clear();
  resetThumbstick();
  waterInput = undefined;
  if (pointer !== undefined && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
  pointer = undefined;
  online?.connection.sendInput();
}

$("#help").addEventListener("click", () => {
  help.showModal();
  clearControls();
});

function updateControls() {
  const me = currentCove().players.find(player => player.slot === online?.slot) ?? profiles[0];
  $("#controls").textContent = coop && !online
    ? `${profiles[0].name}: WASD or thumbstick · ${profiles[1].name}: arrow keys`
    : "W/S or ↑/↓ to swim · A/D or ←/→ to turn · thumbstick or hold the water";
  thumbstick.setAttribute("aria-label", `${me.name}’s thumbstick`);
  $("#coop").disabled = Boolean(online);
  $("#coop").textContent = coop ? "Switch to solo" : "Add player 2";
}

$("#coop").addEventListener("click", () => {
  if (online) return;
  coop = !coop;
  if (coop) local.players.push(profiles[1]);
  else local.players.pop();
  clearControls();
  updateControls();
  updateHUD();
  announce(coop ? `${profiles[1].name} joined the cove!` : `${profiles[0].name} is swimming solo`);
});

function showOnlineStatus(message) {
  if (status.textContent !== message) status.textContent = message;
}

quickJoin.addEventListener("click", () => {
  if (online) {
    online.connection.close();
    return;
  }
  clearControls();
  announce("");
  online = { cove: createCove(), poses: new Map() };
  online.connection = connectToCove({
    input: () => document.hidden || help.open || settings.open ? { turn: 0, forward: 0 } : readInput(true),
    onWelcome: slot => {
      online.slot = slot;
      online.connection.setProfile(profiles[slot]);
    },
    onState: (state, receivedAt) => {
      const { players, stash, built, deposits, ready, time, notice } = state;
      const { cove, poses, slot } = online;
      const hud = JSON.stringify([players.map(player => [player.slot, player.name, player.hue, player.bag]), stash, built, deposits]);
      Object.assign(online, { time, receivedAt });
      Object.assign(cove, { players, stash, built, deposits });
      cove.treasures.forEach((item, index) => { item.ready = ready[index]; });
      for (const key of poses.keys()) {
        if (!players.some(player => player.slot === key)) poses.delete(key);
      }
      const me = players.find(player => player.slot === slot);
      showOnlineStatus(players.length === 2
        ? `Online · Playing as ${me.name}`
        : `Online · Playing as ${me.name}. Waiting for another player…`);
      if (hud !== online.hud) {
        online.hud = hud;
        quickJoin.textContent = "Leave online game";
        updateControls();
        updateHUD();
      }
      if (notice) announce(notice);
    },
    onClose: message => {
      online = undefined;
      clearControls();
      quickJoin.textContent = "Quick Join";
      updateControls();
      updateHUD();
      announce("");
      showOnlineStatus(message);
    },
  });
  quickJoin.textContent = "Cancel Quick Join";
  showOnlineStatus("Finding an online cove…");
  updateControls();
  updateHUD();
});

window.addEventListener("pagehide", () => online?.connection.close());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearControls();
});

const editors = profiles.map((_, index) => ({
  name: $(`#player-${index + 1}-name`),
  hue: $(`#player-${index + 1}-colour`),
}));
function refreshColours() {
  for (const [index, editor] of editors.entries()) {
    const reserved = editors[1 - index].hue.value;
    for (const option of editor.hue.options) option.disabled = option.value === reserved;
    editor.hue.style.setProperty("--character-colour", palette[editor.hue.value].color);
  }
}
for (const editor of editors) {
  for (const [value, colour] of Object.entries(palette)) editor.hue.add(new Option(colour.label, value));
  editor.hue.addEventListener("change", refreshColours);
}
$("#customize").addEventListener("click", () => {
  for (const [index, editor] of editors.entries()) {
    editor.name.value = profiles[index].name;
    editor.hue.value = profiles[index].hue;
  }
  refreshColours();
  settings.showModal();
  clearControls();
});
$("#character-form").addEventListener("submit", event => {
  event.preventDefault();
  if (editors[0].hue.value === editors[1].hue.value) return;
  for (const [index, editor] of editors.entries()) {
    profiles[index].name = editor.name.value.trim().slice(0, 18) || profiles[index].name;
    profiles[index].hue = editor.hue.value;
  }
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profiles.map(({ name, hue }) => ({ name, hue }))));
  } catch {
    // Settings still apply for this play session.
  }
  settings.close();
  if (online?.slot !== undefined) online.connection.setProfile(profiles[online.slot]);
  updateControls();
  updateHUD();
});

const wasd = ["KeyA", "KeyD", "KeyW", "KeyS"];
const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
window.addEventListener("keydown", (event) => {
  if (help.open || settings.open || event.altKey || event.metaKey || event.ctrlKey) return;
  if (!wasd.includes(event.code) && !arrows.includes(event.code)) return;
  event.preventDefault();
  held.add(event.code);
  online?.connection.sendInput();
});
window.addEventListener("keyup", event => {
  if (held.delete(event.code)) online?.connection.sendInput();
});
window.addEventListener("blur", clearControls);

function steerWater(event) {
  const rect = canvas.getBoundingClientRect();
  const fraction = (event.clientX - rect.left) / (coop && !online ? rect.width / 2 : rect.width);
  waterInput = Math.max(-1, Math.min(1, (fraction - .5) * 2));
}
canvas.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0 || stick.pointer !== undefined) return;
  if (coop && !online && event.clientX > canvas.getBoundingClientRect().left + canvas.clientWidth / 2) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  steerWater(event);
  online?.connection.sendInput();
});
canvas.addEventListener("pointermove", event => {
  if (event.pointerId === pointer && waterInput !== undefined) steerWater(event);
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
  canvas.addEventListener(type, event => {
    if (event.pointerId !== pointer) return;
    pointer = undefined;
    waterInput = undefined;
    online?.connection.sendInput();
  });
}

function resetThumbstick() {
  const pointerId = stick.pointer;
  stick.pointer = undefined;
  stick.x = 0;
  stick.y = 0;
  if (pointerId !== undefined && thumbstick.hasPointerCapture(pointerId)) {
    thumbstick.releasePointerCapture(pointerId);
  }
  thumbstick.removeAttribute("data-active");
  thumbstick.style.removeProperty("--stick-x");
  thumbstick.style.removeProperty("--stick-y");
}

function steerThumbstick(event) {
  const rect = thumbstick.getBoundingClientRect();
  const radius = rect.width * .28;
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height / 2;
  const distance = Math.hypot(x, y);
  const travel = Math.max(0, Math.min(1, (distance / radius - .15) / .85));
  stick.x = distance ? x / distance * travel : 0;
  stick.y = distance ? y / distance * travel : 0;
  thumbstick.style.setProperty("--stick-x", `${stick.x * radius}px`);
  thumbstick.style.setProperty("--stick-y", `${stick.y * radius}px`);
}

thumbstick.addEventListener("pointerdown", event => {
  if (event.button !== 0 || stick.pointer !== undefined) return;
  stick.pointer = event.pointerId;
  pointer = undefined;
  waterInput = undefined;
  thumbstick.setPointerCapture(event.pointerId);
  thumbstick.setAttribute("data-active", "");
  steerThumbstick(event);
});
thumbstick.addEventListener("pointermove", event => {
  if (event.pointerId === stick.pointer) steerThumbstick(event);
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
  thumbstick.addEventListener(type, event => {
    if (event.pointerId === stick.pointer) resetThumbstick();
  });
}

function readInput(primary) {
  const pressed = direction =>
    Number((primary && held.has(wasd[direction])) || ((!primary || online || !coop) && held.has(arrows[direction])));
  if (primary && stick.pointer !== undefined) return { turn: stick.x, forward: -stick.y };
  if (primary && waterInput !== undefined) return { turn: waterInput, forward: 1 };
  return { turn: pressed(1) - pressed(0), forward: pressed(2) - pressed(3) };
}

function smoothSwimmer(player, dt) {
  const pose = online.poses.get(player.slot) ?? { x: player.x, y: player.y, heading: player.heading };
  const blend = 1 - Math.exp(-24 * dt);
  pose.x += (player.x - pose.x) * blend;
  pose.y += (player.y - pose.y) * blend;
  const angle = player.heading - pose.heading;
  pose.heading += Math.atan2(Math.sin(angle), Math.cos(angle)) * blend;
  online.poses.set(player.slot, pose);
  return { ...player, ...pose };
}

// Project the flat cove into each player's forward-facing view.
function paintView(player, friend, left, width, time, cove, treasureTime) {
  const focal = width * .67;
  const horizon = HEIGHT * .44;
  const cos = Math.cos(player.heading);
  const sin = Math.sin(player.heading);
  const bob = Math.sin(time * 5) * (player.swimming ? 6 : 2);
  ctx.save();
  ctx.translate(left, 0);
  ctx.beginPath();
  ctx.rect(0, 0, width, HEIGHT);
  ctx.clip();

  const water = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  water.addColorStop(0, "#71c9d4");
  water.addColorStop(.42, "#27869a");
  water.addColorStop(.64, "#286f80");
  water.addColorStop(1, "#103d54");
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, width, HEIGHT);

  const light = ctx.createLinearGradient(0, 0, 0, horizon + 180);
  light.addColorStop(0, "#eaffdf52");
  light.addColorStop(1, "#ddffee00");
  for (let i = -1; i < 10; i++) {
    const x = width * (i + .2) / 8 + Math.sin(i * 9 + player.heading) * 38;
    const end = x * 1.45 - width * .18;
    path(ctx, `M${x} 0 h${32 + i * 4} L${end + 110} ${horizon + 180} H${end - 60} Z`, light);
  }
  for (let i = 0; i < 24; i++) {
    const x = width * i / 23;
    const y = horizon + Math.sin(x * .014 + player.heading * 3) * 24;
    ellipse(ctx, x, y, width / 12, 84, "#226a802b");
  }

  const objects = [];
  function project(item, elevation, draw) {
    const dx = item.x - player.x;
    const dy = item.y - player.y;
    const depth = dx * cos + dy * sin;
    if (depth < 12) return;
    const scale = focal / (depth + 46);
    const x = width / 2 + (dy * cos - dx * sin) * scale;
    const y = horizon + (69 - elevation) * scale + bob;
    if (x < -150 * scale || x > width + 150 * scale) return;
    objects.push({ x, y, scale, depth, draw });
  }
  for (const plant of reef) {
    project(plant, 0, () => {
      const sway = Math.sin(time * 1.6 + plant.phase) * .10;
      ellipse(ctx, 0, 3, 25 * plant.size, 6 * plant.size, "#0b506180");
      if (plant.kind < 2) seaweed(ctx, 0, 0, plant.size, plant.kind ? "#3c9a9d" : "#57ad96", sway);
      else if (plant.kind === 2) coral(ctx, 0, 0, plant.size * .51, "#729aa9");
      else ellipse(ctx, 0, -4, 29 * plant.size, 13 * plant.size, "#548b9b", sway);
    });
  }
  project(DEN, 0, () => {
    ctx.scale(.70, .70);
    ctx.translate(-DEN.x, -DEN.y - 80);
    paintDen(time, cove.built);
  });
  for (const item of cove.treasures) {
    if (item.ready <= treasureTime) {
      project(item, 50 + treasureY(item, treasureTime) - item.y, () => {
        ctx.scale(.57, .57);
        paintTreasure(item.type);
      });
    }
  }
  if (friend) {
    project(friend, 54, () => {
      ctx.translate(-friend.x, -friend.y);
      const facing = Math.sin(friend.heading - player.heading);
      paintPlayer({ ...friend, dir: facing < 0 ? -1 : 1 }, time);
    });
  }
  objects.sort((a, b) => b.depth - a.depth);
  for (const { x, y, scale, depth, draw } of objects) {
    ctx.save();
    ctx.globalAlpha = Math.max(.24, 1 - depth / 1600);
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    draw();
    ctx.restore();
  }

  for (const bubble of bubbles) {
    const x = width * ((bubble.x - player.heading / 12 + 2) % 1);
    const y = HEIGHT * ((bubble.y - time * .017 % 1 + 1) % 1);
    ctx.beginPath();
    ctx.arc(x, y, bubble.size, 0, Math.PI * 2);
    ctx.strokeStyle = "#c2fcf65e";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // The fins show the active character's colour in first person.
  const { color, shade } = palette[player.hue];
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side === -1 ? width * .24 : width * .76, HEIGHT + 16 + bob * 2);
    ctx.scale(side, 1);
    ctx.rotate(Math.sin(time * 5 + side) * .12);
    path(ctx, "M0 18 Q-42 -30 -35 -82 Q-33 -95 -20 -91 L-6 -72 L-4 -92 Q5 -101 12 -86 L16 -66 Q40 -74 39 -56 Q34 -12 20 20 Z", color, shade, 4);
    ctx.restore();
  }

  const offset = Math.atan2(DEN.y - player.y, DEN.x - player.x) - player.heading;
  const bearing = Math.atan2(Math.sin(offset), Math.cos(offset));
  const distance = Math.round(Math.hypot(DEN.x - player.x, DEN.y - player.y) / 10);
  ctx.save();
  ctx.translate(width / 2, 119);
  const markerScale = canvas.clientWidth < 610 ? 1.8 : 1;
  ctx.scale(markerScale, markerScale);
  ctx.fillStyle = "#0a283de8";
  ctx.beginPath();
  ctx.roundRect(-104, -24, 208, 48, 22);
  ctx.fill();
  ctx.save();
  ctx.translate(-74, 0);
  ctx.rotate(bearing);
  path(ctx, "M0 -14 L9 10 L0 5 L-9 10 Z", "#ffe2ae");
  ctx.restore();
  ctx.font = "bold 20px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fdf3df";
  ctx.fillText(distance <= 9 ? "At the den" : `Den · ${distance} m`, 18, 7);
  ctx.restore();
  ctx.font = `bold ${23 * markerScale}px Trebuchet MS, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.fillText(player.name, width / 2, HEIGHT - 26, width * .56);
  ctx.restore();
}

let last;
function frame(now) {
  const time = now / 1000;
  const dt = last === undefined ? 0 : Math.min(.05, (now - last) / 1000);
  last = now;
  const cove = currentCove();
  if (!online && !help.open && !settings.open) {
    for (const player of local.players) {
      swim(player, readInput(player.slot === 0), dt);
      const pickup = collect(local, player, time);
      if (!pickup) continue;
      if (pickup.notice) {
        saveDen();
        announce(pickup.notice);
      }
      updateHUD();
    }
  }

  if (cove !== local) {
    const players = cove.players.map(player => smoothSwimmer(player, dt));
    const me = players.find(player => player.slot === online.slot);
    const friend = players.find(player => player.slot !== online.slot);
    paintView(me, friend, 0, WIDTH, time, cove, online.time + (now - online.receivedAt) / 1000);
  } else {
    const { players } = local;
    for (const [index, player] of players.entries()) {
      paintView(player, players[1 - index], index * WIDTH / players.length, WIDTH / players.length, time, local, time);
    }
    if (coop) {
      ctx.fillStyle = "#082538";
      ctx.fillRect(WIDTH / 2 - 3, 0, 6, HEIGHT);
    }
  }
  requestAnimationFrame(frame);
}

updateControls();
updateHUD();
requestAnimationFrame(frame);

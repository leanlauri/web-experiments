"use strict";

const WIDTH = 1440;
const HEIGHT = 810;
const DEN = { x: 220, y: 587 };
const SAVE_KEY = "axolotl-olivia-den-v1";
const canvas = document.querySelector("#ocean");
const ctx = canvas.getContext("2d");
const background = document.createElement("canvas");
background.width = WIDTH;
background.height = HEIGHT;
const scenery = background.getContext("2d");
const $ = (selector) => document.querySelector(selector);

const resources = {
  pearl: { label: "pearls", color: "#f6d7ff" },
  coral: { label: "coral", color: "#ff987f" },
  weed: { label: "seaweed", color: "#83eac6" },
};
const types = Object.keys(resources);
const emptyBag = () => ({ pearl: 0, coral: 0, weed: 0 });
const total = (bag) => types.reduce((count, type) => count + bag[type], 0);
const upgrades = [
  { id: "lamp", title: "Pearl lanterns", art: "pearl", cost: { pearl: 4 } },
  { id: "garden", title: "Coral garden", art: "coral", cost: { coral: 4, pearl: 1 } },
  { id: "canopy", title: "Seaweed canopy", art: "weed", cost: { weed: 4, coral: 1 } },
];

const stash = emptyBag();
let built = [];
try {
  const save = JSON.parse(localStorage.getItem(SAVE_KEY));
  for (const type of types) {
    if (Number.isSafeInteger(save?.stash?.[type]) && save.stash[type] >= 0) stash[type] = save.stash[type];
  }
  if (Array.isArray(save?.built)) built = upgrades.map(({ id }) => id).filter(id => save.built.includes(id));
} catch {
  // The game remains playable when browser storage is unavailable.
}

const players = [
  { name: "Olivia", color: "#ffc6de", shade: "#ef8cb9", gill: "#ed69a5", x: 385, y: 570, dir: 1, bag: emptyBag() },
  { name: "Pip", color: "#b0ffe0", shade: "#67d9bd", gill: "#47c3bb", x: 420, y: 625, dir: 1, bag: emptyBag() },
];
const held = new Set();
const help = $("#instructions");
const thumbstick = $("#thumbstick");
const stick = { pointer: undefined, x: 0, y: 0 };
let coop = false;
let target;
let noticeTimer;
let deposits = 0;

const pattern = [
  [455, 540, "pearl"], [552, 605, "coral"], [640, 495, "weed"], [766, 537, "pearl"],
  [879, 620, "weed"], [1005, 560, "coral"], [1130, 610, "pearl"], [1245, 518, "weed"],
  [1340, 565, "coral"], [1060, 395, "pearl"], [1210, 332, "coral"], [1320, 255, "pearl"],
  [970, 278, "weed"], [825, 390, "coral"], [694, 319, "pearl"], [515, 380, "weed"],
  [310, 337, "coral"], [201, 247, "pearl"], [428, 220, "weed"], [599, 175, "pearl"],
  [764, 212, "coral"], [1104, 164, "weed"], [1315, 704, "pearl"], [727, 685, "coral"],
  [428, 680, "weed"], [142, 384, "pearl"], [919, 471, "pearl"],
];
const treasures = pattern.map(([x, y, type], index) => ({ x, y, type, phase: index * 2.3, ready: 0 }));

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

function paintScenery() {
  const g = scenery;
  const rnd = random(451);
  const water = g.createLinearGradient(0, 0, 0, HEIGHT);
  water.addColorStop(0, "#54bed0");
  water.addColorStop(.24, "#2b9cae");
  water.addColorStop(.67, "#176b83");
  water.addColorStop(1, "#12465d");
  g.fillStyle = water;
  g.fillRect(0, 0, WIDTH, HEIGHT);

  const light = g.createRadialGradient(676, 1, 8, 676, 1, 687);
  light.addColorStop(0, "#e3ffcd80");
  light.addColorStop(1, "#a8ffe100");
  g.fillStyle = light;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 22; i++) {
    const origin = rnd() * WIDTH;
    const end = origin + (origin - 620) * .38;
    const ray = g.createLinearGradient(0, 0, 0, 540 + rnd() * 180);
    ray.addColorStop(0, "#c4ffdb26");
    ray.addColorStop(1, "#c4ffdb00");
    path(g, `M${origin} 0 L${origin + 14 + rnd() * 35} 0 L${end + 148} 740 L${end - 81} 740 Z`, ray);
  }
  for (let i = 0; i < 80; i++) {
    const x = rnd() * WIDTH;
    const y = rnd() * 105;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + 30, y - 11, x + 48, y + 7, x + 77 + rnd() * 80, y - 3);
    g.strokeStyle = `rgba(216,255,237,${.035 + rnd() * .12})`;
    g.lineWidth = 1 + rnd() * 3;
    g.stroke();
  }
  path(g, "M0 390 Q74 339 131 403 T274 468 Q329 425 379 477 T530 491 Q652 568 730 498 T900 488 Q990 438 1078 502 T1265 446 Q1357 384 1440 405 V810 H0 Z", "#277b90");
  path(g, "M0 457 Q76 437 145 506 T332 548 Q402 490 478 534 T625 580 Q696 529 755 565 T915 573 Q971 514 1054 561 T1200 563 Q1276 531 1337 458 T1440 478 V810 H0 Z", "#1b617b");
  for (let i = 0; i < 125; i++) {
    const x = rnd() * WIDTH;
    const y = 571 + rnd() * 80;
    seaweed(g, x, y, .15 + rnd() * .55, i % 2 ? "#328b91" : "#236f83", rnd() * .5 - .25);
  }

  const sand = g.createLinearGradient(0, 635, 0, HEIGHT);
  sand.addColorStop(0, "#247c88");
  sand.addColorStop(.65, "#206777");
  sand.addColorStop(1, "#113c54");
  path(g, "M0 624 Q157 609 273 654 Q415 699 593 654 T898 661 Q1023 702 1183 647 Q1328 599 1440 629 V810 H0 Z", sand);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * WIDTH;
    const y = 668 + rnd() * 143;
    ellipse(g, x, y, 1 + rnd() * 8, .6 + rnd() * 2, i % 3 ? "#7bb9b62b" : "#104d6461");
  }
  for (let i = 0; i < 31; i++) {
    const x = rnd() * WIDTH;
    const y = 670 + rnd() * 130;
    const size = .13 + rnd() * .45;
    if (Math.abs(x - DEN.x) < 140) continue;
    ellipse(g, x, y, 22 * size, 7 * size, "#164a5b99");
    if (i % 3) seaweed(g, x, y, size, ["#55b99e", "#28757d", "#3c9e9f"][i % 3], rnd() * .55 - .25);
    else coral(g, x, y, size * .8, "#5d99a1");
  }

  path(g, "M0 810 V641 Q30 633 51 676 Q90 668 118 713 Q167 703 180 757 Q237 753 250 810 Z", "#124557");
  path(g, "M1440 810 H1215 Q1224 776 1269 766 Q1298 721 1345 727 Q1366 679 1440 667 Z", "#124557");
  for (const [x, y, size, color] of [
    [34, 776, 1.9, "#1c6c70"], [90, 805, 1.2, "#2e9990"], [1388, 793, 1.8, "#226f79"],
    [1350, 804, 1.08, "#368d8a"], [1432, 798, 2.29, "#245e73"], [71, 739, .72, "#5b839c"],
  ]) seaweed(g, x, y, size, color);
  coral(g, 154, 805, 1.05, "#546487");
  coral(g, 1296, 802, .95, "#627290");
}
paintScenery();

const makeParticle = random(925);
const particles = Array.from({ length: 84 }, () => ({
  x: makeParticle() * WIDTH,
  y: makeParticle() * HEIGHT,
  r: 1 + makeParticle() * 4,
  speed: 4 + makeParticle() * 14,
}));

function paintLife(time) {
  for (const p of particles) {
    const y = (p.y - time * p.speed % HEIGHT + HEIGHT) % HEIGHT;
    const x = p.x + Math.sin(time * .68 + p.y) * 11;
    ctx.beginPath();
    ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.strokeStyle = "#c2fcf650";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (let group = 0; group < 3; group++) {
    for (let i = 0; i < 6; i++) {
      const x = (time * (14 + group * 4) + 279 + group * 540 + i * 25) % (WIDTH + 170) - 75;
      const y = 175 + group * 105 + Math.sin(time * 1.2 + i * .9) * 10 + (i % 3) * 15;
      ellipse(ctx, x, y, 7, 3.2, "#b6f9ef41");
      path(ctx, `M${x - 4} ${y} l-8 -4 l1 8 Z`, "#b6f9ef41");
    }
  }
}

function sparkle(g, x, y, radius, color) {
  path(g, `M${x} ${y - radius} q2 ${radius - 2} ${radius} ${radius} q${2 - radius} 2 ${-radius} ${radius} q-2 ${2 - radius} ${-radius} ${-radius} q${radius - 2} -2 ${radius} ${-radius}Z`, color);
}

function paintDen(time) {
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

function paintTreasure(item, time) {
  const { x, type, phase } = item;
  const y = item.y + Math.sin(time * 2 + phase) * 5;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = resources[type].color + "99";
  ctx.fillStyle = "#07364b87";
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  paintResource(ctx, type);
  ctx.restore();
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
  const { x, y, dir, color, shade, gill, name } = player;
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
  $("#pouches").innerHTML = players.slice(0, coop ? 2 : 1).map((player, i) =>
    `<div class="pouch ${i ? "pip" : ""}"><strong>${player.name}</strong>${
      types.map(type => resourceMarkup(type, player.bag[type])).join("")
    }</div>`).join("");
  $("#stash").innerHTML = types.map(type => resourceMarkup(type, stash[type])).join("");

  for (const upgrade of upgrades) {
    const button = document.querySelector(`[data-upgrade="${upgrade.id}"]`);
    const finished = built.includes(upgrade.id);
    button.disabled = finished || !canBuild(upgrade);
    button.textContent = finished ? "Built ✓" : "Build";
  }
  const allBuilt = built.length === upgrades.length;
  const carrying = players.some(player => total(player.bag) > 0);
  $("#objective").textContent = allBuilt ? "Your den is complete!" : carrying ? "Bring your treasure home" : "Swim through treasures to collect them";
  $("#subobjective").textContent = allBuilt ? "Keep exploring the cove together." :
    carrying ? "Look for the den on the left." : deposits ? "Check the den below for upgrades." : "Bring your haul back to the den.";
}

function announce(message) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = message;
  noticeTimer = setTimeout(() => { $("#notice").textContent = ""; }, 2700);
}

function saveDen() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ stash, built }));
  } catch {
    // Storage may be blocked for this browser session.
  }
}

function canBuild(upgrade) {
  return Object.entries(upgrade.cost).every(([type, amount]) => stash[type] >= amount);
}

function build(upgrade) {
  if (built.includes(upgrade.id) || !canBuild(upgrade)) return;
  for (const [type, amount] of Object.entries(upgrade.cost)) stash[type] -= amount;
  built.push(upgrade.id);
  saveDen();
  updateHUD();
  announce(built.length === upgrades.length ? "Your den is complete!" : `${upgrade.title} added to your den!`);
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

$("#help").addEventListener("click", () => {
  held.clear();
  resetThumbstick();
  target = undefined;
  help.showModal();
});
$("#coop").addEventListener("click", () => {
  coop = !coop;
  held.clear();
  $("#coop").textContent = coop ? "Switch to solo" : "Add player 2";
  $("#controls").innerHTML = coop ? "Olivia <kbd>WASD</kbd> · Pip <kbd>↑ ↓ ← →</kbd>" :
    "<kbd>WASD</kbd> or <kbd>↑ ↓ ← →</kbd> to swim · drag the thumbstick or tap the water";
  updateHUD();
  announce(coop ? "Pip joined the cove!" : "Olivia is swimming solo");
});

const wasd = ["KeyA", "KeyD", "KeyW", "KeyS"];
const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
window.addEventListener("keydown", (event) => {
  if (help.open || event.altKey || event.metaKey || event.ctrlKey) return;
  if (!wasd.includes(event.code) && !arrows.includes(event.code)) return;
  event.preventDefault();
  held.add(event.code);
});
window.addEventListener("keyup", event => held.delete(event.code));
window.addEventListener("blur", () => {
  held.clear();
  resetThumbstick();
});

let pointer;
function aim(event) {
  const rect = canvas.getBoundingClientRect();
  target = {
    x: Math.max(36, Math.min(WIDTH - 36, (event.clientX - rect.left) / rect.width * WIDTH)),
    y: Math.max(92, Math.min(HEIGHT - 52, (event.clientY - rect.top) / rect.height * HEIGHT)),
  };
}
canvas.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0 || stick.pointer !== undefined) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  aim(event);
});
canvas.addEventListener("pointermove", event => {
  if (event.pointerId === pointer && stick.pointer === undefined) aim(event);
});
canvas.addEventListener("lostpointercapture", event => {
  if (event.pointerId === pointer) pointer = undefined;
});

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
  target = undefined;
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

function move(player, primary, dt) {
  const pressed = (direction) =>
    Number((primary && held.has(wasd[direction])) || ((!primary || !coop) && held.has(arrows[direction])));
  let dx = pressed(1) - pressed(0);
  let dy = pressed(3) - pressed(2);
  const usingStick = primary && stick.pointer !== undefined;
  if (usingStick) {
    dx = stick.x;
    dy = stick.y;
  }
  if (primary && (dx || dy)) target = undefined;
  if (primary && target) {
    dx = target.x - player.x;
    dy = target.y - player.y;
  }
  const distance = Math.hypot(dx, dy);
  player.swimming = distance > 0;
  if (!distance) return;
  const speed = 255 * dt;
  const step = usingStick ? distance * speed : primary && target ? Math.min(distance, speed) : speed;
  player.x = Math.max(36, Math.min(WIDTH - 36, player.x + dx / distance * step));
  player.y = Math.max(92, Math.min(HEIGHT - 52, player.y + dy / distance * step));
  if (Math.abs(dx) > (target && primary ? 3 : 0)) player.dir = Math.sign(dx);
  if (primary && target && step === distance) target = undefined;
}

function collect(player, time) {
  let changed = false;
  for (const item of treasures) {
    const y = item.y + Math.sin(time * 2 + item.phase) * 5;
    if (item.ready > time || Math.hypot(item.x - player.x, y - player.y) > 39) continue;
    item.ready = time + 22;
    player.bag[item.type]++;
    changed = true;
  }
  const count = total(player.bag);
  if (count && Math.hypot(player.x - DEN.x, player.y - DEN.y) < 92) {
    for (const type of types) stash[type] += player.bag[type];
    player.bag = emptyBag();
    deposits++;
    saveDen();
    announce(`${player.name} brought home ${count} ${count === 1 ? "treasure" : "treasures"}!`);
    changed = true;
  }
  if (changed) updateHUD();
}

let last;
function frame(now) {
  const time = now / 1000;
  const dt = last === undefined ? 0 : Math.min(.05, (now - last) / 1000);
  last = now;
  const active = players.slice(0, coop ? 2 : 1);
  if (!help.open) {
    for (const [i, player] of active.entries()) {
      move(player, i === 0, dt);
      collect(player, time);
    }
  }

  ctx.drawImage(background, 0, 0);
  paintLife(time);
  paintDen(time);
  for (const item of treasures) {
    if (item.ready <= time) paintTreasure(item, time);
  }
  if (target) {
    ctx.beginPath();
    ctx.arc(target.x, target.y, 10, 0, Math.PI * 2);
    ctx.strokeStyle = "#d8fff5a0";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (const player of active) paintPlayer(player, time);
  requestAnimationFrame(frame);
}

updateHUD();
requestAnimationFrame(frame);

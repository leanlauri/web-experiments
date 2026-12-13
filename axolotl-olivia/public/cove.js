export const WIDTH = 1440;
export const HEIGHT = 810;
export const DEN = { x: 220, y: 587 };
export const resources = {
  pearl: { label: "pearls", color: "#f6d7ff" },
  coral: { label: "coral", color: "#ff987f" },
  weed: { label: "seaweed", color: "#83eac6" },
};
export const types = Object.keys(resources);
export const emptyBag = () => ({ pearl: 0, coral: 0, weed: 0 });
export const total = (bag) => types.reduce((count, type) => count + bag[type], 0);
export const upgrades = [
  { id: "lamp", title: "Pearl lanterns", art: "pearl", cost: { pearl: 4 } },
  { id: "garden", title: "Coral garden", art: "coral", cost: { coral: 4, pearl: 1 } },
  { id: "canopy", title: "Seaweed canopy", art: "weed", cost: { weed: 4, coral: 1 } },
];
export const palette = {
  pink: { label: "Pink", color: "#ffc6de", shade: "#ef8cb9", gill: "#ed69a5" },
  mint: { label: "Mint", color: "#b0ffe0", shade: "#67d9bd", gill: "#47c3bb" },
  blue: { label: "Blue", color: "#b4dfff", shade: "#75b5ed", gill: "#548de0" },
  purple: { label: "Purple", color: "#e8c8ff", shade: "#c697e9", gill: "#a86ed6" },
  gold: { label: "Gold", color: "#ffe49d", shade: "#eebd69", gill: "#de974d" },
  peach: { label: "Peach", color: "#ffd1ad", shade: "#f5a67f", gill: "#e67d69" },
};
const swimmers = [
  { name: "Olivia", hue: "pink", x: 385, y: 570, heading: -.30 },
  { name: "Pip", hue: "mint", x: 353, y: 626, heading: -.50 },
];

const pattern = [
  [455, 540, "pearl"], [552, 605, "coral"], [640, 495, "weed"], [766, 537, "pearl"],
  [879, 620, "weed"], [1005, 560, "coral"], [1130, 610, "pearl"], [1245, 518, "weed"],
  [1340, 565, "coral"], [1060, 395, "pearl"], [1210, 332, "coral"], [1320, 255, "pearl"],
  [970, 278, "weed"], [825, 390, "coral"], [694, 319, "pearl"], [515, 380, "weed"],
  [310, 337, "coral"], [201, 247, "pearl"], [428, 220, "weed"], [599, 175, "pearl"],
  [764, 212, "coral"], [1104, 164, "weed"], [1315, 704, "pearl"], [727, 685, "coral"],
  [428, 680, "weed"], [142, 384, "pearl"], [919, 471, "pearl"],
];

export function createCove() {
  return {
    players: [],
    stash: emptyBag(),
    built: [],
    deposits: 0,
    treasures: pattern.map(([x, y, type], index) => ({ x, y, type, phase: index * 2.3, ready: 0 })),
  };
}

export function createSwimmer(slot) {
  return { slot, ...swimmers[slot], swimming: false, bag: emptyBag() };
}

export const treasureY = (item, time) => item.y + Math.sin(time * 2 + item.phase) * 5;

export function swim(player, { turn, forward }, dt) {
  player.heading = (player.heading + turn * 2.4 * dt) % (Math.PI * 2);
  player.swimming = forward !== 0;
  const step = forward * (forward < 0 ? 125 : 220) * dt;
  player.x = Math.max(36, Math.min(WIDTH - 36, player.x + Math.cos(player.heading) * step));
  player.y = Math.max(92, Math.min(HEIGHT - 52, player.y + Math.sin(player.heading) * step));
}

export function collect(cove, player, time) {
  let changed = false;
  for (const item of cove.treasures) {
    if (item.ready > time || Math.hypot(item.x - player.x, treasureY(item, time) - player.y) > 39) continue;
    item.ready = time + 22;
    player.bag[item.type]++;
    changed = true;
  }
  const count = total(player.bag);
  if (count && Math.hypot(player.x - DEN.x, player.y - DEN.y) < 92) {
    for (const type of types) cove.stash[type] += player.bag[type];
    player.bag = emptyBag();
    cove.deposits++;
    const { name } = player;
    return { notice: `${name} brought home ${count} ${count === 1 ? "treasure" : "treasures"}!` };
  }
  if (changed) return {};
}

export function canBuild(cove, upgrade) {
  return !cove.built.includes(upgrade.id) &&
    Object.entries(upgrade.cost).every(([type, amount]) => cove.stash[type] >= amount);
}

export function buildUpgrade(cove, upgrade) {
  if (!canBuild(cove, upgrade)) return;
  for (const [type, amount] of Object.entries(upgrade.cost)) cove.stash[type] -= amount;
  cove.built.push(upgrade.id);
  return cove.built.length === upgrades.length ? "Your den is complete!" : `${upgrade.title} added to your den!`;
}

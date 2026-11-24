import { SpatialGrid } from "./spatial.js?v=animal-credit-1";
import { createScenery } from "./scenery.js?v=animal-credit-1";
export const SIZE = 460,
  HOME = { x: 0, z: -190, r: 28 },
  START = { x: 0, z: -135 };
export const HOUSE = {
  x: HOME.x + 13,
  z: HOME.z - 7,
  hx: 5,
  hz: 5,
  doorHalf: 1.1,
};
export const BASE_HEARTS = 5;
export const HOME_BARN = {
  x: HOME.x,
  z: HOME.z - 22,
  hx: 7,
  hz: 9,
  doorHalf: 3.1,
};
export const SPACEPORT = { x: HOME.x - 11, z: HOME.z - 8 };
export const inHouse = (p) =>
  Math.abs(p.x - HOUSE.x) < HOUSE.hx - 0.6 &&
  p.z < HOUSE.z + HOUSE.hz - 0.6 &&
  p.z > HOUSE.z - HOUSE.hz + 0.6;
function houseBlocked(p, r, house = HOUSE) {
  const dx = Math.abs(p.x - house.x),
    dz = Math.abs(p.z - house.z);
  if (dx >= house.hx + r || dz >= house.hz + r) return false;
  return (
    dx > house.hx - 0.35 - r ||
    p.z < house.z - house.hz + 0.35 + r ||
    (p.z > house.z + house.hz - 0.35 - r && dx > house.doorHalf - r)
  );
}
export const FARMS = [
  ["Sunflower Union", "sheep", 0xe9b344, "Foam baseball bat", 1],
  ["Rosewood Riders", "pig", 0xcf7797, "Foam pistol", 1.15],
  ["Bluebell Dairy", "cow", 0x649cbf, "Foam SMG", 0.9],
  ["Copper Carrot Co.", "rabbit", 0xd78c48, "Foam shotgun", 1.25],
  ["Mint Meadow", "goat", 0x68ad93, "Foam pistol", 1.05],
  ["Violet Valley", "alpaca", 0x9a83be, "Foam SMG", 1.4],
].map(([name, animal, color, weapon, aggression], i) => {
  const angle = ((i * 60 + 15) * Math.PI) / 180;
  return {
    id: i,
    name,
    animal,
    color,
    weapon,
    aggression,
    angle,
    x: Math.cos(angle) * 330,
    z: Math.sin(angle) * 330,
  };
});
// Existing saves store shop IDs. Keep those IDs stable through the lineup change.
export const WEAPONS = [
  {
    name: "Foam baseball bat",
    cost: 0,
    range: 4,
    cooldown: 0.58,
    power: 1,
    kind: "bat",
    detail: "Close-range swing",
  },
  {
    name: "Foam rocket launcher",
    cost: 160,
    range: 42,
    cooldown: 1.25,
    power: 4,
    kind: "rocket",
    speed: 31,
    radius: 6.5,
    recoil: 1.25,
    detail: "Large foam burst · strong against cars",
  },
  {
    name: "Foam shotgun",
    cost: 65,
    range: 18,
    cooldown: 0.72,
    power: 1,
    kind: "shotgun",
    pellets: 7,
    spread: 0.19,
    recoil: 1,
    detail: "Seven darts · wide spread",
  },
  {
    name: "Foam SMG",
    cost: 110,
    range: 30,
    cooldown: 0.14,
    power: 1,
    kind: "smg",
    aimTime: 0.08,
    recoil: 0.42,
    detail: "Hold to fire rapidly",
  },
  {
    name: "Stink bomb",
    cost: 85,
    range: 22,
    cooldown: 1.1,
    power: 3,
    kind: "stink",
    speed: 16,
    radius: 7.5,
    detail: "Lobbed · wide knockout cloud",
  },
  {
    name: "Foam pistol",
    cost: 50,
    range: 26,
    cooldown: 0.42,
    power: 1,
    kind: "pistol",
    recoil: 0.58,
    detail: "Accurate single dart",
  },
];
export const OPENING_REWARD = 60;
export const TOWN = { west: -118, east: 118, north: -106, south: 106 };
export const RIVER_START = 160;
export const TOWN_STREETS = [];
for (const x of [-92, -46, 0, 46, 92])
  TOWN_STREETS.push({ a: { x, z: -80 }, b: { x, z: 80 }, width: 11 });
for (const z of [-80, -40, 0, 40, 80])
  TOWN_STREETS.push({ a: { x: -92, z }, b: { x: 92, z }, width: 11 });
// Country roads meet outer intersections with short approaches perpendicular to town.
// Bends stay outside the grid, leaving the building blocks uninterrupted.
const farmPoint = (farm, forward, sideways) => ({
  x: farm.x + Math.cos(farm.angle) * forward - Math.sin(farm.angle) * sideways,
  z: farm.z + Math.sin(farm.angle) * forward + Math.cos(farm.angle) * sideways,
});
const accessOffsets = [0, -5, 5, -4, 4, 0];
export const FARM_ROADS = FARMS.map((farm, i) => ({
  farm: i,
  width: 12,
  points: [
    [
      { x: 92, z: 40 },
      { x: 46, z: 80 },
      { x: -46, z: 80 },
      { x: -92, z: -40 },
      { x: -46, z: -80 },
      { x: 46, z: -80 },
    ][i],
    [
      { x: 150, z: 40 },
      { x: 46, z: 140 },
      { x: -46, z: 140 },
      { x: -150, z: -40 },
      { x: -46, z: -140 },
      { x: 46, z: -140 },
    ][i],
    { x: farm.x, z: farm.z },
    farmPoint(farm, 10, accessOffsets[i]),
  ],
}));
for (const route of FARM_ROADS) {
  const farm = FARMS[route.farm],
    offset = accessOffsets[farm.id];
  const bend = route.points[1];
  const approach = 43 / Math.hypot(bend.x - farm.x, bend.z - farm.z);
  route.points.splice(
    2,
    0,
    {
      x: farm.x + (bend.x - farm.x) * approach,
      z: farm.z + (bend.z - farm.z) * approach,
    },
    farmPoint(farm, -27, offset),
  );
}
export const COUNTRY_ROADS = [
  ...FARM_ROADS,
  { farm: -1, width: 12, points: [{ x: 0, z: -80 }, { ...HOME }] },
];
export const inTown = (p) =>
  p.x > TOWN.west && p.x < TOWN.east && p.z > TOWN.north && p.z < TOWN.south;
export const PARTS = [
  { name: "Rocket frame", animals: 12, cost: 0 },
  { name: "Moon engine", animals: 20, cost: 0 },
  { name: "Fuel tanks", animals: 30, cost: 0 },
  { name: "Flight computer", animals: 42, cost: 0 },
  { name: "Lunar capsule", animals: 56, cost: 0 },
];
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function segmentDistance(p, a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    t = Math.max(
      0,
      Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)),
    );
  return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
}
export function road(p) {
  if (TOWN_STREETS.some((s) => segmentDistance(p, s.a, s.b) < s.width / 2))
    return true;
  return COUNTRY_ROADS.some((r) =>
    r.points
      .slice(1)
      .some((b, i) => segmentDistance(p, r.points[i], b) < r.width / 2),
  );
}
export function groundHeight(p) {
  const fromTown = Math.max(Math.abs(p.x) - 123, Math.abs(p.z) - 108);
  let clearance = Math.min(fromTown, dist(p, HOME) - 52);
  if (clearance <= 0) return 0;
  for (const farm of FARMS) {
    clearance = Math.min(clearance, dist(p, farm) - 53);
    const angle = farm.angle + Math.PI / 6;
    if (p.x * Math.cos(angle) + p.z * Math.sin(angle) > RIVER_START - 10)
      clearance = Math.min(
        clearance,
        Math.abs(p.x * Math.sin(angle) - p.z * Math.cos(angle)) - 10,
      );
  }
  for (const road of COUNTRY_ROADS)
    for (let i = 1; i < road.points.length; i++)
      clearance = Math.min(
        clearance,
        segmentDistance(p, road.points[i - 1], road.points[i]) - 10,
      );
  const blend = Math.max(0, Math.min(1, clearance / 33));
  const rolling =
    0.5 +
    0.27 * Math.sin(p.x / 43 + p.z / 64) +
    0.23 * Math.cos(p.z / 36 - p.x / 77);
  return (1.5 + 15 * rolling * rolling) * blend * blend * (3 - 2 * blend);
}
export function water(p) {
  const r = Math.hypot(p.x, p.z);
  if (r < RIVER_START) return false;
  return FARMS.some((f) => {
    const a = f.angle + Math.PI / 6,
      along = p.x * Math.cos(a) + p.z * Math.sin(a),
      side = Math.abs(-p.x * Math.sin(a) + p.z * Math.cos(a));
    return along > 68 && side < 5;
  });
}
// These same obstacles drive rendering and movement; farm gates face the town.
export const OBSTACLES = [];
export const TOWN_LOTS = [];
let lot = 0;
const addBuilding = (x, z, hx, hz, kind, front, index) =>
  OBSTACLES.push({
    x,
    z,
    hx,
    hz,
    kind,
    front,
    type: "town",
    h:
      kind === "warehouse"
        ? 8 + (index % 2) * 2
        : kind === "shop"
          ? 5 + (index % 2) * 2
          : kind === "gas"
            ? 4
            : 5 + (index % 3),
    color: (kind === "house"
      ? [0xe1c7a4, 0xe4d5b3, 0xc5cbb6, 0xd8bca5]
      : kind === "shop"
        ? [0xd6b0a1, 0xbccac3, 0xd9c898, 0xb5c5ca]
        : [0xb6c6c4, 0xc2bb9e])[
      index % (kind === "house" || kind === "shop" ? 4 : 2)
    ],
    name:
      kind === "shop"
        ? ["Clover Market", "Foam & Fun", "Moon Bakery", "County Supplies"][
            index % 4
          ]
        : kind === "gas"
          ? "Orbit Fuel"
          : kind === "warehouse"
            ? "County Freight"
            : "Home",
  });
for (let ix = 0; ix < 4; ix++)
  for (let iz = 0; iz < 4; iz++) {
    const x = -69 + ix * 46,
      z = -60 + iz * 40,
      index = lot++,
      central = ix > 0 && ix < 3 && iz > 0 && iz < 3,
      industrial = ix === 3 && (iz === 0 || iz === 3),
      gas = ix === 0 && (iz === 0 || iz === 3);
    TOWN_LOTS.push({
      x,
      z,
      hx: 15.5,
      hz: 12.5,
      kind: industrial
        ? "industrial"
        : gas
          ? "service"
          : central
            ? "commercial"
            : "residential",
    });
    if (central || industrial) {
      for (const side of [-1, 1])
        addBuilding(
          x,
          z + side * 7.2,
          industrial ? 12 : 13,
          4.8,
          industrial ? "warehouse" : "shop",
          side,
          index + (side > 0 ? 1 : 0),
        );
    } else if (gas) {
      addBuilding(x - 7, z - 5, 6, 5, "gas", -1, index);
      addBuilding(x + 9, z + 7.5, 5.2, 4.5, "shop", 1, index + 1);
    } else
      for (const dx of [-10, 10])
        for (const side of [-1, 1])
          addBuilding(
            x + dx,
            z + side * 7.5,
            5.2,
            4.5,
            "house",
            side,
            index + (dx > 0 ? 1 : 0) + (side > 0 ? 2 : 0),
          );
  }
const farmBuildings = [
  [
    [18, -19, 9, 6, 8],
    [25, 9, 4, 4, 4],
  ],
  [
    [-23, -14, 6, 8, 7],
    [22, 16, 6, 4, 5],
  ],
  [
    [20, 19, 10, 5, 8],
    [-25, -12, 5, 5, 5],
  ],
  [
    [24, -13, 5, 5, 5],
    [25, 3, 4, 4, 4],
    [-25, -14, 5, 4, 4],
  ],
  [
    [-24, -15, 7, 5, 6],
    [24, 11, 5, 5, 6],
  ],
  [
    [20, -19, 8, 7, 9],
    [-25, -14, 5, 4, 5],
  ],
];
for (const f of FARMS)
  for (const [x, z, hx, hz, h] of farmBuildings[f.id])
    OBSTACLES.push({
      x: f.x + x,
      z: f.z + z,
      hx,
      hz,
      h,
      type: "barn",
      color: f.color,
      farm: f.id,
    });
OBSTACLES.push({
  x: HOME.x + 13,
  z: HOME.z - 7,
  hx: 5,
  hz: 5,
  h: 6,
  type: "home",
  color: 0xe4c59a,
});
OBSTACLES.push({ ...HOME_BARN, h: 7, type: "home-barn", color: 0xc67c63 });
const farmFences = [
  [
    [-23, -25, 25, -25],
    [25, -25, 25, 0],
  ],
  [[-26, 23, 20, 23]],
  [
    [-24, 26, 26, 26],
    [26, 26, 26, 4],
  ],
  [],
  [[-26, -23, -26, 17]],
  [
    [-25, 24, 25, 24],
    [24, -24, 24, -8],
  ],
];
export const FARM_FENCES = FARMS.flatMap((f) =>
  farmFences[f.id].map(([ax, az, bx, bz]) => ({
    a: { x: f.x + ax, z: f.z + az },
    b: { x: f.x + bx, z: f.z + bz },
    color: f.color,
  })),
).flatMap((fence) => {
  // Split at access roads so both road users and animals can pass.
  const count = Math.ceil(dist(fence.a, fence.b) / 3);
  const point = (i) => ({
    x: fence.a.x + ((fence.b.x - fence.a.x) * i) / count,
    z: fence.a.z + ((fence.b.z - fence.a.z) * i) / count,
  });
  return Array.from({ length: count }, (_, i) => ({
    ...fence,
    a: point(i),
    b: point(i + 1),
  })).filter(({ a, b }) => !road(a) && !road(b));
});
export function fenceBlocks(p) {
  if (!FARMS.some((f) => Math.abs(f.x - p.x) < 29 && Math.abs(f.z - p.z) < 29))
    return false;
  return FARM_FENCES.some(({ a, b }) => segmentDistance(p, a, b) < 0.8);
}
export const SCENERY = createScenery({
  SIZE,
  HOME,
  START,
  HOUSE,
  SPACEPORT,
  HOME_BARN,
  FARMS,
  OBSTACLES,
  road,
  water,
  inTown,
});
export const treesInChunk = SCENERY.treesInChunk,
  SOLID_PROPS = SCENERY.props;
export function buildingBlocks(b, p, r = 0) {
  if (b.type === "home") return houseBlocked(p, r);
  if (b.type === "home-barn") return houseBlocked(p, r, HOME_BARN);
  const z = b.z - (b.kind === "gas" ? 1.5 * (b.front || 1) : 0),
    hz = b.kind === "gas" ? b.hz / 2 : b.hz;
  return Math.abs(p.x - b.x) < b.hx + r && Math.abs(p.z - z) < hz + r;
}
const buildingGrid = new SpatialGrid(24);
for (const b of OBSTACLES) buildingGrid.insert(b, b.hx, b.hz);
export const nearbyBuildings = (p, r = 0) => buildingGrid.query(p, r);
export function solidBlocked(p, r = 0.65, height = 1.8) {
  return (
    buildingGrid
      .query(p, r)
      .some((b) => (p.y || 0) < b.h && buildingBlocks(b, p, r)) ||
    SCENERY.blocks(p, r, height)
  );
}
export function solidPathClear(a, b) {
  const steps = Math.max(1, Math.ceil(dist(a, b) / 0.2));
  for (let i = 1; i <= steps; i++)
    if (
      solidBlocked(
        {
          x: a.x + ((b.x - a.x) * i) / steps,
          z: a.z + ((b.z - a.z) * i) / steps,
          y: (a.y || 0) + 1.3,
          rocketParts: a.rocketParts,
        },
        0.1,
        0.1,
      )
    )
      return false;
  return true;
}
export function terrainBlocked(p, level = 0) {
  return (
    Math.abs(p.x) > SIZE - 4 ||
    Math.abs(p.z) > SIZE - 4 ||
    water(p) ||
    fenceBlocks(p, level)
  );
}
export function blocked(p, r = 0.65, level = 0) {
  return terrainBlocked(p, level) || solidBlocked(p, r);
}
export function move(p, dx, dz, r = 0.65, level = 0) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.6));
  for (let i = 0; i < steps; i++) {
    if (
      !blocked(
        {
          x: p.x + dx / steps,
          z: p.z,
          y: p.y || 0,
          rocketParts: p.rocketParts,
        },
        r,
        level,
      )
    )
      p.x += dx / steps;
    if (
      !blocked(
        {
          x: p.x,
          z: p.z + dz / steps,
          y: p.y || 0,
          rocketParts: p.rocketParts,
        },
        r,
        level,
      )
    )
      p.z += dz / steps;
  }
}
export function clearPosition(origin, r = 0.5, level = 0, accept = () => true) {
  for (let ring = 0; ring <= 8; ring++)
    for (let i = 0; i < (ring ? 16 : 1); i++) {
      const angle = (i * Math.PI) / 8,
        p = {
          ...origin,
          x: origin.x + Math.cos(angle) * ring,
          z: origin.z + Math.sin(angle) * ring,
        };
      if (!blocked(p, r, level) && accept(p)) return p;
    }
  return null;
}
export function farmGate(f) {
  return { x: f.x - Math.cos(f.angle) * 39, z: f.z - Math.sin(f.angle) * 39 };
}
export function routeTarget(p, target) {
  return SCENERY.waypoint(p, regionTarget(p, target));
}
function regionTarget(p, target) {
  for (const f of FARMS) {
    const a = dist(p, f) < 37,
      b = dist(target, f) < 37;
    if (a !== b) {
      const gate = farmGate(f);
      if (dist(p, gate) > 4) return gate;
    }
  }
  // Return to the town street grid before crossing river-divided counties.
  const sector = (q) =>
    Math.floor(
      (Math.atan2(q.z, q.x) - Math.PI / 4 + Math.PI * 4) / (Math.PI / 3),
    ) % 6;
  if (Math.hypot(p.x, p.z) > 110 && sector(p) !== sector(target)) {
    const r = Math.hypot(p.x, p.z);
    return { x: (p.x / r) * 99, z: (p.z / r) * 99 };
  }
  if (water({ x: (p.x + target.x) / 2, z: (p.z + target.z) / 2 })) {
    return { x: 0, z: 0 };
  }
  return townWaypoint(p, target);
}

const townPaths = new WeakMap(),
  townWalkable = new Map();
function townWaypoint(p, target) {
  if (!inTown(p) && !inTown(target)) return target;
  const clear = (a, b) => {
    const d = dist(a, b),
      n = Math.max(1, Math.ceil(d / 2));
    for (let i = 1; i <= n; i++)
      if (
        blocked(
          { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n },
          0.55,
        )
      )
        return false;
    return true;
  };
  if (clear(p, target)) return target;
  const cached = townPaths.get(p);
  if (cached && dist(cached.goal, target) < 8) {
    while (cached.path.length && dist(p, cached.path[0]) < 2.8)
      cached.path.shift();
    if (cached.path.length) return cached.path[0];
  }
  const step = 4,
    key = (x, z) => x + "," + z;
  const valid = (x, z) => {
    if (Math.abs(x) > 132 || Math.abs(z) > 120) return false;
    const k = key(x, z);
    if (!townWalkable.has(k)) townWalkable.set(k, !blocked({ x, z }, 0.8));
    return townWalkable.get(k);
  };
  const nearest = (q) => {
    const x = Math.round(q.x / step) * step,
      z = Math.round(q.z / step) * step;
    let best = null;
    for (let r = 0; r <= 3 && !best; r++)
      for (let dx = -r; dx <= r; dx++)
        for (let dz = -r; dz <= r; dz++)
          if (valid(x + dx * step, z + dz * step))
            best = { x: x + dx * step, z: z + dz * step };
    return best;
  };
  const clamped = {
      x: Math.max(-128, Math.min(128, target.x)),
      z: Math.max(-116, Math.min(116, target.z)),
    },
    start = nearest(p),
    goal = nearest(clamped);
  if (!start || !goal) return target;
  const open = [{ ...start, g: 0, f: dist(start, goal), parent: null }],
    cost = new Map([[key(start.x, start.z), 0]]);
  let found = null;
  for (let iteration = 0; open.length && iteration < 4000; iteration++) {
    let best = 0;
    for (let i = 1; i < open.length; i++)
      if (open[i].f < open[best].f) best = i;
    const n = open.splice(best, 1)[0];
    if (n.x === goal.x && n.z === goal.z) {
      found = n;
      break;
    }
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const x = n.x + dx * step,
        z = n.z + dz * step;
      if (!valid(x, z) || (dx && dz && (!valid(n.x, z) || !valid(x, n.z))))
        continue;
      const g = n.g + Math.hypot(dx, dz) * step,
        k = key(x, z);
      if (g >= (cost.get(k) ?? Infinity)) continue;
      cost.set(k, g);
      open.push({ x, z, g, f: g + dist({ x, z }, goal), parent: n });
    }
  }
  if (!found) return target;
  const path = [];
  for (let n = found; n?.parent; n = n.parent) path.unshift({ x: n.x, z: n.z });
  townPaths.set(p, { goal: { ...target }, path });
  while (path.length && dist(p, path[0]) < 2.8) path.shift();
  return path[0] || target;
}

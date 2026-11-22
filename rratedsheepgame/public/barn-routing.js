import { HOME, blocked, dist, routeTarget } from "./region.js?v=rocket-boarding-1";
import { circleVehicle } from "./vehicle-collisions.js?v=rocket-boarding-1";
// Small, shared home-farm navigation grid. Collision checks include parked cars;
// routes are cached per animal, and occupancy changes only when obstacles move.
export function deliveryWaypoint(game, animal, target) {
  if (dist(animal, HOME) > 65) return routeTarget(animal, target);
  const delivery = game.delivery;
  if (!delivery) return routeTarget(animal, target);
  let nav = delivery.navigation;
  if (!nav || nav.time !== game.time) {
    const cars = game.vehicles.filter((v) => dist(v, HOME) < 80);
    const signature = [
      game.parts,
      game.level,
      ...cars.map((v) =>
        [
          v.id,
          v.x.toFixed(1),
          v.z.toFixed(1),
          (v.heading || 0).toFixed(2),
        ].join(","),
      ),
    ].join(";");
    if (!nav || nav.signature !== signature)
      nav = { signature, cars, cells: new Map() };
    nav.time = game.time;
    delivery.navigation = nav;
  }
  const free = (p) =>
    !blocked({ ...p, rocketParts: game.parts }, 0.55, game.level) &&
    !nav.cars.some((v) => circleVehicle(p, v, 0.65));
  const clear = (a, b) => {
    const steps = Math.max(1, Math.ceil(dist(a, b) / 0.6));
    for (let i = 1; i <= steps; i++)
      if (
        !free({
          x: a.x + ((b.x - a.x) * i) / steps,
          z: a.z + ((b.z - a.z) * i) / steps,
        })
      )
        return false;
    return true;
  };
  if (clear(animal, target)) {
    animal.barnRoute = null;
    return target;
  }
  const cached = animal.barnRoute;
  if (
    cached?.failed &&
    cached.signature === nav.signature &&
    dist(cached.goal, target) < 0.5 &&
    game.time < cached.retryAt
  )
    return animal;
  const wait = () => {
    animal.barnRoute = {
      failed: true,
      signature: nav.signature,
      goal: { ...target },
      retryAt: game.time + 1,
    };
    if (nav.cars.length && game.time > game.noteUntil)
      game.tell("Move vehicles away from the barn gate.");
    return animal;
  };
  if (cached && !cached.failed && dist(cached.goal, target) < 0.5) {
    while (cached.points.length && dist(animal, cached.points[0]) < 0.6)
      cached.points.shift();
    if (cached.points.length && clear(animal, cached.points[0]))
      return cached.points[0];
  }
  const point = (x, z) => ({ x: HOME.x + x * 2, z: HOME.z + z * 2 });
  const valid = (x, z) => {
    if (Math.abs(x) > 36 || Math.abs(z) > 36) return false;
    const key = x + "," + z;
    if (!nav.cells.has(key)) nav.cells.set(key, free(point(x, z)));
    return nav.cells.get(key);
  };
  const nearest = (p) => {
    const x = Math.round((p.x - HOME.x) / 2),
      z = Math.round((p.z - HOME.z) / 2),
      options = [];
    for (let dx = -2; dx <= 2; dx++)
      for (let dz = -2; dz <= 2; dz++)
        if (valid(x + dx, z + dz)) options.push({ x: x + dx, z: z + dz });
    options.sort((a, b) => dist(p, point(a.x, a.z)) - dist(p, point(b.x, b.z)));
    return options.find((n) => clear(p, point(n.x, n.z)));
  };
  const start = nearest(animal),
    goal = nearest(target);
  if (!start || !goal) return wait();
  const key = (n) => n.x + "," + n.z,
    goalKey = key(goal),
    open = [{ ...start, cost: 0 }],
    costs = new Map([[key(start), 0]]),
    parents = new Map();
  let found;
  for (let visited = 0; open.length && visited < 1800; visited++) {
    let best = 0;
    const score = (n) =>
      n.cost + Math.abs(n.x - goal.x) + Math.abs(n.z - goal.z);
    for (let i = 1; i < open.length; i++)
      if (score(open[i]) < score(open[best])) best = i;
    const node = open.splice(best, 1)[0],
      id = key(node);
    if (node.cost !== costs.get(id)) continue;
    if (id === goalKey) {
      found = node;
      break;
    }
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const next = { x: node.x + dx, z: node.z + dz, cost: node.cost + 1 },
        nextKey = key(next);
      if (
        !valid(next.x, next.z) ||
        next.cost >= (costs.get(nextKey) ?? Infinity) ||
        !clear(point(node.x, node.z), point(next.x, next.z))
      )
        continue;
      costs.set(nextKey, next.cost);
      parents.set(nextKey, node);
      open.push(next);
    }
  }
  if (!found) return wait();
  const points = [target];
  for (let node = found; node; node = parents.get(key(node)))
    points.unshift(point(node.x, node.z));
  while (points.length > 1 && clear(animal, points[1])) points.shift();
  animal.barnRoute = { goal: { ...target }, points };
  return points[0];
}

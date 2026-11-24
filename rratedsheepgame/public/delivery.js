import { animateBoarding } from "./vehicle-boarding.js?v=animal-credit-1";
import { deliveryWaypoint } from "./barn-routing.js?v=animal-credit-1";
import { HERD_SPACING } from "./herding.js?v=animal-credit-1";
import {
  HOME,
  HOME_BARN,
  dist,
  move,
  clearPosition,
  blocked,
} from "./region.js?v=animal-credit-1";
import { circleVehicle } from "./vehicle-collisions.js?v=animal-credit-1";
export const inBarn = (p) =>
  Math.abs(p.x - HOME_BARN.x) < HOME_BARN.hx - 0.8 &&
  p.z < HOME_BARN.z + HOME_BARN.hz - 1 &&
  p.z > HOME_BARN.z - HOME_BARN.hz + 0.8;
export function beginDelivery(game) {
  const active = game.delivery;
  const vehicle = game.vehicle === null ? null : game.vehicles[game.vehicle];
  if (vehicle && Math.hypot(vehicle.vx || 0, vehicle.vz || 0) > 3) {
    game.tell("Stop to unload.");
    return !!active;
  }
  const animals = game.herd.filter(
    (a) =>
      !a.delivering &&
      !a.down &&
      !a.ragdoll &&
      ((a.boarded === game.vehicle && game.vehicle !== null) ||
        a.boarded === null),
  );
  if (!animals.length && active) return true;
  if (!animals.length) {
    if (game.phase !== "intro") game.settleDelivery();
    return game.phase !== "intro";
  }
  animals.forEach((a, localIndex) => {
    const i = localIndex + (active?.ids.length || 0);
    const alreadyInside = a.boarded === null && inBarn(a);
    if (a.boarded !== null) a.barnUnloadAt = game.time + i * 0.55;
    if (a.boarded === null) a.barnWaypoints = [];
    a.delivering = true;
    a.barnStored = alreadyInside;
    a.barnLead = false;
    a.barnEntryX = null;
    a.barnRoute = null;
    a.barnLost = false;
    a.barnProgressAt = game.time;
    a.barnProgressPosition = { x: a.x, z: a.z };
    a.barnStage = alreadyInside ? 2 : 0;
    a.barnGateCrossed = alreadyInside;
    a.barnIndex = i;
  });
  if (active) active.ids.push(...animals.map((a) => a.id));
  else game.delivery = { ids: animals.map((a) => a.id), started: game.time };
  game.tell("Herd heading to the barn.");
  return true;
}
function unloadAnimal(game, a) {
  const vehicle = game.vehicles[a.boarded];
  if (!vehicle) return;

  const spot = clearPosition(
    {
      x: vehicle.x + Math.cos(vehicle.heading + Math.PI / 2) * 3,
      z: vehicle.z + Math.sin(vehicle.heading + Math.PI / 2) * 3,
    },
    0.5,
    game.level,
    (p) =>
      !game.vehicles.some((v) => dist(v, p) < 12 && circleVehicle(p, v, 0.5)),
  );
  if (!spot) return;
  a.x = spot.x;
  a.z = spot.z;
  a.barnWaypoints = [];
  animateBoarding(game, a, vehicle, false, true);
  a.boarded = null;
}
const gateZ = HOME_BARN.z + HOME_BARN.hz;

export function prepareBarnQueue(game) {
  const delivery = game.delivery;
  if (!delivery) return;
  const queue = game.animals.filter(
    (a) =>
      a.delivering &&
      !a.barnStored &&
      !a.barnLost &&
      !a.down &&
      !a.ragdoll &&
      a.boarded === null,
  );
  const center = { x: HOME_BARN.x, z: gateZ + 4 };
  queue.sort(
    (a, b) => dist(a, center) - dist(b, center) || a.barnIndex - b.barnIndex,
  );
  if (!queue.length) return;
  const previous = queue.find((a) => a.id === delivery.leader);
  const closest = queue[0];
  // Keep the lead stable at the doorway, but let animals already near the
  // barn go first if a previous leader is still walking in from far away.
  const leader =
    previous &&
    (previous.barnStage === 1 ||
      dist(previous, center) <= Math.max(9, dist(closest, center) + 4))
      ? previous
      : closest;
  delivery.leader = leader?.id;

  const cars = game.vehicles.filter((car) => dist(car, center) < 13);
  const gateOpen = (x) => {
    for (let z = gateZ + 2.5; z >= gateZ - 2.5; z -= 0.5) {
      const point = { x, z };
      if (
        blocked(point, 0.55, game.level) ||
        cars.some((car) => circleVehicle(point, car, 0.72))
      )
        return false;
    }
    return true;
  };
  const lanes = [
    delivery.gateX,
    HOME_BARN.x,
    HOME_BARN.x - 1.7,
    HOME_BARN.x + 1.7,
  ];
  delivery.gateX = lanes.find((x) => x !== undefined && gateOpen(x));
  if (
    leader &&
    delivery.gateX === undefined &&
    dist(leader, center) < 20 &&
    game.time > game.noteUntil
  )
    game.tell("Move vehicles away from the barn gate.");
  let waiting = 0;
  for (const animal of queue) {
    animal.barnLead = animal === leader;
    animal.barnQueueRank = animal === leader ? -1 : waiting++;
  }
}

export function stepBarnAnimal(game, a, dt) {
  if (a.boarded !== null) {
    if (game.time >= (a.barnUnloadAt || 0)) unloadAnimal(game, a);
    return;
  }

  if (a.barnStored || a.barnLost) return;
  if (dist(a, a.barnProgressPosition || a) > 0.5) {
    a.barnProgressAt = game.time;
    a.barnProgressPosition = { x: a.x, z: a.z };
  }
  // Keep moving stragglers in the trip. Only followers stranded outside the
  // farm, making no progress for twelve seconds, count as left behind.
  if (dist(a, HOME) > HOME.r + 15 && game.time - a.barnProgressAt > 12) {
    a.barnLost = true;
    a.delivering = false;
    a.following = false;
    Object.assign(a, a.origin);
    return;
  }
  const gateX = game.delivery?.gateX;
  const ready = a.barnLead && gateX !== undefined;
  const rank = Math.max(0, a.barnQueueRank || 0);
  const targetPosition =
    a.barnStage === 1
      ? { x: a.barnEntryX ?? HOME_BARN.x, z: gateZ - 5 }
      : ready
        ? { x: gateX, z: gateZ - 2 }
        : {
            x: HOME_BARN.x + (rank % 2 ? 2.25 : -2.25),
            z:
              gateZ +
              5 +
              Math.min(12, Math.floor(rank / 2)) *
                (HERD_SPACING[a.type] || 2.7),
          };
  const target = deliveryWaypoint(game, a, targetPosition);
  const d = dist(a, target),
    previous = { x: a.x, z: a.z };
  if (d > 0.2) {
    move(
      a,
      ((target.x - a.x) / d) * Math.min(6, d * 3) * dt,
      ((target.z - a.z) / d) * Math.min(6, d * 3) * dt,
      0.45,
      game.level,
    );
    if (dist(a, previous) > 0.001)
      a.heading = Math.atan2(a.z - previous.z, a.x - previous.x);
  }
  if (
    a.barnStage === 0 &&
    a.z < gateZ - 0.9 &&
    Math.abs(a.x - HOME_BARN.x) < HOME_BARN.doorHalf - 0.45
  ) {
    a.barnGateCrossed = true;
    a.barnStage = 1;
    a.barnEntryX = a.x;
  }
  if (a.barnStage === 1 && inBarn(a) && dist(a, targetPosition) < 0.8) {
    a.barnStage = 2;
    a.barnEnteredAt = game.time;
    a.barnStored = true;
  }
}
export function finishDelivery(game) {
  if (!game.delivery) return;
  const animals = game.delivery.ids
    .map((id) => game.animals.find((a) => a.id === id))
    .filter(Boolean);
  for (const animal of animals)
    if (
      animal.delivering &&
      animal.barnStored &&
      animal.barnGateCrossed &&
      !animal.down &&
      !animal.ragdoll &&
      !animal.barnLost &&
      inBarn(animal)
    )
      game.creditBarnAnimal(animal);

  if (
    animals.every(
      (a) =>
        a.down || a.ragdoll || a.barnLost || (a.barnStored && !a.delivering),
    ) &&
    game.time - game.delivery.started > 1
  )
    game.settleDelivery();
}

import { animateBoarding } from "./vehicle-boarding.js?v=toy-loadout-1";
import { deliveryWaypoint } from "./barn-routing.js?v=toy-loadout-1";
import { HERD_SPACING } from "./herding.js?v=toy-loadout-1";
import {
  HOME,
  HOME_BARN,
  dist,
  move,
  clearPosition,
} from "./region.js?v=toy-loadout-1";
import { circleVehicle } from "./vehicle-collisions.js?v=toy-loadout-1";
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
    if (game.phase !== "intro") game.settleDelivery([]);
    return game.phase !== "intro";
  }
  animals.forEach((a, localIndex) => {
    const i = localIndex + (active?.ids.length || 0);
    const alreadyInside = a.boarded === null && inBarn(a);
    if (a.boarded !== null) a.barnUnloadAt = game.time + i * 0.55;
    if (a.boarded === null) a.barnWaypoints = [];
    a.delivering = true;
    a.barnStored = alreadyInside;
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
  const group = game.animals.filter((n) => n.delivering),
    index = a.barnIndex,
    front = group.find((n) => n.barnIndex === index - 2),
    ready = !front || front.barnStage === 2 || front.down || front.ragdoll;
  const gate = {
    x: HOME_BARN.x + (index % 2 ? 1.5 : -1.5),
    z: HOME_BARN.z + HOME_BARN.hz,
  };
  let target;
  if (a.barnStage === 0) {
    if (!ready)
      target = {
        x: gate.x,
        z:
          gate.z +
          3 +
          Math.min(
            12,
            Math.max(
              0,
              group.filter(
                (n) =>
                  n.barnIndex < index &&
                  n.barnIndex % 2 === index % 2 &&
                  n.barnStage !== 2 &&
                  !n.down &&
                  !n.ragdoll,
              ).length - 1,
            ),
          ) *
            (HERD_SPACING[a.type] || 2.7),
      };
    else target = { x: gate.x, z: gate.z - 2 };
  } else
    target = {
      x: gate.x,
      z: gate.z - 5,
    };

  while (a.barnWaypoints?.length && dist(a, a.barnWaypoints[0]) < 0.6)
    a.barnWaypoints.shift();
  if (a.barnWaypoints?.length) target = a.barnWaypoints[0];
  target = deliveryWaypoint(game, a, target);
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
    a.z < gate.z - 0.9 &&
    Math.abs(a.x - HOME_BARN.x) < HOME_BARN.doorHalf - 0.45
  ) {
    a.barnGateCrossed = true;
    a.barnStage = 1;
  }
  if (a.barnStage === 1 && inBarn(a) && d < 0.8) {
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
  if (
    animals.every(
      (a) => a.down || a.ragdoll || a.barnLost || a.barnStage === 2,
    ) &&
    game.time - game.delivery.started > 1
  ) {
    const arrived = animals.filter(
      (a) =>
        !a.down && !a.ragdoll && !a.barnLost && a.barnGateCrossed && inBarn(a),
    );
    game.delivery = null;
    game.settleDelivery(arrived);
  }
}

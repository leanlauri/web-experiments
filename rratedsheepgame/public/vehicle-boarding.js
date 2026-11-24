import { vehicleProfile } from "./vehicles.js?v=animal-credit-1";

function doorPoint(car, side, rear, outside) {
  const { width, length } = vehicleProfile(car);
  const forward = length * (rear ? -0.18 : 0.22);
  const lateral = side * (width / 2 + outside);
  return {
    x:
      car.x + Math.cos(car.heading) * forward + Math.sin(car.heading) * lateral,
    z:
      car.z + Math.sin(car.heading) * forward - Math.cos(car.heading) * lateral,
    y: car.y || 0,
  };
}

export function animateBoarding(
  game,
  actor,
  car,
  entering,
  passenger = false,
  delay = 0,
) {
  const lateral =
    (actor.x - car.x) * Math.sin(car.heading) -
    (actor.z - car.z) * Math.cos(car.heading);
  const side = lateral < 0 ? -1 : 1;
  const rear = passenger;
  const key = (rear ? 2 : 0) + Number(side > 0);
  const started = game.time + delay;
  const duration = entering ? 0.95 : 0.62;
  const doors = (car.boardingDoors ??= []);
  const existing = doors[key];
  doors[key] = {
    start:
      existing && existing.end > game.time
        ? Math.min(existing.start, started)
        : started,
    end: Math.max(existing?.end || 0, started + duration + 0.12),
  };
  actor.boardingMotion = {
    carId: car.id,
    side,
    rear,
    started,
    duration,
    entering,
    original: { x: actor.x, z: actor.z, y: actor.y || 0 },
    exitSill: doorPoint(car, side, rear, 0.35),
    exitSeat: doorPoint(car, side, rear, -0.75),
  };
}

// Physics reserves seats and places exiting actors immediately. This path
// presents the same transition at the door without changing collision state.
export function boardingPose(game, actor) {
  const motion = actor.boardingMotion;
  if (!motion) return null;
  const car = game.vehicles[motion.carId];
  const elapsed = game.time - motion.started;
  if (
    !car ||
    car.destroyed ||
    elapsed >= motion.duration ||
    actor.ragdoll ||
    actor.exitRoll ||
    actor.down
  )
    return null;
  const u = Math.max(0, elapsed / motion.duration);
  const sill = motion.entering
    ? doorPoint(car, motion.side, motion.rear, 0.35)
    : motion.exitSill;
  const inside = motion.entering
    ? doorPoint(car, motion.side, motion.rear, -0.75)
    : motion.exitSeat;
  const outside = motion.entering ? motion.original : actor;
  const first = motion.entering ? outside : inside;
  const last = motion.entering ? inside : outside;
  const half = motion.entering ? 0.72 : 0.34;
  const from = u < half ? first : sill;
  const to = u < half ? sill : last;
  const t = u < half ? u / half : (u - half) / (1 - half);
  return {
    x: from.x + (to.x - from.x) * t,
    z: from.z + (to.z - from.z) * t,
    y:
      (from.y || 0) +
      ((to.y || 0) - (from.y || 0)) * t +
      0.44 * Math.sin(Math.PI * u),
    heading: Math.atan2(to.z - from.z, to.x - from.x),
    scale: motion.entering
      ? Math.min(1, (1 - u) * 3.6 + 0.1)
      : Math.min(1, u * 3.6 + 0.1),
  };
}

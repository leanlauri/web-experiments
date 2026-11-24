import { dist, solidPathClear } from "./region.js?v=animal-credit-1";
export const BULLET_SPEED = 90,
  AIM_SECONDS = 0.28,
  SHOT_RECOVERY = 0.16;
export function friendlyInLine(game, shooter, target) {
  const distance = dist(shooter, target);
  if (distance < 0.1) return false;
  const fx = (target.x - shooter.x) / distance,
    fz = (target.z - shooter.z) / distance;
  return [...game.guards, ...game.police].some((other) => {
    if (
      other === shooter ||
      other.down > 0 ||
      other.ragdoll ||
      other.inVehicle !== undefined
    )
      return false;
    const dx = other.x - shooter.x,
      dz = other.z - shooter.z,
      along = dx * fx + dz * fz;
    return along > 0 && along < distance && Math.abs(dx * fz - dz * fx) < 1.3;
  });
}
export function startAim(game, actor, weapon, target, owner) {
  if (actor.aim || (game.peaceful && owner === "enemy")) return;
  const aimTime =
    owner === "player" ? (weapon.aimTime ?? AIM_SECONDS) : AIM_SECONDS;
  actor.aim = {
    started: game.time,
    fireAt: game.time + aimTime,
    weapon,
    target,
    owner,
  };
  actor.attack = {
    started: game.time,
    kind: "aim",
    weapon: weapon.id,
    duration: aimTime,
  };
  if (target)
    actor.heading = Math.atan2(target.z - actor.z, target.x - actor.x);
}
export function stepAim(game, actor) {
  const aim = actor.aim;
  if (!aim) return false;
  if (
    actor.ragdoll ||
    actor.exitRoll ||
    actor.down > 0 ||
    actor.stun > 0 ||
    (aim.owner === "player" && (game.vehicle !== null || game.jail)) ||
    (aim.owner === "enemy" &&
      (game.peaceful ||
        game.atHome ||
        (actor.farm === undefined && Math.ceil(game.wanted) < 2)))
  ) {
    actor.aim = null;
    return false;
  }
  const target = aim.target;
  if (target)
    actor.heading = Math.atan2(target.z - actor.z, target.x - actor.x);
  if (game.time + 1e-8 < aim.fireAt) return true;
  actor.aim = null;
  if (
    target &&
    (!solidPathClear(actor, target) ||
      (aim.owner === "enemy" && friendlyInLine(game, actor, target)))
  ) {
    actor.attack = null;
    actor.cooldown = Math.max(actor.cooldown || 0, 0.2);
    return false;
  }
  const angle = actor.heading,
    w = aim.weapon;
  const special = aim.owner === "player";
  const throwing = special && w.kind === "stink";
  const rapid = special && w.kind === "smg";
  actor.attack = {
    started: game.time,
    weapon: w.id,
    kind: throwing ? "throw" : "shoot",
    duration: rapid ? 0.18 : 0.32,
    recoil: w.recoil ?? 0.55,
  };
  actor.shotUntil = game.time + (rapid ? 0.05 : SHOT_RECOVERY);
  if (!throwing)
    game.addWeaponEffect?.(
      "muzzle",
      {
        x: actor.x + Math.cos(angle) * 0.8,
        z: actor.z + Math.sin(angle) * 0.8,
        y: (actor.y || 0) + 1.3,
      },
      angle,
      w.id,
      aim.owner,
    );
  const speed = special ? (w.speed ?? BULLET_SPEED) : BULLET_SPEED;
  const pellets = special ? (w.pellets ?? 1) : 1;
  for (let i = 0; i < pellets; i++) {
    const direction =
      angle + (pellets === 1 ? 0 : ((2 * i) / (pellets - 1) - 1) * w.spread);
    game.shots.push({
      weapon: w.id,
      x: actor.x,
      z: actor.z,
      y: (actor.y || 0) + 1.3,
      vx: Math.cos(direction) * speed,
      vz: Math.sin(direction) * speed,
      life: w.range / speed,
      duration: w.range / speed,
      kind: special ? w.kind : null,
      radius: special ? w.radius : null,
      owner: aim.owner,
      shooterId: aim.owner === "player" ? "player" : actor.id,
      power: w.power,
    });
  }
  if (aim.owner === "player") game.crime(0.35);
  return true;
}

import assert from "node:assert/strict";
import { Game } from "../public/simulation.js";
import { stepCivilians } from "../public/civilians.js";
import {
  FARMS,
  FARM_FENCES,
  HOME,
  TOWN_STREETS,
  groundHeight,
  road,
} from "../public/region.js";
import { WEAPONS } from "../public/region.js";
import { startAim, stepAim } from "../public/combat.js";

const game = new Game();
Object.assign(game.player, { x: 0, z: 0 });
game.vehicles = [];
game.guards = [];
game.animals = [];
game.updateOpponents = () => {};
game.hurt();
const health = game.player.hp;
game.update(1 / 60, { x: 1 });
assert.equal(game.player.x, 0, "a player still down cannot move");
for (let i = 0; i < 48; i++) game.update(1 / 60, { x: 1 });
assert(game.player.x > 0 && game.player.invulnerable > 0);
game.hurt();
assert.equal(
  game.player.hp,
  health,
  "standing up keeps the remaining immunity",
);

game.time = 3;
stepCivilians(game, 1 / 60, new Set());
assert.equal(game.civilians.length, 14);
assert.equal(new Set(game.civilians.map((p) => p.personality)).size, 3);
const civilian = game.civilians.find((p) => p.personality === "feisty");
Object.assign(game.player, { x: 0, z: 0, invulnerable: 0 });
Object.assign(civilian, { x: 1, z: 0 });
game.hitGuard(civilian, 2);
assert(civilian.down > 0 && civilian.provokedUntil > civilian.knockoutUntil);
game.time = civilian.knockoutUntil + 0.01;
civilian.down = 0;
stepCivilians(game, 1 / 60, new Set());
assert.equal(civilian.attack.kind, "punch");
game.time += 0.3;
stepCivilians(game, 1 / 60, new Set());
assert.equal(game.player.hp, health - 1);
game.setPeaceful(true);
assert.equal(civilian.provokedUntil, 0);

const shooter = new Game();
Object.assign(shooter.player, { x: 0, z: 0, heading: 0 });
shooter.vehicles = [];
shooter.guards = [];
shooter.animals = [];
startAim(shooter, shooter.player, { ...WEAPONS[5], id: 5 }, null, "player");
shooter.time = 1;
stepAim(shooter, shooter.player);
assert.equal(shooter.weaponEffects.at(-1).kind, "muzzle");
shooter.shots.push({ x: 16, z: 10, vx: 90, vz: 0, life: 0.1, owner: "player" });
shooter.updateShots(0.1);
assert(shooter.weaponEffects.some((e) => e.kind === "impact"));
shooter.time += 1;
shooter.updateShots(1 / 60);
assert.equal(shooter.weaponEffects.length, 0);

assert(!road({ x: 113, z: 0 }) && !road({ x: 0, z: 100 }));
assert(
  TOWN_STREETS.every(({ a, b }) =>
    [a, b].every((p) => Math.abs(p.x) <= 92 && Math.abs(p.z) <= 80),
  ),
);
assert(FARM_FENCES.every(({ a, b }) => !road(a) && !road(b)));
assert(groundHeight({ x: 0, z: 0 }) === 0 && groundHeight(HOME) === 0);
assert(FARMS.every((f) => groundHeight(f) === 0));
assert(groundHeight({ x: 400, z: 5 }) > 0);
console.log(
  "PASS: recovery during immunity, pedestrian personalities and retaliation, peaceful mode, muzzle and impact particles, connected street ends and rolling terrain.",
);

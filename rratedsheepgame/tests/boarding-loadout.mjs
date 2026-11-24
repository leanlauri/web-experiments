import assert from "node:assert/strict";
import { Game, NPC_KNOCKOUT_SECONDS } from "../public/simulation.js";
import { boardingPose } from "../public/vehicle-boarding.js";
import { WEAPONS } from "../public/region.js";
import { startAim, stepAim } from "../public/combat.js";
import { equipmentIcon } from "../public/equipment.js";

const game = new Game();
const van = game.vehicles[24];
Object.assign(game.player, { x: van.x, z: van.z + 3 });
const sheep = game.animals.slice(0, 3);
for (const [index, animal] of sheep.entries()) {
  Object.assign(animal, { x: van.x + index, z: van.z + 4, following: true });
}
game.interact();
assert.equal(game.vehicle, van.id);
assert(sheep.every((animal) => animal.boarded === van.id));
assert(sheep[2].boardingMotion.started > sheep[0].boardingMotion.started);
assert(van.boardingDoors.some(Boolean));
game.time += 0.4;
assert(boardingPose(game, game.player));
assert(boardingPose(game, sheep[0]));
game.time += 2;
assert.equal(boardingPose(game, game.player), null);
game.interact();
assert.equal(game.vehicle, null);
assert(
  sheep.every(
    (animal) => animal.boarded === null && !animal.boardingMotion.entering,
  ),
);
game.time += 0.3;
assert(boardingPose(game, sheep[1]));

assert.equal(new Set(WEAPONS.map((_, id) => equipmentIcon(id))).size, 6);
function fire(kind) {
  const fixture = new Game();
  fixture.vehicles = [];
  fixture.guards = [];
  fixture.animals = [];
  fixture.civilians = [];
  Object.assign(fixture.player, { x: 0, z: 0, heading: 0 });
  const id = WEAPONS.findIndex((weapon) => weapon.kind === kind);
  startAim(fixture, fixture.player, { ...WEAPONS[id], id }, null, "player");
  fixture.time = 0.28;
  assert(stepAim(fixture, fixture.player));
  return fixture;
}
const shotgun = fire("shotgun");
assert.equal(shotgun.shots.length, 7);
assert(shotgun.shots[0].vz < 0 && shotgun.shots[6].vz > 0);
const pistol = fire("pistol");
const smg = fire("smg");
assert(smg.player.attack.duration < pistol.player.attack.duration);
assert(shotgun.player.attack.recoil > pistol.player.attack.recoil);
for (const kind of ["stink", "rocket"]) {
  const fixture = fire(kind);
  const [shot] = fixture.shots;
  fixture.guards = [
    { id: "a", x: shot.x + 10, z: shot.z + 0.55, down: 0, hp: 2, armor: 2 },
    { id: "b", x: shot.x + 10, z: shot.z - 0.55, down: 0, hp: 2, armor: 2 },
  ];
  for (let i = 0; i < 160; i++) fixture.updateShots(1 / 60);
  assert(
    fixture.weaponEffects.some(
      (effect) => effect.kind === (kind === "stink" ? "stink" : "foamBurst"),
    ),
  );

  assert(fixture.guards.every((guard) => guard.down === NPC_KNOCKOUT_SECONDS));
}
console.log(
  "PASS: staggered boarding and exit paths, distinct icons and weapon actions, shotgun spread, rapid fire, recoil and foam bursts.",
);

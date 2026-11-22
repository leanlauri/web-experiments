import assert from "node:assert/strict";
import { Game } from "../public/simulation.js";
import { FARMS, WEAPONS } from "../public/region.js";
import { startFarmerChase } from "../public/farmers.js";
import {
  spawnPatrol,
  dispatchRoadblock,
  updatePoliceDispatch,
} from "../public/police.js";
import { startAim, stepAim, AIM_SECONDS } from "../public/combat.js";
const g = new Game();
g.phase = "heist";
assert.equal(g.peaceful, false);
const guard = g.guards.find((guard) => guard.farm === 1);
Object.assign(g.player, { x: guard.x + 5, z: guard.z });
g.animals = g.animals.filter((a) => a.farm === 1);
g.animals[0].following = true;
g.wanted = 4;
assert(spawnPatrol(g, 2));
startFarmerChase(g, 1);
assert(g.chasedFarms.size);
assert(g.vehicles.some((v) => v.farmerDriving));
startAim(g, guard, { ...WEAPONS[2], id: 2 }, g.player, "enemy");
g.shots.push({ owner: "enemy", life: 1 }, { owner: "player", life: 1 });
g.setPeaceful(true);
assert.equal(g.wanted, 0);
assert.equal(g.police.length, 0);
assert.equal(g.chasedFarms.size, 0);
assert(
  !g.vehicles.some((v) => v.farmerDriving || v.policeDriving || v.policeActive),
);
assert(!guard.aim);
assert(!guard.attack);
assert.deepEqual(
  g.shots.map((s) => s.owner),
  ["player"],
);
g.shots = [];
g.crime(5);
startFarmerChase(g, 1);
assert.equal(g.wanted, 0);
assert.equal(g.chasedFarms.size, 0);
assert.equal(spawnPatrol(g, 2), false);
assert.equal(dispatchRoadblock(g), false);
const health = g.player.hp;
for (let i = 0; i < 600; i++) {
  g.time += 1 / 60;
  g.updateOpponents(1 / 60);
}
assert.equal(g.player.hp, health);
assert.equal(g.police.length, 0);
assert.equal(g.shots.length, 0);
assert(g.guards.every((v) => !v.aim));
// Already scheduled enemy attacks are cancelled, even when stepped directly.
guard.aim = {
  owner: "enemy",
  fireAt: 0,
  weapon: { ...WEAPONS[2], id: 2 },
  target: g.player,
};
stepAim(g, guard);
assert(!guard.aim);
assert.equal(g.shots.length, 0);
g.setPeaceful(false);
g.crime(1);
assert.equal(g.wanted, 1);
startFarmerChase(g, 1);
assert(g.chasedFarms.size);
startAim(g, guard, { ...WEAPONS[2], id: 2 }, g.player, "enemy");
assert(guard.aim);
g.time += AIM_SECONDS;
stepAim(g, guard);
// Both enabling and resetting preserve the explicit preference; default new instances stay normal.
g.setPeaceful(true);
g.reset();
assert(g.peaceful);
assert.equal(new Game().peaceful, false);
g.wanted = 5;
updatePoliceDispatch(g);
g.updateOpponents(1 / 60);
assert.equal(g.wanted, 0);
assert.equal(g.police.length, 0);
console.log(
  "PASS: peaceful toggle stops current pursuits, clears enemy shots/aims, suppresses crime, police and farmer chases, leaves guards passive, restores normal aggression when disabled and preserves the preference on reset.",
);

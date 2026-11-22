import assert from "node:assert/strict";
import { Game } from "../public/simulation.js";
import { HOME, SPACEPORT } from "../public/region.js";
const complete = () =>
  new Game({ version: 1, phase: "heist", delivered: 56, parts: 5 });
{
  const g = complete();
  assert(!g.canBoardRocket);
  g.interact();
  assert.equal(g.phase, "heist");
  Object.assign(g.player, { x: SPACEPORT.x, z: SPACEPORT.z + 5.5 });
  assert(g.canBoardRocket);
  g.wanted = 4;
  g.interact();
  assert.equal(g.phase, "launch");
  assert(g.rocketBoarded);
  assert.equal(g.wanted, 0);
  assert(!g.shop);
  assert.equal(g.vehicle, null);
  assert.equal(g.player.x, SPACEPORT.x);
  assert.equal(g.player.z, SPACEPORT.z);
  for (let i = 0; i < 120; i++) g.update(1 / 60);
  assert.equal(g.phase, "launch");
  for (let i = 0; i < 480; i++) g.update(1 / 60);
  assert.equal(g.phase, "credits");
  assert(g.rocketBoarded);
  const restored = new Game(g.lastSaved);
  assert.equal(restored.parts, 5);
  assert.equal(restored.phase, "heist");
  assert(!restored.rocketBoarded);
  assert.equal(g.launch(), false);
  g.reset();
  assert(!g.rocketBoarded);
}
{
  const g = complete();
  Object.assign(g.player, { x: SPACEPORT.x, z: SPACEPORT.z + 5.5 });
  g.parts = 4;
  assert(!g.canBoardRocket);
  assert.equal(g.launch(), false);
  g.parts = 5;
  g.jail = 1;
  assert(!g.canBoardRocket);
  assert.equal(g.launch(), false);
  g.jail = 0;
  g.player.stun = 1;
  assert(!g.canBoardRocket);
  assert.equal(g.launch(), false);
  g.player.stun = 0;
  const van = g.vehicles[24];
  Object.assign(van, {
    x: SPACEPORT.x,
    z: SPACEPORT.z + 5.5,
    vx: 0,
    vz: 0,
    stolen: true,
  });
  g.vehicle = 24;
  assert(!g.canBoardRocket);
  g.interact();
  assert.equal(g.vehicle, null);
  assert.equal(g.phase, "heist", "first interaction exits the vehicle");
  Object.assign(g.player, { x: SPACEPORT.x, z: SPACEPORT.z + 5.5 });
  g.interact();
  assert.equal(g.phase, "launch");
}
{
  const g = complete();
  Object.assign(g.player, HOME);
  g.shop = true;
  assert.equal(g.launch(), true, "workshop launch remains supported");
  assert(!g.shop);
  assert(g.rocketBoarded);
}
console.log(
  "PASS: physical pad boarding, incomplete/distant/stunned/jail guards, vehicle exit priority, countdown flight, Moon ending, completed-save reload and workshop compatibility.",
);

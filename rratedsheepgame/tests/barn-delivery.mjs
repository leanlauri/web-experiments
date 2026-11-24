import assert from "node:assert/strict";
import { Game } from "../public/simulation.js";
import { HOME, HOME_BARN } from "../public/region.js";
import { inBarn } from "../public/delivery.js";
import { initVehicleHealth } from "../public/vehicle-damage.js";
const create = () => {
  const g = new Game();
  g.phase = "heist";
  g.animals = [];
  g.guards = [];
  g.vehicles = [];
  g.updateOpponents = () => {};
  Object.assign(g.player, HOME);
  return g;
};
const add = (g, count, z) => {
  for (let i = 0; i < count; i++) {
    g.addAnimal("cow", 0, ((i % 3) - 1) * 3.2, z + Math.floor(i / 3) * 3.2);
    Object.assign(g.animals.at(-1), {
      following: true,
      origin: { x: 300 + i, z: 100 },
    });
  }
};
const verifyPayments = (g) => {
  const credit = g.creditBarnAnimal.bind(g);
  g.creditBarnAnimal = (animal) => {
    assert(
      animal.barnGateCrossed && animal.barnStored && inBarn(animal),
      "payment requires walking into the barn",
    );
    credit(animal);
  };
};
const until = (g, count, seconds = 90) => {
  for (let i = 0; i < seconds * 60 && g.delivered < count; i++)
    g.update(1 / 60);
  assert.equal(
    g.delivered,
    count,
    JSON.stringify(
      g.herd.map((a) => ({
        id: a.id,
        x: a.x,
        z: a.z,
        stage: a.barnStage,
        lost: a.barnLost,
      })),
    ),
  );
};
{
  const g = create();
  verifyPayments(g);
  add(g, 8, HOME.z + 65);
  for (let i = 0; i < 90; i++) g.update(1 / 60);
  assert.equal(
    g.herd.length,
    8,
    "arriving ahead of the flock must not reset it",
  );
  assert(g.delivery);
  until(g, 8);
  assert.equal(g.money, 64);
}
{
  const g = create();
  verifyPayments(g);
  add(g, 36, HOME.z + 10);
  until(g, 36);
  assert.equal(g.money, 288);
  assert.equal(g.heists, 1);
  Object.assign(g.player, { x: 0, z: HOME.z + 40 });
  g.update(1 / 60);
  g.animals.forEach((a, i) =>
    Object.assign(a, {
      following: true,
      x: ((i % 3) - 1) * 3.2,
      z: HOME.z + 10 + Math.floor(i / 3) * 3.2,
    }),
  );
  Object.assign(g.player, HOME);
  until(g, 72);
  assert.equal(
    g.heists,
    2,
    "later trips are not limited by prior barn occupancy",
  );
}
{
  const g = create();
  verifyPayments(g);
  g.vehicles = [
    initVehicleHealth({
      id: 0,
      x: 0,
      z: HOME.z + 25,
      kind: "van",
      heading: -Math.PI / 2,
      stolen: true,
      seats: 7,
      disabled: 0,
      vx: 0,
      vz: 0,
    }),
  ];
  g.vehicle = 0;
  Object.assign(g.player, g.vehicles[0]);
  add(g, 18, HOME.z + 65);
  g.animals.slice(0, 6).forEach((a) => {
    a.boarded = 0;
    a.x = 0;
    a.z = HOME.z + 25;
  });
  until(g, 18);
  assert.equal(g.money, 144);
  assert.equal(g.animals.filter((a) => a.boarded !== null).length, 0);
}
{
  const g = create();
  verifyPayments(g);
  add(g, 12, HOME.z + 15);
  g.vehicles = [
    initVehicleHealth({
      id: 0,
      x: 0,
      z: HOME.z - 6,
      kind: "truck",
      heading: 0,
      stolen: true,
      seats: 3,
      disabled: 0,
      vx: 0,
      vz: 0,
    }),
  ];
  until(g, 12);
  assert.equal(g.money, 96, "walking followers detour around a parked truck");
}
{
  const g = create();
  verifyPayments(g);
  add(g, 6, HOME.z + 10);
  const bus = initVehicleHealth({
    id: 0,
    x: 0,
    z: HOME_BARN.z + HOME_BARN.hz + 0.5,
    kind: "bus",
    heading: 0,
    stolen: true,
    seats: 13,
    disabled: 0,
    vx: 0,
    vz: 0,
  });
  g.vehicles = [bus];
  for (let i = 0; i < 20 * 60; i++) g.update(1 / 60);
  assert.equal(
    g.delivered,
    0,
    "a blocked doorway cannot be bypassed or paid early",
  );
  assert.equal(g.herd.length, 6);
  bus.x = 25;
  until(g, 6);
  assert.equal(g.money, 48, "moving the obstacle lets the waiting herd enter");
}
{
  const g = create();
  verifyPayments(g);
  add(g, 4, HOME.z + 10);
  const car = initVehicleHealth({
    id: 0,
    x: 12,
    z: HOME.z - 20,
    kind: "pickup",
    heading: Math.PI / 2,
    stolen: true,
    seats: 5,
    disabled: 0,
    vx: 0,
    vz: 0,
  });
  g.vehicles = [car];
  g.vehicle = 0;
  Object.assign(g.player, { x: car.x, z: car.z });
  g.animals.forEach((a) =>
    Object.assign(a, { boarded: 0, x: car.x, z: car.z }),
  );
  until(g, 4);
  assert.equal(
    g.money,
    32,
    "side-of-barn unloading routes around the walls to the front gate",
  );
}
for (const [side, type] of [
  [-1, "cow"],
  [1, "alpaca"],
]) {
  const g = create();
  verifyPayments(g);
  add(g, 12, HOME.z + 10);
  g.animals.forEach((a) => {
    a.type = type;
  });
  g.vehicles = [
    initVehicleHealth({
      id: 0,
      x: side * 2.4,
      z: HOME_BARN.z + HOME_BARN.hz + 1,
      kind: "bus",
      heading: Math.PI / 2,
      stolen: true,
      disabled: 0,
      vx: 0,
      vz: 0,
    }),
  ];
  until(g, 12, 50);
  assert.equal(
    g.money,
    96,
    "the herd uses the open side of a partially blocked gate",
  );
}
{
  const g = create();
  verifyPayments(g);
  add(g, 2, HOME.z + 55);
  Object.assign(g.animals[0], {
    x: HOME_BARN.x,
    z: HOME_BARN.z + HOME_BARN.hz + 2,
  });
  until(g, 1, 10);
  assert(
    g.delivery && g.herd.length === 1,
    "first credit comes while the other cow is still on its way",
  );
  assert.equal(g.money, 8);
  assert.equal(g.deliveryCredits.length, 1);
  const restored = new Game(g.lastSaved);
  assert.equal(restored.delivered, 1, "partial credit is saved immediately");
  assert.equal(restored.money, 8);

  until(g, 2);
  assert.equal(g.money, 16);
  assert.equal(g.heists, 1, "individual credit still counts as one trip");
  assert.equal(g.deliveryLog[0].count, 2);
  assert.equal(g.deliveryCredits.length, 2);
}
console.log(
  "PASS: trailing herds, 36-cow intake, repeated full deliveries, mixed vehicle passengers/overflow, parked-vehicle detours, partially blocked entrances and blocked-gate recovery without early payment.",
);

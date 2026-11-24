import { animateBoarding } from "./vehicle-boarding.js?v=animal-credit-1";
import {
  clearPosition,
  dist,
  move,
  inTown,
  routeTarget,
  solidPathClear,
} from "./region.js?v=animal-credit-1";
import { startTumble } from "./tumbles.js?v=animal-credit-1";
import { circleVehicle } from "./vehicle-collisions.js?v=animal-credit-1";
const personalities = ["calm", "timid", "feisty"];
const clothes = [0xaa6b62, 0x628f7c, 0x78699b, 0xc19655, 0x627eaa];

export function provokeCivilian(game, person) {
  if (!person.civilian || game.peaceful) return;
  person.provokedUntil = game.time + (person.down || person.ragdoll ? 110 : 18);
  person.punchAt = null;
}
function spawnPedestrians(game) {
  if (!inTown(game.player) || game.time < 2 || game.pedestriansSpawned) return;
  game.pedestriansSpawned = true;
  for (let i = 0; i < 14; i++) {
    const z = [-80, -40, 0, 40, 80][i % 5] + (i % 2 ? 6.5 : -6.5);
    const left = i % 3 === 0 ? -86 : i % 3 === 1 ? -39 : 10;
    const right = left + 73;
    const x = left + ((i * 23) % 68);
    game.civilians.push({
      x,
      z,
      id: "ped-" + i,
      civilian: true,
      pedestrian: true,
      personality: personalities[i % 3],
      color: clothes[i % clothes.length],
      route: [
        { x: left, z },
        { x: right, z },
      ],
      destination: i % 2,
      heading: i % 2 ? 0 : Math.PI,
      speed: 1.05 + (i % 4) * 0.22,
      hp: 2,
      armor: 2,
      down: 0,
      born: game.time,
    });
  }
}
export function ejectDriver(game, car) {
  if (!car.occupied || car.isPolice || car.isFarmer) return;
  const side = car.heading + Math.PI / 2,
    origin = {
      x: car.x + Math.cos(side) * 2.8,
      z: car.z + Math.sin(side) * 2.8,
      y: car.y || 0,
    };
  const spot =
    clearPosition(
      origin,
      0.5,
      game.level,
      (p) =>
        !game.vehicles.some((v) => dist(v, p) < 10 && circleVehicle(p, v, 0.5)),
    ) || origin;
  const person = {
    ...spot,
    id: "c" + ++game.civilianSequence,
    hp: 1,
    armor: 1,
    down: 0,
    heading: car.heading,
    born: game.time,
    civilian: true,
    personality: personalities[game.civilianSequence % personalities.length],
    color: clothes[game.civilianSequence % clothes.length],
    provokedUntil: game.time + 26,
  };
  const velocity = {
    x: (car.vx || 0) + Math.cos(side) * 5,
    z: (car.vz || 0) + Math.sin(side) * 5,
  };
  if (Math.hypot(car.vx || 0, car.vz || 0) > 2 || car.currentSpeed > 2) {
    startTumble(person, velocity, game.time);
    person.down = 6;
  }
  animateBoarding(game, person, car, false);
  game.civilians.push(person);
  car.occupied = false;
}
export function stepCivilians(game, dt, recovering) {
  spawnPedestrians(game);
  for (const person of game.civilians) {
    person.down = Math.max(
      0,
      (person.down || 0) - dt,
      (person.knockoutUntil || 0) - game.time,
    );
    if (recovering.has(person) || person.ragdoll || person.down > 0) {
      person.punchAt = null;
      continue;
    }
    person.walking = false;
    const player = game.player;
    const distance = dist(person, player);
    if (distance > 115) continue;
    const provoked =
      !game.peaceful && !game.atHome && game.time < (person.provokedUntil || 0);
    const hostile =
      provoked &&
      person.personality === "feisty" &&
      game.vehicle === null &&
      distance < 32;
    if (person.punchAt != null) {
      if (hostile && game.time < person.punchAt) continue;
      person.punchAt = null;
      if (
        hostile &&
        distance < 2.2 &&
        player.y < 1.2 &&
        solidPathClear(person, player)
      )
        game.hurt();
      continue;
    }
    let goal, speed;
    if (hostile) {
      if (distance < 1.75 && player.y < 1.2) {
        person.heading = Math.atan2(player.z - person.z, player.x - person.x);
        if (game.time >= (person.nextPunch || 0)) {
          person.punchAt = game.time + 0.22;
          person.nextPunch = game.time + 1.1;
          person.attack = { started: game.time, duration: 0.48, kind: "punch" };
        }
        continue;
      }
      goal = routeTarget(person, player);
      speed = 4;
    } else if (
      distance > 0.1 &&
      ((provoked && distance < 20) ||
        (!person.pedestrian && distance < 18) ||
        (person.personality === "timid" &&
          game.vehicle !== null &&
          distance < 5))
    ) {
      goal = {
        x: person.x + ((person.x - player.x) / distance) * 6,
        z: person.z + ((person.z - player.z) / distance) * 6,
      };
      speed = 3.5;
    } else if (person.route) {
      goal = person.route[person.destination];
      if (dist(person, goal) < 0.8) {
        person.destination = 1 - person.destination;
        goal = person.route[person.destination];
      }
      speed = person.speed;
    } else continue;
    const gap = dist(person, goal);
    if (gap < 0.2) continue;
    const dx = (goal.x - person.x) / gap,
      dz = (goal.z - person.z) / gap;
    const old = { x: person.x, z: person.z };
    move(person, dx * speed * dt, dz * speed * dt, 0.5, game.level);
    person.heading = Math.atan2(dz, dx);
    person.walking = dist(person, old) > 0.001;
    if (!person.walking && person.route && !provoked)
      person.destination = 1 - person.destination;
  }
  const residents = game.civilians.filter((person) => person.pedestrian);
  const visitors = game.civilians.filter(
    (person) =>
      !person.pedestrian &&
      (person.ragdoll ||
        person.down > 0 ||
        game.time - person.born < 35 ||
        dist(person, game.player) < 55),
  );
  game.civilians = [...residents, ...visitors.slice(-18)];
}

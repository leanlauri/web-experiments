import * as T from "./vendor/three.module.js";
const geo = new T.BoxGeometry(1, 1, 1),
  ball = new T.IcosahedronGeometry(1, 1),
  rod = new T.CylinderGeometry(1, 1, 1, 8);
const mats = new Map();
const mat = (c) => {
  if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c }));
  return mats.get(c);
};
function part(g, c, x, y, z, sx, sy, sz, geometry = geo) {
  const m = new T.Mesh(geometry, mat(c));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  g.add(m);
  return m;
}
const icons = [
  '<path d="M20 52l15-25" stroke="#9d684b" stroke-width="8" stroke-linecap="round"/><path d="M31 31l14-18" stroke="#f5c35c" stroke-width="16" stroke-linecap="round"/><path d="M27 36l8 5" stroke="#fff0ba" stroke-width="3"/>',
  '<rect x="6" y="23" width="50" height="17" rx="8" fill="#9c83d3"/><rect x="47" y="21" width="12" height="21" rx="5" fill="#ffaf61"/><path d="M24 38v12m12-12v9" stroke="#ecd3f4" stroke-width="6"/><circle cx="13" cy="31" r="5" fill="#544b83"/>',
  '<path d="M5 39l15-9 3 11-17 8z" fill="#dfbd73"/><rect x="18" y="25" width="39" height="10" rx="3" fill="#82b7d3"/><rect x="18" y="34" width="39" height="7" rx="3" fill="#689abb"/><rect x="35" y="36" width="14" height="8" rx="2" fill="#efba60"/><rect x="55" y="24" width="6" height="18" rx="2" fill="#ffab68"/>',
  '<rect x="8" y="24" width="46" height="15" rx="4" fill="#6ebeaa"/><path d="M19 37l-4 13h7l5-13m6 0 4 17h8l-4-17" fill="#3f756f"/><rect x="51" y="26" width="10" height="10" rx="3" fill="#ffaf61"/><path d="M29 21h12" stroke="#e4f4ca" stroke-width="4"/>',
  '<ellipse cx="32" cy="37" rx="17" ry="18" fill="#9bc963"/><path d="M20 29h24M17 38h30M22 47h20" stroke="#51845b" stroke-width="3"/><rect x="26" y="15" width="15" height="8" rx="2" fill="#f0bf70"/><circle cx="43" cy="15" r="5" fill="none" stroke="#f5e5a9" stroke-width="3"/>',
  '<path d="M23 34l-5 18h11l6-18" fill="#f0b969"/><rect x="13" y="22" width="38" height="15" rx="4" fill="#ed8f78"/><rect x="47" y="24" width="10" height="11" rx="3" fill="#ffbf68"/>',
];
export function equipmentIcon(id) {
  const content =
    id === "revive"
      ? '<rect x="16" y="14" width="32" height="40" rx="6" fill="#8cbd7b"/><path d="M32 23v22M21 34h22" stroke="#fff5de" stroke-width="7"/>'
      : icons[id] || "";
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${content}</svg>`;
}

function buildWeapon(g, id) {
  const orange = 0xffae60,
    cream = 0xf4dd9c;
  const tube = (color, x, y, z, r, length) => {
    const piece = part(g, color, x, y, z, r, length, r, rod);
    piece.rotation.x = Math.PI / 2;
  };
  if (id === 0) {
    part(g, 0x996645, 0, 0.25, 0, 0.1, 0.53, 0.1, rod);
    part(g, 0xf0bd56, 0, 0.86, 0, 0.205, 0.87, 0.205, rod);
    part(g, cream, 0, 1.27, 0, 0.204, 0.12, 0.204, rod);
    return;
  }
  if (id === 4) {
    part(g, 0x99c666, 0, 0.26, 0.21, 0.28, 0.32, 0.28, ball);
    for (const height of [0.15, 0.27, 0.39])
      part(g, 0x548d63, 0, height, 0.21, 0.275, 0.045, 0.275, rod);
    part(g, cream, 0, 0.57, 0.21, 0.13, 0.13, 0.13);
    part(g, orange, 0.13, 0.58, 0.3, 0.12, 0.06, 0.18);
    return;
  }
  part(g, cream, 0, 0.03, 0, 0.2, 0.43, 0.23);
  if (id === 1) {
    tube(0xb097db, 0, 0.33, 0.32, 0.29, 1.26);
    tube(orange, 0, 0.33, 0.95, 0.32, 0.17);
    tube(0x645782, 0, 0.33, -0.3, 0.31, 0.18);
    part(g, 0xe1c8eb, 0, 0.65, 0.25, 0.11, 0.11, 0.22);
  } else if (id === 2) {
    for (const side of [-1, 1]) {
      tube(0x709db7, side * 0.11, 0.33, 0.5, 0.087, 1.09);
      tube(orange, side * 0.11, 0.33, 1.02, 0.107, 0.13);
    }
    part(g, 0xdeac59, 0, 0.21, 0.62, 0.33, 0.19, 0.37);
    part(g, cream, 0, 0.22, -0.31, 0.22, 0.27, 0.52);
  } else if (id === 3) {
    part(g, 0x66b5a4, 0, 0.28, 0.27, 0.36, 0.34, 0.82);
    part(g, 0x48796e, 0, -0.08, 0.36, 0.17, 0.49, 0.19);
    part(g, cream, 0, 0.31, -0.33, 0.25, 0.18, 0.39);
    part(g, orange, 0, 0.28, 0.72, 0.3, 0.23, 0.16);
  } else {
    part(g, 0xe88e7a, 0, 0.26, 0.29, 0.29, 0.25, 0.67);
    part(g, orange, 0, 0.26, 0.62, 0.26, 0.18, 0.13);
  }
}

export function createEquipment(player, scene, onlyWeapon = null) {
  let aimingNow = false;
  const supportArm = player.userData.leftArm;
  const arm = player.userData.rightArm,
    joint = new T.Group();
  joint.position.set(0.43, 1.3, 0);
  player.remove(arm);
  arm.position.set(0, -0.3, 0);
  joint.add(arm);
  player.add(joint);
  const grip = new T.Group();
  grip.position.set(0, -0.65, 0.1);
  joint.add(grip);
  player.userData.equipmentGrip = grip;
  const models = [];
  for (let id = 0; id < 6; id++) {
    if (onlyWeapon !== null && id !== onlyWeapon) continue;
    const g = new T.Group();
    grip.add(g);
    models[id] = g;
    buildWeapon(g, id);
  }
  const snacks = new T.Group();
  grip.add(snacks);
  part(snacks, 0x7eae6c, 0, 0.1, 0.1, 0.55, 0.65, 0.3);
  part(snacks, 0xfff0cf, 0, 0.1, 0.26, 0.12, 0.38, 0.04);
  part(snacks, 0xfff0cf, 0, 0.1, 0.27, 0.36, 0.12, 0.04);
  const flash = part(grip, 0xffe293, 0, 0.25, 0.99, 0.55, 0.55, 0.55, ball);
  flash.material = new T.MeshBasicMaterial({
    color: 0xfff0a1,
    depthWrite: false,
  });
  flash.visible = false;
  const slash = new T.Mesh(
    new T.RingGeometry(1.5, 1.7, 32, 1, 0, Math.PI * 0.8),
    new T.MeshBasicMaterial({
      color: 0xffedb4,
      transparent: true,
      opacity: 0.7,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  slash.rotation.x = -Math.PI / 2;
  scene.add(slash);
  slash.visible = false;
  grip.traverse((node) => {
    if (node.isMesh) node.userData.equipmentOwned = true;
  });
  return {
    update(game) {
      const selected = game.item === "revive" ? "revive" : game.weapon;
      models.forEach((g, i) => (g.visible = selected === i));
      snacks.visible = selected === "revive";
      const usable =
        game.vehicle === null &&
        !game.player.ragdoll &&
        !(game.player.down > 0) &&
        !game.player.exitRoll &&
        !game.jail;
      grip.visible = usable;
      const attack = game.player.attack,
        age = attack ? game.time - attack.started : 10,
        active = !!attack && age >= 0 && age < attack.duration && usable;
      const progress = active ? age / attack.duration : 0;
      const aiming = !!game.player.aim;
      const fired = active && attack.kind === "shoot";
      const recoil = fired
        ? (attack.recoil || 0.55) *
          Math.sin(Math.PI * Math.min(1, progress * 1.6)) *
          (1 - progress * 0.55)
        : 0;
      aimingNow = aiming;
      if (supportArm)
        supportArm.rotation.x = aiming || fired ? -1.1 - recoil * 0.28 : 0;
      joint.rotation.set(0, 0, 0);
      grip.rotation.set(0, 0, 0);
      grip.position.z = 0.1;
      if (usable) {
        if (selected === "revive") {
          joint.rotation.x = -0.6;
          grip.rotation.x = 0.6;
        } else if (selected === 0) {
          joint.rotation.z = -0.2;
          if (active) {
            joint.rotation.z = -0.2 - Math.sin(progress * Math.PI) * 1.5;
            joint.rotation.x = -0.8 + Math.sin(progress * Math.PI) * 1.4;
          }
        } else if (selected === 4) {
          joint.rotation.x = aiming
            ? 0.85
            : active && attack.kind === "throw"
              ? -2.2 + progress * 1.65
              : -0.35;
          grip.rotation.x = -joint.rotation.x * 0.45;
          if (active && attack.kind === "throw") models[4].visible = false;
        } else {
          joint.rotation.x = aiming || fired ? -1.35 - recoil * 0.46 : -0.5;
          grip.rotation.x = -joint.rotation.x - recoil * 0.23;
          grip.position.z = 0.1 - recoil * 0.3;
        }
      }
      flash.visible = fired && age < 0.105;
      flash.position.z = [0, 1.1, 1.12, 0.82, 0, 0.72][selected] || 0.72;
      slash.visible =
        active && attack.kind === "melee" && progress > 0.1 && progress < 0.9;
      slash.position.set(game.player.x, 1.15, game.player.z);
      slash.rotation.z = -game.player.heading + progress * 2;
    },
    hide() {
      slash.visible = false;
    },
    dispose() {
      scene.remove(slash);
      const unique = new Set();
      grip.traverse((node) => {
        if (node.isMesh && ![geo, ball, rod].includes(node.geometry))
          unique.add(node.geometry);
      });
      for (const geometry of unique) geometry.dispose();
      flash.material.dispose();
      slash.geometry.dispose();
      slash.material.dispose();
    },
    stats() {
      return {
        visible: grip.visible,
        weapon: snacks.visible ? "revive" : models.findIndex((g) => g?.visible),
        muzzle: flash.visible,
        aiming: aimingNow,
        armAngle: joint.rotation.x,
        recoil: 0.1 - grip.position.z,
        swing: slash.visible,
      };
    },
  };
}

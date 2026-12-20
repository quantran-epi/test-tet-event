import * as THREE from 'three';
import { STALLS, CROWD_PATHS, type StallSpec } from './layout';
import type { TetMaterials } from './materials';
import { createBareBulb, createCurvedRoofGeometry, createLantern } from './architecture';
import {
  buildChibiVillager,
  type ChibiFaceVariant,
  type ChibiHairStyle,
  type ChibiOptions,
  type ChibiOutfitStyle,
} from './chibi';

export interface VendorAnim {
  group: THREE.Group;
  phase: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseRy: number;
  baseScale: number;
  seated: boolean;
  kind: string;
  label: string;
}

export interface CrowdAnim {
  group: THREE.Group;
  pathIndex: number;
  walkPhase: number;
  curX: number;
  curZ: number;
  curYaw: number;
}

export interface StallObstacle {
  x: number;
  z: number;
  hw: number;
  hd: number;
  ry: number;
  /** Bounding circle radius for fast broad-phase rejection */
  radius: number;
}

export interface ShopperTarget {
  x: number;
  z: number;
  lookX: number;
  lookZ: number;
  kind: string;
  label: string;
}

export interface ShopperAnim {
  group: THREE.Group;
  spotIndex: number;
  state: 'browsing' | 'walking';
  timer: number;
  targetX: number;
  targetZ: number;
  lookX: number;
  lookZ: number;
  speed: number;
  phase: number;
  walkPhase: number;
  curYaw: number;
  stallKind: string;
  stallLabel: string;
}

/** Smoothly interpolates yaw angles across the -PI/+PI seam. */
export function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

function createWovenBasket(rTop: number, rBot: number, h: number, mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBot, h, 14, 1, true),
    mats.weave
  );
  body.position.y = h / 2;
  const bot = new THREE.Mesh(new THREE.CircleGeometry(rBot, 14), mats.weave);
  bot.rotation.x = -Math.PI / 2;
  bot.position.y = 0.01;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(rTop, 0.018, 6, 16), mats.bambooDark);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = h;
  g.add(body, bot, rim);
  return g;
}

/**
 * Builds a traditional flat round woven bamboo winnowing tray (mẹt tre).
 */
function createMetTre(radius: number, mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.94, 0.032, 16), mats.metTre);
  disc.position.y = 0.016;
  disc.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.016, 6, 18), mats.bambooDark);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.032;
  g.add(disc, rim);
  return g;
}

/**
 * Builds a small rustic red/blue plastic or wooden low market stool (ghế nhựa / ghế đẩu).
 */
function createMarketStool(color: number, _mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.04 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.22), mat);
  top.position.y = 0.26;
  g.add(top);
  [-0.1, 0.1].forEach((lx) => {
    [-0.075, 0.075].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.26, 6), mat);
      leg.position.set(lx, 0.13, lz);
      g.add(leg);
    });
  });
  return g;
}

/**
 * Builds an adorable, smooth sculpted chibi Vietnamese villager figurine
 * backed by cached LatheGeometry silhouettes & Canvas-painted anime-chibi face/garment textures.
 */
export function createPersonFigure(opts: ChibiOptions, mats: TetMaterials): THREE.Group {
  return buildChibiVillager(opts, mats);
}

/**
 * Animates a villager figure's leg and arm swing smoothly with zero allocations.
 * intensity = 0 (idle), 1 (normal stroll), 1.3 (jogging / playful kids).
 */
export function animatePersonWalk(person: THREE.Group, phase: number, intensity = 1): void {
  const limbs = person.userData.limbs as
    | { legL: THREE.Group | null; legR: THREE.Group | null; armL: THREE.Group | null; armR: THREE.Group | null; seated: boolean }
    | undefined;
  if (!limbs) return;
  const s = Math.sin(phase);
  if (!limbs.seated) {
    const legAmp = 0.66 * intensity;
    if (limbs.legL) limbs.legL.rotation.x = s * legAmp;
    if (limbs.legR) limbs.legR.rotation.x = -s * legAmp;
  } else if (intensity > 0.2) {
    // Gentle pedaling / foot bounce for seated cyclists or hearth tenders
    const pedalAmp = 0.32 * intensity;
    if (limbs.legL) limbs.legL.rotation.x = s * pedalAmp;
    if (limbs.legR) limbs.legR.rotation.x = -s * pedalAmp;
  }
  const armAmp = 0.52 * intensity;
  if (limbs.armL) limbs.armL.rotation.x = -s * armAmp;
  if (limbs.armR) limbs.armR.rotation.x = s * armAmp;
}

/**
 * Animates a seated cyclist with alternating circular pedaling strokes,
 * slight forward handlebar grip, and subtle turn lean / body sway.
 */
export function animateCyclistPedal(rider: THREE.Group, crankPhase: number, lean = 0): void {
  const limbs = rider.userData.limbs as
    | { legL: THREE.Group | null; legR: THREE.Group | null; armL: THREE.Group | null; armR: THREE.Group | null; seated: boolean }
    | undefined;
  if (!limbs) return;
  const s = Math.sin(crankPhase);
  const c = Math.cos(crankPhase);
  if (limbs.legL) limbs.legL.rotation.x = -0.3 + s * 0.62 + c * 0.16;
  if (limbs.legR) limbs.legR.rotation.x = -0.3 - s * 0.62 - c * 0.16;
  if (limbs.armL) {
    limbs.armL.rotation.x = -0.78 + s * 0.05;
    limbs.armL.rotation.z = 0.08 + lean * 0.35;
  }
  if (limbs.armR) {
    limbs.armR.rotation.x = -0.78 - s * 0.05;
    limbs.armR.rotation.z = -0.08 + lean * 0.35;
  }
  rider.rotation.z = lean * 0.25 + s * 0.035;
  rider.rotation.x = 0.15 + Math.abs(s) * 0.03;
}

/**
 * Attaches a tiny, authentic hand-held prop directly into the chibi vendor's right hand tilt group
 * so it swings in lockstep with gesture animations (brush, woven bamboo fan, red envelope, blossom sprig).
 */
export function attachVendorProp(person: THREE.Group, kind: string, mats: TetMaterials): void {
  const limbs = person.userData.limbs as { armR: THREE.Group | null } | undefined;
  const armR = limbs?.armR;
  const handParent = armR?.children[0] ?? armR;
  if (!handParent) return;

  if (kind === 'cau-doi') {
    // Ông Đồ bamboo calligraphy brush dipped in black ink
    const prop = new THREE.Group();
    prop.position.set(0, -0.23, 0.04);
    prop.rotation.x = Math.PI / 2 - 0.35;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.28, 6), mats.bamboo);
    shaft.position.y = 0.08;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 6), mats.iron);
    tip.rotation.x = Math.PI;
    tip.position.y = -0.075;
    prop.add(shaft, tip);
    handParent.add(prop);
  } else if (kind === 'banh-chung' || kind === 'banh-gai') {
    // Rustic woven bamboo hand fan (quạt nan)
    const prop = new THREE.Group();
    prop.position.set(0.01, -0.235, 0.055);
    prop.rotation.set(0.2, 0.35, -0.2);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 5), mats.bambooDark);
    const blade = new THREE.Mesh(new THREE.CircleGeometry(0.115, 10, 0, Math.PI), mats.weave);
    blade.position.y = 0.06;
    blade.rotation.z = -Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.009, 4, 12, Math.PI), mats.bambooDark);
    rim.position.y = 0.06;
    rim.rotation.z = -Math.PI / 2;
    prop.add(stick, blade, rim);
    handParent.add(prop);
  } else if (kind === 'li-xi' || kind === 'do-ma') {
    // Festive red lì xì envelope raised in hand
    const env = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.012), mats.lacquerRed);
    env.position.set(0, -0.25, 0.055);
    env.rotation.set(-0.25, 0.2, 0.12);
    handParent.add(env);
  } else if (kind === 'dao' || kind === 'hoa-mai' || kind === 'hoa-cuc' || kind === 'quat-canh') {
    // Small pink peach blossom / spring flower sprig
    const sprig = new THREE.Group();
    sprig.position.set(0, -0.235, 0.05);
    sprig.rotation.x = 0.45;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.24, 5), mats.peachBark);
    stem.position.y = 0.08;
    const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), kind === 'hoa-cuc' || kind === 'hoa-mai' ? mats.gold : mats.peachPetal);
    bud.position.set(0, 0.19, 0);
    sprig.add(stem, bud);
    handParent.add(sprig);
  } else if (kind === 'bat-dia' || kind === 'tra-sen' || kind === 'den-long') {
    // Tiny bamboo feather duster / ladle
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.26, 5), mats.bamboo);
    stick.position.set(0, -0.26, 0.07);
    stick.rotation.x = 0.9;
    handParent.add(stick);
  }
}

/**
 * Animates authentic, lively shopkeeper activities tailored to each stall's goods
 * (zero allocations per frame).
 */
export function animateVendorActivity(
  v: VendorAnim,
  elapsed: number,
  shopperYaw?: number | null
): void {
  const g = v.group;
  const limbs = g.userData.limbs as
    | { legL: THREE.Group | null; legR: THREE.Group | null; armL: THREE.Group | null; armR: THREE.Group | null; seated: boolean }
    | undefined;
  if (!limbs) return;

  const t = elapsed + v.phase;
  const hasShopper = shopperYaw !== null && shopperYaw !== undefined;
  const waveCycle = Math.sin(t * (hasShopper ? 0.85 : 0.55));
  const waving = waveCycle > (hasShopper ? 0.2 : 0.42);
  const breath = 1 + Math.sin(t * 2.1) * 0.016;
  g.scale.y = v.baseScale * breath;

  // Determine desired yaw: softly turn to greet nearby shopper, clamped so vendor never faces backward
  let desiredYaw = v.baseRy + Math.sin(t * 0.65) * 0.22;
  if (hasShopper) {
    let delta = shopperYaw - v.baseRy;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    const clamped = Math.max(-0.62, Math.min(0.62, delta));
    desiredYaw = v.baseRy + clamped + Math.sin(t * 1.4) * 0.06;
  }

  // Standing vendors gently shift side-to-side behind their counter & glance warmly toward shoppers
  if (!v.seated) {
    const shift = Math.sin(t * 0.48) * 0.22;
    const stepPhase = Math.abs(Math.cos(t * 0.48));
    g.position.x = v.baseX + shift;
    g.position.y = v.baseY + Math.abs(Math.sin(t * 4.2)) * 0.012 * stepPhase;
    g.rotation.y = lerpAngle(g.rotation.y, desiredYaw, 0.08);
    if (limbs.legL) limbs.legL.rotation.x = Math.sin(t * 4.2) * 0.16 * stepPhase;
    if (limbs.legR) limbs.legR.rotation.x = -Math.sin(t * 4.2) * 0.16 * stepPhase;
  } else {
    g.rotation.y = lerpAngle(g.rotation.y, desiredYaw, 0.08);
  }

  const armL = limbs.armL;
  const armR = limbs.armR;
  if (!armL || !armR) return;

  if (v.kind === 'cau-doi') {
    // Cụ Đồ: sweeping cursive brush strokes over the red paper + gentle nod
    g.rotation.x = 0.06 + Math.sin(t * 1.4) * 0.04;
    armR.rotation.x = -0.88 + Math.sin(t * 2.8) * 0.16;
    armR.rotation.z = -0.18 + Math.cos(t * 2.1) * 0.22;
    armL.rotation.x = -0.52 + Math.sin(t * 1.2) * 0.05;
    armL.rotation.z = 0.08;
  } else if (v.kind === 'banh-chung' || v.kind === 'banh-gai') {
    // Fanning the warm pot/cakes briskly with bamboo fan + occasional friendly wave
    g.rotation.x = Math.sin(t * 1.1) * 0.04;
    armR.rotation.x = waving ? -1.45 + Math.sin(t * 7.5) * 0.18 : -0.78 + Math.sin(t * 5.6) * 0.24;
    armR.rotation.z = waving ? 0.32 + Math.sin(t * 7.5) * 0.2 : -0.15 + Math.cos(t * 5.6) * 0.22;
    armL.rotation.x = -0.35 + Math.sin(t * 1.9) * 0.18;
    armL.rotation.z = 0.06;
  } else if (v.kind === 'dao' || v.kind === 'hoa-mai' || v.kind === 'hoa-cuc' || v.kind === 'quat-canh' || v.kind === 'rau-cu') {
    // Tending blossoms / arranging fresh greens carefully with both hands, alternating with cheerful greeting
    g.rotation.x = waving ? 0 : 0.05 + Math.sin(t * 1.6) * 0.05;
    armR.rotation.x = waving ? -1.55 + Math.sin(t * 7.0) * 0.18 : -0.76 + Math.sin(t * 2.6) * 0.2;
    armR.rotation.z = waving ? 0.35 + Math.sin(t * 7.0) * 0.22 : Math.sin(t * 2.1) * 0.12;
    armL.rotation.x = -0.68 + Math.cos(t * 2.4) * 0.2;
    armL.rotation.z = -0.08 + Math.sin(t * 1.8) * 0.08;
  } else if (v.kind === 'gio-cha' || v.kind === 'ga-thit' || v.kind === 'dua-hau') {
    // Lively market beckoning & arranging counter goods
    g.rotation.x = Math.sin(t * 1.5) * 0.04;
    armR.rotation.x = waving ? -1.58 + Math.sin(t * 7.8) * 0.2 : -0.72 + Math.sin(t * 3.1) * 0.26;
    armR.rotation.z = waving ? 0.38 + Math.sin(t * 7.8) * 0.24 : -0.1;
    armL.rotation.x = -0.62 + Math.cos(t * 2.7) * 0.24;
    armL.rotation.z = 0.08;
  } else if (v.kind === 'li-xi' || v.kind === 'do-ma' || v.kind === 'banh-keo' || v.kind === 'huong-tram') {
    // Presenting red envelopes / sweets up cheerfully to shoppers
    g.rotation.x = Math.sin(t * 1.3) * 0.03;
    const lift = Math.max(0, Math.sin(t * 1.1));
    armR.rotation.x = -0.75 - lift * 0.72 + Math.sin(t * 4.5) * 0.1;
    armR.rotation.z = 0.12 + Math.sin(t * 4.5) * 0.14;
    armL.rotation.x = -0.52 + Math.sin(t * 2.2) * 0.18;
    armL.rotation.z = -0.05;
  } else {
    // Dusting / tidying wares & giving warm beckoning waves (bát đĩa, trà sen, đèn lồng, nón lá, tò he, rượu bầu)
    g.rotation.x = Math.sin(t * 1.4) * 0.04;
    armR.rotation.x = waving ? -1.52 + Math.sin(t * 6.8) * 0.16 : -0.82 + Math.sin(t * 3.4) * 0.22;
    armR.rotation.z = waving ? 0.32 + Math.sin(t * 6.8) * 0.2 : Math.cos(t * 3.4) * 0.26;
    armL.rotation.x = -0.42 + Math.sin(t * 2.1) * 0.16;
    armL.rotation.z = 0.04;
  }
}

function addCounterProps(s: StallSpec, g: THREE.Group, counterY: number, mats: TetMaterials): { hearthPos?: THREE.Vector3 } {
  const res: { hearthPos?: THREE.Vector3 } = {};
  const postTop = s.roof === 2 ? 2.34 : 2.1;

  if (s.kind === 'banh-chung') {
    // Tall overflowing pyramid of 9 leaf-wrapped bánh chưng tied with golden lạt
    const banhMat = new THREE.MeshStandardMaterial({ color: 0x2f6b2f, roughness: 0.72 });
    const latMat = new THREE.MeshStandardMaterial({ color: 0xdcc070, roughness: 0.65 });
    const banhGeo = new THREE.BoxGeometry(0.25, 0.125, 0.25);
    const tie1Geo = new THREE.BoxGeometry(0.26, 0.135, 0.02);
    const tie2Geo = new THREE.BoxGeometry(0.02, 0.135, 0.26);
    const stackPos: Array<[number, number, number]> = [
      [-0.78, 0.07, 0.22], [-0.5, 0.07, 0.22], [-0.22, 0.07, 0.22],
      [-0.78, 0.07, -0.06], [-0.5, 0.07, -0.06], [-0.22, 0.07, -0.06],
      [-0.64, 0.2, 0.18], [-0.36, 0.2, 0.18],
      [-0.5, 0.33, 0.14],
    ];
    stackPos.forEach(([x, y, z]) => {
      const box = new THREE.Mesh(banhGeo, banhMat);
      box.position.set(x, counterY + y, z);
      box.castShadow = true;
      const tie1 = new THREE.Mesh(tie1Geo, latMat);
      tie1.position.copy(box.position);
      const tie2 = new THREE.Mesh(tie2Geo, latMat);
      tie2.position.copy(box.position);
      g.add(box, tie1, tie2);
    });
    // Twin cylindrical bánh tét beside the pyramid
    const tetGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.36, 10);
    [0.14, 0.34].forEach((tx, ti) => {
      const bt = new THREE.Mesh(tetGeo, banhMat);
      bt.rotation.z = Math.PI / 2;
      bt.rotation.y = 0.25 * (ti === 0 ? 1 : -1);
      bt.position.set(tx, counterY + 0.085, -0.08);
      g.add(bt);
    });

    // Platter of crimson xôi gấc + green bánh cốm box + pickled onion jars (dưa hành)
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.04, 14), mats.celadon);
    plate.position.set(0.56, counterY + 0.02, 0.16);
    const xoi = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0xc83e22, roughness: 0.68 })
    );
    xoi.scale.set(1, 0.45, 1);
    xoi.position.set(0.56, counterY + 0.09, 0.16);
    const comBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.2), new THREE.MeshStandardMaterial({ color: 0x6ea842, roughness: 0.6 }));
    comBox.position.set(0.16, counterY + 0.04, 0.24);
    const jarGeo = new THREE.CylinderGeometry(0.075, 0.07, 0.18, 8);
    [0.86, 0.96].forEach((jx, ji) => {
      const jar = new THREE.Mesh(jarGeo, ji === 0 ? mats.ceramicBlueWhite : mats.clay);
      jar.position.set(jx, counterY + 0.09, -0.06 + ji * 0.22);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 8), mats.lacquerRed);
      lid.position.set(jx, counterY + 0.19, -0.06 + ji * 0.22);
      g.add(jar, lid);
    });
    g.add(plate, xoi, comBox);

    // Overflowing floor basket of fresh lá dong + tied bamboo bundle beside front corner
    const dongBsk = createWovenBasket(0.28, 0.22, 0.26, mats);
    dongBsk.position.set(-0.98, 0, 0.62);
    const dongPile = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.26, 8), mats.bananaLeaf);
    dongPile.position.set(-0.98, 0.34, 0.62);
    g.add(dongBsk, dongPile);

    // Steaming cast-iron pot on glowing hearth beside the stall
    const hx = 1.05;
    const hz = 0.65;
    const bricks = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.22, 8), mats.clay);
    bricks.position.set(hx, 0.11, hz);
    const ember = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0xff621a, emissive: new THREE.Color(0xff4a08), emissiveIntensity: 1.8 })
    );
    ember.position.set(hx, 0.24, hz);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.42, 16), mats.iron);
    pot.position.set(hx, 0.46, hz);
    pot.castShadow = true;
    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.14, 16), mats.bamboo);
    lid.position.set(hx, 0.72, hz);
    g.add(bricks, ember, pot, lid);
    res.hearthPos = new THREE.Vector3(hx, 0.85, hz);
  } else if (s.kind === 'gio-cha') {
    // Generous banana-leaf counter + 5 logs of giò lụa / giò thủ + heaped nem rán + hanging lạp xưởng sausages
    const leafMat = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.02, 0.76), mats.bananaLeaf);
    leafMat.position.set(0, counterY + 0.015, 0.16);
    g.add(leafMat);
    const gioMat = new THREE.MeshStandardMaterial({ color: 0xe6d3b2, roughness: 0.64 });
    const gioThuMat = new THREE.MeshStandardMaterial({ color: 0xd19f88, roughness: 0.62 });
    const logGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.34, 12);
    const cutGeo = new THREE.CircleGeometry(0.095, 12);
    [-0.68, -0.34, 0.0, 0.34].forEach((gx, gi) => {
      const log = new THREE.Mesh(logGeo, mats.bananaLeaf);
      log.rotation.z = Math.PI / 2;
      log.position.set(gx, counterY + 0.11, gi % 2 === 0 ? 0.04 : 0.24);
      const cut = new THREE.Mesh(cutGeo, gi % 2 === 0 ? gioMat : gioThuMat);
      cut.rotation.y = Math.PI / 2;
      cut.position.set(gx + 0.172, log.position.y, log.position.z);
      g.add(log, cut);
    });
    // Stacked upper log
    const topLog = new THREE.Mesh(logGeo, mats.bananaLeaf);
    topLog.rotation.z = Math.PI / 2;
    topLog.position.set(-0.5, counterY + 0.27, 0.12);
    g.add(topLog);
    // Overflowing basket of 10 golden nem rán + dipping sauce bowl
    const bsk = createWovenBasket(0.26, 0.2, 0.12, mats);
    bsk.position.set(0.66, counterY, 0.22);
    g.add(bsk);
    const nemMat = new THREE.MeshStandardMaterial({ color: 0xd08930, roughness: 0.52 });
    const rollGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.18, 7);
    for (let i = 0; i < 10; i++) {
      const roll = new THREE.Mesh(rollGeo, nemMat);
      roll.rotation.z = Math.PI / 2;
      roll.rotation.y = i * 0.42;
      roll.position.set(0.66 + ((i % 3) - 1) * 0.07, counterY + 0.11 + Math.floor(i / 3) * 0.035, 0.22 + ((i % 2) - 0.5) * 0.06);
      g.add(roll);
    }
    const sauceBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.065, 0.06, 10), mats.ceramicBlueWhite);
    sauceBowl.position.set(0.26, counterY + 0.03, 0.34);
    const board = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 14), mats.woodDark);
    board.position.set(-0.08, counterY + 0.025, 0.34);
    g.add(sauceBowl, board);
    // Hanging red lạp xưởng sausage strings under front-back eaves
    const sausageMat = new THREE.MeshStandardMaterial({ color: 0xa62c22, roughness: 0.38 });
    const sauGeo = new THREE.CapsuleGeometry(0.026, 0.14, 4, 6);
    [-0.7, -0.45, 0.45, 0.7].forEach((sx) => {
      for (let k = 0; k < 2; k++) {
        const sau = new THREE.Mesh(sauGeo, sausageMat);
        sau.position.set(sx, postTop - 0.38 - k * 0.22, -0.22);
        g.add(sau);
      }
    });
    // Floor basket of wrapped leaves & extra jars
    const fb = createWovenBasket(0.24, 0.19, 0.24, mats);
    fb.position.set(-0.88, 0, 0.56);
    g.add(fb);
  } else if (s.kind === 'cau-doi') {
    // Low calligraphy desk, woven sedge mat, hanging Phúc-Lộc-Thọ scrolls + side banners + scroll barrel
    const sedge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 1.55), mats.sedgeMat);
    sedge.position.set(0, 0.02, 0.15);
    g.add(sedge);

    const chars: Array<[string, string, number]> = [
      ['福', 'PHÚC', -0.78],
      ['祿', 'LỘC', 0],
      ['壽', 'THỌ', 0.78],
    ];
    chars.forEach(([ch, sub, cx]) => {
      const scroll = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.05), mats.makeScrollMaterial(ch, sub));
      scroll.position.set(cx, 1.56, -0.58);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 6), mats.woodDark);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(cx, 2.09, -0.58);
      g.add(scroll, rod);
    });
    // Extra flanking vertical red câu đối banners on front posts
    const bannerGeo = new THREE.BoxGeometry(0.2, 1.15, 0.02);
    [-1.22, 1.22].forEach((bx) => {
      const b = new THREE.Mesh(bannerGeo, mats.lacquerRed);
      b.position.set(bx, 1.38, 0.88);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.03), mats.gold);
      trim.position.set(bx, 1.94, 0.88);
      g.add(b, trim);
    });

    // Unrolled red paper sheet + 2 stacked sheets + inkstone + brush stand + ceramic scroll barrel
    const redPaperMat = new THREE.MeshStandardMaterial({ color: 0xc8231d, roughness: 0.72 });
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.46), redPaperMat);
    paper.rotation.x = -Math.PI / 2;
    paper.position.set(-0.08, counterY + 0.012, 0.18);
    const paperStack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.28), redPaperMat);
    paperStack.position.set(-0.78, counterY + 0.022, 0.2);
    const ink = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.12), mats.iron);
    ink.position.set(0.55, counterY + 0.025, 0.18);
    const brushStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.18, 8), mats.ceramicBlueWhite);
    brushStand.position.set(-0.56, counterY + 0.09, 0.08);
    // 4 brushes fanning out of stand
    for (let b = 0; b < 4; b++) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 5), mats.bamboo);
      br.position.set(-0.56 + (b - 1.5) * 0.018, counterY + 0.22, 0.08);
      br.rotation.z = (b - 1.5) * 0.14;
      g.add(br);
    }
    const scrollPot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.42, 12), mats.ceramicBlueWhite);
    scrollPot.position.set(1.06, 0.21, 0.56);
    for (let r = 0; r < 5; r++) {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 7), mats.lacquerRed);
      roll.position.set(1.06 + ((r % 3) - 1) * 0.055, 0.46, 0.56 + (Math.floor(r / 3) - 0.5) * 0.055);
      roll.rotation.z = (r - 2) * 0.1;
      g.add(roll);
    }
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 8), mats.gold);
    lamp.position.set(0.84, counterY + 0.06, 0.16);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), mats.bulbGlass);
    flame.position.set(0.84, counterY + 0.15, 0.16);
    g.add(paper, paperStack, ink, brushStand, scrollPot, lamp, flame);
  } else if (s.kind === 'banh-keo') {
    // 3 red lacquer octagonal hộp mứt Tết + colorful candied fruits + stacked biscuit tins + tangerine basket
    const trayColors = [0xf2c65a, 0xd8553a, 0x8cc265, 0xf4a8c0, 0xefe0c2, 0xe88d2c];
    const candyMats = trayColors.map((col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.46 }));
    const candyGeo = new THREE.SphereGeometry(0.064, 8, 6);
    [-0.64, -0.02, 0.6].forEach((tx, ti) => {
      const box = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.075, 8), ti === 1 ? mats.gold : mats.lacquerRed);
      box.position.set(tx, counterY + 0.038, 0.22 - (ti % 2) * 0.08);
      const lid = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.014, 5, 8), mats.gold);
      lid.rotation.x = Math.PI / 2;
      lid.position.set(tx, counterY + 0.076, box.position.z);
      g.add(box, lid);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const candy = new THREE.Mesh(candyGeo, candyMats[(i + ti * 2) % candyMats.length]);
        candy.scale.set(1.1, 0.6, 1.1);
        candy.position.set(tx + Math.cos(a) * 0.11, counterY + 0.085, box.position.z + Math.sin(a) * 0.11);
        g.add(candy);
      }
    });
    // Stacked red & gold biscuit gift tins on back counter shelf
    const tinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.11, 12);
    [-0.78, -0.46, 0.52, 0.82].forEach((tx, ti) => {
      const layers = ti % 2 === 0 ? 3 : 2;
      for (let k = 0; k < layers; k++) {
        const tin = new THREE.Mesh(tinGeo, (ti + k) % 2 === 0 ? mats.lacquerRed : mats.gold);
        tin.position.set(tx, counterY + 0.055 + k * 0.112, -0.14);
        g.add(tin);
      }
    });
    // Overflowing floor basket of bright tangerines (quýt Tết)
    const tangBsk = createWovenBasket(0.26, 0.2, 0.22, mats);
    tangBsk.position.set(0.95, 0, 0.54);
    g.add(tangBsk);
    const tangMat = new THREE.MeshStandardMaterial({ color: 0xf27d1c, roughness: 0.42 });
    const tangGeo = new THREE.SphereGeometry(0.062, 7, 6);
    for (let k = 0; k < 10; k++) {
      const ang = (k / 7) * Math.PI * 2;
      const rr = k < 7 ? 0.12 : 0.05;
      const f = new THREE.Mesh(tangGeo, tangMat);
      f.position.set(0.95 + Math.cos(ang) * rr, 0.25 + (k < 7 ? 0 : 0.075), 0.54 + Math.sin(ang) * rr);
      g.add(f);
    }
  } else if (s.kind === 'ga-thit') {
    // Twin ceremonial platters (golden boiled rooster + roasted duck) + 3 bowls + hanging sausages + egg basket
    const chickenMat = new THREE.MeshStandardMaterial({ color: 0xe6ac3c, roughness: 0.36 });
    const duckMat = new THREE.MeshStandardMaterial({ color: 0xa64b22, roughness: 0.3 });
    [-0.52, -0.02].forEach((px, pi) => {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.21, 0.045, 14), pi === 0 ? mats.celadon : mats.ceramicBlueWhite);
      plate.position.set(px, counterY + 0.022, 0.14);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), pi === 0 ? chickenMat : duckMat);
      body.scale.set(1.22, 0.85, 0.9);
      body.position.set(px, counterY + 0.15, 0.14);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.14, 7), pi === 0 ? chickenMat : duckMat);
      neck.position.set(px + 0.14, counterY + 0.25, 0.14);
      neck.rotation.z = -0.32;
      const comb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), mats.lacquerRed);
      comb.position.set(px + 0.18, counterY + 0.32, 0.14);
      g.add(plate, body, neck, comb);
    });
    // 3 ceramic bowls of thịt đông, thịt kho trứng & braised pork
    [0.42, 0.72, 0.92].forEach((bx, bi) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.09, 0.085, 10), mats.ceramicBlueWhite);
      bowl.position.set(bx, counterY + 0.042, bi === 2 ? -0.05 : 0.22);
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.02, 10),
        new THREE.MeshStandardMaterial({ color: [0xc2986e, 0x7d3a1a, 0xa8582c][bi], roughness: 0.28 })
      );
      fill.position.set(bx, counterY + 0.08, bowl.position.z);
      g.add(bowl, fill);
    });
    // Hanging lạp xưởng sausage festoon on back beam
    const sMat = new THREE.MeshStandardMaterial({ color: 0xa62c22, roughness: 0.38 });
    [-0.65, -0.38, 0.38, 0.65].forEach((sx) => {
      const s1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.16, 4, 6), sMat);
      s1.position.set(sx, postTop - 0.38, -0.2);
      g.add(s1);
    });
    // Floor egg basket beside counter
    const eggBsk = createWovenBasket(0.22, 0.17, 0.18, mats);
    eggBsk.position.set(0.95, 0, 0.56);
    const eggMat = new THREE.MeshStandardMaterial({ color: 0xf0dfca, roughness: 0.65 });
    for (let e = 0; e < 7; e++) {
      const eg = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 5), eggMat);
      eg.scale.set(0.9, 1.2, 0.9);
      eg.position.set(0.95 + Math.cos(e * 1.1) * 0.085, 0.2, 0.56 + Math.sin(e * 1.1) * 0.085);
      g.add(eg);
    }
    g.add(eggBsk);
  } else if (s.kind === 'rau-cu') {
    // Lush overflowing rural produce: big lá dong stack + 4 heaped mẹt tre trays + carrots, cabbages, chilis + floor baskets
    const dongStack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.48), mats.bananaLeaf);
    dongStack.position.set(-0.74, counterY + 0.06, 0.18);
    dongStack.rotation.y = 0.08;
    const dongTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.44), mats.bananaLeaf);
    dongTop.position.set(-0.72, counterY + 0.15, 0.16);
    dongTop.rotation.y = -0.06;
    g.add(dongStack, dongTop);

    const trays: Array<[number, number, number, number]> = [
      [-0.22, 0x922f3c, 0.042, 0.24], // hành tím
      [0.24, 0xd8c9a8, 0.045, 0.22], // tỏi / củ kiệu
      [0.68, 0xc92c24, 0.036, 0.2], // ớt đỏ
      [0.02, 0x4b8a3a, 0.068, -0.08], // cải xanh / bắp cải
    ];
    const vegGeo = new THREE.SphereGeometry(1, 7, 5);
    trays.forEach(([vx, col, size, vz], i) => {
      const met = createMetTre(0.24, mats);
      met.position.set(vx, counterY, vz);
      g.add(met);
      const vMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.68 });
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + i * 0.4;
        const rr = k < 3 ? 0.05 : 0.125;
        const veg = new THREE.Mesh(vegGeo, vMat);
        veg.scale.setScalar(size * (0.85 + (k % 2) * 0.2));
        veg.position.set(vx + Math.cos(a) * rr, counterY + 0.045 + (k < 3 ? 0.042 : 0.014), vz + Math.sin(a) * rr);
        g.add(veg);
      }
    });
    // Floor wicker baskets heaped with green cabbages & orange carrots right in front of stall!
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x5ca342, roughness: 0.72 });
    const carMat = new THREE.MeshStandardMaterial({ color: 0xe66d20, roughness: 0.6 });
    [[-0.68, cabMat], [0.68, carMat]].forEach(([bx, m], bi) => {
      const fb = createWovenBasket(0.26, 0.2, 0.22, mats);
      fb.position.set(bx as number, 0, 0.62);
      g.add(fb);
      for (let k = 0; k < 6; k++) {
        const item = new THREE.Mesh(vegGeo, m as THREE.MeshStandardMaterial);
        item.scale.setScalar(bi === 0 ? 0.088 : 0.055);
        item.position.set((bx as number) + Math.cos(k * 1.1) * 0.1, 0.24 + (k % 2) * 0.05, 0.62 + Math.sin(k * 1.1) * 0.1);
        g.add(item);
      }
    });
    const stool = createMarketStool(0x285a8f, mats);
    stool.position.set(-0.48, 0, -0.5);
    g.add(stool);
  } else if (s.kind === 'do-ma') {
    // Towering pyramid of gold/silver votive ingots, 3 crimson incense bundles, glowing candles & hanging paper strings
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.35, metalness: 0.65 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.28), mats.gold);
    b1.position.set(-0.58, counterY + 0.11, 0.16);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.22), silverMat);
    b2.position.set(-0.58, counterY + 0.3, 0.16);
    const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.16), mats.gold);
    b3.position.set(-0.58, counterY + 0.44, 0.16);
    const incensePot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.18, 10), mats.gold);
    incensePot.position.set(0.2, counterY + 0.09, 0.18);
    // Fanning crimson incense bundles
    for (let k = -2; k <= 2; k++) {
      const inc = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 5), mats.lacquerRed);
      inc.position.set(0.2 + k * 0.03, counterY + 0.34, 0.18);
      inc.rotation.z = -k * 0.14;
      g.add(inc);
    }
    const candleMat = new THREE.MeshStandardMaterial({
      color: 0xffc66e,
      emissive: new THREE.Color(0xff9a2e),
      emissiveIntensity: 1.4,
    });
    [-0.14, 0.56].forEach((cx) => {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.28, 8), mats.lacquerRed);
      stick.position.set(cx, counterY + 0.14, 0.22);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.085, 6), candleMat);
      flame.position.set(cx, counterY + 0.32, 0.22);
      g.add(stick, flame);
    });
    // Yellow prayer paper stacks + hanging gold votive coils under roof
    const prayerStack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.22), mats.gold);
    prayerStack.position.set(0.84, counterY + 0.09, 0.14);
    [-0.55, 0.0, 0.55].forEach((hx) => {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 5, 12), mats.gold);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(hx, postTop - 0.32, 0.16);
      g.add(coil);
    });
    g.add(b1, b2, b3, incensePot, prayerStack);
  } else if (s.kind === 'bat-dia') {
    // Rich Bát Tràng pottery showcase: 4 bowl stacks, 3 vases, teapot + 6 cups tray, floor terracotta crocks
    [-0.72, -0.38, -0.04, 0.3].forEach((bx, bi) => {
      const h = 0.14 + (bi % 3) * 0.07;
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.085, h, 12), bi % 2 === 0 ? mats.ceramicBlueWhite : mats.celadon);
      stack.position.set(bx, counterY + h / 2, bi % 2 === 0 ? 0.24 : 0.02);
      g.add(stack);
    });
    const vaseGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.065, 0),
        new THREE.Vector2(0.135, 0.15),
        new THREE.Vector2(0.11, 0.28),
        new THREE.Vector2(0.048, 0.4),
        new THREE.Vector2(0.078, 0.46),
      ],
      14
    );
    [[0.68, 0.08, 1.0, mats.ceramicBlueWhite], [-0.82, -0.08, 0.78, mats.celadon], [0.44, -0.1, 0.68, mats.ceramicBlueWhite]].forEach(([vx, vz, sc, mat]) => {
      const v = new THREE.Mesh(vaseGeo, mat as THREE.Material);
      v.scale.setScalar(sc as number);
      v.position.set(vx as number, counterY, vz as number);
      g.add(v);
    });
    // Ceramic teapot + tiny cups
    const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mats.ceramicBlueWhite);
    teapot.position.set(0.12, counterY + 0.08, 0.28);
    g.add(teapot);
    for (let c = 0; c < 4; c++) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.05, 8), mats.celadon);
      cup.position.set(-0.08 + c * 0.09, counterY + 0.025, 0.36);
      g.add(cup);
    }
    // Floor cluster of rustic terracotta crocks (chum sành)
    [[-0.86, 0.56, 1.0], [0.88, 0.58, 0.85]].forEach(([cx, cz, sc]) => {
      const crock = new THREE.Mesh(new THREE.SphereGeometry(0.18 * sc, 10, 8), mats.clay);
      crock.scale.set(0.95, 1.25, 0.95);
      crock.position.set(cx, 0.2 * sc, cz);
      g.add(crock);
    });
  }

  return res;
}

/**
 * Builds all 8 roofed market stalls, 6 named vendors, and 8 strolling crowd figures.
 * (Stall index 8 is Cây Đào, built in architecture.ts.)
 */
export function buildMarketStallsAndPeople(mats: TetMaterials): {
  stallsGroup: THREE.Group;
  vendors: VendorAnim[];
  crowdGroup: THREE.Group;
  crowd: CrowdAnim[];
  shoppers: ShopperAnim[];
  stallFrontSpots: ShopperTarget[];
  obstacles: StallObstacle[];
  hearthPositions: THREE.Vector3[];
  hitBoxes: THREE.Object3D[];
} {
  const stallsGroup = new THREE.Group();
  const vendors: VendorAnim[] = [];
  const hearthPositions: THREE.Vector3[] = [];
  const hitBoxes: THREE.Object3D[] = [];

  const vendorStyles: Record<
    number,
    {
      robe: number;
      pants: number;
      hat: 'non-la' | 'khan-dong' | 'bun' | 'twin-buns';
      seated?: boolean;
      beard?: boolean;
      scarf?: number;
      scale?: number;
      flowerClip?: boolean;
      face?: ChibiFaceVariant;
      hairStyle?: ChibiHairStyle;
      outfitStyle?: ChibiOutfitStyle;
    }
  > = {
    0: { robe: 0x5c3e2c, pants: 0x201e1e, hat: 'non-la', seated: true, scarf: 0x8f2e28, face: 'grandma', hairStyle: 'scallop', outfitStyle: 'khan-choang' }, // Bà Tư
    1: { robe: 0x6b201c, pants: 0x201c1a, hat: 'khan-dong', seated: true, beard: true, scarf: 0xb8964e, face: 'glasses', hairStyle: 'side-part', outfitStyle: 'ao-dai' }, // Cụ Đồ
    2: { robe: 0x8a3d52, pants: 0x242022, hat: 'bun', scarf: 0xba9652, flowerClip: true, face: 'wink', hairStyle: 'side-part', outfitStyle: 'floral-tet' }, // Cô Hạnh
    3: { robe: 0x283e54, pants: 0x1e1e22, hat: 'khan-dong', face: 'determined', hairStyle: 'short-spiky', outfitStyle: 'ao-ba-ba' }, // Chú Bảy
    4: { robe: 0x354e39, pants: 0x201e20, hat: 'bun', face: 'cheerful', hairStyle: 'twin-part', outfitStyle: 'ao-gile' }, // Anh Tám
    5: { robe: 0x8c5c32, pants: 0x221f20, hat: 'non-la', scale: 0.9, face: 'shy', hairStyle: 'straight-bob', outfitStyle: 'floral-tet' }, // Bé Na
  };

  STALLS.forEach((s) => {
    if (s.kind === 'dao') return;

    const g = new THREE.Group();
    g.name = `stall-${s.kind}`;
    g.position.set(s.x, 0, s.z);
    g.rotation.y = s.ry;

    // Soft radial contact shadow beneath stall
    const ao = new THREE.Mesh(
      new THREE.PlaneGeometry(s.w + 1.15, s.d + 1.15),
      new THREE.MeshBasicMaterial({ map: mats.aoDiscTex, transparent: true, opacity: 0.65, depthWrite: false })
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.012;
    g.add(ao);

    // 4 bamboo corner posts + perimeter timber framing
    const postH = s.roof === 2 ? 2.42 : 2.18;
    const postPositions: Array<[number, number]> = [
      [-s.w / 2 + 0.08, -s.d / 2 + 0.08],
      [s.w / 2 - 0.08, -s.d / 2 + 0.08],
      [-s.w / 2 + 0.08, s.d / 2 - 0.08],
      [s.w / 2 - 0.08, s.d / 2 - 0.08],
    ];
    postPositions.forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, postH, 8), s.roof === 2 ? mats.woodDark : mats.bambooDark);
      post.position.set(px, postH / 2, pz);
      post.castShadow = true;
      g.add(post);
    });

    // Top tie beams
    const beamF = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.09, 0.09), mats.woodDark);
    beamF.position.set(0, postH - 0.05, s.d / 2 - 0.08);
    const beamB = beamF.clone();
    beamB.position.z = -s.d / 2 + 0.08;
    g.add(beamF, beamB);

    // Authentic traditional Vietnamese market roofs: alternating mossy/slate tile roofs & shaggy palm thatch!
    const roofRise = s.roof === 2 ? 0.92 : s.roof === 1 ? 0.78 : 0.74;
    const isTile = s.roof === 2 || s.roof === 1;
    const roofMat =
      s.roof === 2
        ? mats.tileRoofMoss
        : s.roof === 1
        ? s.index % 4 === 1
          ? mats.tileRoof
          : mats.tileRoofSlate
        : mats.thatch;
    const roof = new THREE.Mesh(
      createCurvedRoofGeometry(s.w + 0.68, s.d + 0.72, roofRise, s.roof === 2 ? 0.24 : isTile ? 0.16 : 0.08, 12, 8),
      roofMat
    );
    roof.position.y = postH - 0.08;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    const ridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, s.w + 0.62, 8),
      isTile ? mats.tileRidge : mats.bambooDark
    );
    ridge.rotation.z = Math.PI / 2;
    ridge.position.y = postH + roofRise - 0.06;
    g.add(ridge);

    // Counter table (lower desk for Cụ Đồ, rustic timber/bamboo counter for food/crafts)
    const counterH = s.kind === 'cau-doi' ? 0.44 : 0.76;
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(s.w - 0.2, 0.07, 0.82), s.kind === 'cau-doi' ? mats.woodDark : mats.woodWarm);
    tableTop.position.set(0, counterH, 0.18);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    g.add(tableTop);

    // Woven front skirt panel under counter
    if (s.kind !== 'cau-doi') {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(s.w - 0.26, counterH - 0.06, 0.74), mats.weave);
      skirt.position.set(0, (counterH - 0.06) / 2, 0.18);
      g.add(skirt);
    } else {
      [-0.78, 0.78].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, counterH, 0.62), mats.woodDark);
        leg.position.set(lx, counterH / 2, 0.18);
        g.add(leg);
      });
    }

    // Stall signboard centered under front eave
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.3),
      mats.makeSignMaterial(s.label, s.roof === 2 ? '#541812' : '#4a2b1c', '#f2d07a', 360, 108)
    );
    sign.position.set(0, postH - 0.24, s.d / 2 + 0.06);
    g.add(sign);

    // Authentic rural market lighting: warm bare tungsten light bulb centered under eave + occasional red lantern on calligraphy stall
    const mainBulb = createBareBulb(mats, 1.15);
    mainBulb.position.set(s.roof === 2 ? 0.78 : 0.45, postH - 0.34, s.d / 2 + 0.06);
    g.add(mainBulb);
    const secondBulb = createBareBulb(mats, 1.0);
    secondBulb.position.set(-0.52, postH - 0.38, s.d / 2 + 0.06);
    g.add(secondBulb);
    if (s.roof === 2) {
      const leftL = createLantern(mats, 'red', 0.68);
      leftL.position.set(-(s.w / 2 + 0.12), postH - 0.44, s.d / 2 + 0.12);
      g.add(leftL);
    }

    // Side carrying pole + twin bamboo baskets for rustic market stalls
    if (s.index === 0 || s.index === 1 || s.index === 5) {
      const poleX = -(s.w / 2 - 0.28);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, s.d - 0.34, 7), mats.bambooDark);
      pole.rotation.x = Math.PI / 2;
      pole.position.set(poleX, 1.38, 0);
      g.add(pole);
      [-(s.d / 2 - 0.42), s.d / 2 - 0.42].forEach((pz) => {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 4), mats.bambooDark);
        rope.position.set(poleX, 1.1, pz);
        const bk = createWovenBasket(0.26, 0.2, 0.28, mats);
        bk.position.set(poleX, 0.64, pz);
        g.add(rope, bk);
      });
    }

    // Bespoke stall goods
    const extra = addCounterProps(s, g, counterH + 0.035, mats);
    if (extra.hearthPos) {
      const worldHearth = extra.hearthPos.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), s.ry).add(new THREE.Vector3(s.x, 0, s.z));
      hearthPositions.push(worldHearth);
    }

    // Place named chibi vendor behind the counter facing customers (+z local)
    const vStyle = vendorStyles[s.who] ?? vendorStyles[0];
    const vendorScale = vStyle.scale ?? 1.05;
    const vendor = createPersonFigure(
      {
        robeColor: vStyle.robe,
        pantsColor: vStyle.pants,
        hat: vStyle.hat,
        seated: vStyle.seated,
        beard: vStyle.beard,
        scarfColor: vStyle.scarf,
        flowerClip: vStyle.flowerClip,
        glasses: s.kind === 'cau-doi',
        apron: s.kind === 'banh-chung' || s.kind === 'gio-cha' || s.kind === 'banh-keo' || s.kind === 'ga-thit' || s.kind === 'rau-cu',
        face: vStyle.face,
        hairStyle: vStyle.hairStyle,
        outfitStyle: vStyle.outfitStyle,
        styleSeed: s.index + 1,
        scale: vendorScale,
      },
      mats
    );
    vendor.position.set(s.kind === 'cau-doi' ? 0 : 0.25, s.kind === 'cau-doi' ? 0.08 : 0.26, -0.45);
    attachVendorProp(vendor, s.kind, mats);
    g.add(vendor);
    vendors.push({
      group: vendor,
      phase: s.index * 1.1,
      baseX: vendor.position.x,
      baseY: vendor.position.y,
      baseZ: vendor.position.z,
      baseRy: vendor.rotation.y,
      baseScale: vendorScale,
      seated: Boolean(vStyle.seated),
      kind: s.kind,
      label: s.label,
    });

    // Invisible click proxy for selecting stall
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(s.w, postH + 0.4, s.d),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.set(0, (postH + 0.4) / 2, 0);
    proxy.userData = { type: 'stall', stallIndex: s.index };
    g.add(proxy);
    hitBoxes.push(proxy);

    stallsGroup.add(g);
  });

  // 14 bustling extra decorative market stalls lining the side lanes, south avenue & Đình forecourt
  type ExtraKind =
    | 'den-long'
    | 'hoa-cuc'
    | 'dua-hau'
    | 'tra-sen'
    | 'to-he'
    | 'li-xi'
    | 'non-la'
    | 'banh-gai'
    | 'quat-canh'
    | 'ruou-bau'
    | 'hoa-mai'
    | 'huong-tram';

  const extraStalls: Array<{
    x: number;
    z: number;
    ry: number;
    w: number;
    d: number;
    roof: 0 | 1 | 2;
    label: string;
    kind: ExtraKind;
    robe: number;
    hat: 'non-la' | 'khan-dong' | 'bun' | 'twin-buns';
    scale?: number;
  }> = [
    // South avenue promenade from Cổng Tam Quan (left & right facing inward)
    { x: -3.9, z: 6.2, ry: 1.5, w: 2.2, d: 1.7, roof: 0, label: 'ĐÈN LỒNG', kind: 'den-long', robe: 0xc93b32, hat: 'bun' },
    { x: 3.9, z: 6.2, ry: -1.5, w: 2.2, d: 1.7, roof: 2, label: 'HOA CÚC', kind: 'hoa-cuc', robe: 0xd9942a, hat: 'non-la' },
    { x: -4.1, z: 9.2, ry: 1.55, w: 2.2, d: 1.7, roof: 1, label: 'DƯA HẤU', kind: 'dua-hau', robe: 0x387842, hat: 'non-la' },
    { x: 4.1, z: 9.2, ry: -1.55, w: 2.2, d: 1.7, roof: 0, label: 'TÒ HE', kind: 'to-he', robe: 0x9c4682, hat: 'twin-buns', scale: 0.88 },
    { x: -4.2, z: 12.2, ry: 1.55, w: 2.2, d: 1.7, roof: 2, label: 'CÂU ĐỐI', kind: 'li-xi', robe: 0xb82e28, hat: 'khan-dong' },
    { x: 4.2, z: 12.2, ry: -1.55, w: 2.2, d: 1.7, roof: 1, label: 'BÁNH KẸO', kind: 'banh-gai', robe: 0xd96e3c, hat: 'bun' },
    // West outer market wing (inner + far outer lanes)
    { x: -8.0, z: -2.4, ry: 1.25, w: 2.3, d: 1.75, roof: 2, label: 'TRÀ SEN', kind: 'tra-sen', robe: 0x366480, hat: 'khan-dong' },
    { x: -8.2, z: 0.8, ry: 1.48, w: 2.2, d: 1.7, roof: 1, label: 'LÌ XÌ', kind: 'li-xi', robe: 0xb82828, hat: 'bun' },
    { x: -8.1, z: 3.9, ry: 1.38, w: 2.2, d: 1.7, roof: 0, label: 'NÓN LÁ', kind: 'non-la', robe: 0x5c7c48, hat: 'non-la' },
    { x: -7.5, z: 7.1, ry: 1.15, w: 2.1, d: 1.65, roof: 1, label: 'BÁNH GAI', kind: 'banh-gai', robe: 0x7c4c34, hat: 'bun' },
    { x: -7.6, z: 10.3, ry: 1.32, w: 2.2, d: 1.7, roof: 0, label: 'HOA ĐÀO', kind: 'hoa-mai', robe: 0xe66b96, hat: 'bun' },
    { x: -11.4, z: -0.8, ry: 1.42, w: 2.2, d: 1.7, roof: 2, label: 'GỐM SỨ', kind: 'tra-sen', robe: 0x366094, hat: 'khan-dong' },
    { x: -11.5, z: 2.5, ry: 1.48, w: 2.2, d: 1.7, roof: 1, label: 'MỨT SEN', kind: 'hoa-cuc', robe: 0xc97e2e, hat: 'non-la' },
    { x: -11.2, z: 5.8, ry: 1.35, w: 2.2, d: 1.7, roof: 0, label: 'QUẤT XUÂN', kind: 'quat-canh', robe: 0x3e7840, hat: 'bun' },
    // East outer market wing (west bank of Ao Sen + south-east expanded lanes)
    { x: 7.4, z: -3.8, ry: -1.18, w: 2.2, d: 1.7, roof: 0, label: 'RƯỢU XUÂN', kind: 'ruou-bau', robe: 0x8f342c, hat: 'khan-dong' },
    { x: 7.6, z: -0.9, ry: -1.48, w: 2.1, d: 1.65, roof: 2, label: 'HOA MAI', kind: 'hoa-mai', robe: 0xe68c32, hat: 'bun' },
    { x: 7.7, z: 2.2, ry: -1.4, w: 2.2, d: 1.7, roof: 1, label: 'QUẤT CẢNH', kind: 'quat-canh', robe: 0x487a42, hat: 'non-la' },
    { x: 7.4, z: 5.5, ry: -1.22, w: 2.1, d: 1.65, roof: 0, label: 'HƯƠNG TRẦM', kind: 'huong-tram', robe: 0x6b457a, hat: 'bun' },
    { x: 7.6, z: 8.8, ry: -1.35, w: 2.2, d: 1.7, roof: 2, label: 'NEM CHUA', kind: 'banh-gai', robe: 0x8e3838, hat: 'non-la' },
    { x: 10.8, z: 4.2, ry: -1.45, w: 2.2, d: 1.7, roof: 1, label: 'DƯA HẤU', kind: 'dua-hau', robe: 0x2f6c3e, hat: 'non-la' },
    { x: 10.6, z: 7.5, ry: -1.38, w: 2.2, d: 1.7, roof: 0, label: 'ĐÈN LỤA', kind: 'den-long', robe: 0xc93b42, hat: 'twin-buns', scale: 0.9 },
    // Flanking Đình Làng forecourt steps
    { x: -6.3, z: -5.4, ry: 0.72, w: 2.2, d: 1.7, roof: 2, label: 'BÁNH TÉT', kind: 'banh-gai', robe: 0x3f6e45, hat: 'non-la' },
    { x: 6.3, z: -5.4, ry: -0.72, w: 2.2, d: 1.7, roof: 2, label: 'MỨT GỪNG', kind: 'li-xi', robe: 0xd4603c, hat: 'bun' },
    { x: -9.4, z: 12.1, ry: 2.05, w: 2.1, d: 1.65, roof: 0, label: 'TRÀ HOA', kind: 'tra-sen', robe: 0x4b748e, hat: 'bun' },
  ];

  const melonMat = new THREE.MeshStandardMaterial({ color: 0x1e5c2c, roughness: 0.42 });
  const melonCutMat = new THREE.MeshStandardMaterial({ color: 0xe63c48, roughness: 0.55 });
  const daisyMat = new THREE.MeshStandardMaterial({ color: 0xffc632, roughness: 0.6 });
  const maiMat = new THREE.MeshStandardMaterial({ color: 0xffdf3e, emissive: new THREE.Color(0x523c04), emissiveIntensity: 0.3, roughness: 0.5 });
  const jugMat = new THREE.MeshStandardMaterial({ color: 0x7c3e26, roughness: 0.38, metalness: 0.08 });
  const gaiMat = new THREE.MeshStandardMaterial({ color: 0x262624, roughness: 0.78 });
  const toHeColors = [0xff4a6a, 0xffd23f, 0x3fd2ff, 0x66e36a, 0xff943f];

  extraStalls.forEach((es, idx) => {
    const g = new THREE.Group();
    g.name = `extra-stall-${idx}-${es.kind}`;
    g.position.set(es.x, 0, es.z);
    g.rotation.y = es.ry;

    const postH = 2.08;
    const roofRise = 0.68;
    const postGeo = new THREE.CylinderGeometry(0.052, 0.062, postH, 7);
    const postMat = es.roof === 2 ? mats.woodDark : mats.bambooDark;
    [
      [-es.w / 2 + 0.14, -es.d / 2 + 0.14],
      [es.w / 2 - 0.14, -es.d / 2 + 0.14],
      [-es.w / 2 + 0.14, es.d / 2 - 0.14],
      [es.w / 2 - 0.14, es.d / 2 - 0.14],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(px, postH / 2, pz);
      g.add(p);
    });

    // Traditional Vietnamese market roofs: weathered mossy/slate/clay tiles & shaggy palm thatch (no plastic tarps!)
    const extraRoofMat =
      es.roof === 2
        ? mats.tileRoofMoss
        : es.roof === 1
        ? idx % 2 === 0
          ? mats.tileRoof
          : mats.tileRoofSlate
        : mats.thatch;
    const extraIsTile = es.roof !== 0;
    const roof = new THREE.Mesh(
      createCurvedRoofGeometry(es.w + 0.62, es.d + 0.62, roofRise, extraIsTile ? 0.16 : 0.08, 9, 6),
      extraRoofMat
    );
    roof.position.y = postH - 0.06;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    const ridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, es.w + 0.56, 7),
      extraIsTile ? mats.tileRidge : mats.bambooDark
    );
    ridge.rotation.z = Math.PI / 2;
    ridge.position.y = postH + roofRise - 0.04;
    g.add(ridge);

    const counterH = 0.74;
    const top = new THREE.Mesh(new THREE.BoxGeometry(es.w - 0.2, 0.07, 0.8), mats.woodWarm);
    top.position.set(0, counterH, 0.16);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(es.w - 0.26, counterH - 0.06, 0.72), mats.weave);
    skirt.position.set(0, (counterH - 0.06) / 2, 0.16);
    g.add(top, skirt);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.06, 0.28),
      mats.makeSignMaterial(es.label, es.roof === 2 ? '#541812' : '#4a2414', '#f0cf7a', 320, 96)
    );
    sign.position.set(0, postH - 0.24, es.d / 2 + 0.05);
    g.add(sign);

    const lColors: Array<'red' | 'amber' | 'gold' | 'pink'> = ['red', 'gold', 'pink', 'amber'];
    const eaveBulb = createBareBulb(mats, 1.08);
    eaveBulb.position.set(0.35, postH - 0.34, es.d / 2 + 0.08);
    g.add(eaveBulb);
    if (es.kind === 'den-long' || es.kind === 'li-xi') {
      const lL = createLantern(mats, 'red', 0.58);
      lL.position.set(-(es.w / 2 + 0.08), postH - 0.42, es.d / 2 + 0.1);
      g.add(lL);
    }

    // Bustling, richly overflowing festive goods on EVERY extra stall (shared geometries & materials!)
    const gy = counterH + 0.035;
    if (es.kind === 'den-long') {
      [-0.68, -0.24, 0.22, 0.68].forEach((lx, li) => {
        const dl = createLantern(mats, lColors[li % 4], 0.72);
        dl.position.set(lx, postH - 0.54 - (li % 2) * 0.14, 0.32);
        g.add(dl);
      });
      [-0.48, 0.0, 0.48].forEach((lx, li) => {
        const dl2 = createLantern(mats, lColors[(li + 2) % 4], 0.58);
        dl2.position.set(lx, postH - 0.48, -0.18);
        g.add(dl2);
      });
      // Mini table lanterns & tassel spools on counter
      [-0.5, 0, 0.5].forEach((tx, ti) => {
        const mini = createLantern(mats, lColors[(ti + 1) % 4], 0.34);
        mini.position.set(tx, gy + 0.18, 0.2);
        g.add(mini);
      });
    } else if (es.kind === 'hoa-cuc' || es.kind === 'hoa-mai' || es.kind === 'quat-canh') {
      const fMat = es.kind === 'hoa-mai' ? maiMat : es.kind === 'quat-canh' ? new THREE.MeshStandardMaterial({ color: 0xff7b1f, roughness: 0.38 }) : daisyMat;
      const bushMat = new THREE.MeshStandardMaterial({ color: 0x2e642e, roughness: 0.8 });
      const potGeo = new THREE.CylinderGeometry(0.15, 0.1, 0.22, 8);
      const bushGeo = new THREE.SphereGeometry(0.2, 8, 7);
      const blGeo = new THREE.SphereGeometry(0.052, 6, 5);
      [-0.72, -0.36, 0, 0.36, 0.72].forEach((px, pi) => {
        const pz = pi % 2 === 0 ? 0.28 : 0.04;
        const pot = new THREE.Mesh(potGeo, pi % 2 === 0 ? mats.ceramicBlueWhite : mats.clay);
        pot.position.set(px, gy + 0.11, pz);
        const bush = new THREE.Mesh(bushGeo, bushMat);
        bush.position.set(px, gy + 0.3, pz);
        g.add(pot, bush);
        for (let b = 0; b < 6; b++) {
          const ang = (b / 6) * Math.PI * 2 + pi;
          const bl = new THREE.Mesh(blGeo, fMat);
          bl.position.set(px + Math.cos(ang) * 0.15, gy + 0.35 + (b % 2) * 0.06, pz + Math.sin(ang) * 0.14);
          g.add(bl);
        }
      });
      // Twin lush floor flower pots framing stall corners
      [-0.95, 0.95].forEach((fx) => {
        const fPot = new THREE.Mesh(potGeo, mats.ceramicBlueWhite);
        fPot.scale.setScalar(1.35);
        fPot.position.set(fx, 0.15, 0.65);
        const fBush = new THREE.Mesh(bushGeo, bushMat);
        fBush.scale.setScalar(1.35);
        fBush.position.set(fx, 0.42, 0.65);
        g.add(fPot, fBush);
        for (let b = 0; b < 6; b++) {
          const ang = (b / 6) * Math.PI * 2;
          const bl = new THREE.Mesh(blGeo, fMat);
          bl.position.set(fx + Math.cos(ang) * 0.22, 0.5 + (b % 2) * 0.08, 0.65 + Math.sin(ang) * 0.2);
          g.add(bl);
        }
      });
    } else if (es.kind === 'dua-hau') {
      const mGeo = new THREE.SphereGeometry(0.16, 10, 8);
      const stickerGeo = new THREE.BoxGeometry(0.08, 0.08, 0.01);
      [
        [-0.7, 0.16, 0.18], [-0.36, 0.16, 0.2], [-0.02, 0.16, 0.16], [0.32, 0.16, 0.2],
        [-0.52, 0.39, 0.18], [-0.18, 0.39, 0.18], [0.16, 0.39, 0.18],
        [-0.35, 0.61, 0.18], [0.0, 0.61, 0.18],
      ].forEach(([mx, my, mz], mi) => {
        const m = new THREE.Mesh(mGeo, melonMat);
        m.scale.set(1.12, 0.95, 1.0);
        m.position.set(mx, gy + my, mz);
        g.add(m);
        if (mi % 2 === 0) {
          const st = new THREE.Mesh(stickerGeo, mats.lacquerRed);
          st.rotation.z = Math.PI / 4;
          st.position.set(mx, gy + my + 0.03, mz + 0.16);
          g.add(st);
        }
      });
      // Twin juicy red cut melon wedges on display plate
      [0.64, 0.78].forEach((sx, si) => {
        const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.055, 10, 1, false, 0, Math.PI), melonCutMat);
        slice.position.set(sx, gy + 0.06, 0.26 - si * 0.12);
        slice.rotation.z = Math.PI / 2;
        g.add(slice);
      });
      // Floor crate overflowing with extra melons
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.44), mats.woodDark);
      crate.position.set(-0.62, 0.12, 0.68);
      g.add(crate);
      [-0.78, -0.46].forEach((mx) => {
        const m = new THREE.Mesh(mGeo, melonMat);
        m.position.set(mx, 0.32, 0.68);
        g.add(m);
      });
    } else if (es.kind === 'tra-sen') {
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.ceramicBlueWhite);
      pot.position.set(-0.56, gy + 0.14, 0.24);
      const pot2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mats.celadon);
      pot2.position.set(-0.22, gy + 0.12, 0.24);
      g.add(pot, pot2);
      // 4 tiny cups + 6 stacked colorful lacquer tea tins
      for (let c = 0; c < 4; c++) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.055, 7), mats.ceramicBlueWhite);
        cup.position.set(-0.68 + c * 0.1, gy + 0.03, 0.38);
        g.add(cup);
      }
      const tinGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.24, 9);
      [0.12, 0.34, 0.56, 0.78].forEach((tx, ti) => {
        const t = new THREE.Mesh(tinGeo, [mats.lacquerRed, mats.gold, mats.celadon, mats.ceramicBlueWhite][ti]);
        t.position.set(tx, gy + 0.12, ti % 2 === 0 ? 0.18 : 0.02);
        g.add(t);
        if (ti < 2) {
          const topT = new THREE.Mesh(tinGeo, mats.gold);
          topT.scale.setScalar(0.84);
          topT.position.set(tx, gy + 0.34, t.position.z);
          g.add(topT);
        }
      });
    } else if (es.kind === 'to-he') {
      // Fanning row of 11 vibrant clay figurines + 5 dough bowls + spinning pinwheels on posts
      const stickGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.56, 4);
      const toyGeo = new THREE.SphereGeometry(0.072, 8, 7);
      const toHeMats = toHeColors.map((col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 }));
      for (let ti = 0; ti < 11; ti++) {
        const tx = -0.75 + ti * 0.15;
        const th = 0.46 + (ti % 3) * 0.1;
        const stick = new THREE.Mesh(stickGeo, mats.bambooDark);
        stick.position.set(tx, gy + th / 2, 0.24 - (ti % 2) * 0.08);
        const topToy = new THREE.Mesh(toyGeo, toHeMats[ti % toHeMats.length]);
        topToy.position.set(tx, gy + th, stick.position.z);
        g.add(stick, topToy);
      }
      // 4 bright dough bowls along front edge
      for (let d = 0; d < 4; d++) {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.06, 8), toHeMats[d]);
        bowl.position.set(-0.55 + d * 0.36, gy + 0.03, 0.38);
        g.add(bowl);
      }
    } else if (es.kind === 'li-xi') {
      // 2 fanning tiers of red lì xì envelopes + hanging red ribbons + gold coin charms
      const envGeo = new THREE.BoxGeometry(0.16, 0.24, 0.025);
      for (let i = 0; i < 8; i++) {
        const env = new THREE.Mesh(envGeo, mats.lixiFront);
        env.position.set(-0.78 + i * 0.22, gy + 0.14, 0.28);
        env.rotation.x = -0.35;
        g.add(env);
      }
      for (let i = 0; i < 6; i++) {
        const env2 = new THREE.Mesh(envGeo, mats.lixiFront);
        env2.position.set(-0.58 + i * 0.23, gy + 0.28, 0.08);
        env2.rotation.x = -0.25;
        g.add(env2);
      }
      [-0.7, -0.24, 0.24, 0.7].forEach((cx) => {
        const charm = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 5, 10), mats.gold);
        charm.position.set(cx, postH - 0.34, es.d / 2 + 0.05);
        g.add(charm);
      });
    } else if (es.kind === 'non-la') {
      // 3 tall towers of woven nón lá + 4 hanging hats framing back beam
      const hatGeo = new THREE.ConeGeometry(0.26, 0.13, 14);
      [-0.62, 0.0, 0.62].forEach((nx, ni) => {
        const count = ni === 1 ? 4 : 3;
        for (let k = 0; k < count; k++) {
          const cone = new THREE.Mesh(hatGeo, mats.sedgeMat);
          cone.position.set(nx, gy + 0.07 + k * 0.085, 0.2);
          g.add(cone);
        }
      });
      [-0.65, -0.22, 0.22, 0.65].forEach((hx) => {
        const hang = new THREE.Mesh(hatGeo, mats.sedgeMat);
        hang.position.set(hx, postH - 0.42, -0.26);
        hang.rotation.x = Math.PI / 2 - 0.25;
        g.add(hang);
      });
    } else if (es.kind === 'ruou-bau') {
      // 6 terracotta gourd wine jugs + 4 clay cups + bamboo floor wine crate
      const jugGeo = new THREE.SphereGeometry(0.15, 10, 8);
      const ribGeo = new THREE.TorusGeometry(0.1, 0.018, 5, 10);
      [-0.68, -0.34, 0.0, 0.34, 0.68].forEach((rx, ri) => {
        const rz = ri % 2 === 0 ? 0.26 : 0.04;
        const jug = new THREE.Mesh(jugGeo, jugMat);
        jug.scale.set(0.95, 1.25, 0.95);
        jug.position.set(rx, gy + 0.19, rz);
        const rib = new THREE.Mesh(ribGeo, mats.lacquerRed);
        rib.rotation.x = Math.PI / 2;
        rib.position.set(rx, gy + 0.26, rz);
        g.add(jug, rib);
      });
      for (let c = 0; c < 4; c++) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 0.06, 7), mats.clay);
        cup.position.set(-0.48 + c * 0.16, gy + 0.03, 0.4);
        g.add(cup);
      }
      const crate = createWovenBasket(0.24, 0.2, 0.22, mats);
      crate.position.set(0.86, 0, 0.56);
      g.add(crate);
    } else {
      // banh-gai / huong-tram / banh-tet: stacked cakes, jars, incense coils & lacquer trays
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.05, 14), mats.woodDark);
      tray.position.set(-0.32, gy + 0.03, 0.22);
      g.add(tray);
      const pkgGeo = new THREE.BoxGeometry(0.15, 0.11, 0.15);
      for (let i = 0; i < 8; i++) {
        const pkg = new THREE.Mesh(pkgGeo, es.kind === 'huong-tram' ? mats.lacquerRed : gaiMat);
        pkg.position.set(-0.5 + (i % 3) * 0.18, gy + 0.1 + Math.floor(i / 3) * 0.11, 0.22 + ((i % 2) - 0.5) * 0.08);
        g.add(pkg);
      }
      [0.36, 0.68].forEach((jx, ji) => {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.32 - ji * 0.06, 10), ji === 0 ? mats.ceramicBlueWhite : mats.clay);
        jar.position.set(jx, gy + 0.16 - ji * 0.03, 0.18);
        g.add(jar);
      });
      if (es.kind === 'huong-tram') {
        [-0.5, 0, 0.5].forEach((hx) => {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 5, 12), mats.gold);
          coil.rotation.x = Math.PI / 2;
          coil.position.set(hx, postH - 0.35, 0.22);
          g.add(coil);
        });
      }
    }

    const vScale = es.scale ?? 0.98;
    const ev = createPersonFigure(
      {
        robeColor: es.robe,
        pantsColor: 0x282226,
        hat: es.hat,
        flowerClip: es.hat === 'bun' || es.hat === 'twin-buns',
        styleSeed: idx + 11,
        scale: vScale,
      },
      mats
    );
    ev.position.set(0.12, 0.22, -0.44);
    if (idx % 2 === 0) attachVendorProp(ev, es.kind, mats);
    g.add(ev);
    vendors.push({
      group: ev,
      phase: 2.0 + idx * 0.77,
      baseX: ev.position.x,
      baseY: ev.position.y,
      baseZ: ev.position.z,
      baseRy: ev.rotation.y,
      baseScale: vScale,
      seated: false,
      kind: es.kind,
      label: es.label,
    });

    stallsGroup.add(g);
  });

  // 20 lively chibi villagers strolling around the market courtyard & village lanes
  const crowdGroup = new THREE.Group();
  crowdGroup.name = 'crowd';
  const crowd: CrowdAnim[] = [];
  // Muted authentic Northern Vietnamese winter jacket & áo bà ba palette (zero neon cartoon outfits!)
  const palettes: Array<{
    robe: number;
    pants: number;
    hat: 'non-la' | 'khan-dong' | 'bun' | 'twin-buns';
    scarf?: number;
    scale?: number;
    flowerClip?: boolean;
  }> = [
    { robe: 0x6e2324, pants: 0x1e1d20, hat: 'bun', scarf: 0xa63a30 },
    { robe: 0x263547, pants: 0x1e2024, hat: 'khan-dong' },
    { robe: 0x52402d, pants: 0x22201e, hat: 'non-la' },
    { robe: 0x3b4938, pants: 0x202220, hat: 'non-la', scale: 0.94 },
    { robe: 0x5d2e3d, pants: 0x201e20, hat: 'bun' },
    { robe: 0x2c4246, pants: 0x1f2224, hat: 'non-la' },
    { robe: 0x744428, pants: 0x22201e, hat: 'khan-dong' },
    { robe: 0x483226, pants: 0x222020, hat: 'non-la', scale: 0.96 },
    { robe: 0x8a5e32, pants: 0x222020, hat: 'khan-dong', scale: 0.96 },
    { robe: 0x30364c, pants: 0x1d1e22, hat: 'bun', scale: 0.92 },
    { robe: 0x7c2a2e, pants: 0x201e20, hat: 'bun', scarf: 0xc29e52 },
    { robe: 0x364d3b, pants: 0x202220, hat: 'non-la', scale: 0.94 },
    { robe: 0x683c28, pants: 0x221f1e, hat: 'khan-dong', scale: 0.92 },
    { robe: 0x4c3c52, pants: 0x201f22, hat: 'bun' },
    { robe: 0x2c445a, pants: 0x1e2024, hat: 'khan-dong' },
    { robe: 0x8c4e56, pants: 0x201e20, hat: 'non-la', scale: 0.9 },
    { robe: 0x465236, pants: 0x20201e, hat: 'non-la' },
    { robe: 0x6b2626, pants: 0x1f1d1f, hat: 'khan-dong', scarf: 0xb68a44 },
    { robe: 0x785232, pants: 0x222020, hat: 'bun', scale: 0.92 },
    { robe: 0x344a50, pants: 0x1f2224, hat: 'non-la', scale: 0.92 },
  ];

  CROWD_PATHS.forEach((path, idx) => {
    const pal = palettes[idx % palettes.length];
    const p = createPersonFigure(
      {
        robeColor: pal.robe,
        pantsColor: pal.pants,
        hat: pal.hat,
        scarfColor: pal.scarf,
        flowerClip: pal.flowerClip,
        styleSeed: idx * 3 + 7,
        scale: pal.scale ?? 0.95,
      },
      mats
    );
    p.position.set(path.x, 0, path.z);
    crowdGroup.add(p);
    crowd.push({
      group: p,
      pathIndex: idx,
      walkPhase: idx * 1.15,
      curX: path.x,
      curZ: path.z,
      curYaw: 0,
    });
  });

  // Tight oriented bounding box obstacles (0.04m buffer) so narrow alleys between stalls stay passable
  const obstacles: StallObstacle[] = [];
  const addObstacle = (x: number, z: number, w: number, d: number, ry: number, pad = 0.04) => {
    const hw = w * 0.5 + pad;
    const hd = d * 0.5 + pad;
    obstacles.push({ x, z, hw, hd, ry, radius: Math.hypot(hw, hd) });
  };

  // Build exact stall-front browsing spots (so chibi shoppers gather right in front of counters!)
  const stallFrontSpots: ShopperTarget[] = [];
  const addFrontSpot = (
    sx: number,
    sz: number,
    ry: number,
    d: number,
    lateral: number,
    kind: string,
    label: string
  ) => {
    const fwdX = Math.sin(ry);
    const fwdZ = Math.cos(ry);
    const rightX = Math.cos(ry);
    const rightZ = -Math.sin(ry);
    const dist = d / 2 + 0.48;
    stallFrontSpots.push({
      x: sx + fwdX * dist + rightX * lateral,
      z: sz + fwdZ * dist + rightZ * lateral,
      lookX: sx,
      lookZ: sz,
      kind,
      label,
    });
  };
  STALLS.forEach((s) => {
    if (s.kind === 'dao') {
      addObstacle(s.x, s.z, 1.3, 1.3, 0, 0.08);
      stallFrontSpots.push({ x: s.x + 1.28, z: s.z + 0.88, lookX: s.x, lookZ: s.z, kind: s.kind, label: s.label });
      stallFrontSpots.push({ x: s.x + 0.98, z: s.z + 1.38, lookX: s.x, lookZ: s.z, kind: s.kind, label: s.label });
      return;
    }
    addObstacle(s.x, s.z, s.w, s.d, s.ry);
    addFrontSpot(s.x, s.z, s.ry, s.d, -0.48, s.kind, s.label);
    addFrontSpot(s.x, s.z, s.ry, s.d, 0.48, s.kind, s.label);
  });
  extraStalls.forEach((es) => {
    addObstacle(es.x, es.z, es.w, es.d, es.ry);
    addFrontSpot(es.x, es.z, es.ry, es.d, -0.38, es.kind, es.label);
    addFrontSpot(es.x, es.z, es.ry, es.d, 0.38, es.kind, es.label);
  });

  // 22 lively chibi shoppers actively gathered in random browsing clusters right at stall counters
  const shoppers: ShopperAnim[] = [];
  // Deterministic festive cluster picks across main + extra stalls so frame 0 looks brimming with life!
  const initialClusterSeeds = [
    0, 1, 0, // cluster at Bánh Chưng
    2, 3, 2, // cluster at Giò Chả
    4, 5, 4, // cluster at Cụ Đồ Câu Đối
    6, 8, 10, // Mứt Tết, Gà Luộc, Rau Củ
    14, 15, // Bát Đĩa
    16, 17, // Cây Đào
    18, 20, 22, 24, 28, 32, // extra stalls (Đèn Lồng, Hoa Cúc, Dưa Hấu, Tò He, Trà Sen, Quất Cảnh...)
  ];
  for (let i = 0; i < 22; i++) {
    const pal = palettes[(i + 3) % palettes.length];
    const spotIdx = initialClusterSeeds[i % initialClusterSeeds.length] % stallFrontSpots.length;
    const spot = stallFrontSpots[spotIdx];
    const jitterAngle = (i * 2.39996) % (Math.PI * 2);
    const jitterR = i % 3 === 0 ? 0.08 : 0.16 + (i % 3) * 0.04;
    const sx = spot.x + Math.cos(jitterAngle) * jitterR;
    const sz = spot.z + Math.sin(jitterAngle) * jitterR;
    const initYaw = Math.atan2(spot.lookX - sx, spot.lookZ - sz);
    const p = createPersonFigure(
      {
        robeColor: pal.robe,
        pantsColor: pal.pants,
        hat: pal.hat,
        scarfColor: pal.scarf,
        flowerClip: pal.flowerClip,
        styleSeed: i * 5 + 19,
        scale: pal.scale ?? 0.94,
      },
      mats
    );
    p.position.set(sx, 0, sz);
    p.rotation.y = initYaw;
    crowdGroup.add(p);
    shoppers.push({
      group: p,
      spotIndex: spotIdx,
      state: 'browsing',
      timer: 3.5 + (i % 6) * 1.4,
      targetX: sx,
      targetZ: sz,
      lookX: spot.lookX,
      lookZ: spot.lookZ,
      speed: 1.05 + (i % 5) * 0.14,
      phase: i * 1.13,
      walkPhase: i * 0.7,
      curYaw: initYaw,
      stallKind: spot.kind,
      stallLabel: spot.label,
    });
  }

  return { stallsGroup, vendors, crowdGroup, crowd, shoppers, stallFrontSpots, obstacles, hearthPositions, hitBoxes };
}

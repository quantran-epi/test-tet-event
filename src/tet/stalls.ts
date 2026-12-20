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

interface PropPalette {
  banh: THREE.MeshStandardMaterial;
  banhLight: THREE.MeshStandardMaterial;
  lat: THREE.MeshStandardMaterial;
  xoi: THREE.MeshStandardMaterial;
  com: THREE.MeshStandardMaterial;
  gio: THREE.MeshStandardMaterial;
  gioThu: THREE.MeshStandardMaterial;
  chaQue: THREE.MeshStandardMaterial;
  nem: THREE.MeshStandardMaterial;
  nemChua: THREE.MeshStandardMaterial;
  lapXuong: THREE.MeshStandardMaterial;
  smokedMeat: THREE.MeshStandardMaterial;
  redPaper: THREE.MeshStandardMaterial;
  inkBlack: THREE.MeshStandardMaterial;
  silver: THREE.MeshStandardMaterial;
  candy: THREE.MeshStandardMaterial[];
  tangerine: THREE.MeshStandardMaterial;
  pomelo: THREE.MeshStandardMaterial;
  chicken: THREE.MeshStandardMaterial;
  duck: THREE.MeshStandardMaterial;
  eggCream: THREE.MeshStandardMaterial;
  eggBrown: THREE.MeshStandardMaterial;
  braiseSauce: THREE.MeshStandardMaterial[];
  shallot: THREE.MeshStandardMaterial;
  garlic: THREE.MeshStandardMaterial;
  chili: THREE.MeshStandardMaterial;
  cabbage: THREE.MeshStandardMaterial;
  greens: THREE.MeshStandardMaterial;
  carrot: THREE.MeshStandardMaterial;
  ginger: THREE.MeshStandardMaterial;
  bambooDried: THREE.MeshStandardMaterial;
  tomato: THREE.MeshStandardMaterial;
  melon: THREE.MeshStandardMaterial;
  melonCut: THREE.MeshStandardMaterial;
  daisy: THREE.MeshStandardMaterial;
  mai: THREE.MeshStandardMaterial;
  kumquat: THREE.MeshStandardMaterial;
  peachBloom: THREE.MeshStandardMaterial;
  bush: THREE.MeshStandardMaterial;
  jug: THREE.MeshStandardMaterial;
  gai: THREE.MeshStandardMaterial;
  toHe: THREE.MeshStandardMaterial[];
  ember: THREE.MeshStandardMaterial;
  candleGlow: THREE.MeshStandardMaterial;
  sack: THREE.MeshStandardMaterial;
  riceWhite: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  votiveBlue: THREE.MeshStandardMaterial;
  votiveCyan: THREE.MeshStandardMaterial;
  unitSphere: THREE.SphereGeometry;
  unitBox: THREE.BoxGeometry;
  unitCyl: THREE.CylinderGeometry;
  sausageGeo: THREE.CapsuleGeometry;
  incenseCoilGeo: THREE.TorusGeometry;
  tagGeo: THREE.BoxGeometry;
}

function createMarketPropPalette(): PropPalette {
  const candyHex = [0xf2c65a, 0xd8553a, 0x8cc265, 0xf4a8c0, 0xefe0c2, 0xe88d2c, 0xc75bd8];
  const toHeHex = [0xff4a6a, 0xffd23f, 0x3fd2ff, 0x66e36a, 0xff943f, 0xc766ff];
  const sauceHex = [0xc2986e, 0x7d3a1a, 0xa8582c, 0xb8762c];
  return {
    banh: new THREE.MeshStandardMaterial({ color: 0x2f6b2f, roughness: 0.72 }),
    banhLight: new THREE.MeshStandardMaterial({ color: 0x3e7e36, roughness: 0.66 }),
    lat: new THREE.MeshStandardMaterial({ color: 0xdcc070, roughness: 0.65 }),
    xoi: new THREE.MeshStandardMaterial({ color: 0xc83e22, roughness: 0.68 }),
    com: new THREE.MeshStandardMaterial({ color: 0x6ea842, roughness: 0.6 }),
    gio: new THREE.MeshStandardMaterial({ color: 0xe6d3b2, roughness: 0.64 }),
    gioThu: new THREE.MeshStandardMaterial({ color: 0xd19f88, roughness: 0.62 }),
    chaQue: new THREE.MeshStandardMaterial({ color: 0xc6782a, roughness: 0.48 }),
    nem: new THREE.MeshStandardMaterial({ color: 0xd08930, roughness: 0.52 }),
    nemChua: new THREE.MeshStandardMaterial({ color: 0xe58a8a, roughness: 0.58 }),
    lapXuong: new THREE.MeshStandardMaterial({ color: 0xa62c22, roughness: 0.36 }),
    smokedMeat: new THREE.MeshStandardMaterial({ color: 0x5d2e1b, roughness: 0.45 }),
    redPaper: new THREE.MeshStandardMaterial({ color: 0xc8231d, roughness: 0.72 }),
    inkBlack: new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.6 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.32, metalness: 0.65 }),
    candy: candyHex.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.46 })),
    tangerine: new THREE.MeshStandardMaterial({ color: 0xf27d1c, roughness: 0.42 }),
    pomelo: new THREE.MeshStandardMaterial({ color: 0x9bb836, roughness: 0.56 }),
    chicken: new THREE.MeshStandardMaterial({ color: 0xe6ac3c, roughness: 0.36 }),
    duck: new THREE.MeshStandardMaterial({ color: 0xa64b22, roughness: 0.3 }),
    eggCream: new THREE.MeshStandardMaterial({ color: 0xf0dfca, roughness: 0.65 }),
    eggBrown: new THREE.MeshStandardMaterial({ color: 0xc68e5e, roughness: 0.62 }),
    braiseSauce: sauceHex.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.28 })),
    shallot: new THREE.MeshStandardMaterial({ color: 0x922f3c, roughness: 0.68 }),
    garlic: new THREE.MeshStandardMaterial({ color: 0xd8c9a8, roughness: 0.68 }),
    chili: new THREE.MeshStandardMaterial({ color: 0xc92c24, roughness: 0.52 }),
    cabbage: new THREE.MeshStandardMaterial({ color: 0x5ca342, roughness: 0.72 }),
    greens: new THREE.MeshStandardMaterial({ color: 0x3b7a2c, roughness: 0.76 }),
    carrot: new THREE.MeshStandardMaterial({ color: 0xe66d20, roughness: 0.6 }),
    ginger: new THREE.MeshStandardMaterial({ color: 0xc79e54, roughness: 0.75 }),
    bambooDried: new THREE.MeshStandardMaterial({ color: 0x9a642e, roughness: 0.82 }),
    tomato: new THREE.MeshStandardMaterial({ color: 0xd63026, roughness: 0.42 }),
    melon: new THREE.MeshStandardMaterial({ color: 0x1e5c2c, roughness: 0.42 }),
    melonCut: new THREE.MeshStandardMaterial({ color: 0xe63c48, roughness: 0.55 }),
    daisy: new THREE.MeshStandardMaterial({ color: 0xffc632, roughness: 0.6 }),
    mai: new THREE.MeshStandardMaterial({ color: 0xffdf3e, emissive: new THREE.Color(0x523c04), emissiveIntensity: 0.3, roughness: 0.5 }),
    kumquat: new THREE.MeshStandardMaterial({ color: 0xff7b1f, roughness: 0.38 }),
    peachBloom: new THREE.MeshStandardMaterial({ color: 0xff85ad, emissive: new THREE.Color(0x3a0f1c), emissiveIntensity: 0.22, roughness: 0.56 }),
    bush: new THREE.MeshStandardMaterial({ color: 0x2e642e, roughness: 0.8 }),
    jug: new THREE.MeshStandardMaterial({ color: 0x7c3e26, roughness: 0.38, metalness: 0.08 }),
    gai: new THREE.MeshStandardMaterial({ color: 0x262624, roughness: 0.78 }),
    toHe: toHeHex.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42 })),
    ember: new THREE.MeshStandardMaterial({ color: 0xff621a, emissive: new THREE.Color(0xff4a08), emissiveIntensity: 1.8 }),
    candleGlow: new THREE.MeshStandardMaterial({ color: 0xffc66e, emissive: new THREE.Color(0xff9a2e), emissiveIntensity: 1.45 }),
    sack: new THREE.MeshStandardMaterial({ color: 0x9e8258, roughness: 0.92 }),
    riceWhite: new THREE.MeshStandardMaterial({ color: 0xf0ebe0, roughness: 0.85 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd0a238, roughness: 0.34, metalness: 0.62 }),
    votiveBlue: new THREE.MeshStandardMaterial({ color: 0x366aa8, roughness: 0.68 }),
    votiveCyan: new THREE.MeshStandardMaterial({ color: 0x469888, roughness: 0.68 }),
    unitSphere: new THREE.SphereGeometry(1, 8, 6),
    unitBox: new THREE.BoxGeometry(1, 1, 1),
    unitCyl: new THREE.CylinderGeometry(1, 1, 1, 10),
    sausageGeo: new THREE.CapsuleGeometry(0.025, 0.13, 4, 6),
    incenseCoilGeo: new THREE.TorusGeometry(0.11, 0.017, 5, 12),
    tagGeo: new THREE.BoxGeometry(0.09, 0.12, 0.012),
  };
}

function createCounterRiser(w: number, d: number, h: number, mat: THREE.Material, pal: PropPalette): THREE.Group {
  const g = new THREE.Group();
  const shelf = new THREE.Mesh(pal.unitBox, mat);
  shelf.scale.set(w, 0.028, d);
  shelf.position.y = h;
  g.add(shelf);
  [-w * 0.42, w * 0.42].forEach((lx) => {
    const leg = new THREE.Mesh(pal.unitBox, mat);
    leg.scale.set(0.045, h, d * 0.82);
    leg.position.set(lx, h / 2, 0);
    g.add(leg);
  });
  return g;
}

function createWoodCrate(w: number, h: number, d: number, mat: THREE.Material, pal: PropPalette): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(pal.unitBox, mat);
  base.scale.set(w, 0.025, d);
  base.position.y = 0.013;
  g.add(base);
  [-w / 2 + 0.022, w / 2 - 0.022].forEach((px) => {
    [-d / 2 + 0.022, d / 2 - 0.022].forEach((pz) => {
      const post = new THREE.Mesh(pal.unitBox, mat);
      post.scale.set(0.04, h, 0.04);
      post.position.set(px, h / 2, pz);
      g.add(post);
    });
  });
  [0.28, 0.72].forEach((ry) => {
    const fRail = new THREE.Mesh(pal.unitBox, mat);
    fRail.scale.set(w, h * 0.28, 0.022);
    fRail.position.set(0, h * ry, d / 2 - 0.011);
    const bRail = fRail.clone();
    bRail.position.z = -d / 2 + 0.011;
    const lRail = new THREE.Mesh(pal.unitBox, mat);
    lRail.scale.set(0.022, h * 0.28, d);
    lRail.position.set(-w / 2 + 0.011, h * ry, 0);
    const rRail = lRail.clone();
    rRail.position.x = w / 2 - 0.011;
    g.add(fRail, bRail, lRail, rRail);
  });
  return g;
}

function createBurlapSack(radius: number, h: number, openTop: boolean, pal: PropPalette, mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(pal.unitSphere, pal.sack);
  body.scale.set(radius, h * 0.56, radius * 0.92);
  body.position.y = h * 0.45;
  const collar = new THREE.Mesh(pal.unitCyl, pal.sack);
  collar.scale.set(radius * 0.72, h * 0.22, radius * 0.72);
  collar.position.y = h * 0.9;
  const rope = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.68, 0.014, 5, 10), mats.bambooDark);
  rope.rotation.x = Math.PI / 2;
  rope.position.y = h * 0.8;
  g.add(body, collar, rope);
  if (openTop) {
    const heap = new THREE.Mesh(pal.unitSphere, pal.riceWhite);
    heap.scale.set(radius * 0.64, h * 0.14, radius * 0.64);
    heap.position.y = h * 0.98;
    g.add(heap);
  }
  return g;
}

function createRusticScale(pal: PropPalette, mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(pal.unitBox, mats.woodDark);
  base.scale.set(0.14, 0.025, 0.1);
  base.position.y = 0.012;
  const post = new THREE.Mesh(pal.unitCyl, mats.bambooDark);
  post.scale.set(0.012, 0.24, 0.012);
  post.position.y = 0.13;
  const beam = new THREE.Mesh(pal.unitCyl, pal.brass);
  beam.scale.set(0.008, 0.26, 0.008);
  beam.rotation.z = Math.PI / 2;
  beam.position.y = 0.24;
  [-0.12, 0.12].forEach((px, pi) => {
    const pan = new THREE.Mesh(pal.unitCyl, pal.brass);
    pan.scale.set(0.055, 0.016, 0.055);
    pan.position.set(px, 0.13 + (pi === 0 ? 0.01 : -0.01), 0);
    g.add(pan);
  });
  g.add(base, post, beam);
  return g;
}

function createLuckyTag(pal: PropPalette, mats: TetMaterials, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const card = new THREE.Mesh(pal.tagGeo, pal.redPaper);
  const border = new THREE.Mesh(pal.unitBox, mats.gold);
  border.scale.set(0.075, 0.02, 0.015);
  border.position.y = 0.04;
  g.add(card, border);
  g.scale.setScalar(scale);
  return g;
}

function createHangingBar(w: number, y: number, z: number, pal: PropPalette, mats: TetMaterials): THREE.Mesh {
  const bar = new THREE.Mesh(pal.unitCyl, mats.bambooDark);
  bar.scale.set(0.018, w, 0.018);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, y, z);
  return bar;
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

function addCounterProps(s: StallSpec, g: THREE.Group, counterY: number, mats: TetMaterials, pal: PropPalette): { hearthPos?: THREE.Vector3 } {
  const res: { hearthPos?: THREE.Vector3 } = {};
  const postTop = s.roof === 2 ? 2.34 : 2.1;

  if (s.kind === 'banh-chung') {
    // Towering 14-cake layered pyramid of leaf-wrapped bánh chưng tied with golden lạt
    const banhGeo = new THREE.BoxGeometry(0.24, 0.115, 0.24);
    const tie1Geo = new THREE.BoxGeometry(0.25, 0.125, 0.018);
    const tie2Geo = new THREE.BoxGeometry(0.018, 0.125, 0.25);
    const stackPos: Array<[number, number, number]> = [
      [-0.86, 0.06, 0.28], [-0.58, 0.06, 0.28], [-0.3, 0.06, 0.28],
      [-0.86, 0.06, 0.02], [-0.58, 0.06, 0.02], [-0.3, 0.06, 0.02],
      [-0.86, 0.06, -0.18], [-0.58, 0.06, -0.18], [-0.3, 0.06, -0.18],
      [-0.72, 0.178, 0.18], [-0.44, 0.178, 0.18],
      [-0.72, 0.178, -0.06], [-0.44, 0.178, -0.06],
      [-0.58, 0.296, 0.06],
    ];
    stackPos.forEach(([x, y, z], bi) => {
      const box = new THREE.Mesh(banhGeo, pal.banh);
      box.position.set(x, counterY + y, z);
      box.rotation.y = (bi % 3 - 1) * 0.04;
      box.castShadow = true;
      const tie1 = new THREE.Mesh(tie1Geo, pal.lat);
      tie1.position.copy(box.position);
      tie1.rotation.y = box.rotation.y;
      const tie2 = new THREE.Mesh(tie2Geo, pal.lat);
      tie2.position.copy(box.position);
      tie2.rotation.y = box.rotation.y;
      g.add(box, tie1, tie2);
    });
    // Wooden bánh chưng square mold & bamboo press slats
    const mold = createWoodCrate(0.26, 0.1, 0.26, mats.woodWarm, pal);
    mold.position.set(-0.98, counterY, 0.44);
    g.add(mold);

    // 4 cylindrical bánh tét logs including 1 freshly sliced round showing mung bean & pork center
    const tetGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.34, 10);
    [0.02, 0.2, 0.38].forEach((tx, ti) => {
      const bt = new THREE.Mesh(tetGeo, pal.banh);
      bt.rotation.z = Math.PI / 2;
      bt.rotation.y = (ti - 1) * 0.18;
      bt.position.set(tx, counterY + 0.075 + (ti === 2 ? 0.11 : 0), -0.08 + (ti % 2) * 0.12);
      g.add(bt);
      [-0.08, 0, 0.08].forEach((off) => {
        const ring = new THREE.Mesh(pal.unitCyl, pal.lat);
        ring.scale.set(0.078, 0.014, 0.078);
        ring.rotation.z = Math.PI / 2;
        ring.rotation.y = bt.rotation.y;
        ring.position.set(bt.position.x + Math.cos(bt.rotation.y) * off, bt.position.y, bt.position.z - Math.sin(bt.rotation.y) * off);
        g.add(ring);
      });
    });
    const slicePlate = new THREE.Mesh(pal.unitCyl, mats.ceramicBlueWhite);
    slicePlate.scale.set(0.14, 0.024, 0.14);
    slicePlate.position.set(0.04, counterY + 0.012, 0.34);
    const sliceOuter = new THREE.Mesh(pal.unitCyl, pal.com);
    sliceOuter.scale.set(0.072, 0.026, 0.072);
    sliceOuter.position.set(0.04, counterY + 0.032, 0.34);
    const sliceBean = new THREE.Mesh(pal.unitCyl, pal.daisy);
    sliceBean.scale.set(0.038, 0.029, 0.038);
    sliceBean.position.set(0.04, counterY + 0.034, 0.34);
    const slicePork = new THREE.Mesh(pal.unitCyl, pal.gioThu);
    slicePork.scale.set(0.016, 0.032, 0.016);
    slicePork.position.set(0.04, counterY + 0.035, 0.34);
    g.add(slicePlate, sliceOuter, sliceBean, slicePork);

    // Dual overflowing platters: crimson xôi gấc + stacked green bánh cốm & white bánh giầy boxes
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.04, 14), mats.celadon);
    plate.position.set(0.56, counterY + 0.02, 0.18);
    const xoi = new THREE.Mesh(pal.unitSphere, pal.xoi);
    xoi.scale.set(0.18, 0.085, 0.18);
    xoi.position.set(0.56, counterY + 0.09, 0.18);
    const xoiCenter = new THREE.Mesh(pal.unitCyl, pal.daisy);
    xoiCenter.scale.set(0.05, 0.02, 0.05);
    xoiCenter.position.set(0.56, counterY + 0.165, 0.18);
    g.add(plate, xoi, xoiCenter);

    for (let c = 0; c < 4; c++) {
      const comBox = new THREE.Mesh(pal.unitBox, c % 2 === 0 ? pal.com : pal.riceWhite);
      comBox.scale.set(0.17, 0.055, 0.15);
      comBox.position.set(0.28, counterY + 0.028 + c * 0.057, 0.32);
      comBox.rotation.y = c * 0.08;
      g.add(comBox);
    }

    // 4 pickled dưa hành / củ kiệu jars wrapped with festive red paper tops
    const jarGeo = new THREE.CylinderGeometry(0.07, 0.065, 0.17, 8);
    const jarSpots: Array<[number, number]> = [[0.84, -0.1], [0.98, -0.06], [0.84, 0.14], [0.98, 0.22]];
    jarSpots.forEach(([jx, jz], ji) => {
      const jar = new THREE.Mesh(jarGeo, ji % 2 === 0 ? mats.ceramicBlueWhite : mats.clay);
      jar.position.set(jx, counterY + 0.085, jz);
      const lid = new THREE.Mesh(pal.unitCyl, mats.lacquerRed);
      lid.scale.set(0.075, 0.032, 0.075);
      lid.position.set(jx, counterY + 0.18, jz);
      const cord = new THREE.Mesh(pal.unitCyl, pal.lat);
      cord.scale.set(0.076, 0.012, 0.076);
      cord.position.set(jx, counterY + 0.16, jz);
      g.add(jar, lid, cord);
    });

    // Overhead bamboo rack with hanging lạt giang ties & red price tag
    const hangBar = createHangingBar(s.w - 0.35, postTop - 0.36, 0.56, pal, mats);
    g.add(hangBar);
    [-0.68, -0.35, 0.35, 0.68].forEach((hx) => {
      const latBundle = new THREE.Mesh(pal.unitCyl, pal.lat);
      latBundle.scale.set(0.025, 0.34, 0.025);
      latBundle.position.set(hx, postTop - 0.54, 0.56);
      g.add(latBundle);
    });
    const tag = createLuckyTag(pal, mats, 1.1);
    tag.position.set(-0.58, counterY + 0.42, 0.18);
    g.add(tag);

    // Corner floor goods: 2 brimming baskets of fresh lá dong + burlap sticky-rice sack
    const dongBsk = createWovenBasket(0.27, 0.21, 0.25, mats);
    dongBsk.position.set(-1.02, 0, 0.6);
    const dongPile = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.28, 8), pal.banhLight);
    dongPile.position.set(-1.02, 0.34, 0.6);
    const dongBsk2 = createWovenBasket(0.22, 0.17, 0.2, mats);
    dongBsk2.position.set(-0.72, 0, 0.72);
    const dongPile2 = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.2, 8), mats.bananaLeaf);
    dongPile2.position.set(-0.72, 0.26, 0.72);
    const riceSack = createBurlapSack(0.18, 0.38, true, pal, mats);
    riceSack.position.set(-1.08, 0, 0.25);
    g.add(dongBsk, dongPile, dongBsk2, dongPile2, riceSack);

    // Steaming cast-iron pot on glowing hearth beside stall + firewood stack & water bucket
    const hx = 1.05;
    const hz = 0.65;
    const bricks = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.22, 8), mats.clay);
    bricks.position.set(hx, 0.11, hz);
    const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 10), pal.ember);
    ember.position.set(hx, 0.24, hz);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.42, 16), mats.iron);
    pot.position.set(hx, 0.46, hz);
    pot.castShadow = true;
    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.14, 16), mats.bamboo);
    lid.position.set(hx, 0.72, hz);
    g.add(bricks, ember, pot, lid);
    // Split firewood logs poking out + spare firewood stack beside hearth
    for (let f = 0; f < 4; f++) {
      const log = new THREE.Mesh(pal.unitCyl, mats.woodDark);
      log.scale.set(0.04, 0.44, 0.04);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = f * 0.72;
      log.position.set(hx + Math.cos(f * 0.72) * 0.14, 0.14, hz + Math.sin(f * 0.72) * 0.14);
      g.add(log);
    }
    for (let w = 0; w < 5; w++) {
      const fLog = new THREE.Mesh(pal.unitCyl, mats.peachBark);
      fLog.scale.set(0.048, 0.36, 0.048);
      fLog.rotation.x = Math.PI / 2;
      fLog.position.set(0.56 + (w % 3) * 0.095, 0.05 + Math.floor(w / 3) * 0.08, 0.72);
      g.add(fLog);
    }
    const bucket = createWovenBasket(0.16, 0.13, 0.22, mats);
    bucket.position.set(1.12, 0, 0.18);
    g.add(bucket);
    res.hearthPos = new THREE.Vector3(hx, 0.85, hz);
  } else if (s.kind === 'gio-cha') {
    // Full banana-leaf mat + back wooden riser + 8 giò lụa / giò thủ / chả quế logs + chopping board & cleaver
    const leafMat = new THREE.Mesh(new THREE.BoxGeometry(s.w - 0.32, 0.02, 0.76), mats.bananaLeaf);
    leafMat.position.set(0, counterY + 0.015, 0.16);
    const riser = createCounterRiser(1.45, 0.24, 0.16, mats.woodDark, pal);
    riser.position.set(-0.22, counterY, -0.06);
    g.add(leafMat, riser);

    const logGeo = new THREE.CylinderGeometry(0.092, 0.092, 0.32, 12);
    const cutGeo = new THREE.CircleGeometry(0.088, 12);
    const logDefs: Array<[number, number, number, number]> = [
      [-0.78, 0.095, 0.24, 0], [-0.46, 0.095, 0.18, 1], [-0.14, 0.095, 0.24, 0], [0.18, 0.095, 0.16, 2],
      [-0.62, 0.25, 0.14, 1], [-0.30, 0.25, 0.12, 0], [0.02, 0.25, 0.12, 2],
      [-0.46, 0.255, -0.06, 0],
    ];
    logDefs.forEach(([gx, gy, gz, style]) => {
      const log = new THREE.Mesh(logGeo, style === 2 ? pal.chaQue : mats.bananaLeaf);
      log.rotation.z = Math.PI / 2;
      log.position.set(gx, counterY + gy, gz);
      const cut = new THREE.Mesh(cutGeo, style === 0 ? pal.gio : style === 1 ? pal.gioThu : pal.chaQue);
      cut.rotation.y = Math.PI / 2;
      cut.position.set(gx + 0.162, log.position.y, gz);
      g.add(log, cut);
    });

    // Twin overflowing baskets: 16 golden nem rán + pink square nem chua packets tied with lạt
    const bsk1 = createWovenBasket(0.24, 0.18, 0.11, mats);
    bsk1.position.set(0.68, counterY, 0.26);
    const bsk2 = createWovenBasket(0.21, 0.16, 0.1, mats);
    bsk2.position.set(0.68, counterY + 0.16, -0.06);
    g.add(bsk1, bsk2);
    const rollGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.17, 7);
    for (let i = 0; i < 16; i++) {
      const roll = new THREE.Mesh(rollGeo, pal.nem);
      roll.rotation.z = Math.PI / 2;
      roll.rotation.y = i * 0.48;
      roll.position.set(0.68 + ((i % 4) - 1.5) * 0.052, counterY + 0.1 + Math.floor(i / 4) * 0.032, 0.26 + ((i % 2) - 0.5) * 0.07);
      g.add(roll);
    }
    for (let n = 0; n < 8; n++) {
      const nc = new THREE.Mesh(pal.unitBox, n % 2 === 0 ? pal.nemChua : pal.banhLight);
      nc.scale.set(0.075, 0.05, 0.075);
      nc.position.set(0.68 + ((n % 3) - 1) * 0.08, counterY + 0.25 + Math.floor(n / 3) * 0.052, -0.06 + ((n % 2) - 0.5) * 0.05);
      g.add(nc);
    }

    // Wooden butcher board + shiny cleaver knife + 3 dipping sauce bowls + brass market scale
    const board = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 14), mats.woodDark);
    board.position.set(-0.08, counterY + 0.025, 0.42);
    const blade = new THREE.Mesh(pal.unitBox, pal.silver);
    blade.scale.set(0.14, 0.008, 0.075);
    blade.position.set(-0.06, counterY + 0.052, 0.42);
    blade.rotation.y = 0.4;
    const handle = new THREE.Mesh(pal.unitCyl, mats.woodWarm);
    handle.scale.set(0.016, 0.1, 0.016);
    handle.rotation.z = Math.PI / 2;
    handle.rotation.y = 0.4;
    handle.position.set(-0.16, counterY + 0.055, 0.46);
    g.add(board, blade, handle);

    [0.18, 0.34, 0.48].forEach((bx, bi) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.05, 0.055, 10), mats.ceramicBlueWhite);
      bowl.position.set(bx, counterY + 0.028, 0.42);
      const fill = new THREE.Mesh(pal.unitCyl, pal.braiseSauce[bi % pal.braiseSauce.length]);
      fill.scale.set(0.058, 0.015, 0.058);
      fill.position.set(bx, counterY + 0.052, 0.42);
      g.add(bowl, fill);
    });

    const scale = createRusticScale(pal, mats);
    scale.position.set(-0.92, counterY, 0.42);
    g.add(scale);

    // Dense hanging racks of lạp xưởng sausages & cured pork belly strips
    const frontHang = createHangingBar(s.w - 0.36, postTop - 0.34, 0.56, pal, mats);
    const midHang = createHangingBar(s.w - 0.36, postTop - 0.34, -0.22, pal, mats);
    g.add(frontHang, midHang);
    [-0.78, -0.48, -0.18, 0.18, 0.48, 0.78].forEach((sx, si) => {
      for (let k = 0; k < 3; k++) {
        const sau = new THREE.Mesh(pal.sausageGeo, pal.lapXuong);
        sau.position.set(sx, postTop - 0.46 - k * 0.17, si % 2 === 0 ? 0.56 : -0.22);
        g.add(sau);
      }
      if (si % 2 === 1) {
        const strip = new THREE.Mesh(pal.unitBox, pal.smokedMeat);
        strip.scale.set(0.075, 0.24, 0.032);
        strip.position.set(sx + 0.12, postTop - 0.52, -0.22);
        g.add(strip);
      }
    });

    // Corner floor baskets, spice crock & burlap rice-flour sack
    const fb1 = createWovenBasket(0.24, 0.18, 0.24, mats);
    fb1.position.set(-0.92, 0, 0.56);
    const leafPile = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 8), pal.banhLight);
    leafPile.position.set(-0.92, 0.28, 0.56);
    const crock = new THREE.Mesh(pal.unitSphere, pal.jug);
    crock.scale.set(0.16, 0.22, 0.16);
    crock.position.set(0.92, 0.2, 0.54);
    const sack = createBurlapSack(0.16, 0.34, false, pal, mats);
    sack.position.set(0.94, 0, 0.18);
    g.add(fb1, leafPile, crock, sack);
  } else if (s.kind === 'cau-doi') {
    // Rich calligraphy atelier: woven mat, 5 hanging scrolls, lintel banner, post banners, desk treasures & scroll barrels
    const sedge = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.03, 1.62), mats.sedgeMat);
    sedge.position.set(0, 0.02, 0.15);
    g.add(sedge);

    const chars: Array<[string, string, number]> = [
      ['福', 'PHÚC', -0.82],
      ['祿', 'LỘC', 0],
      ['壽', 'THỌ', 0.82],
    ];
    chars.forEach(([ch, sub, cx]) => {
      const scroll = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 1.08), mats.makeScrollMaterial(ch, sub));
      scroll.position.set(cx, 1.56, -0.58);
      const rod = new THREE.Mesh(pal.unitCyl, mats.woodDark);
      rod.scale.set(0.018, 0.54, 0.018);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(cx, 2.1, -0.58);
      g.add(scroll, rod);
    });
    // Flanking auxiliary scrolls on back corner beams
    [-1.12, 1.12].forEach((cx, ci) => {
      const sideScroll = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.88), mats.makeScrollMaterial(ci === 0 ? '安' : '春'));
      sideScroll.position.set(cx, 1.5, -0.45);
      sideScroll.rotation.y = ci === 0 ? 0.35 : -0.35;
      g.add(sideScroll);
    });

    // Horizontal red & gold calligraphy banner across top beam + front-post vertical câu đối
    const topBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 0.24),
      mats.makeSignMaterial('XUÂN AN KHANG', '#8c1a16', '#f2cf74', 420, 72)
    );
    topBanner.position.set(0, postTop - 0.52, s.d / 2 - 0.04);
    g.add(topBanner);

    const bannerGeo = new THREE.BoxGeometry(0.22, 1.24, 0.02);
    [-1.24, 1.24].forEach((bx) => {
      const b = new THREE.Mesh(bannerGeo, mats.lacquerRed);
      b.position.set(bx, 1.38, 0.88);
      const trimT = new THREE.Mesh(pal.unitBox, mats.gold);
      trimT.scale.set(0.24, 0.045, 0.03);
      trimT.position.set(bx, 1.98, 0.88);
      const trimB = trimT.clone();
      trimB.position.y = 0.78;
      const tassel = new THREE.Mesh(pal.unitCyl, mats.gold);
      tassel.scale.set(0.02, 0.14, 0.02);
      tassel.position.set(bx, 0.69, 0.88);
      g.add(b, trimT, trimB, tassel);
    });

    // Unrolled sheets, stacked red paper reams, carved brush rack with 6 hanging brushes, inkstones, seal & teapot
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.48), pal.redPaper);
    paper.rotation.x = -Math.PI / 2;
    paper.position.set(-0.04, counterY + 0.012, 0.18);
    // Subtle calligraphy ink strokes across the paper
    [-0.18, 0, 0.18].forEach((ix) => {
      const stroke = new THREE.Mesh(pal.unitBox, pal.inkBlack);
      stroke.scale.set(0.08, 0.004, 0.24);
      stroke.position.set(ix, counterY + 0.015, 0.18);
      g.add(stroke);
    });
    const paper2 = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), pal.redPaper);
    paper2.rotation.x = -Math.PI / 2;
    paper2.rotation.z = 0.14;
    paper2.position.set(-0.85, counterY + 0.052, 0.22);
    const paperStack = new THREE.Mesh(pal.unitBox, pal.redPaper);
    paperStack.scale.set(0.42, 0.048, 0.32);
    paperStack.position.set(-0.85, counterY + 0.024, 0.22);

    const ink = new THREE.Mesh(pal.unitBox, mats.iron);
    ink.scale.set(0.18, 0.04, 0.12);
    ink.position.set(0.55, counterY + 0.022, 0.24);
    const sealBox = new THREE.Mesh(pal.unitBox, mats.lacquerRed);
    sealBox.scale.set(0.08, 0.045, 0.08);
    sealBox.position.set(0.55, counterY + 0.024, 0.06);
    const chop = new THREE.Mesh(pal.unitCyl, mats.gold);
    chop.scale.set(0.022, 0.075, 0.022);
    chop.position.set(0.7, counterY + 0.038, 0.08);

    // Carved bamboo hanging brush rack (giá treo bút) with 6 brushes
    const rackBar = createHangingBar(0.44, counterY + 0.32, -0.08, pal, mats);
    rackBar.position.x = -0.78;
    [-0.98, -0.58].forEach((rx) => {
      const rPost = new THREE.Mesh(pal.unitCyl, mats.woodDark);
      rPost.scale.set(0.015, 0.34, 0.015);
      rPost.position.set(rx, counterY + 0.17, -0.08);
      g.add(rPost);
    });
    for (let b = 0; b < 6; b++) {
      const br = new THREE.Mesh(pal.unitCyl, mats.bamboo);
      br.scale.set(0.008, 0.22, 0.008);
      br.position.set(-0.93 + b * 0.06, counterY + 0.2, -0.08);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 5), pal.inkBlack);
      tip.rotation.x = Math.PI;
      tip.position.set(br.position.x, counterY + 0.08, -0.08);
      g.add(br, tip);
    }

    const brushStand = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.18, 8), mats.ceramicBlueWhite);
    brushStand.position.set(-0.52, counterY + 0.09, 0.14);
    for (let b = 0; b < 5; b++) {
      const br = new THREE.Mesh(pal.unitCyl, mats.bamboo);
      br.scale.set(0.008, 0.28, 0.008);
      br.position.set(-0.52 + (b - 2) * 0.016, counterY + 0.22, 0.14);
      br.rotation.z = (b - 2) * 0.13;
      g.add(br);
    }

    // Brass teapot, teacup & glowing brass lamp
    const teaPot = new THREE.Mesh(pal.unitSphere, mats.ceramicBlueWhite);
    teaPot.scale.set(0.075, 0.065, 0.075);
    teaPot.position.set(0.84, counterY + 0.06, 0.32);
    const cup = new THREE.Mesh(pal.unitCyl, mats.celadon);
    cup.scale.set(0.026, 0.036, 0.026);
    cup.position.set(0.7, counterY + 0.018, 0.38);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 8), mats.gold);
    lamp.position.set(0.92, counterY + 0.06, 0.12);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), mats.bulbGlass);
    flame.position.set(0.92, counterY + 0.15, 0.12);

    // Twin floor scroll barrels bursting with 14 rolled red/gold scrolls
    [[-1.08, 0.54], [1.08, 0.54]].forEach(([sx, sz], si) => {
      const scrollPot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.42, 12), si === 0 ? mats.celadon : mats.ceramicBlueWhite);
      scrollPot.position.set(sx, 0.21, sz);
      g.add(scrollPot);
      for (let r = 0; r < 7; r++) {
        const roll = new THREE.Mesh(pal.unitCyl, r % 2 === 0 ? mats.lacquerRed : mats.gold);
        roll.scale.set(0.028, 0.62, 0.028);
        roll.position.set(sx + ((r % 3) - 1) * 0.055, 0.46, sz + (Math.floor(r / 3) - 1) * 0.045);
        roll.rotation.z = (r - 3) * 0.09;
        g.add(roll);
      }
    });
    g.add(paper, paper2, paperStack, ink, sealBox, chop, rackBar, brushStand, teaPot, cup, lamp, flame);
  } else if (s.kind === 'banh-keo') {
    // 4 octagonal lacquer hộp mứt Tết trays + 2-tier back showcase of 14 biscuit/tea tins + 4 glass candy jars + hanging sweet strings + fruit baskets
    const candyGeo = new THREE.SphereGeometry(0.058, 8, 6);
    [[-0.7, 0.26], [-0.22, 0.2], [0.26, 0.26], [0.72, 0.2]].forEach(([tx, tz], ti) => {
      const box = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.185, 0.072, 8), ti % 2 === 1 ? mats.gold : mats.lacquerRed);
      box.position.set(tx, counterY + 0.036, tz);
      const lid = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.013, 5, 8), mats.gold);
      lid.rotation.x = Math.PI / 2;
      lid.position.set(tx, counterY + 0.073, tz);
      g.add(box, lid);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const candy = new THREE.Mesh(candyGeo, pal.candy[(i + ti * 2) % pal.candy.length]);
        candy.scale.set(1.05, 0.58, 1.05);
        candy.position.set(tx + Math.cos(a) * 0.098, counterY + 0.082, tz + Math.sin(a) * 0.098);
        g.add(candy);
      }
    });

    // Raised back wooden riser supporting 14 stacked decorative red/gold/celadon biscuit & tea tins
    const riser = createCounterRiser(s.w - 0.36, 0.24, 0.14, mats.woodDark, pal);
    riser.position.set(0, counterY, -0.1);
    g.add(riser);
    const tinGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.098, 12);
    [-0.82, -0.54, -0.26, 0.02, 0.3, 0.58, 0.84].forEach((tx, ti) => {
      const layers = ti % 3 === 0 ? 3 : 2;
      for (let k = 0; k < layers; k++) {
        const tin = new THREE.Mesh(tinGeo, (ti + k) % 3 === 0 ? mats.lacquerRed : (ti + k) % 3 === 1 ? mats.gold : mats.celadon);
        tin.position.set(tx, counterY + 0.2 + k * 0.1, -0.1);
        g.add(tin);
      }
    });

    // 4 front-corner candy jars (kẹo lạc, ô mai, chè lam) + brass market scale
    [-0.92, -0.46, 0.02, 0.5].forEach((jx, ji) => {
      const jar = new THREE.Mesh(pal.unitCyl, pal.candy[(ji + 1) % pal.candy.length]);
      jar.scale.set(0.056, 0.12, 0.056);
      jar.position.set(jx, counterY + 0.06, 0.44);
      const cap = new THREE.Mesh(pal.unitCyl, mats.lacquerRed);
      cap.scale.set(0.06, 0.025, 0.06);
      cap.position.set(jx, counterY + 0.13, 0.44);
      g.add(jar, cap);
    });
    const scale = createRusticScale(pal, mats);
    scale.position.set(0.88, counterY, 0.44);
    g.add(scale);

    // Hanging strings of shiny golden coin pouches & red candy packets along front eave
    const sweetBar = createHangingBar(s.w - 0.36, postTop - 0.34, 0.56, pal, mats);
    g.add(sweetBar);
    [-0.74, -0.44, -0.14, 0.14, 0.44, 0.74].forEach((hx, hi) => {
      for (let r = 0; r < 2; r++) {
        const pkt = new THREE.Mesh(pal.unitBox, (hi + r) % 2 === 0 ? mats.gold : pal.redPaper);
        pkt.scale.set(0.085, 0.11, 0.025);
        pkt.position.set(hx, postTop - 0.44 - r * 0.14, 0.56);
        g.add(pkt);
      }
    });

    // 2 overflowing floor baskets: bright orange tangerines (left/right) + green-gold pomelos (bưởi diễn)
    const tangBsk = createWovenBasket(0.25, 0.19, 0.22, mats);
    tangBsk.position.set(0.92, 0, 0.56);
    g.add(tangBsk);
    const tangGeo = new THREE.SphereGeometry(0.058, 7, 6);
    for (let k = 0; k < 12; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const rr = k < 8 ? 0.12 : 0.05;
      const f = new THREE.Mesh(tangGeo, pal.tangerine);
      f.position.set(0.92 + Math.cos(ang) * rr, 0.24 + (k < 8 ? 0 : 0.075), 0.56 + Math.sin(ang) * rr);
      g.add(f);
    }
    const pomBsk = createWovenBasket(0.25, 0.19, 0.22, mats);
    pomBsk.position.set(-0.92, 0, 0.56);
    g.add(pomBsk);
    for (let p = 0; p < 6; p++) {
      const ang = (p / 5) * Math.PI * 2;
      const rr = p < 5 ? 0.1 : 0;
      const pom = new THREE.Mesh(pal.unitSphere, pal.pomelo);
      pom.scale.setScalar(0.088);
      pom.position.set(-0.92 + Math.cos(ang) * rr, 0.25 + (p < 5 ? 0 : 0.1), 0.56 + Math.sin(ang) * rr);
      g.add(pom);
    }
  } else if (s.kind === 'ga-thit') {
    // Twin golden boiled roosters + lacquered roasted duck + platter of xôi & chả + 5 bowls + butcher block & cleaver + hanging sausages & hocks + coop + egg basket
    const platters: Array<[number, number, boolean, number]> = [
      [-0.72, 0.16, true, 0],
      [-0.24, 0.16, false, 1],
      [0.24, 0.16, true, 0],
    ];
    platters.forEach(([px, pz, isChicken, pi]) => {
      const mat = isChicken ? pal.chicken : pal.duck;
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.17, 0.04, 14), pi === 0 ? mats.celadon : mats.ceramicBlueWhite);
      plate.position.set(px, counterY + 0.02, pz);
      const body = new THREE.Mesh(pal.unitSphere, mat);
      body.scale.set(0.16, 0.12, 0.13);
      body.position.set(px, counterY + 0.13, pz);
      const neck = new THREE.Mesh(pal.unitCyl, mat);
      neck.scale.set(0.038, 0.13, 0.038);
      neck.position.set(px + 0.12, counterY + 0.22, pz);
      neck.rotation.z = -0.34;
      const comb = new THREE.Mesh(pal.unitSphere, mats.lacquerRed);
      comb.scale.setScalar(0.03);
      comb.position.set(px + 0.16, counterY + 0.29, pz);
      g.add(plate, body, neck, comb);
    });

    // Raised back shelf holding 5 brimming bowls (thịt kho tàu, thịt đông, canh măng, giò xào, hành muối)
    const riser = createCounterRiser(1.15, 0.22, 0.14, mats.woodDark, pal);
    riser.position.set(0.42, counterY, -0.1);
    g.add(riser);
    [[-0.08, 0.16, -0.1], [0.22, 0.16, -0.1], [0.52, 0.16, -0.1], [0.82, 0.16, -0.1], [0.68, 0.0, 0.26]].forEach(([bx, by, bz], bi) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.085, 0.08, 10), bi % 2 === 0 ? mats.ceramicBlueWhite : mats.clay);
      bowl.position.set(bx, counterY + by + 0.04, bz);
      const fill = new THREE.Mesh(pal.unitCyl, pal.braiseSauce[bi % pal.braiseSauce.length]);
      fill.scale.set(0.11, 0.02, 0.11);
      fill.position.set(bx, counterY + by + 0.075, bz);
      g.add(bowl, fill);
    });

    // Heavy wood butcher block + cleaver knife + brass balance scale on front-right
    const block = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.055, 14), mats.woodDark);
    block.position.set(0.94, counterY + 0.028, 0.22);
    const knife = new THREE.Mesh(pal.unitBox, pal.silver);
    knife.scale.set(0.14, 0.008, 0.07);
    knife.position.set(0.94, counterY + 0.06, 0.22);
    const scale = createRusticScale(pal, mats);
    scale.position.set(-0.96, counterY, 0.42);
    g.add(block, knife, scale);

    // Overhead meat rack loaded with lạp xưởng links & smoked ham hocks
    const meatBar = createHangingBar(s.w - 0.36, postTop - 0.34, -0.16, pal, mats);
    const frontBar = createHangingBar(s.w - 0.36, postTop - 0.34, 0.56, pal, mats);
    g.add(meatBar, frontBar);
    [-0.78, -0.46, -0.14, 0.14, 0.46, 0.78].forEach((sx, si) => {
      for (let k = 0; k < 2; k++) {
        const sau = new THREE.Mesh(pal.sausageGeo, pal.lapXuong);
        sau.position.set(sx, postTop - 0.46 - k * 0.17, si % 2 === 0 ? -0.16 : 0.56);
        g.add(sau);
      }
      if (si % 2 === 0) {
        const hock = new THREE.Mesh(pal.unitSphere, pal.smokedMeat);
        hock.scale.set(0.065, 0.14, 0.055);
        hock.position.set(sx + 0.12, postTop - 0.52, -0.16);
        g.add(hock);
      }
    });

    // Corner floor: bamboo poultry crate (lồng tre) on left + brimming egg basket on right
    const coop = createWoodCrate(0.42, 0.3, 0.34, mats.bamboo, pal);
    coop.position.set(-0.88, 0, 0.56);
    const eggBsk = createWovenBasket(0.24, 0.18, 0.2, mats);
    eggBsk.position.set(0.92, 0, 0.56);
    for (let e = 0; e < 14; e++) {
      const ang = (e / 9) * Math.PI * 2;
      const rr = e < 9 ? 0.11 : 0.045;
      const eg = new THREE.Mesh(pal.unitSphere, e % 3 === 0 ? pal.eggBrown : pal.eggCream);
      eg.scale.set(0.038, 0.05, 0.038);
      eg.position.set(0.92 + Math.cos(ang) * rr, 0.21 + (e < 9 ? 0 : 0.055), 0.56 + Math.sin(ang) * rr);
      g.add(eg);
    }
    g.add(coop, eggBsk);
  } else if (s.kind === 'rau-cu') {
    // Lush harvest market: towering triple lá dong + 6 heaped mẹt tre trays on 2 tiers + scallion bundles + brass scale + 4 bursting corner floor baskets
    const dongStack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.11, 0.44), mats.bananaLeaf);
    dongStack.position.set(-0.74, counterY + 0.055, 0.16);
    dongStack.rotation.y = 0.08;
    const dongTop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.4), pal.banhLight);
    dongTop.position.set(-0.72, counterY + 0.15, 0.15);
    dongTop.rotation.y = -0.06;
    const dongTop2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.34), mats.bananaLeaf);
    dongTop2.position.set(-0.74, counterY + 0.225, 0.14);
    g.add(dongStack, dongTop, dongTop2);

    const riser = createCounterRiser(1.22, 0.26, 0.15, mats.woodDark, pal);
    riser.position.set(0.28, counterY, -0.08);
    g.add(riser);

    const trays: Array<[number, number, number, THREE.Material, number]> = [
      [-0.24, 0.0, 0.28, pal.shallot, 0.038], // hành tím
      [0.24, 0.0, 0.28, pal.garlic, 0.04], // củ kiệu / tỏi
      [0.72, 0.0, 0.26, pal.chili, 0.034], // ớt đỏ
      [-0.08, 0.165, -0.08, pal.cabbage, 0.06], // cải bắp
      [0.36, 0.165, -0.08, pal.bambooDried, 0.044], // măng khô
      [0.78, 0.165, -0.08, pal.ginger, 0.042], // gừng tươi
    ];
    trays.forEach(([vx, vy, vz, vMat, size], i) => {
      const met = createMetTre(0.21, mats);
      met.position.set(vx, counterY + vy, vz);
      g.add(met);
      for (let k = 0; k < 11; k++) {
        const a = (k / 11) * Math.PI * 2 + i * 0.4;
        const rr = k < 4 ? 0.045 : 0.11;
        const veg = new THREE.Mesh(pal.unitSphere, vMat);
        veg.scale.setScalar(size * (0.85 + (k % 2) * 0.22));
        veg.position.set(vx + Math.cos(a) * rr, counterY + vy + 0.042 + (k < 4 ? 0.038 : 0.012), vz + Math.sin(a) * rr);
        g.add(veg);
      }
    });

    // Tied bundles of green scallions (hành lá) & brass balance scale
    for (let sc = 0; sc < 3; sc++) {
      const bundle = new THREE.Mesh(pal.unitCyl, pal.greens);
      bundle.scale.set(0.038, 0.38, 0.038);
      bundle.rotation.z = Math.PI / 2;
      bundle.position.set(-0.74, counterY + 0.04, 0.44 - sc * 0.04);
      g.add(bundle);
    }
    const scale = createRusticScale(pal, mats);
    scale.position.set(-0.26, counterY, 0.46);
    g.add(scale);

    // 4 overflowing corner floor baskets (cabbages, carrots, tomatoes, green gourds)
    const floorSpecs: Array<[number, number, THREE.Material, number]> = [
      [-0.86, 0.56, pal.cabbage, 0.082],
      [-0.48, 0.62, pal.tomato, 0.052],
      [0.48, 0.62, pal.greens, 0.068],
      [0.86, 0.56, pal.carrot, 0.056],
    ];
    floorSpecs.forEach(([bx, bz, m, sz]) => {
      const fb = createWovenBasket(0.22, 0.17, 0.21, mats);
      fb.position.set(bx, 0, bz);
      g.add(fb);
      for (let k = 0; k < 8; k++) {
        const item = new THREE.Mesh(pal.unitSphere, m);
        item.scale.setScalar(sz);
        item.position.set(bx + Math.cos(k * 1.1) * 0.09, 0.23 + (k % 2) * 0.048, bz + Math.sin(k * 1.1) * 0.09);
        g.add(item);
      }
    });
    const stool = createMarketStool(0x285a8f, mats);
    stool.position.set(-0.48, 0, -0.5);
    g.add(stool);
  } else if (s.kind === 'do-ma') {
    // Dazzling altar supplies: 3-tier gold/silver ingot pyramids, votive effigy garments, 3 brass incense pots, 3 candle pairs, hanging coils & medallions
    const riser = createCounterRiser(1.65, 0.24, 0.14, mats.woodDark, pal);
    riser.position.set(0, counterY, -0.08);
    g.add(riser);

    // Left 3-tier ingot pyramid + lucky red belly strap
    [
      [0.4, 0.2, 0.26, 0.1, mats.gold],
      [0.3, 0.15, 0.2, 0.27, pal.silver],
      [0.2, 0.11, 0.14, 0.4, mats.gold],
    ].forEach(([bw, bh, bd, py, mat]) => {
      const box = new THREE.Mesh(pal.unitBox, mat as THREE.Material);
      box.scale.set(bw as number, bh as number, bd as number);
      box.position.set(-0.62, counterY + (py as number), 0.22);
      g.add(box);
    });

    // Colorful votive paper garment & horse effigy packs on back riser
    [-0.65, -0.25, 0.25, 0.65].forEach((vx, vi) => {
      const effigy = new THREE.Mesh(pal.unitBox, [mats.lacquerRed, pal.votiveBlue, mats.gold, pal.votiveCyan][vi]);
      effigy.scale.set(0.24, 0.26, 0.04);
      effigy.position.set(vx, counterY + 0.28, -0.1);
      effigy.rotation.x = -0.14;
      const trim = new THREE.Mesh(pal.unitBox, mats.gold);
      trim.scale.set(0.25, 0.04, 0.05);
      trim.position.set(vx, counterY + 0.34, -0.09);
      g.add(effigy, trim);
    });

    // 3 brass incense urns packed with fanning crimson/sandalwood sticks
    [-0.1, 0.26, 0.62].forEach((ix) => {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.15, 10), mats.gold);
      pot.position.set(ix, counterY + 0.075, 0.22);
      g.add(pot);
      for (let k = -2; k <= 2; k++) {
        const inc = new THREE.Mesh(pal.unitCyl, mats.lacquerRed);
        inc.scale.set(0.01, 0.38, 0.01);
        inc.position.set(ix + k * 0.024, counterY + 0.29, 0.22);
        inc.rotation.z = -k * 0.13;
        g.add(inc);
      }
    });

    // 3 pairs of glowing red lotus altar candles
    [-0.32, 0.08, 0.44, 0.8].forEach((cx) => {
      const stick = new THREE.Mesh(pal.unitCyl, mats.lacquerRed);
      stick.scale.set(0.026, 0.24, 0.026);
      stick.position.set(cx, counterY + 0.12, 0.38);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 6), pal.candleGlow);
      flame.position.set(cx, counterY + 0.27, 0.38);
      g.add(stick, flame);
    });

    // Tall stack of yellow prayer paper & incense boxes
    const prayerStack = new THREE.Mesh(pal.unitBox, mats.gold);
    prayerStack.scale.set(0.24, 0.2, 0.22);
    prayerStack.position.set(0.84, counterY + 0.1, 0.16);
    g.add(prayerStack);

    // Overhead hanging golden spiral incense coils + paper medallions
    const coilBar = createHangingBar(s.w - 0.36, postTop - 0.32, 0.34, pal, mats);
    g.add(coilBar);
    [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].forEach((hx, hi) => {
      const coil = new THREE.Mesh(pal.incenseCoilGeo, hi % 2 === 0 ? mats.gold : mats.lacquerRed);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(hx, postTop - 0.42, 0.34);
      g.add(coil);
    });

    // Twin floor wicker baskets overflowing with joss bundles & giant coils
    [-0.86, 0.86].forEach((fx, fi) => {
      const bsk = createWovenBasket(0.22, 0.17, 0.22, mats);
      bsk.position.set(fx, 0, 0.56);
      const bundle = new THREE.Mesh(pal.unitCyl, fi === 0 ? mats.gold : mats.lacquerRed);
      bundle.scale.set(0.14, 0.24, 0.14);
      bundle.position.set(fx, 0.26, 0.56);
      g.add(bsk, bundle);
    });
  } else if (s.kind === 'bat-dia') {
    // Rich Bát Tràng ceramic showroom: back 2-tier display rack with upright plates + bowl stacks + 6 vases + 2 tea sets + 6 floor crocks
    const backRack = createCounterRiser(1.68, 0.24, 0.2, mats.woodDark, pal);
    backRack.position.set(0, counterY, -0.09);
    g.add(backRack);

    // 7 upright decorative ceramic plates along back rack
    [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72].forEach((px, pi) => {
      const plate = new THREE.Mesh(pal.unitCyl, pi % 2 === 0 ? mats.ceramicBlueWhite : mats.celadon);
      plate.scale.set(0.1, 0.022, 0.1);
      plate.rotation.x = Math.PI / 2 - 0.22;
      plate.position.set(px, counterY + 0.3, -0.1);
      g.add(plate);
    });

    // 5 bowl & dinner-plate stacks across main counter
    [-0.74, -0.44, -0.14, 0.16, 0.46].forEach((bx, bi) => {
      const h = 0.13 + (bi % 3) * 0.065;
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.08, h, 12), bi % 2 === 0 ? mats.ceramicBlueWhite : mats.celadon);
      stack.position.set(bx, counterY + h / 2, bi % 2 === 0 ? 0.26 : 0.06);
      g.add(stack);
    });

    // 5 sculpted LatheGeometry vases
    const vaseGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.06, 0),
        new THREE.Vector2(0.13, 0.14),
        new THREE.Vector2(0.105, 0.27),
        new THREE.Vector2(0.045, 0.38),
        new THREE.Vector2(0.075, 0.44),
      ],
      14
    );
    [
      [0.74, 0.12, 0.96, mats.ceramicBlueWhite],
      [-0.82, 0.04, 0.78, mats.celadon],
      [0.44, -0.1, 0.68, mats.ceramicBlueWhite],
      [-0.36, -0.1, 0.65, mats.celadon],
      [0.78, -0.1, 0.74, mats.ceramicBlueWhite],
    ].forEach(([vx, vz, sc, mat]) => {
      const v = new THREE.Mesh(vaseGeo, mat as THREE.Material);
      v.scale.setScalar(sc as number);
      v.position.set(vx as number, counterY + ((vz as number) < -0.05 ? 0.21 : 0), vz as number);
      g.add(v);
    });

    // Complete wooden tea-tray set (teapot + caddy + 6 cups)
    const teaTray = new THREE.Mesh(pal.unitBox, mats.woodDark);
    teaTray.scale.set(0.42, 0.02, 0.24);
    teaTray.position.set(0.14, counterY + 0.01, 0.36);
    const teapot = new THREE.Mesh(pal.unitSphere, mats.ceramicBlueWhite);
    teapot.scale.setScalar(0.075);
    teapot.position.set(0.02, counterY + 0.08, 0.34);
    const caddy = new THREE.Mesh(pal.unitCyl, mats.celadon);
    caddy.scale.set(0.042, 0.09, 0.042);
    caddy.position.set(0.28, counterY + 0.06, 0.32);
    g.add(teaTray, teapot, caddy);
    for (let c = 0; c < 6; c++) {
      const cup = new THREE.Mesh(pal.unitCyl, c % 2 === 0 ? mats.celadon : mats.ceramicBlueWhite);
      cup.scale.set(0.026, 0.042, 0.026);
      cup.position.set(-0.02 + (c % 3) * 0.09, counterY + 0.04, 0.4 + Math.floor(c / 3) * 0.04);
      g.add(cup);
    }

    // Corner floor pottery cluster: 6 assorted terracotta crocks & glazed pickle jars
    [
      [-0.86, 0.56, 1.0, mats.clay],
      [-0.58, 0.64, 0.72, mats.ceramicBlueWhite],
      [-0.9, 0.28, 0.8, mats.clay],
      [0.86, 0.56, 0.9, mats.clay],
      [0.58, 0.64, 0.74, mats.celadon],
      [0.9, 0.28, 0.76, pal.jug],
    ].forEach(([cx, cz, sc, mat]) => {
      const crock = new THREE.Mesh(pal.unitSphere, mat as THREE.Material);
      crock.scale.set(0.16 * (sc as number), 0.22 * (sc as number), 0.16 * (sc as number));
      crock.position.set(cx as number, 0.19 * (sc as number), cz as number);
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
  const pal = createMarketPropPalette();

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
    const extra = addCounterProps(s, g, counterH + 0.035, mats, pal);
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

  const mGeo = new THREE.SphereGeometry(0.155, 10, 8);
  const stickerGeo = new THREE.BoxGeometry(0.078, 0.078, 0.01);
  const potGeo = new THREE.CylinderGeometry(0.14, 0.095, 0.2, 8);
  const bushGeo = new THREE.SphereGeometry(0.185, 8, 7);
  const blGeo = new THREE.SphereGeometry(0.048, 6, 5);
  const tinGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.22, 9);
  const stickGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.56, 4);
  const toyGeo = new THREE.SphereGeometry(0.066, 8, 7);
  const envGeo = new THREE.BoxGeometry(0.15, 0.22, 0.022);
  const hatGeo = new THREE.ConeGeometry(0.24, 0.125, 14);
  const jugGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const ribGeo = new THREE.TorusGeometry(0.095, 0.016, 5, 10);
  const sliceGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.052, 10, 1, false, 0, Math.PI);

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

    // Traditional Vietnamese market roofs: weathered mossy/slate/clay tiles & shaggy palm thatch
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
    eaveBulb.position.set(0.45, postH - 0.34, es.d / 2 + 0.08);
    const secondBulb = createBareBulb(mats, 0.92);
    secondBulb.position.set(-0.48, postH - 0.36, es.d / 2 + 0.08);
    g.add(eaveBulb, secondBulb);
    if (es.kind === 'den-long' || es.kind === 'li-xi' || es.kind === 'huong-tram') {
      const lL = createLantern(mats, 'red', 0.56);
      lL.position.set(-(es.w / 2 + 0.06), postH - 0.42, es.d / 2 + 0.08);
      g.add(lL);
    }

    // Overflowing tiered merchandise + hanging beams + corner floor baskets on EVERY extra stall
    const gy = counterH + 0.035;
    if (es.kind === 'den-long') {
      // 5 front staggered hanging lanterns + 4 back lanterns + 2 side post lanterns + 5 counter lanterns & tassel spools + 2 corner floor baskets
      [-0.78, -0.39, 0.0, 0.39, 0.78].forEach((lx, li) => {
        const dl = createLantern(mats, lColors[li % 4], 0.68);
        dl.position.set(lx, postH - 0.52 - (li % 2) * 0.14, 0.38);
        g.add(dl);
      });
      [-0.64, -0.22, 0.22, 0.64].forEach((lx, li) => {
        const dl2 = createLantern(mats, lColors[(li + 2) % 4], 0.56);
        dl2.position.set(lx, postH - 0.46, -0.18);
        g.add(dl2);
      });
      const rack = createCounterRiser(1.5, 0.24, 0.14, mats.woodDark, pal);
      rack.position.set(0, gy, -0.06);
      g.add(rack);
      [-0.62, -0.22, 0.18, 0.58].forEach((tx, ti) => {
        const mini = createLantern(mats, lColors[(ti + 1) % 4], 0.32);
        mini.position.set(tx, gy + 0.16, 0.28);
        const spool = new THREE.Mesh(pal.unitCyl, ti % 2 === 0 ? mats.lacquerRed : mats.gold);
        spool.scale.set(0.05, 0.12, 0.05);
        spool.position.set(tx, gy + 0.21, -0.06);
        g.add(mini, spool);
      });
      [-0.82, 0.82].forEach((fx, fi) => {
        const fb = createWovenBasket(0.22, 0.17, 0.22, mats);
        fb.position.set(fx, 0, 0.56);
        const fl = createLantern(mats, lColors[fi * 2], 0.48);
        fl.position.set(fx, 0.3, 0.56);
        g.add(fb, fl);
      });
    } else if (es.kind === 'hoa-cuc' || es.kind === 'hoa-mai' || es.kind === 'quat-canh') {
      // 2-tier counter flower showcase holding 7 lush pots (10 blooms/fruits each + red lì xì tags on mai/quất) + 4 lush corner floor pots
      const fMat =
        es.kind === 'hoa-mai'
          ? pal.mai
          : es.kind === 'hoa-cuc'
          ? pal.daisy
          : pal.kumquat;
      const stand = createCounterRiser(1.65, 0.24, 0.16, mats.woodDark, pal);
      stand.position.set(0, gy, -0.08);
      g.add(stand);

      const potSpots: Array<[number, number, number]> = [
        [-0.72, 0.0, 0.28], [-0.24, 0.0, 0.3], [0.24, 0.0, 0.28], [0.72, 0.0, 0.3],
        [-0.52, 0.175, -0.08], [0.0, 0.175, -0.08], [0.52, 0.175, -0.08],
      ];
      potSpots.forEach(([px, py, pz], pi) => {
        const pot = new THREE.Mesh(potGeo, pi % 2 === 0 ? mats.ceramicBlueWhite : mats.clay);
        pot.position.set(px, gy + py + 0.1, pz);
        const bush = new THREE.Mesh(bushGeo, pal.bush);
        bush.position.set(px, gy + py + 0.29, pz);
        g.add(pot, bush);
        for (let b = 0; b < 9; b++) {
          const ang = (b / 9) * Math.PI * 2 + pi;
          const bl = new THREE.Mesh(blGeo, es.kind === 'hoa-mai' && es.label.includes('ĐÀO') ? pal.peachBloom : fMat);
          bl.position.set(px + Math.cos(ang) * 0.145, gy + py + 0.33 + (b % 3) * 0.045, pz + Math.sin(ang) * 0.14);
          g.add(bl);
        }
        if (es.kind !== 'hoa-cuc' && pi % 2 === 0) {
          const tag = createLuckyTag(pal, mats, 0.65);
          tag.position.set(px + 0.12, gy + py + 0.28, pz + 0.12);
          g.add(tag);
        }
      });

      [
        [-0.86, 0.56, 1.25],
        [-0.58, 0.64, 1.0],
        [0.58, 0.64, 1.0],
        [0.86, 0.56, 1.25],
      ].forEach(([fx, fz, sc], fi) => {
        const fPot = new THREE.Mesh(potGeo, fi % 2 === 0 ? mats.ceramicBlueWhite : mats.clay);
        fPot.scale.setScalar(sc);
        fPot.position.set(fx, 0.11 * sc, fz);
        const fBush = new THREE.Mesh(bushGeo, pal.bush);
        fBush.scale.setScalar(sc);
        fBush.position.set(fx, 0.31 * sc, fz);
        g.add(fPot, fBush);
        for (let b = 0; b < 8; b++) {
          const ang = (b / 8) * Math.PI * 2 + fi;
          const bl = new THREE.Mesh(blGeo, es.kind === 'hoa-mai' && es.label.includes('ĐÀO') ? pal.peachBloom : fMat);
          bl.position.set(fx + Math.cos(ang) * 0.18 * sc, 0.36 * sc + (b % 2) * 0.06, fz + Math.sin(ang) * 0.17 * sc);
          g.add(bl);
        }
      });
    } else if (es.kind === 'dua-hau') {
      // Towering 14-melon pyramid with red & gold diamond luck stickers + 3 red cut melon wedges + brass scale + 2 corner floor crates
      [
        [-0.78, 0.15, 0.22], [-0.46, 0.15, 0.24], [-0.14, 0.15, 0.2], [0.18, 0.15, 0.24],
        [-0.78, 0.15, -0.06], [-0.46, 0.15, -0.06], [-0.14, 0.15, -0.06], [0.18, 0.15, -0.06],
        [-0.62, 0.37, 0.1], [-0.30, 0.37, 0.12], [0.02, 0.37, 0.1],
        [-0.46, 0.58, 0.1], [-0.14, 0.58, 0.1],
        [-0.30, 0.78, 0.1],
      ].forEach(([mx, my, mz], mi) => {
        const m = new THREE.Mesh(mGeo, pal.melon);
        m.scale.set(1.08, 0.94, 0.98);
        m.position.set(mx, gy + my, mz);
        g.add(m);
        if (mi % 2 === 0) {
          const st = new THREE.Mesh(stickerGeo, mi % 4 === 0 ? mats.lacquerRed : mats.gold);
          st.rotation.z = Math.PI / 4;
          st.position.set(mx, gy + my + 0.02, mz + 0.15);
          g.add(st);
        }
      });

      const tray = new THREE.Mesh(pal.unitCyl, mats.celadon);
      tray.scale.set(0.24, 0.024, 0.24);
      tray.position.set(0.68, gy + 0.012, 0.24);
      g.add(tray);
      [0.58, 0.7, 0.8].forEach((sx, si) => {
        const slice = new THREE.Mesh(sliceGeo, pal.melonCut);
        slice.position.set(sx, gy + 0.075, 0.28 - si * 0.07);
        slice.rotation.z = Math.PI / 2;
        g.add(slice);
      });
      const scale = createRusticScale(pal, mats);
      scale.position.set(0.72, gy, -0.08);
      g.add(scale);

      [-0.64, 0.64].forEach((cx) => {
        const crate = createWoodCrate(0.56, 0.22, 0.36, mats.woodDark, pal);
        crate.position.set(cx, 0, 0.6);
        g.add(crate);
        [-0.14, 0.14].forEach((dx) => {
          const m = new THREE.Mesh(mGeo, pal.melon);
          m.position.set(cx + dx, 0.28, 0.6);
          g.add(m);
        });
      });
    } else if (es.kind === 'tra-sen') {
      // Tea & ceramic showroom: 2-tier back rack of 10 tea tins + 3 teapots + 6 cups + mẹt of pink lotus tea + floor tea crocks
      const teaRack = createCounterRiser(1.62, 0.24, 0.16, mats.woodDark, pal);
      teaRack.position.set(0, gy, -0.08);
      g.add(teaRack);
      [-0.68, -0.4, -0.12, 0.16, 0.44, 0.72].forEach((tx, ti) => {
        const t = new THREE.Mesh(tinGeo, [mats.lacquerRed, mats.gold, mats.celadon, mats.ceramicBlueWhite][ti % 4]);
        t.position.set(tx, gy + 0.28, -0.08);
        g.add(t);
        if (ti % 2 === 0) {
          const topT = new THREE.Mesh(tinGeo, mats.gold);
          topT.scale.setScalar(0.8);
          topT.position.set(tx, gy + 0.47, -0.08);
          g.add(topT);
        }
      });

      const pot = new THREE.Mesh(pal.unitSphere, mats.ceramicBlueWhite);
      pot.scale.setScalar(0.13);
      pot.position.set(-0.62, gy + 0.13, 0.24);
      const pot2 = new THREE.Mesh(pal.unitSphere, mats.celadon);
      pot2.scale.setScalar(0.11);
      pot2.position.set(-0.3, gy + 0.11, 0.24);
      const pot3 = new THREE.Mesh(pal.unitSphere, pal.jug);
      pot3.scale.setScalar(0.1);
      pot3.position.set(0.0, gy + 0.1, 0.22);
      g.add(pot, pot2, pot3);
      for (let c = 0; c < 6; c++) {
        const cup = new THREE.Mesh(pal.unitCyl, c % 2 === 0 ? mats.ceramicBlueWhite : mats.celadon);
        cup.scale.set(0.028, 0.048, 0.028);
        cup.position.set(-0.74 + c * 0.11, gy + 0.025, 0.42);
        g.add(cup);
      }

      // Woven tray of fragrant pink lotus-tea sachets
      const teaMet = createMetTre(0.22, mats);
      teaMet.position.set(0.56, gy, 0.26);
      g.add(teaMet);
      for (let p = 0; p < 7; p++) {
        const ang = (p / 6) * Math.PI * 2;
        const pkg = new THREE.Mesh(pal.unitSphere, p % 2 === 0 ? pal.peachBloom : pal.banhLight);
        pkg.scale.setScalar(0.048);
        pkg.position.set(0.56 + (p < 6 ? Math.cos(ang) * 0.1 : 0), gy + (p < 6 ? 0.06 : 0.11), 0.26 + (p < 6 ? Math.sin(ang) * 0.1 : 0));
        g.add(pkg);
      }

      [-0.84, 0.84].forEach((cx, ci) => {
        const crock = new THREE.Mesh(pal.unitSphere, ci === 0 ? pal.jug : mats.ceramicBlueWhite);
        crock.scale.set(0.16, 0.22, 0.16);
        crock.position.set(cx, 0.2, 0.56);
        g.add(crock);
      });
    } else if (es.kind === 'to-he') {
      // 2-tier bristling display of 18 multi-colored tò he figurines + 6 dough bowls + twin bamboo pinwheels on front posts
      for (let ti = 0; ti < 18; ti++) {
        const row = ti < 10 ? 0 : 1;
        const col = row === 0 ? ti : ti - 10;
        const tx = row === 0 ? -0.78 + col * 0.17 : -0.64 + col * 0.18;
        const tz = row === 0 ? 0.24 - (col % 2) * 0.07 : -0.04;
        const th = (row === 0 ? 0.44 : 0.58) + (ti % 3) * 0.08;
        const stick = new THREE.Mesh(stickGeo, mats.bambooDark);
        stick.position.set(tx, gy + th / 2, tz);
        const topToy = new THREE.Mesh(toyGeo, pal.toHe[ti % pal.toHe.length]);
        topToy.position.set(tx, gy + th, tz);
        const crest = new THREE.Mesh(pal.unitSphere, pal.toHe[(ti + 2) % pal.toHe.length]);
        crest.scale.setScalar(0.032);
        crest.position.set(tx, gy + th + 0.06, tz);
        g.add(stick, topToy, crest);
      }
      for (let d = 0; d < 6; d++) {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.052, 0.055, 8), pal.toHe[d % pal.toHe.length]);
        bowl.position.set(-0.7 + d * 0.28, gy + 0.028, 0.4);
        g.add(bowl);
      }
      // Twin paper pinwheels (chong chóng) mounted on front corner posts
      [-0.86, 0.86].forEach((px, pi) => {
        const pole = new THREE.Mesh(pal.unitCyl, mats.bamboo);
        pole.scale.set(0.01, 0.42, 0.01);
        pole.position.set(px, gy + 0.21, 0.42);
        g.add(pole);
        for (let b = 0; b < 4; b++) {
          const blade = new THREE.Mesh(pal.unitBox, pal.toHe[(b + pi) % pal.toHe.length]);
          blade.scale.set(0.09, 0.028, 0.008);
          blade.rotation.z = (b / 4) * Math.PI * 2 + 0.4;
          blade.position.set(px + Math.cos((b / 4) * Math.PI * 2) * 0.04, gy + 0.42 + Math.sin((b / 4) * Math.PI * 2) * 0.04, 0.44);
          g.add(blade);
        }
      });
    } else if (es.kind === 'li-xi') {
      // 3-tier fanning rack of 22 red & gold lì xì envelopes + mini post banners + calligraphy brush pot + front garland of coin knots
      for (let row = 0; row < 3; row++) {
        const count = 8 - row;
        for (let i = 0; i < count; i++) {
          const env = new THREE.Mesh(envGeo, (i + row) % 4 === 0 ? mats.gold : mats.lixiFront);
          env.position.set(-0.78 + row * 0.1 + i * 0.21, gy + 0.12 + row * 0.14, 0.34 - row * 0.18);
          env.rotation.x = -0.35 + row * 0.06;
          g.add(env);
        }
      }
      [-0.82, 0.82].forEach((bx) => {
        const b = new THREE.Mesh(pal.unitBox, mats.lacquerRed);
        b.scale.set(0.14, 0.82, 0.02);
        b.position.set(bx, 1.32, es.d / 2 - 0.12);
        g.add(b);
      });
      [-0.7, -0.35, 0, 0.35, 0.7].forEach((cx, ci) => {
        const charm = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 5, 10), ci % 2 === 0 ? mats.gold : mats.lacquerRed);
        charm.position.set(cx, postH - 0.34, es.d / 2 + 0.05);
        g.add(charm);
      });
      const giftBox = new THREE.Mesh(pal.unitBox, mats.lacquerRed);
      giftBox.scale.set(0.24, 0.14, 0.18);
      giftBox.position.set(0.76, gy + 0.07, 0.26);
      const giftBox2 = new THREE.Mesh(pal.unitBox, mats.gold);
      giftBox2.scale.set(0.2, 0.12, 0.15);
      giftBox2.position.set(0.76, gy + 0.2, 0.26);
      g.add(giftBox, giftBox2);
    } else if (es.kind === 'non-la') {
      // 4 tall towers of woven nón lá (14 hats!) + 6 hanging hats with colored chin ribbons + floor palm-leaf basket
      [-0.72, -0.24, 0.24, 0.72].forEach((nx, ni) => {
        const count = ni % 2 === 1 ? 4 : 3;
        for (let k = 0; k < count; k++) {
          const cone = new THREE.Mesh(hatGeo, mats.sedgeMat);
          cone.position.set(nx, gy + 0.07 + k * 0.082, 0.2 - (ni % 2) * 0.08);
          g.add(cone);
        }
      });
      [-0.75, -0.38, 0.0, 0.38, 0.75].forEach((hx) => {
        const hang = new THREE.Mesh(hatGeo, mats.sedgeMat);
        hang.position.set(hx, postH - 0.42, -0.26);
        hang.rotation.x = Math.PI / 2 - 0.25;
        g.add(hang);
      });
      const leafBsk = createWovenBasket(0.24, 0.18, 0.24, mats);
      leafBsk.position.set(-0.82, 0, 0.56);
      const leafRolls = new THREE.Mesh(pal.unitCyl, pal.banhLight);
      leafRolls.scale.set(0.15, 0.32, 0.15);
      leafRolls.position.set(-0.82, 0.28, 0.56);
      g.add(leafBsk, leafRolls);
    } else if (es.kind === 'ruou-bau') {
      // 7 terracotta gourd wine jugs + bamboo wine ladle + 6 clay cups on tray + 2 corner floor ceramic wine crocks
      [-0.72, -0.44, -0.16, 0.12, 0.4, 0.68, -0.3].forEach((rx, ri) => {
        const rz = ri === 6 ? -0.06 : ri % 2 === 0 ? 0.26 : 0.04;
        const ryOff = ri === 6 ? 0.14 : 0;
        const jug = new THREE.Mesh(jugGeo, pal.jug);
        jug.scale.set(0.95, 1.25, 0.95);
        jug.position.set(rx, gy + ryOff + 0.18, rz);
        const rib = new THREE.Mesh(ribGeo, mats.lacquerRed);
        rib.rotation.x = Math.PI / 2;
        rib.position.set(rx, gy + ryOff + 0.24, rz);
        g.add(jug, rib);
      });
      for (let c = 0; c < 6; c++) {
        const cup = new THREE.Mesh(pal.unitCyl, mats.clay);
        cup.scale.set(0.032, 0.055, 0.032);
        cup.position.set(-0.56 + c * 0.14, gy + 0.028, 0.42);
        g.add(cup);
      }
      [-0.84, 0.84].forEach((fx) => {
        const crock = new THREE.Mesh(pal.unitSphere, pal.jug);
        crock.scale.set(0.18, 0.24, 0.18);
        crock.position.set(fx, 0.22, 0.56);
        const crate = createWovenBasket(0.2, 0.17, 0.14, mats);
        crate.position.set(fx, 0, 0.56);
        g.add(crock, crate);
      });
    } else if (es.kind === 'huong-tram') {
      // Incense specialty stall: 3 brass urns, 10 stacked red/gold incense boxes on 2 tiers, 5 hanging incense coils, glowing candles, floor bundle basket
      const riser = createCounterRiser(1.5, 0.22, 0.14, mats.woodDark, pal);
      riser.position.set(0, gy, -0.08);
      g.add(riser);
      [-0.62, 0.0, 0.62].forEach((ix) => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.14, 10), mats.gold);
        pot.position.set(ix, gy + 0.07, 0.24);
        g.add(pot);
        for (let k = -2; k <= 2; k++) {
          const inc = new THREE.Mesh(pal.unitCyl, mats.lacquerRed);
          inc.scale.set(0.01, 0.36, 0.01);
          inc.position.set(ix + k * 0.022, gy + 0.26, 0.24);
          inc.rotation.z = -k * 0.13;
          g.add(inc);
        }
      });
      for (let b = 0; b < 8; b++) {
        const box = new THREE.Mesh(pal.unitBox, b % 2 === 0 ? mats.lacquerRed : mats.gold);
        box.scale.set(0.18, 0.09, 0.14);
        box.position.set(-0.62 + (b % 4) * 0.4, gy + 0.19 + Math.floor(b / 4) * 0.095, -0.08);
        g.add(box);
      }
      const bar = createHangingBar(es.w - 0.36, postH - 0.34, 0.22, pal, mats);
      g.add(bar);
      [-0.72, -0.36, 0.0, 0.36, 0.72].forEach((hx, hi) => {
        const coil = new THREE.Mesh(pal.incenseCoilGeo, hi % 2 === 0 ? mats.gold : mats.lacquerRed);
        coil.rotation.x = Math.PI / 2;
        coil.position.set(hx, postH - 0.42, 0.22);
        g.add(coil);
      });
      const fb = createWovenBasket(0.22, 0.17, 0.22, mats);
      fb.position.set(-0.82, 0, 0.56);
      const sticks = new THREE.Mesh(pal.unitCyl, mats.lacquerRed);
      sticks.scale.set(0.11, 0.32, 0.11);
      sticks.position.set(-0.82, 0.28, 0.56);
      g.add(fb, sticks);
    } else {
      // banh-gai / nem-chua / banh-tet / banh-keo: 2 bamboo mẹt trays heaped with 16 wrapped packages + 4 jars + back gift stack + corner floor basket
      const riser = createCounterRiser(1.48, 0.22, 0.14, mats.woodDark, pal);
      riser.position.set(0, gy, -0.08);
      g.add(riser);
      const mainMat = es.label.includes('NEM')
        ? pal.nemChua
        : es.label.includes('TÉT')
        ? pal.banh
        : es.label.includes('KẸO')
        ? pal.candy[1]
        : pal.gai;
      [-0.48, 0.06].forEach((mx, mi) => {
        const met = createMetTre(0.26, mats);
        met.position.set(mx, gy, 0.24);
        g.add(met);
        for (let i = 0; i < 8; i++) {
          const pkg = new THREE.Mesh(pal.unitBox, i % 3 === 0 ? mats.gold : mainMat);
          pkg.scale.set(0.11, 0.08, 0.11);
          pkg.position.set(mx + ((i % 3) - 1) * 0.11, gy + 0.075 + Math.floor(i / 3) * 0.082, 0.24 + ((i + mi) % 2 - 0.5) * 0.09);
          g.add(pkg);
        }
      });
      [-0.6, -0.2, 0.2, 0.6].forEach((jx, ji) => {
        const jar = new THREE.Mesh(pal.unitCyl, ji % 2 === 0 ? mats.ceramicBlueWhite : mats.clay);
        jar.scale.set(0.085, 0.22 - (ji % 2) * 0.04, 0.085);
        jar.position.set(jx, gy + 0.24, -0.08);
        const lid = new THREE.Mesh(pal.unitCyl, mats.lacquerRed);
        lid.scale.set(0.09, 0.025, 0.09);
        lid.position.set(jx, gy + 0.35 - (ji % 2) * 0.04, -0.08);
        g.add(jar, lid);
      });
      const fb = createWovenBasket(0.23, 0.17, 0.22, mats);
      fb.position.set(0.82, 0, 0.56);
      const pile = new THREE.Mesh(pal.unitSphere, mainMat);
      pile.scale.set(0.18, 0.12, 0.18);
      pile.position.set(0.82, 0.24, 0.56);
      g.add(fb, pile);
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

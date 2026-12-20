import * as THREE from 'three';
import type { TetMaterials } from './materials';
import { animateCyclistPedal, animatePersonWalk, createPersonFigure, lerpAngle } from './stalls';

import type { VillageActivityState } from './gameplay';
import { buildOuterCornerLife } from './outerCorners';

export interface VillageLifeHandle {
  peopleGroup: THREE.Group;
  propsGroup: THREE.Group;
  hearthLights: THREE.PointLight[];
  update: (elapsed: number, dt: number) => void;
  setPeopleVisible: (visible: boolean) => void;
  setActivities: (activities: VillageActivityState) => void;
  dispose: () => void;
}

interface RoadEdge {
  id: number;
  a: string;
  b: string;
  curve: THREE.CatmullRomCurve3;
  length: number;
}

interface DirectedEdge {
  edge: RoadEdge;
  dir: 1 | -1; // 1: a -> b, -1: b -> a
  from: string;
  to: string;
}

interface WalkerEntry {
  group: THREE.Group;
  edge: RoadEdge;
  dir: 1 | -1;
  progress: number;
  metersPerSec: number;
  bobPhase: number;
  walkPhase: number;
  curYaw: number;
  lastX: number;
  lastZ: number;
  swayParts: THREE.Object3D[];
}

interface CyclistEntry {
  group: THREE.Group;
  edge: RoadEdge;
  dir: 1 | -1;
  progress: number;
  metersPerSec: number;
  wheels: THREE.Object3D[];
  crankPhase: number;
  curYaw: number;
  lean: number;
  lastX: number;
  lastZ: number;
}

interface SweeperEntry {
  group: THREE.Group;
  broomPivot: THREE.Group;
  baseX: number;
  baseZ: number;
  baseY: number;
  baseRy: number;
  phase: number;
}

interface HearthEntry {
  hearthGroup: THREE.Group;
  tenderWrap: THREE.Group;
  light: THREE.PointLight;
  hasRealLight: boolean;
  fireMeshes: THREE.Mesh[];
  smokeGeo: THREE.BufferGeometry;
  smokeBase: THREE.Vector3;
  tenderGroup: THREE.Group;
  stickPivot: THREE.Group;
  phase: number;
}

interface WrapCrafterEntry {
  group: THREE.Group;
  baseRy: number;
  phase: number;
}

interface GiaoThuaAltarEntry {
  smokeGeo: THREE.BufferGeometry;
  smokeBaseY: number;
  candles: THREE.Sprite[];
  phase: number;
}

interface GiaoThuaWorshipperEntry {
  group: THREE.Group;
  phase: number;
}

interface FireworkWatcherEntry {
  group: THREE.Group;
  baseY: number;
  baseRy: number;
  phase: number;
  role: 'point' | 'cheer' | 'lantern';
  lantern?: THREE.Object3D;
}

interface KidEntry {
  group: THREE.Group;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
  walkPhase: number;
  curYaw: number;
  lastX: number;
  lastZ: number;
  lantern?: THREE.Object3D;
}

interface ChickenEntry {
  group: THREE.Group;
  headPivot: THREE.Group;
  cx: number;
  cz: number;
  r: number;
  phase: number;
  speed: number;
  state: 'pecking' | 'walking';
  timer: number;
  curX: number;
  curZ: number;
  targetX: number;
  targetZ: number;
  curYaw: number;
}

const _pt = new THREE.Vector3();
const _tan = new THREE.Vector3();

function createBambooBroom(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 1.32, 6), mats.bamboo);
  handle.position.y = -0.35;
  handle.rotation.x = 0.25;
  const binding = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.14, 6), mats.bambooDark);
  binding.position.set(0, -0.82, 0.14);
  binding.rotation.x = 0.25;
  const brush = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 8), mats.hay);
  brush.scale.set(1.15, 1.0, 0.36);
  brush.position.set(0, -1.04, 0.2);
  brush.rotation.x = 0.25;
  g.add(handle, binding, brush);
  return g;
}

function createShoulderPole(mats: TetMaterials, cargo: 'leaf' | 'fruit' | 'banh'): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.68, 6), mats.bamboo);
  pole.rotation.z = Math.PI / 2;
  pole.position.y = 0.04;
  g.add(pole);

  const basketGroup = (side: -1 | 1): THREE.Group => {
    const bg = new THREE.Group();
    bg.position.set(side * 0.72, 0.02, 0);
    // Suspension cords
    [-0.14, 0.14].forEach((cz) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.44, 4), mats.hay);
      cord.position.set(0, -0.22, cz * 0.55);
      cord.rotation.x = cz > 0 ? 0.25 : -0.25;
      bg.add(cord);
    });
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.18, 10), mats.weave);
    basket.position.y = -0.46;
    bg.add(basket);
    if (cargo === 'leaf') {
      const pile = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.2, 7), mats.bananaLeaf);
      pile.position.y = -0.32;
      bg.add(pile);
    } else if (cargo === 'fruit') {
      const fMat = new THREE.MeshStandardMaterial({ color: 0xe87b1e, roughness: 0.45 });
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const fr = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 6), fMat);
        fr.position.set(Math.cos(ang) * 0.075, -0.34, Math.sin(ang) * 0.075);
        bg.add(fr);
      }
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 6), fMat);
      top.position.y = -0.28;
      bg.add(top);
    } else {
      const bcMat = mats.bananaLeaf;
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.16), bcMat);
        b.position.set((i - 1) * 0.05, -0.36 + i * 0.055, 0);
        b.rotation.y = i * 0.4;
        bg.add(b);
      }
    }
    return bg;
  };

  g.add(basketGroup(-1), basketGroup(1));
  return g;
}

function createPeachBranchProp(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 1.15, 6), mats.peachBark);
  stem.rotation.x = 0.65;
  stem.position.set(0, 0.28, 0.22);
  g.add(stem);

  const twig1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.52, 5), mats.peachBark);
  twig1.position.set(0.12, 0.46, 0.36);
  twig1.rotation.set(0.4, 0, -0.55);
  g.add(twig1);

  const blossomPositions: Array<[number, number, number, number]> = [
    [0, 0.52, 0.42, 0.12],
    [0.16, 0.62, 0.52, 0.11],
    [-0.1, 0.46, 0.36, 0.1],
    [0.08, 0.38, 0.3, 0.09],
    [-0.04, 0.64, 0.56, 0.1],
    [0.24, 0.54, 0.44, 0.085],
  ];
  blossomPositions.forEach(([x, y, z, r]) => {
    const bl = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mats.peachPetal);
    bl.position.set(x, y, z);
    g.add(bl);
  });
  return g;
}

function createSmallKumquatPot(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.2, 8), mats.clay);
  pot.position.y = 0.1;
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), mats.foliageMid);
  crown.scale.set(0.95, 1.15, 0.95);
  crown.position.y = 0.34;
  const fMat = new THREE.MeshStandardMaterial({ color: 0xf28c20, roughness: 0.38 });
  [
    [0.14, 0.36, 0.1],
    [-0.13, 0.42, 0.08],
    [0.06, 0.28, -0.14],
    [-0.06, 0.48, -0.06],
    [0.12, 0.46, -0.05],
  ].forEach(([x, y, z]) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 5), fMat);
    f.position.set(x, y, z);
    g.add(f);
  });
  g.add(pot, crown);
  return g;
}

function createWateringCan(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const tinMat = new THREE.MeshStandardMaterial({ color: 0x5d7c6a, roughness: 0.42, metalness: 0.55 });
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.22, 10), tinMat);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.26, 6), tinMat);
  spout.position.set(0, 0.05, 0.18);
  spout.rotation.x = 0.95;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 5, 10, Math.PI), mats.iron);
  handle.position.set(0, 0.11, -0.02);
  handle.rotation.y = Math.PI / 2;
  g.add(tank, spout, handle);
  return g;
}

function createTeaSetTable(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.56), mats.woodWarm);
  top.position.y = 0.44;
  top.castShadow = true;
  [-0.34, 0.34].forEach((lx) => {
    [-0.22, 0.22].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), mats.woodDark);
      leg.position.set(lx, 0.22, lz);
      g.add(leg);
    });
  });
  // Ceramic teapot + 3 tiny cups
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mats.ceramicBlueWhite);
  pot.scale.set(1, 0.82, 1);
  pot.position.set(0, 0.53, 0);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mats.ceramicBlueWhite);
  lid.position.set(0, 0.6, 0);
  g.add(top, pot, lid);
  [
    [-0.2, 0.08],
    [0.18, 0.08],
    [0.12, -0.14],
  ].forEach(([cx, cz]) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.05, 8), mats.celadon);
    cup.position.set(cx, 0.495, cz);
    g.add(cup);
  });
  // Twin low wooden stools
  [-0.74, 0.74].forEach((sx) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.34), mats.woodDark);
    bench.position.set(sx, 0.3, 0);
    [-0.14, 0.14].forEach((bx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.28), mats.woodDark);
      leg.position.set(sx + bx, 0.15, 0);
      g.add(leg);
    });
    g.add(bench);
  });
  return g;
}

function createSmallPaperLantern(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 4), mats.bamboo);
  stick.rotation.x = 0.65;
  stick.position.set(0, 0.12, 0.14);
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 4), mats.hay);
  string.position.set(0, 0.14, 0.3);
  const body = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.095, 0),
    new THREE.MeshStandardMaterial({
      color: 0xff6b5a,
      emissive: new THREE.Color(0xff4c24),
      emissiveIntensity: 1.4,
      roughness: 0.42,
    })
  );
  body.position.set(0, 0.02, 0.3);
  g.add(stick, string, body);
  return g;
}

function createBicycle(mats: TetMaterials, rider: THREE.Group): { group: THREE.Group; wheels: THREE.Object3D[] } {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x26443d, roughness: 0.42, metalness: 0.55 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.85 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc2c8cc, roughness: 0.28, metalness: 0.85 });

  const makeWheel = (z: number): THREE.Group => {
    const wg = new THREE.Group();
    wg.position.set(0, 0.34, z);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.026, 6, 18), tireMat);
    tire.rotation.y = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.012, 5, 16), chromeMat);
    rim.rotation.y = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.56, 4), chromeMat);
      sp.rotation.x = (i / 4) * Math.PI;
      wg.add(sp);
    }
    wg.add(tire, rim);
    return wg;
  };

  const wRear = makeWheel(-0.52);
  const wFront = makeWheel(0.52);
  g.add(wRear, wFront);

  // Classic diamond frame
  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 6), frameMat);
  topTube.rotation.x = Math.PI / 2 - 0.1;
  topTube.position.set(0, 0.68, 0.02);
  const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 6), frameMat);
  seatPost.position.set(0, 0.58, -0.2);
  seatPost.rotation.x = -0.22;
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.58, 6), frameMat);
  fork.position.set(0, 0.58, 0.42);
  fork.rotation.x = 0.28;
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.52, 6), chromeMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 0.88, 0.34);
  const rearRack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.38), chromeMat);
  rearRack.position.set(0, 0.68, -0.52);
  // Small glowing dynamo headlamp
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), mats.bulbGlass);
  lamp.position.set(0, 0.72, 0.49);
  // Pink peach branch tied to rear rack
  const branch = createPeachBranchProp(mats);
  branch.position.set(0.05, 0.64, -0.62);
  branch.rotation.x = -0.45;
  branch.scale.setScalar(0.85);
  g.add(topTube, seatPost, fork, handleBar, rearRack, lamp, branch);

  rider.position.set(0, 0.56, -0.14);
  rider.rotation.x = 0.14;
  g.add(rider);

  return { group: g, wheels: [wRear, wFront] };
}

function createChicken(): { group: THREE.Group; headPivot: THREE.Group } {
  const g = new THREE.Group();
  const isBrown = Math.random() > 0.45;
  const bodyMat = new THREE.MeshStandardMaterial({ color: isBrown ? 0x8b4c28 : 0xefe9db, roughness: 0.82 });
  const combMat = new THREE.MeshStandardMaterial({ color: 0xb92c25, roughness: 0.55 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xe6a62c, roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 7), bodyMat);
  body.scale.set(0.85, 0.9, 1.3);
  body.position.y = 0.15;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 5), bodyMat);
  tail.rotation.x = -0.65;
  tail.position.set(0, 0.22, -0.14);
  [-0.04, 0.04].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 4), beakMat);
    leg.position.set(lx, 0.05, 0);
    g.add(leg);
  });
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.2, 0.1);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.058, 7, 6), bodyMat);
  head.position.set(0, 0.05, 0.04);
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.04, 0.055), combMat);
  comb.position.set(0, 0.11, 0.04);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 5), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.04, 0.1);
  headPivot.add(head, comb, beak);
  g.add(body, tail, headPivot);
  return { group: g, headPivot };
}

function buildCookingHearth(
  mats: TetMaterials,
  x: number,
  y: number,
  z: number,
  ry: number,
  phase: number,
  withPointLight: boolean
): { hearthGroup: THREE.Group; entry: HearthEntry } {
  const hg = new THREE.Group();
  hg.position.set(x, y, z);
  hg.rotation.y = ry;

  // 3 dark tripod stones (bếp kiềng đá)
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.3;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), mats.stonePlinth);
    stone.position.set(Math.cos(ang) * 0.34, 0.13, Math.sin(ang) * 0.34);
    stone.scale.set(1.2, 0.9, 1.0);
    hg.add(stone);
  }

  // Firewood logs & glowing ember bed
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.62, 6), mats.woodDark);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i / 4) * Math.PI + 0.25;
    log.position.set(0, 0.06, 0);
    hg.add(log);
  }

  const fireMeshes: THREE.Mesh[] = [];
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xff8c24 });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff5a18 });
  for (let i = 0; i < 4; i++) {
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.08 + (i % 2) * 0.03, 0.28 + (i % 2) * 0.1, 5), i % 2 === 0 ? fireMat : emberMat);
    fl.position.set((Math.sin(i * 2.1) * 0.09), 0.16, Math.cos(i * 1.9) * 0.09);
    hg.add(fl);
    fireMeshes.push(fl);
  }

  // Big hammered aluminum/iron bánh chưng pot (nồi bánh chưng)
  const potMat = new THREE.MeshStandardMaterial({ color: 0x6f7276, roughness: 0.42, metalness: 0.72 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.33, 0.48, 14), potMat);
  pot.position.y = 0.48;
  pot.castShadow = true;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 14), potMat);
  lid.position.y = 0.73;
  const lidKnob = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 5, 10, Math.PI), mats.iron);
  lidKnob.position.y = 0.76;
  hg.add(pot, lid, lidKnob);

  // Small pile of spare firewood beside hearth
  for (let i = 0; i < 4; i++) {
    const fw = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.52, 6), mats.peachBark);
    fw.rotation.z = Math.PI / 2;
    fw.position.set(-0.68, 0.05 + Math.floor(i / 2) * 0.08, (i % 2) * 0.11 - 0.05);
    hg.add(fw);
  }

  // Warm flickering fire pool on ground
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({
      map: mats.glowDiscTex,
      color: 0xff8a2c,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.04;
  hg.add(pool);

  // Local rising steam/smoke particles
  const smokeCount = 14;
  const smokePos = new Float32Array(smokeCount * 3);
  for (let i = 0; i < smokeCount; i++) {
    smokePos[i * 3] = 0;
    smokePos[i * 3 + 1] = 0.76 + (i / smokeCount) * 2.2;
    smokePos[i * 3 + 2] = 0;
  }
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  const smokePts = new THREE.Points(
    smokeGeo,
    new THREE.PointsMaterial({
      map: mats.softDotTex,
      color: 0xd8d2c8,
      size: 0.46,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  hg.add(smokePts);

  // Seated villager tending the fire with a bamboo poker stick
  const tenderGroup = createPersonFigure(
    {
      robeColor: [0x6d3330, 0x3b4836, 0x2c3c52, 0x5c4330][Math.floor(phase) % 4],
      pantsColor: 0x222024,
      hat: phase % 2 < 1 ? 'non-la' : 'bun',
      seated: true,
      scarfColor: 0xc29e6c,
      scale: 0.96,
      castShadow: false,
    },
    mats
  );
  tenderGroup.position.set(0.05, 0, -0.78);
  tenderGroup.rotation.y = 0.05;
  // Low wooden stool
  const stool = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.22), mats.woodDark);
  stool.position.set(0.05, 0.12, -0.82);
  hg.add(stool, tenderGroup);

  const stickPivot = new THREE.Group();
  stickPivot.position.set(0.22, 0.44, -0.58);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.68, 5), mats.bamboo);
  stick.rotation.x = Math.PI / 2 - 0.32;
  stick.position.set(0, -0.1, 0.28);
  stickPivot.add(stick);
  hg.add(stickPivot);

  const light = new THREE.PointLight(0xff7e24, withPointLight ? 10 : 0, 9.5, 1.85);
  light.position.set(x, y + 0.68, z);

  return {
    hearthGroup: hg,
    entry: {
      hearthGroup: hg,
      tenderWrap: hg,
      light,
      hasRealLight: withPointLight,
      fireMeshes,
      smokeGeo,
      smokeBase: new THREE.Vector3(0, 0.78, 0),
      tenderGroup,
      stickPivot,
      phase,
    },
  };
}

function buildWrappingStation(mats: TetMaterials, withBasket: boolean): THREE.Group {
  const g = new THREE.Group();

  // Woven sedge mat (chiếu cói) with crimson cloth edge
  const matMesh = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.024, 1.56), mats.sedgeMat);
  matMesh.position.y = 0.012;
  matMesh.receiveShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.018, 1.62), mats.lacquerRed);
  trim.position.y = 0.008;
  g.add(trim, matMesh);

  // Center bamboo flat tray (mẹt tre)
  const trayRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 6, 18), mats.bamboo);
  trayRim.rotation.x = Math.PI / 2;
  trayRim.position.y = 0.05;
  const trayBase = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.39, 0.024, 16), mats.metTre);
  trayBase.position.y = 0.036;
  g.add(trayRim, trayBase);

  // Stacks of fresh green lá dong
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.012, 0.28), mats.bananaLeaf);
    leaf.position.set(-0.48 + (i % 2) * 0.06, 0.035 + i * 0.014, 0.28 - (i % 2) * 0.05);
    leaf.rotation.y = 0.28 + i * 0.14;
    g.add(leaf);
  }

  // Ceramic bowls with sticky rice (gạo nếp) & yellow mung bean (đậu xanh)
  const riceBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.09, 10), mats.ceramicBlueWhite);
  riceBowl.position.set(0.5, 0.068, 0.26);
  const riceMound = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.72 })
  );
  riceMound.scale.set(1, 0.55, 1);
  riceMound.position.set(0.5, 0.1, 0.26);

  const beanBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.085, 0.08, 10), mats.celadon);
  beanBowl.position.set(0.46, 0.064, -0.22);
  const beanMound = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xe8c448, roughness: 0.68 })
  );
  beanMound.scale.set(1, 0.58, 1);
  beanMound.position.set(0.46, 0.095, -0.22);
  g.add(riceBowl, riceMound, beanBowl, beanMound);

  // Wooden square frame (khuôn gói bánh chưng) & 3 finished green Bánh Chưng with bamboo ties
  const mold = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.24), mats.woodWarm);
  mold.position.set(0.02, 0.082, 0.04);
  const inLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.082, 0.21), mats.bananaLeaf);
  inLeaf.position.set(0.02, 0.088, 0.04);
  g.add(mold, inLeaf);

  const banhPositions: Array<[number, number, number, number]> = [
    [-0.18, 0.085, -0.14, 0.25],
    [-0.24, 0.085, 0.12, -0.18],
    [-0.16, 0.158, -0.02, 0.45],
  ];
  banhPositions.forEach(([bx, by, bz, rot]) => {
    const cake = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.072, 0.19), mats.bananaLeaf);
    cake.position.set(bx, by, bz);
    cake.rotation.y = rot;
    const lat1 = new THREE.Mesh(new THREE.BoxGeometry(0.196, 0.076, 0.014), mats.bamboo);
    lat1.position.set(bx, by, bz);
    lat1.rotation.y = rot;
    const lat2 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.076, 0.196), mats.bamboo);
    lat2.position.set(bx, by, bz);
    lat2.rotation.y = rot;
    g.add(cake, lat1, lat2);
  });

  if (withBasket) {
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.18, 12), mats.weave);
    basket.position.set(-0.72, 0.09, -0.45);
    const stackedCake = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.075, 0.2), mats.bananaLeaf);
    stackedCake.position.set(-0.72, 0.2, -0.45);
    g.add(basket, stackedCake);
  }

  return g;
}

function buildGiaoThuaAltar(mats: TetMaterials, phase: number): {
  group: THREE.Group;
  entry: GiaoThuaAltarEntry;
} {
  const g = new THREE.Group();

  // Traditional wooden offering table covered with festive crimson cloth
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.06, 0.62), mats.woodDark);
  top.position.y = 0.78;
  top.castShadow = true;
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.032, 0.66), mats.lacquerRed);
  cloth.position.y = 0.805;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.025), mats.lacquerRed);
  apron.position.set(0, 0.62, 0.315);
  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.035, 0.03), mats.gold);
  goldTrim.position.set(0, 0.46, 0.318);
  g.add(top, cloth, apron, goldTrim);

  [-0.44, 0.44].forEach((lx) => {
    [-0.24, 0.24].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.76, 0.065), mats.woodDark);
      leg.position.set(lx, 0.38, lz);
      g.add(leg);
    });
  });

  // Brass incense burner (bát hương) in center back with 3 glowing-tip incense sticks
  const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.13, 12), mats.gold);
  burner.position.set(0, 0.885, -0.06);
  g.add(burner);

  const stickMat = new THREE.MeshBasicMaterial({ color: 0xa43a2a });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xff5422 });
  [-0.028, 0, 0.028].forEach((sx, idx) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.28, 4), stickMat);
    st.position.set(sx, 1.07, -0.06);
    st.rotation.z = (idx - 1) * 0.12;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 5, 4), tipMat);
    tip.position.set(sx - (idx - 1) * 0.016, 1.21, -0.06);
    g.add(st, tip);
  });

  // Five-fruit platter (mâm ngũ quả) & bright red xôi gấc + bánh chưng
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.045, 12), mats.ceramicBlueWhite);
  platter.position.set(-0.28, 0.84, 0.04);
  const pomelo = new THREE.Mesh(
    new THREE.SphereGeometry(0.078, 8, 7),
    new THREE.MeshStandardMaterial({ color: 0xd9c23b, roughness: 0.5 })
  );
  pomelo.position.set(-0.28, 0.91, 0.03);
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xeb781e, roughness: 0.42 });
  [-0.36, -0.2, -0.28].forEach((fx, fi) => {
    const fr = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 5), orangeMat);
    fr.position.set(fx, 0.885, fi === 2 ? 0.12 : 0.02);
    g.add(fr);
  });
  const xoiPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.035, 12), mats.celadon);
  xoiPlate.position.set(0.28, 0.835, 0.05);
  const xoiMound = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xc92c22, roughness: 0.6 })
  );
  xoiMound.scale.set(1, 0.65, 1);
  xoiMound.position.set(0.28, 0.875, 0.05);
  g.add(platter, pomelo, xoiPlate, xoiMound);

  // Twin red altar candles with warm halo glow sprites
  const candles: THREE.Sprite[] = [];
  [-0.41, 0.41].forEach((cx) => {
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.052, 0.08, 8), mats.gold);
    holder.position.set(cx, 0.86, 0.14);
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6),
      new THREE.MeshStandardMaterial({ color: 0xbf2424, roughness: 0.45 })
    );
    stick.position.set(cx, 0.96, 0.14);
    const flame = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.glowDiscTex,
        color: 0xffb348,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    flame.position.set(cx, 1.06, 0.14);
    flame.scale.set(0.24, 0.28, 1);
    g.add(holder, stick, flame);
    candles.push(flame);
  });

  // Gentle fragrant incense smoke rising above brass burner
  const smokeCount = 12;
  const smokeBaseY = 1.22;
  const smokePos = new Float32Array(smokeCount * 3);
  for (let i = 0; i < smokeCount; i++) {
    smokePos[i * 3] = 0;
    smokePos[i * 3 + 1] = smokeBaseY + (i / smokeCount) * 1.4;
    smokePos[i * 3 + 2] = -0.06;
  }
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  const smokePts = new THREE.Points(
    smokeGeo,
    new THREE.PointsMaterial({
      map: mats.softDotTex,
      color: 0xe6e0ea,
      size: 0.28,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    })
  );
  g.add(smokePts);

  return {
    group: g,
    entry: {
      smokeGeo,
      smokeBaseY,
      candles,
      phase,
    },
  };
}

/**
 * Populates the entire surrounding Northern Vietnamese village with lively, authentic Tết life:
 * cooking bánh chưng hearths in house courtyards, front-yard wrapping mats (28-29 Tết),
 * Giao Thừa outdoor incense altars & firework watching crowds (19h Đêm 30 - 04h Mùng 1),
 * sweepers, tea-drinking elders, shoulder-pole carriers, cyclists, kids, and pecking chickens.
 */
export function buildVillageLife(
  mats: TetMaterials,
  heightAt: (x: number, z: number) => number
): VillageLifeHandle {
  const peopleGroup = new THREE.Group();
  peopleGroup.name = 'village-life-people';
  const propsGroup = new THREE.Group();
  propsGroup.name = 'village-life-props';

  const hearthLights: THREE.PointLight[] = [];
  const hearths: HearthEntry[] = [];
  const wrapCrafters: WrapCrafterEntry[] = [];
  const giaoThuaAltars: GiaoThuaAltarEntry[] = [];
  const giaoThuaWorshippers: GiaoThuaWorshipperEntry[] = [];
  const fireworkWatchers: FireworkWatcherEntry[] = [];

  // Time-of-day sub-groups toggled smoothly by setActivities()
  const wrappingPropsGroup = new THREE.Group();
  const wrappingPeopleGroup = new THREE.Group();
  const giaoThuaPropsGroup = new THREE.Group();
  const giaoThuaPeopleGroup = new THREE.Group();
  const fireworkCrowdGroup = new THREE.Group();
  const sweepersGroup = new THREE.Group();
  const teaEldersGroup = new THREE.Group();
  const kidsGroup = new THREE.Group();
  const fieldWorkersGroup = new THREE.Group();
  const outerCorners = buildOuterCornerLife(mats, heightAt);
  propsGroup.add(wrappingPropsGroup, giaoThuaPropsGroup, outerCorners.propsGroup);
  peopleGroup.add(
    wrappingPeopleGroup,
    giaoThuaPeopleGroup,
    fireworkCrowdGroup,
    sweepersGroup,
    teaEldersGroup,
    kidsGroup,
    fieldWorkersGroup,
    outerCorners.peopleGroup
  );

  let boilingActive = false;
  let wrappingActive = false;
  let giaoThuaActive = false;
  let watchingFireworksActive = false;
  let sweepersActive = true;
  let kidsActive = true;
  let teaEldersActive = true;
  let fieldWorkersActive = true;

  const sweepers: SweeperEntry[] = [];
  const walkers: WalkerEntry[] = [];
  const cyclists: CyclistEntry[] = [];
  const kids: KidEntry[] = [];
  const chickens: ChickenEntry[] = [];
  const idleBreathe: Array<{ group: THREE.Group; phase: number; baseScale: number }> = [];
  const bobbers: Array<{ obj: THREE.Object3D; phase: number; amp: number; speed: number; baseY: number }> = [];

  // Realistic muted Northern winter coat colors
  const winterCoats = [
    0x6e2d2d, // burgundy
    0x2c3e52, // navy indigo
    0x3b4d37, // moss olive
    0x594230, // chestnut brown
    0x43414b, // charcoal slate
    0x855c32, // ochre wool
    0x6e4f48, // dusty plum-brown
    0x2f4b4a, // deep teal
    0x7c3e2c, // brick rust
    0x3d3834, // dark umber
  ];
  const kidCoats = [0xb33831, 0xd48e2c, 0x3b6e8a, 0x4c7c48, 0xc25b6e, 0x8d4f33];

  const makeCurve = (pts: Array<[number, number]>, closed = false): THREE.CatmullRomCurve3 =>
    new THREE.CatmullRomCurve3(
      pts.map(([px, pz]) => new THREE.Vector3(px, heightAt(px, pz), pz)),
      closed
    );

  /* ---------- 1. Glowing House-Front Bánh Chưng Hearths (4 Yards) ---------- */
  const hearthLocations: Array<{ x: number; z: number; ry: number; phase: number; realLight: boolean }> = [
    { x: -17.6, z: 5.5, ry: 1.5, phase: 0.4, realLight: false },
    { x: 17.8, z: -1.8, ry: -1.45, phase: 1.7, realLight: false },
    { x: -15.4, z: -10.8, ry: 0.58, phase: 2.9, realLight: false },
    { x: 11.4, z: 10.6, ry: -2.18, phase: 4.1, realLight: false },
    // Far outer village house courtyards (35m-44m)
    { x: -39.2, z: 12.2, ry: 1.48, phase: 0.9, realLight: false },
    { x: 39.2, z: 12.5, ry: -1.48, phase: 2.2, realLight: false },
    { x: -25.4, z: 39.2, ry: 3.0, phase: 3.6, realLight: false },
  ];
  hearthLocations.forEach((loc, idx) => {
    const y = heightAt(loc.x, loc.z);
    const { hearthGroup, entry } = buildCookingHearth(mats, loc.x, y, loc.z, loc.ry, loc.phase, loc.realLight);
    if (idx < 4) {
      // Cooling bamboo tray with freshly boiled Bánh Chưng beside house courtyard hearths
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.12, 10), mats.weave);
      basket.position.set(0.7, 0.06, -0.35);
      const cake = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.072, 0.19), mats.bananaLeaf);
      cake.position.set(0.7, 0.14, -0.35);
      cake.rotation.y = 0.35;
      hearthGroup.add(basket, cake);
    }
    propsGroup.add(hearthGroup);
    // Keep hearth tender inside peopleGroup so crowd toggle works cleanly
    hearthGroup.remove(entry.tenderGroup);
    hearthGroup.remove(entry.stickPivot);
    const tenderWrap = new THREE.Group();
    tenderWrap.position.set(loc.x, y, loc.z);
    tenderWrap.rotation.y = loc.ry;
    tenderWrap.add(entry.tenderGroup, entry.stickPivot);
    peopleGroup.add(tenderWrap);
    entry.tenderWrap = tenderWrap;
    hearths.push(entry);
    if (loc.realLight) hearthLights.push(entry.light);
  });

  /* ---------- 1b. Front-Yard Gói Bánh Chưng Mats (Active on 28 & 29 Tết) ---------- */
  const wrappingLocations: Array<{ x: number; z: number; ry: number }> = [
    { x: -17.4, z: 7.8, ry: 1.48 },
    { x: 18.0, z: 4.8, ry: -1.52 },
  ];
  wrappingLocations.forEach((loc, sIdx) => {
    const y = heightAt(loc.x, loc.z);
    const station = buildWrappingStation(mats, true);
    station.position.set(loc.x, y, loc.z);
    station.rotation.y = loc.ry;
    wrappingPropsGroup.add(station);

    const craftersGroup = new THREE.Group();
    craftersGroup.position.set(loc.x, y, loc.z);
    craftersGroup.rotation.y = loc.ry;
    const seatSpecs: Array<{ x: number; z: number; ry: number; hat: 'bun' | 'non-la' | 'khan-dong'; grandma?: boolean }> = [
      { x: 0.02, z: -0.68, ry: 0.05, hat: 'bun', grandma: true },
      { x: -0.64, z: 0.14, ry: 1.38, hat: 'non-la' },
      { x: 0.66, z: 0.18, ry: -1.42, hat: 'khan-dong' },
    ];
    seatSpecs.forEach((sp, cIdx) => {
      const fig = createPersonFigure(
        {
          robeColor: winterCoats[(sIdx * 3 + cIdx) % winterCoats.length],
          pantsColor: 0x222026,
          hat: sp.hat,
          seated: true,
          face: sp.grandma ? 'grandma' : undefined,
          flowerClip: sp.grandma,
          scarfColor: 0xd0b08a,
          styleSeed: sIdx * 11 + cIdx + 2,
          scale: 0.96,
          castShadow: false,
        },
        mats
      );
      fig.position.set(sp.x, 0.03, sp.z);
      fig.rotation.y = sp.ry;
      craftersGroup.add(fig);
      wrapCrafters.push({ group: fig, baseRy: sp.ry, phase: sIdx * 1.9 + cIdx * 1.25 });
    });
    wrappingPeopleGroup.add(craftersGroup);
  });

  /* ---------- 1c. Outdoor Cúng Giao Thừa Incense Altars (Đêm 30 Tết >= 17h .. Mùng 1 < 5h) ---------- */
  const giaoThuaLocations: Array<{ x: number; z: number; ry: number; yAdd?: number }> = [
    { x: -17.0, z: -1.6, ry: 1.48 },
    { x: 17.4, z: -3.2, ry: -1.48 },
    { x: -2.4, z: -8.6, ry: 0.22, yAdd: 0.08 },
  ];
  giaoThuaLocations.forEach((loc, idx) => {
    const y = heightAt(loc.x, loc.z) + (loc.yAdd ?? 0);
    const { group: altarGroup, entry } = buildGiaoThuaAltar(mats, idx * 1.7);
    altarGroup.position.set(loc.x, y, loc.z);
    altarGroup.rotation.y = loc.ry;
    giaoThuaPropsGroup.add(altarGroup);
    giaoThuaAltars.push(entry);

    const worshipWrap = new THREE.Group();
    worshipWrap.position.set(loc.x, y, loc.z);
    worshipWrap.rotation.y = loc.ry;
    [-0.3, 0.32].forEach((ox, wIdx) => {
      const person = createPersonFigure(
        {
          robeColor: wIdx === 0 ? 0x7c1f24 : 0x2a3b56,
          pantsColor: 0x1e1d24,
          hat: wIdx === 0 ? 'khan-dong' : 'bun',
          beard: wIdx === 0 && idx % 2 === 0,
          face: wIdx === 1 ? 'grandma' : undefined,
          scarfColor: 0xe2b866,
          styleSeed: idx * 9 + wIdx + 5,
          scale: 0.96,
          castShadow: false,
        },
        mats
      );
      person.position.set(ox, 0, 1.02);
      person.rotation.y = Math.PI; // facing the altar (-Z local)
      worshipWrap.add(person);
      giaoThuaWorshippers.push({ group: person, phase: idx * 1.4 + wIdx * 0.7 });
    });
    giaoThuaPeopleGroup.add(worshipWrap);
  });

  /* ---------- 1d. Đêm 30 Conversation Huddles (Túm tụm nói chuyện đón Giao Thừa) ---------- */
  const watcherSpots: Array<{
    x: number;
    z: number;
    cx: number;
    cz: number;
    yAdd?: number;
    role: 'point' | 'cheer' | 'lantern';
    kid?: boolean;
  }> = [
    // Sân Đình forecourt cozy huddle
    { x: -1.15, z: -5.3, cx: -0.1, cz: -5.2, role: 'lantern' },
    { x: -0.55, z: -6.15, cx: -0.1, cz: -5.2, role: 'point' },
    { x: 0.55, z: -6.05, cx: -0.1, cz: -5.2, role: 'cheer' },
    { x: 1.0, z: -5.15, cx: -0.1, cz: -5.2, role: 'lantern' },
    { x: 0.35, z: -4.25, cx: -0.1, cz: -5.2, role: 'point' },
    { x: -0.55, z: -4.35, cx: -0.1, cz: -5.2, role: 'cheer', kid: true },
    // Ao Sen bank chatting circle
    { x: 7.75, z: 1.85, cx: 8.5, cz: 2.25, role: 'point' },
    { x: 8.55, z: 1.35, cx: 8.5, cz: 2.25, role: 'lantern' },
    { x: 9.3, z: 2.25, cx: 8.5, cz: 2.25, role: 'cheer' },
    { x: 8.35, z: 3.1, cx: 8.5, cz: 2.25, role: 'cheer', kid: true },
    // Brick Avenue inside Cổng Làng chatting circle
    { x: -1.0, z: 13.7, cx: 0.05, cz: 13.85, role: 'lantern' },
    { x: -0.25, z: 12.95, cx: 0.05, cz: 13.85, role: 'point' },
    { x: 0.85, z: 13.25, cx: 0.05, cz: 13.85, role: 'cheer' },
    { x: 0.95, z: 14.35, cx: 0.05, cz: 13.85, role: 'lantern' },
    { x: -0.2, z: 14.65, cx: 0.05, cz: 13.85, role: 'point', kid: true },
  ];
  watcherSpots.forEach((ws, idx) => {
    const y = heightAt(ws.x, ws.z) + (ws.yAdd ?? 0);
    const scale = ws.kid ? 0.72 : 0.96;
    const person = createPersonFigure(
      {
        robeColor: ws.kid ? kidCoats[idx % kidCoats.length] : winterCoats[(idx * 3 + 1) % winterCoats.length],
        pantsColor: 0x201f26,
        hat: ws.kid ? (idx % 2 === 0 ? 'bun' : 'twin-buns') : idx % 3 === 0 ? 'khan-dong' : idx % 3 === 1 ? 'bun' : 'non-la',
        scarfColor: 0xdfb86e,
        styleSeed: idx * 13 + 7,
        scale,
        castShadow: false,
      },
      mats
    );
    let lant: THREE.Object3D | undefined;
    if (ws.role === 'lantern') {
      lant = createSmallPaperLantern(mats);
      lant.position.set(0.22, 0.56, 0.16);
      person.add(lant);
    }
    const ry = Math.atan2(ws.cx - ws.x, ws.cz - ws.z);
    person.position.set(ws.x, y, ws.z);
    person.rotation.y = ry;
    fireworkCrowdGroup.add(person);
    fireworkWatchers.push({
      group: person,
      baseY: y,
      baseRy: ry,
      phase: idx * 0.95,
      role: ws.role,
      lantern: lant,
    });
  });

  /* ---------- 2. Courtyard Sweepers (Quét sân đón Tết) ---------- */
  const sweeperSpots: Array<[number, number, number, number]> = [
    [-3.2, -8.4, 0.4, 0.3], // Sân Đình west
    [-17.4, -2.5, 1.4, 1.4], // West two-story house yard
    [18.2, 6.4, -1.5, 2.6], // East 3-bay house yard
    [-9.6, 21.8, 2.8, 3.8], // South-west cottage yard
    [9.4, 21.6, -2.8, 5.0], // South-east cottage yard
    // Far outer house yards (West, East, South, NW, NE)
    [-39.4, -0.5, 1.6, 1.1],
    [39.4, -0.2, -1.6, 2.3],
    [-9.5, 39.6, 3.1, 3.4],
    [9.8, 39.6, -3.1, 4.7],
    [-28.0, 20.0, 3.0, 0.8],
    [28.0, 20.0, -3.0, 2.9],
  ];
  sweeperSpots.forEach(([sx, sz, ry, phase], idx) => {
    const y = heightAt(sx, sz) + (Math.abs(sx) < 6 && sz < -6 ? 0.08 : 0);
    const fig = createPersonFigure(
      {
        robeColor: winterCoats[(idx * 2 + 1) % winterCoats.length],
        pantsColor: 0x242228,
        hat: idx % 2 === 0 ? 'non-la' : 'bun',
        scarfColor: 0xc2b298,
        scale: 0.96,
        castShadow: false,
      },
      mats
    );
    const broomPivot = new THREE.Group();
    broomPivot.position.set(0.2, 0.72, 0.16);
    const broom = createBambooBroom(mats);
    broomPivot.add(broom);
    fig.add(broomPivot);
    fig.position.set(sx, y, sz);
    fig.rotation.y = ry;
    sweepersGroup.add(fig);
    sweepers.push({ group: fig, broomPivot, baseX: sx, baseZ: sz, baseY: y, baseRy: ry, phase });
  });

  /* ---------- 3. Seated Tea-Drinking Elders (Uống trà đàm đạo) ---------- */
  const teaSpots: Array<{ x: number; z: number; ry: number; yAdd?: number }> = [
    { x: -11.4, z: 10.6, ry: 2.1 }, // Front of SW house
    { x: 15.8, z: -10.6, ry: -0.6 }, // Front of NE house
    { x: -9.8, z: -6.9, ry: 0.9 }, // Under Cây Đa shade
    // Far outer village yards
    { x: -39.2, z: -0.8, ry: 1.55 },
    { x: 39.2, z: 12.2, ry: -1.48 },
    { x: 26.2, z: 39.2, ry: -3.0 },
  ];
  teaSpots.forEach((ts, idx) => {
    const y = heightAt(ts.x, ts.z) + (ts.yAdd ?? 0);
    const tbl = createTeaSetTable(mats);
    tbl.position.set(ts.x, y, ts.z);
    tbl.rotation.y = ts.ry;
    propsGroup.add(tbl);

    const pairWrap = new THREE.Group();
    pairWrap.position.set(ts.x, y, ts.z);
    pairWrap.rotation.y = ts.ry;
    [-0.74, 0.74].forEach((sideX, sIdx) => {
      const elder = createPersonFigure(
        {
          robeColor: winterCoats[(idx * 3 + sIdx + 4) % winterCoats.length],
          pantsColor: 0x201e24,
          hat: sIdx === 0 ? 'khan-dong' : 'bun',
          seated: true,
          beard: sIdx === 0,
          glasses: sIdx === 0 && idx % 2 === 0,
          face: sIdx === 1 ? 'grandma' : undefined,
          flowerClip: sIdx === 1,
          styleSeed: idx * 7 + sIdx + 3,
          scarfColor: 0xa89274,
          scale: 0.98,
          castShadow: false,
        },
        mats
      );
      elder.position.set(sideX, 0.04, 0);
      elder.rotation.y = sideX < 0 ? Math.PI / 2 : -Math.PI / 2;
      pairWrap.add(elder);
      idleBreathe.push({ group: elder, phase: idx * 2.1 + sIdx * 1.4, baseScale: 0.98 });
    });
    teaEldersGroup.add(pairWrap);
  });

  /* ---------- 4. Connected Village Road-Graph Random Roaming (Walkers & Cyclists) ---------- */
  const roadNodes: Record<string, [number, number]> = {
    center_s: [0, 10.6],
    south_jct: [0, 20.4],
    south_mid: [0, 38.0],
    south_end: [0, 55.0],
    w_plaza: [-2.8, -5.8],
    e_plaza: [2.8, -5.8],
    w_well: [-15.4, -5.6],
    e_pond: [16.8, -6.2],
    w_south_spur: [-17.2, 16.2],
    e_south_spur: [17.2, 16.2],
    w_outer: [-36.0, -5.4],
    e_outer: [37.0, -5.0],
    w_sw: [-36.0, 18.0],
    e_se: [36.0, 18.0],
    w_farsw: [-36.0, 38.0],
    e_farse: [36.0, 38.0],
    w_nw: [-32.5, -18.5],
    e_ne: [32.5, -18.5],
    n_mid: [0, -22.0],
    n_far: [1.5, -60.0],
    w_far: [-57.0, 1.5],
    e_far: [57.0, 2.0],
    w_ring_far: [-48.0, 18.0],
    e_ring_far: [48.0, 18.0],
    sw_far: [-42.0, 38.0],
    se_far: [42.0, 38.0],
  };

  const roadEdges: RoadEdge[] = [];
  const adj = new Map<string, DirectedEdge[]>();
  const addAdj = (node: string, de: DirectedEdge) => {
    const list = adj.get(node);
    if (list) list.push(de);
    else adj.set(node, [de]);
  };
  const addEdge = (a: string, b: string, mids: Array<[number, number]> = []) => {
    const curve = makeCurve([roadNodes[a], ...mids, roadNodes[b]], false);
    const edge: RoadEdge = { id: roadEdges.length, a, b, curve, length: Math.max(2, curve.getLength()) };
    roadEdges.push(edge);
    addAdj(a, { edge, dir: 1, from: a, to: b });
    addAdj(b, { edge, dir: -1, from: b, to: a });
  };

  // Main N-S brick avenue
  addEdge('south_end', 'south_mid', [[0, 46]]);
  addEdge('south_mid', 'south_jct', [[0, 28]]);
  addEdge('south_jct', 'center_s', [[0, 16.6]]);
  // West village lane
  addEdge('w_plaza', 'w_well', [[-6.6, -5.2], [-10.6, -4.8]]);
  addEdge('w_well', 'w_outer', [[-24.0, -7.2]]);
  addEdge('w_outer', 'w_far', [[-48.0, -2.5]]);
  // East village lane
  addEdge('e_plaza', 'e_pond', [[7.4, -5.4], [12.2, -5.6]]);
  addEdge('e_pond', 'e_outer', [[25.0, -7.0]]);
  addEdge('e_outer', 'e_far', [[49.0, -2.0]]);
  // South ring road
  addEdge('w_ring_far', 'w_sw');
  addEdge('w_sw', 'w_south_spur', [[-26.0, 16.4]]);
  addEdge('w_south_spur', 'south_jct', [[-8.5, 19.2]]);
  addEdge('south_jct', 'e_south_spur', [[8.5, 19.2]]);
  addEdge('e_south_spur', 'e_se', [[26.0, 16.4]]);
  addEdge('e_se', 'e_ring_far');
  // Far-south cross-paddy lane
  addEdge('sw_far', 'w_farsw');
  addEdge('w_farsw', 'south_mid', [[-24.0, 37.5]]);
  addEdge('south_mid', 'e_farse', [[24.0, 37.5]]);
  addEdge('e_farse', 'se_far');
  // Inner side spurs
  addEdge('w_south_spur', 'w_well', [[-16.2, 7.6], [-14.8, 1.2]]);
  addEdge('e_south_spur', 'e_pond', [[16.6, 8.2], [15.8, 1.5]]);
  // Outer West & East scenic dike lanes
  addEdge('w_farsw', 'w_sw');
  addEdge('w_sw', 'w_outer', [[-36.5, 4.0]]);
  addEdge('w_outer', 'w_nw');
  addEdge('e_farse', 'e_se');
  addEdge('e_se', 'e_outer', [[36.5, 4.0]]);
  addEdge('e_outer', 'e_ne');
  // North back-village lane & hill trail
  addEdge('w_nw', 'n_mid', [[-18.0, -20.5], [-6.5, -22.0]]);
  addEdge('n_mid', 'e_ne', [[6.5, -22.0], [18.0, -20.5]]);
  addEdge('n_mid', 'n_far', [[-3.5, -31.0], [2.5, -42.0], [-2.0, -54.0]]);

  // Boundary dead-end nodes where travellers can enter/exit toward neighboring villages
  const boundaryNodes = ['south_end', 'n_far', 'w_far', 'e_far', 'w_ring_far', 'e_ring_far', 'sw_far', 'se_far', 'center_s', 'w_plaza', 'e_plaza'];

  const pickNextDirectedEdge = (currentEdge: RoadEdge, currentDir: 1 | -1): { edge: RoadEdge; dir: 1 | -1; teleported: boolean } => {
    const arrivedNode = currentDir === 1 ? currentEdge.b : currentEdge.a;
    const options = adj.get(arrivedNode) ?? [];
    const nonBack = options.filter((o) => o.edge.id !== currentEdge.id);
    if (nonBack.length > 0) {
      const picked = nonBack[Math.floor(Math.random() * nonBack.length)];
      return { edge: picked.edge, dir: picked.dir, teleported: false };
    }
    // Dead-end village boundary: 55% chance to re-enter randomly from a different outer road
    if (Math.random() < 0.55) {
      const otherEntries = boundaryNodes.filter((n) => n !== arrivedNode);
      const spawnNode = otherEntries[Math.floor(Math.random() * otherEntries.length)];
      const spawnOpts = adj.get(spawnNode);
      if (spawnOpts && spawnOpts.length > 0) {
        const picked = spawnOpts[Math.floor(Math.random() * spawnOpts.length)];
        return { edge: picked.edge, dir: picked.dir, teleported: true };
      }
    }
    // Otherwise turn smoothly around inward
    return { edge: currentEdge, dir: (currentDir === 1 ? -1 : 1) as 1 | -1, teleported: false };
  };

  // Randomly pick distinct starting road segments covering the whole 360° village
  const shuffledEdgeOrder = (seedOffset: number): number[] => {
    const arr = roadEdges.map((_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.abs(Math.sin((i + 1) * 12.9898 + seedOffset * 78.233) * 43758.5453)) % (i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };

  const carrierOrder = shuffledEdgeOrder(3);
  const carrierCargos: Array<'leaf' | 'fruit' | 'banh'> = ['leaf', 'fruit', 'banh'];
  for (let idx = 0; idx < 14; idx++) {
    const edge = roadEdges[carrierOrder[idx % carrierOrder.length]];
    const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const progress = 0.12 + Math.random() * 0.76;
    const person = createPersonFigure(
      { robeColor: winterCoats[idx % winterCoats.length], pantsColor: 0x222024, hat: 'non-la', scarfColor: 0xcbb692, scale: 0.96, castShadow: false },
      mats
    );
    const pole = createShoulderPole(mats, carrierCargos[idx % carrierCargos.length]);
    pole.position.set(0, 0.88, 0);
    person.add(pole);
    peopleGroup.add(person);

    const initT = dir === 1 ? progress : 1 - progress;
    edge.curve.getPointAt(initT, _pt);
    edge.curve.getTangentAt(initT, _tan);
    const initYaw = Math.atan2(_tan.x * dir, _tan.z * dir);
    person.position.set(_pt.x, heightAt(_pt.x, _pt.z), _pt.z);
    person.rotation.y = initYaw;

    walkers.push({
      group: person,
      edge,
      dir,
      progress,
      metersPerSec: 1.05 + Math.random() * 0.32,
      bobPhase: idx * 1.3,
      walkPhase: idx * 1.3,
      curYaw: initYaw,
      lastX: _pt.x,
      lastZ: _pt.z,
      swayParts: [pole],
    });
  }

  /* ---------- 5. Villagers Walking Randomly Across Village with Peach Branches & Kumquat Pots ---------- */
  const flowerOrder = shuffledEdgeOrder(17);
  const flowerProps: Array<'peach' | 'quat' | 'none'> = ['peach', 'quat', 'none'];
  const flowerHats: Array<'non-la' | 'bun' | 'khan-dong'> = ['bun', 'khan-dong', 'non-la'];
  for (let idx = 0; idx < 17; idx++) {
    const edge = roadEdges[flowerOrder[idx % flowerOrder.length]];
    const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const progress = 0.1 + Math.random() * 0.8;
    const prop = flowerProps[idx % flowerProps.length];
    const person = createPersonFigure(
      { robeColor: winterCoats[(idx + 4) % winterCoats.length], pantsColor: 0x222026, hat: flowerHats[idx % flowerHats.length], scarfColor: 0xd0b08a, scale: 0.96, castShadow: false },
      mats
    );
    const swayParts: THREE.Object3D[] = [];
    if (prop === 'peach') {
      const br = createPeachBranchProp(mats);
      br.position.set(0.24, 0.74, 0.02);
      person.add(br);
      swayParts.push(br);
    } else if (prop === 'quat') {
      const pot = createSmallKumquatPot(mats);
      pot.position.set(0, 0.62, 0.28);
      person.add(pot);
    }
    peopleGroup.add(person);

    const initT = dir === 1 ? progress : 1 - progress;
    edge.curve.getPointAt(initT, _pt);
    edge.curve.getTangentAt(initT, _tan);
    const initYaw = Math.atan2(_tan.x * dir, _tan.z * dir);
    person.position.set(_pt.x, heightAt(_pt.x, _pt.z), _pt.z);
    person.rotation.y = initYaw;

    walkers.push({
      group: person,
      edge,
      dir,
      progress,
      metersPerSec: 1.15 + Math.random() * 0.35,
      bobPhase: idx * 1.15 + 0.5,
      walkPhase: idx * 1.15,
      curYaw: initYaw,
      lastX: _pt.x,
      lastZ: _pt.z,
      swayParts,
    });
  }

  /* ---------- 6. Village Cyclists Randomly Roaming the Entire Road Network (Xe đạp Thống Nhất) ---------- */
  const cyclistOrder = shuffledEdgeOrder(41);
  // Filter to longer outer/ring road segments so cyclists have smooth scenic rides
  const bikeEdges = cyclistOrder.map((i) => roadEdges[i]).filter((e) => e.length >= 10);
  const bikePool = bikeEdges.length > 0 ? bikeEdges : roadEdges;
  for (let idx = 0; idx < 7; idx++) {
    const edge = bikePool[idx % bikePool.length];
    const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const progress = 0.1 + Math.random() * 0.75;
    const rider = createPersonFigure(
      { robeColor: winterCoats[(idx * 2 + 1) % winterCoats.length], pantsColor: 0x1d1e24, hat: 'khan-dong', seated: true, scarfColor: 0xc29864, scale: 0.92, castShadow: false },
      mats
    );
    const bike = createBicycle(mats, rider);
    peopleGroup.add(bike.group);

    const initT = dir === 1 ? progress : 1 - progress;
    edge.curve.getPointAt(initT, _pt);
    edge.curve.getTangentAt(initT, _tan);
    const initYaw = Math.atan2(_tan.x * dir, _tan.z * dir);
    bike.group.position.set(_pt.x, heightAt(_pt.x, _pt.z), _pt.z);
    bike.group.rotation.y = initYaw;

    cyclists.push({
      group: bike.group,
      edge,
      dir,
      progress,
      metersPerSec: 2.65 + Math.random() * 0.75,
      wheels: bike.wheels,
      crankPhase: idx * 1.1,
      curYaw: initYaw,
      lean: 0,
      lastX: _pt.x,
      lastZ: _pt.z,
    });
  }

  /* ---------- 7. Well & Lotus Pond Workers (Giếng nước & Ao sen) ---------- */
  // 7a. Drawing water at Giếng Nước (-7.5, 0, -6.5)
  const wellDrawer = createPersonFigure(
    { robeColor: winterCoats[2], pantsColor: 0x222026, hat: 'non-la', scarfColor: 0xbda888, scale: 0.96, castShadow: false },
    mats
  );
  wellDrawer.position.set(-6.15, 0.18, -5.85);
  wellDrawer.rotation.y = -2.1;
  fieldWorkersGroup.add(wellDrawer);
  bobbers.push({ obj: wellDrawer, phase: 0.4, amp: 0.04, speed: 2.6, baseY: 0.18 });

  // 7b. Rinsing lá dong in a red basin beside the well stone trough
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.18, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xa6342c, roughness: 0.45 })
  );
  basin.position.set(-5.7, 0.25, -6.8);
  const leavesInBasin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.22), mats.bananaLeaf);
  leavesInBasin.position.set(-5.7, 0.34, -6.8);
  propsGroup.add(basin, leavesInBasin);
  const washer = createPersonFigure(
    { robeColor: winterCoats[0], pantsColor: 0x232026, hat: 'bun', seated: true, scarfColor: 0xd0b08a, scale: 0.95, castShadow: false },
    mats
  );
  washer.position.set(-5.25, 0.18, -6.9);
  washer.rotation.y = -1.65;
  fieldWorkersGroup.add(washer);
  bobbers.push({ obj: washer, phase: 1.8, amp: 0.025, speed: 3.2, baseY: 0.18 });

  // 7c. Pond bank angler holding a bamboo fishing rod overlooking Ao Sen (11.6, 0, -0.4)
  const angler = createPersonFigure(
    { robeColor: winterCoats[3], pantsColor: 0x242126, hat: 'non-la', seated: true, scale: 0.95, castShadow: false },
    mats
  );
  angler.position.set(10.0, 0.02, 2.35);
  angler.rotation.y = 2.4;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 2.45, 5), mats.bamboo);
  rod.rotation.x = 1.05;
  rod.position.set(0.18, 0.62, 1.0);
  angler.add(rod);
  fieldWorkersGroup.add(angler);
  idleBreathe.push({ group: angler, phase: 0.9, baseScale: 0.95 });

  // 7d. Villager standing on Ao Sen north bank rinsing greens
  const pondHelper = createPersonFigure(
    { robeColor: winterCoats[7], pantsColor: 0x201e24, hat: 'non-la', scarfColor: 0xc8a882, scale: 0.94, castShadow: false },
    mats
  );
  pondHelper.position.set(12.2, 0.02, -3.55);
  pondHelper.rotation.y = -0.3;
  fieldWorkersGroup.add(pondHelper);
  bobbers.push({ obj: pondHelper, phase: 3.1, amp: 0.03, speed: 2.2, baseY: 0.02 });

  /* ---------- 8. Gardeners Watering Kitchen Beds & Front-Yard Neighbors ---------- */
  const gardenSpots: Array<{ x: number; z: number; ry: number; water?: boolean }> = [
    { x: -23.2, z: 7.4, ry: -1.5, water: true },
    { x: 23.4, z: 6.8, ry: 1.5, water: true },
    { x: -24.2, z: 1.9, ry: 1.48 }, // west far cottage yard
    { x: 24.4, z: 1.8, ry: -1.48 }, // east far cottage yard
    { x: -16.8, z: -3.2, ry: 1.2 }, // outside laterite gate arch
    { x: 17.0, z: -3.0, ry: -1.2 }, // outside east gate arch
    // Paddy field farmers tending the expanded rice fields on West, East, and South sides!
    { x: -34.5, z: 8.5, ry: 0.8, water: true },
    { x: 35.0, z: 7.5, ry: -0.9, water: true },
    { x: -18.5, z: 33.5, ry: 0.4, water: true },
    { x: 18.8, z: 34.0, ry: -0.5, water: true },
    // Wide outer paddy field farmers (West, East, South, NW, NE)
    { x: -46.5, z: 6.2, ry: 1.2, water: true },
    { x: -48.0, z: 24.5, ry: 0.6, water: false },
    { x: 46.5, z: 6.2, ry: -1.2, water: true },
    { x: 48.0, z: 24.5, ry: -0.6, water: false },
    { x: -14.2, z: 49.5, ry: 0.2, water: true },
    { x: 14.5, z: 49.8, ry: -0.2, water: true },
    { x: -47.0, z: -12.0, ry: 0.9, water: false },
    { x: 47.0, z: -12.0, ry: -0.9, water: false },
  ];
  gardenSpots.forEach((gs, idx) => {
    const y = heightAt(gs.x, gs.z);
    const p = createPersonFigure(
      {
        robeColor: winterCoats[(idx + 3) % winterCoats.length],
        pantsColor: 0x222026,
        hat: idx % 2 === 0 ? 'non-la' : 'bun',
        scarfColor: 0xc8ae8c,
        scale: 0.95,
        castShadow: false,
      },
      mats
    );
    if (gs.water) {
      const can = createWateringCan(mats);
      can.position.set(0.24, 0.56, 0.24);
      p.add(can);
    }
    p.position.set(gs.x, y, gs.z);
    p.rotation.y = gs.ry;
    fieldWorkersGroup.add(p);
    bobbers.push({ obj: p, phase: idx * 1.4, amp: 0.028, speed: 2.1, baseY: y });
  });

  /* ---------- 9. Playful Village Children Running Around Sân Đình, Cây Đa & Yards ---------- */
  const kidConfigs: Array<{ cx: number; cz: number; rx: number; rz: number; speed: number; lantern: boolean; yAdd?: number }> = [
    { cx: 2.6, cz: -8.6, rx: 1.6, rz: 1.1, speed: 1.35, lantern: true, yAdd: 0.08 },
    { cx: 2.6, cz: -8.6, rx: 1.6, rz: 1.1, speed: 1.35, lantern: false, yAdd: 0.08 },
    { cx: -10.8, cz: -6.4, rx: 1.5, rz: 1.0, speed: 1.15, lantern: true },
    { cx: -18.2, cz: 3.4, rx: 1.4, rz: 0.95, speed: 1.25, lantern: false },
    { cx: 18.4, cz: 2.8, rx: 1.3, rz: 1.1, speed: 1.1, lantern: true },
    { cx: 0.0, cz: 14.2, rx: 1.8, rz: 0.85, speed: 1.2, lantern: true },
    // Playful kids in far outer village hamlets
    { cx: -39.0, cz: 5.5, rx: 1.6, rz: 1.2, speed: 1.15, lantern: true },
    { cx: 39.2, cz: 5.8, rx: 1.5, rz: 1.2, speed: 1.12, lantern: false },
    { cx: -14.0, cz: 41.0, rx: 1.7, rz: 1.0, speed: 1.22, lantern: true },
    { cx: 14.5, cz: 41.2, rx: 1.6, rz: 1.0, speed: 1.18, lantern: false },
    { cx: -28.0, cz: -19.5, rx: 1.5, rz: 1.1, speed: 1.1, lantern: true },
    { cx: 28.0, cz: -19.5, rx: 1.5, rz: 1.1, speed: 1.15, lantern: false },
  ];
  kidConfigs.forEach((kc, idx) => {
    const kid = createPersonFigure(
      {
        robeColor: kidCoats[idx % kidCoats.length],
        pantsColor: 0x262630,
        hat: idx % 2 === 0 ? 'bun' : 'twin-buns',
        scale: 0.68,
        castShadow: false,
      },
      mats
    );
    let lant: THREE.Object3D | undefined;
    if (kc.lantern) {
      lant = createSmallPaperLantern(mats);
      lant.position.set(0.22, 0.52, 0.14);
      kid.add(lant);
    }
    kidsGroup.add(kid);
    const kInitX = kc.cx + Math.cos(idx * 1.65) * kc.rx;
    const kInitZ = kc.cz + Math.sin(idx * 1.65) * kc.rz;
    kids.push({
      group: kid,
      cx: kc.cx,
      cz: kc.cz,
      rx: kc.rx,
      rz: kc.rz,
      speed: kc.speed,
      phase: idx * 1.65,
      walkPhase: idx * 0.9,
      curYaw: 0,
      lastX: kInitX,
      lastZ: kInitZ,
      lantern: lant,
    });
  });

  /* ---------- 10. Free-Roaming Pecking Chickens Near Haystacks & Thatch Yards ---------- */
  const chickenClusters: Array<[number, number, number]> = [
    [-18.0, 4.4, 1.1],
    [-18.5, 4.8, 1.0],
    [11.2, 13.8, 1.0],
    [11.8, 14.2, 0.9],
    [-7.8, 24.4, 1.1],
    [-8.3, 24.8, 1.0],
    // Far outer chickens near rice paddy haystacks
    [-38.8, 11.4, 1.2],
    [-39.4, 11.8, 1.1],
    [39.2, 11.6, 1.2],
    [39.8, 12.1, 1.0],
    [-18.8, 30.8, 1.1],
    [19.2, 30.6, 1.1],
  ];
  chickenClusters.forEach(([cx, cz, r], idx) => {
    const c = createChicken();
    const y = heightAt(cx, cz);
    c.group.position.set(cx, y, cz);
    propsGroup.add(c.group);
    const startAng = idx * 1.7;
    chickens.push({
      group: c.group,
      headPivot: c.headPivot,
      cx,
      cz,
      r,
      phase: idx * 1.4,
      speed: 0.55 + (idx % 3) * 0.15,
      state: idx % 2 === 0 ? 'pecking' : 'walking',
      timer: 1.2 + (idx % 4) * 0.6,
      curX: cx,
      curZ: cz,
      targetX: cx + Math.cos(startAng) * r * 0.6,
      targetZ: cz + Math.sin(startAng) * r * 0.6,
      curYaw: startAng,
    });
  });

  function update(elapsed: number, dt: number) {
    // Update cooking hearths ONLY when Luộc Bánh Chưng is active (28, 29, daytime 30 Tết)
    if (boilingActive) {
      for (let i = 0; i < hearths.length; i++) {
        const h = hearths[i];
        if (h.hasRealLight) {
          h.light.intensity = 9.2 + Math.sin(elapsed * 8.2 + h.phase) * 1.8 + Math.sin(elapsed * 13.7 + h.phase) * 0.9;
        }
        for (let f = 0; f < h.fireMeshes.length; f++) {
          const fm = h.fireMeshes[f];
          fm.scale.y = 0.85 + Math.sin(elapsed * 11 + f * 1.7 + h.phase) * 0.25;
        }
        h.stickPivot.rotation.x = Math.sin(elapsed * 1.8 + h.phase) * 0.18;
        h.stickPivot.rotation.y = Math.cos(elapsed * 1.2 + h.phase) * 0.14;
        h.tenderGroup.scale.y = 0.96 * (1 + Math.sin(elapsed * 2.1 + h.phase) * 0.015);

        const spArr = h.smokeGeo.attributes.position as THREE.BufferAttribute;
        for (let s = 0; s < spArr.count; s++) {
          let sy = spArr.getY(s) + dt * (0.42 + (s % 4) * 0.07);
          if (sy > h.smokeBase.y + 2.3) sy = h.smokeBase.y;
          const dy = sy - h.smokeBase.y;
          const gustX = 0.08 + Math.sin(elapsed * 0.65 + h.phase) * 0.14;
          const gustZ = Math.cos(elapsed * 0.48 + h.phase * 0.7) * 0.08;
          spArr.setXYZ(
            s,
            gustX * dy + Math.sin(elapsed * 1.25 + s * 0.8 + h.phase) * (0.04 + dy * 0.08),
            sy,
            gustZ * dy + Math.cos(elapsed * 1.05 + s * 0.7 + h.phase) * (0.04 + dy * 0.08)
          );
        }
        spArr.needsUpdate = true;
      }
    }

    // Update Giao Thừa outdoor altars (flickering candles + rising fragrant incense smoke)
    if (giaoThuaActive) {
      for (let i = 0; i < giaoThuaAltars.length; i++) {
        const ga = giaoThuaAltars[i];
        for (let c = 0; c < ga.candles.length; c++) {
          const fl = ga.candles[c];
          const flick = 0.9 + Math.sin(elapsed * 11.4 + ga.phase + c * 2.1) * 0.14;
          fl.scale.set(0.24 * flick, 0.28 * flick, 1);
        }
        const spArr = ga.smokeGeo.attributes.position as THREE.BufferAttribute;
        for (let s = 0; s < spArr.count; s++) {
          let sy = spArr.getY(s) + dt * (0.34 + (s % 3) * 0.05);
          if (sy > ga.smokeBaseY + 1.45) sy = ga.smokeBaseY;
          const dy = sy - ga.smokeBaseY;
          spArr.setXYZ(
            s,
            Math.sin(elapsed * 1.3 + s * 0.9 + ga.phase) * (0.02 + dy * 0.09),
            sy,
            -0.06 + Math.cos(elapsed * 1.05 + s * 0.7 + ga.phase) * (0.02 + dy * 0.07)
          );
        }
        spArr.needsUpdate = true;
      }
    }

    const updateChickens = () => {
      for (let i = 0; i < chickens.length; i++) {
        const ck = chickens[i];
        ck.timer -= dt;
        if (ck.state === 'pecking') {
          const peckWave = Math.sin(elapsed * 9.5 + ck.phase);
          ck.headPivot.rotation.x = Math.max(0, peckWave) * 0.72;
          ck.headPivot.rotation.y = Math.sin(elapsed * 2.2 + ck.phase) * 0.28;
          if (ck.timer <= 0) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 0.2 + Math.random() * ck.r * 0.75;
            ck.targetX = ck.cx + Math.cos(ang) * rad;
            ck.targetZ = ck.cz + Math.sin(ang) * rad;
            ck.state = 'walking';
            ck.timer = 2.0 + Math.random() * 1.6;
          }
        } else {
          const dx = ck.targetX - ck.curX;
          const dz = ck.targetZ - ck.curZ;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.08 || ck.timer <= 0) {
            ck.state = 'pecking';
            ck.timer = 1.6 + Math.random() * 2.2;
            ck.headPivot.rotation.x = 0.2;
          } else {
            const step = Math.min(dist, ck.speed * 0.85 * dt);
            ck.curX += (dx / dist) * step;
            ck.curZ += (dz / dist) * step;
            const desiredYaw = Math.atan2(dx, dz);
            ck.curYaw = lerpAngle(ck.curYaw, desiredYaw, Math.min(1, dt * 8));
            const hop = Math.abs(Math.sin(elapsed * 12 + ck.phase)) * 0.025;
            ck.group.position.set(ck.curX, heightAt(ck.curX, ck.curZ) + hop, ck.curZ);
            ck.group.rotation.y = ck.curYaw;
            ck.headPivot.rotation.x = 0.08 + Math.sin(elapsed * 12 + ck.phase) * 0.14;
            ck.headPivot.rotation.y = 0;
          }
        }
      }
    };

    if (!peopleGroup.visible) {
      updateChickens();
      return;
    }

    // Courtyard sweepers rhythmic sweeping motion with subtle wind-free natural lean
    if (sweepersActive) {
      for (let i = 0; i < sweepers.length; i++) {
        const sw = sweepers[i];
        const swing = Math.sin(elapsed * 2.6 + sw.phase);
        sw.broomPivot.rotation.z = swing * 0.42;
        sw.broomPivot.rotation.y = swing * 0.18;
        sw.group.rotation.y = lerpAngle(sw.group.rotation.y, sw.baseRy + swing * 0.16, 0.15);
        sw.group.position.x = sw.baseX + Math.sin(elapsed * 0.45 + sw.phase) * 0.42;
        sw.group.position.z = sw.baseZ + Math.cos(elapsed * 0.35 + sw.phase) * 0.28;
        sw.group.position.y = sw.baseY + Math.abs(swing) * 0.014;
        animatePersonWalk(sw.group, elapsed * 3.2 + sw.phase, 0.26);
      }
    }

    // Walkers roaming randomly across connected village roads with right-hand lanes & lively leg strides
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      if (!w.group.visible) continue;
      w.progress += (w.metersPerSec * dt) / w.edge.length;
      let teleported = false;
      if (w.progress >= 1) {
        const next = pickNextDirectedEdge(w.edge, w.dir);
        w.edge = next.edge;
        w.dir = next.dir;
        w.progress = 0.005;
        teleported = next.teleported;
      }

      const t = w.dir === 1 ? Math.min(1, w.progress) : Math.max(0, 1 - w.progress);
      w.edge.curve.getPointAt(t, _pt);
      w.edge.curve.getTangentAt(t, _tan);

      // Right-hand lane lateral offset so oncoming walkers pass side-by-side cleanly
      const fx = _tan.x * w.dir;
      const fz = _tan.z * w.dir;
      const rx = -fz;
      const rz = fx;
      const laneOffset = 0.42;
      const wx = _pt.x + rx * laneOffset;
      const wz = _pt.z + rz * laneOffset;

      const ds = teleported ? 0 : Math.hypot(wx - w.lastX, wz - w.lastZ);
      w.lastX = wx;
      w.lastZ = wz;
      w.walkPhase += Math.max(dt * 6.0, Math.min(0.45, ds * 4.8));

      const desiredYaw = Math.atan2(fx, fz);
      w.curYaw = teleported ? desiredYaw : lerpAngle(w.curYaw, desiredYaw, Math.min(1, dt * 6.8));
      const wy = heightAt(wx, wz) + Math.abs(Math.sin(w.walkPhase)) * 0.036;
      w.group.position.set(wx, wy, wz);
      w.group.rotation.y = w.curYaw;
      animatePersonWalk(w.group, w.walkPhase, 0.96);

      // Local spatial wind gust sweeping shoulder poles & peach blossoms
      const gust = Math.sin(elapsed * 0.85 + wx * 0.14) * 0.045;
      for (let s = 0; s < w.swayParts.length; s++) {
        w.swayParts[s].rotation.z = Math.sin(w.walkPhase * 0.65) * 0.055 + gust;
      }
    }

    // Cyclists roaming randomly across the road network with exact wheel rolling, turn lean & circular pedaling
    for (let i = 0; i < cyclists.length; i++) {
      const cy = cyclists[i];
      if (!cy.group.visible) continue;
      cy.progress += (cy.metersPerSec * dt) / cy.edge.length;
      let teleported = false;
      if (cy.progress >= 1) {
        const next = pickNextDirectedEdge(cy.edge, cy.dir);
        cy.edge = next.edge;
        cy.dir = next.dir;
        cy.progress = 0.005;
        teleported = next.teleported;
      }

      const t = cy.dir === 1 ? Math.min(1, cy.progress) : Math.max(0, 1 - cy.progress);
      cy.edge.curve.getPointAt(t, _pt);
      cy.edge.curve.getTangentAt(t, _tan);

      const fx = _tan.x * cy.dir;
      const fz = _tan.z * cy.dir;
      const rx = -fz;
      const rz = fx;
      const laneOffset = 0.56;
      const bx = _pt.x + rx * laneOffset;
      const bz = _pt.z + rz * laneOffset;

      const ds = teleported ? 0 : Math.hypot(bx - cy.lastX, bz - cy.lastZ);
      cy.lastX = bx;
      cy.lastZ = bz;

      const desiredYaw = Math.atan2(fx, fz);
      let yawDiff = desiredYaw - cy.curYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      cy.curYaw = teleported ? desiredYaw : lerpAngle(cy.curYaw, desiredYaw, Math.min(1, dt * 5.2));
      const targetLean = teleported ? 0 : Math.max(-0.24, Math.min(0.24, -yawDiff * 1.8));
      cy.lean += (targetLean - cy.lean) * Math.min(1, dt * 6);

      cy.group.position.set(bx, heightAt(bx, bz), bz);
      cy.group.rotation.y = cy.curYaw;
      cy.group.rotation.z = cy.lean;

      // Exact rolling rotation: dTheta = ds / wheelRadius (r = 0.32m)
      const wheelDelta = ds / 0.32;
      for (let w = 0; w < cy.wheels.length; w++) {
        cy.wheels[w].rotation.x += wheelDelta;
      }
      cy.crankPhase += Math.max(dt * 4.5, wheelDelta * 0.62);
      const rider = cy.group.children[cy.group.children.length - 1];
      if (rider instanceof THREE.Group) {
        animateCyclistPedal(rider, cy.crankPhase, cy.lean);
      }
    }

    // Playful children running joyfully around courtyards with lively strides & smooth turns
    if (kidsActive) {
      for (let i = 0; i < kids.length; i++) {
        const k = kids[i];
        const t = elapsed * k.speed + k.phase;
        const nx = k.cx + Math.cos(t) * k.rx;
        const nz = k.cz + Math.sin(t) * k.rz;
        const ds = Math.hypot(nx - k.lastX, nz - k.lastZ);
        k.lastX = nx;
        k.lastZ = nz;
        k.walkPhase += Math.max(dt * 8.2, Math.min(0.55, ds * 4.8));
        const dx = -Math.sin(t) * k.rx;
        const dz = Math.cos(t) * k.rz;
        const desiredYaw = Math.atan2(dx, dz);
        k.curYaw = lerpAngle(k.curYaw, desiredYaw, Math.min(1, dt * 8));
        const yAdd = Math.abs(nx) < 6 && nz < -6 ? 0.08 : 0;
        k.group.position.set(nx, heightAt(nx, nz) + yAdd + Math.abs(Math.sin(k.walkPhase)) * 0.055, nz);
        k.group.rotation.y = k.curYaw;
        animatePersonWalk(k.group, k.walkPhase, 1.25);
        if (k.lantern) k.lantern.rotation.z = Math.sin(elapsed * 5.2 + k.phase) * 0.14;
      }
    }

    // Subtle idle breathing & arm-driven chores (scooping, rinsing, watering instead of full-body bobbing!)
    if (teaEldersActive || fieldWorkersActive) {
      for (let i = 0; i < idleBreathe.length; i++) {
        const b = idleBreathe[i];
        if (!b.group.visible) continue;
        const parent = b.group.parent;
        if (parent && (!parent.visible || (parent.parent && !parent.parent.visible))) continue;
        b.group.scale.y = b.baseScale * (1 + Math.sin(elapsed * 2.0 + b.phase) * 0.016);
      }
    }
    if (fieldWorkersActive) {
      for (let i = 0; i < bobbers.length; i++) {
        const b = bobbers[i];
        const chore = Math.sin(elapsed * b.speed + b.phase);
        b.obj.position.y = b.baseY + Math.max(0, chore) * b.amp * 0.4;
        b.obj.rotation.x = 0.06 + chore * 0.07;
        const limbs = b.obj.userData.limbs as { armL: THREE.Group | null; armR: THREE.Group | null } | undefined;
        if (limbs) {
          if (limbs.armR) limbs.armR.rotation.x = -0.72 + chore * 0.34;
          if (limbs.armL) limbs.armL.rotation.x = -0.58 - chore * 0.24;
        }
      }
    }

    // Day-specific NPC animations (Gói Bánh Chưng, Cúng Giao Thừa, Xem Pháo Hoa)
    if (wrappingActive) {
      for (let i = 0; i < wrapCrafters.length; i++) {
        const wc = wrapCrafters[i];
        const fold = Math.sin(elapsed * 2.5 + wc.phase);
        wc.group.rotation.x = 0.14 + Math.max(0, fold) * 0.1;
        wc.group.rotation.y = wc.baseRy + Math.cos(elapsed * 1.4 + wc.phase) * 0.12;
        const limbs = wc.group.userData.limbs as { armL: THREE.Group | null; armR: THREE.Group | null } | undefined;
        if (limbs) {
          if (limbs.armL) limbs.armL.rotation.x = -0.92 + fold * 0.24;
          if (limbs.armR) limbs.armR.rotation.x = -0.92 - fold * 0.24;
        }
      }
    }

    if (giaoThuaActive) {
      for (let i = 0; i < giaoThuaWorshippers.length; i++) {
        const gw = giaoThuaWorshippers[i];
        const bowCycle = Math.max(0, Math.sin(elapsed * 1.35 + gw.phase));
        gw.group.rotation.x = 0.05 + bowCycle * 0.28;
        const limbs = gw.group.userData.limbs as { armL: THREE.Group | null; armR: THREE.Group | null } | undefined;
        if (limbs) {
          if (limbs.armL) {
            limbs.armL.rotation.x = -1.25 - bowCycle * 0.18;
            limbs.armL.rotation.z = -0.22;
          }
          if (limbs.armR) {
            limbs.armR.rotation.x = -1.25 - bowCycle * 0.18;
            limbs.armR.rotation.z = 0.22;
          }
        }
      }
    }

    if (watchingFireworksActive) {
      for (let i = 0; i < fireworkWatchers.length; i++) {
        const fw = fireworkWatchers[i];
        const talk = Math.sin(elapsed * 2.6 + fw.phase);
        const nod = Math.sin(elapsed * 1.6 + fw.phase * 1.3);
        fw.group.position.y = fw.baseY + (fw.role === 'cheer' ? Math.max(0, talk) * 0.028 : 0);
        fw.group.rotation.y = fw.baseRy + Math.sin(elapsed * 0.95 + fw.phase) * 0.24;
        fw.group.rotation.x = Math.max(0, nod) * 0.07;
        const limbs = fw.group.userData.limbs as { armL: THREE.Group | null; armR: THREE.Group | null } | undefined;
        if (limbs) {
          if (fw.role === 'point') {
            if (limbs.armR) {
              limbs.armR.rotation.x = -0.68 + talk * 0.28;
              limbs.armR.rotation.z = -0.08;
            }
            if (limbs.armL) limbs.armL.rotation.x = -0.32 - talk * 0.15;
          } else if (fw.role === 'cheer') {
            if (limbs.armL) limbs.armL.rotation.x = -0.58 + talk * 0.24;
            if (limbs.armR) limbs.armR.rotation.x = -0.58 - talk * 0.24;
          } else if (limbs.armR) {
            limbs.armR.rotation.x = -0.78 + Math.sin(elapsed * 2.1 + fw.phase) * 0.12;
          }
        }
        if (fw.lantern) {
          fw.lantern.rotation.z = Math.sin(elapsed * 2.8 + fw.phase) * 0.12;
        }
      }
    }

    // Free-roaming pecking chickens with start-stop state machine
    updateChickens();
    // Multi-generational activities across far outer village corners
    outerCorners.update(elapsed);
  }

  function setPeopleVisible(visible: boolean) {
    peopleGroup.visible = visible;
  }

  function setActivities(activities: VillageActivityState) {
    wrappingActive = activities.wrappingBanhChung;
    boilingActive = activities.boilingBanhChung;
    giaoThuaActive = activities.giaoThuaOffering;
    watchingFireworksActive = activities.watchingFireworks;
    sweepersActive = activities.showSweepers;
    kidsActive = activities.showPlayingKids;
    teaEldersActive = activities.showTeaElders;
    fieldWorkersActive = activities.showFieldWorkers;

    wrappingPropsGroup.visible = wrappingActive;
    wrappingPeopleGroup.visible = wrappingActive;
    giaoThuaPropsGroup.visible = giaoThuaActive;
    giaoThuaPeopleGroup.visible = giaoThuaActive;
    fireworkCrowdGroup.visible = watchingFireworksActive;
    sweepersGroup.visible = sweepersActive;
    kidsGroup.visible = kidsActive;
    teaEldersGroup.visible = teaEldersActive;
    fieldWorkersGroup.visible = fieldWorkersActive;
    outerCorners.setSchedule(activities.dayId, activities.hour);

    const activeWalkers = Math.round(walkers.length * activities.villageRoadRatio);
    for (let i = 0; i < walkers.length; i++) {
      walkers[i].group.visible = i < activeWalkers;
    }
    const activeCyclists = Math.round(cyclists.length * activities.villageRoadRatio);
    for (let i = 0; i < cyclists.length; i++) {
      cyclists[i].group.visible = i < activeCyclists;
    }

    for (let i = 0; i < hearths.length; i++) {
      const h = hearths[i];
      h.hearthGroup.visible = boilingActive;
      h.tenderWrap.visible = boilingActive;
      if (!boilingActive && h.hasRealLight) {
        h.light.intensity = 0;
      }
    }
  }

  // Default initial activities match 27 Tết 16:00 (wrapping & Giao Thừa hidden until active days)
  setActivities({
    dayId: '27-tet',
    hour: 16,
    timePeriod: 'afternoon',
    timePeriodLabel: 'Buổi chiều',
    crowdLevelLabel: 'Chợ đông đúc',
    wrappingBanhChung: false,
    boilingBanhChung: false,
    giaoThuaOffering: false,
    watchingFireworks: false,
    fireworksAllowed: false,
    marketCrowdRatio: 1.0,
    marketShopperRatio: 1.0,
    villageRoadRatio: 0.96,
    showMarketVendors: true,
    showIndoorFamily: true,
    showSweepers: true,
    showTeaElders: true,
    showPlayingKids: true,
    showFieldWorkers: true,
    activityLabels: ['Phiên chợ chiều đông nhất ngày'],
  });

  function dispose() {
    hearths.forEach((h) => h.smokeGeo.dispose());
    giaoThuaAltars.forEach((ga) => ga.smokeGeo.dispose());
    outerCorners.dispose();
  }

  return {
    peopleGroup,
    propsGroup,
    hearthLights,
    update,
    setPeopleVisible,
    setActivities,
    dispose,
  };
}

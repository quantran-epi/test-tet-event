import * as THREE from 'three';
import { buildChibiVillager, type ChibiOptions } from './chibi';
import type { TetMaterials } from './materials';

export interface OuterCornerZone {
  id: string;
  label: string;
  x: number;
  z: number;
  kind:
    | 'chess'
    | 'shuttlecock'
    | 'kite'
    | 'family'
    | 'youth-greet'
    | 'taichi'
    | 'snack-cart'
    | 'bench-chat'
    | 'dike-farmers'
    | 'far-kids';
}

/**
 * Pure world-space anchors for far-corner multi-generational village life vignettes.
 * Placed safely outside all `nearHouseConfigs` footprints and central market stalls.
 */
export const OUTER_CORNER_ZONES: OuterCornerZone[] = [
  // Cờ tướng (ông cụ & người xem)
  { id: 'chess-nw', label: 'Bàn cờ tướng Tây Bắc', x: -24.2, z: -16.5, kind: 'chess' },
  { id: 'chess-ne', label: 'Bàn cờ tướng Đông Bắc', x: 24.5, z: -16.2, kind: 'chess' },
  // Đá cầu (thiếu niên & trẻ nhỏ)
  { id: 'shuttle-e', label: 'Đá cầu phía Đông', x: 25.0, z: -7.8, kind: 'shuttlecock' },
  { id: 'shuttle-w', label: 'Đá cầu phía Tây', x: -25.0, z: -8.2, kind: 'shuttlecock' },
  // Thả diều cánh đồng xa
  { id: 'kite-nw', label: 'Thả diều cánh đồng Tây Bắc', x: -36.5, z: -14.5, kind: 'kite' },
  { id: 'kite-ne', label: 'Thả diều cánh đồng Đông Bắc', x: 36.5, z: -14.5, kind: 'kite' },
  // Gia đình 3 thế hệ (ông bà, bố mẹ, cháu nhỏ)
  { id: 'family-sw', label: 'Gia đình 3 thế hệ Tây Nam', x: -19.5, z: 22.8, kind: 'family' },
  { id: 'family-se', label: 'Gia đình 3 thế hệ Đông Nam', x: 19.5, z: 22.8, kind: 'family' },
  { id: 'family-s', label: 'Gia đình 3 thế hệ đường Nam', x: 0.0, z: 36.5, kind: 'family' },
  // Nhóm thanh niên chúc Tết
  { id: 'youth-sw', label: 'Thanh niên chúc Tết Nam Tây', x: -5.5, z: 30.8, kind: 'youth-greet' },
  { id: 'youth-se', label: 'Thanh niên chúc Tết Nam Đông', x: 5.8, z: 30.8, kind: 'youth-greet' },
  // Các cụ tập dưỡng sinh / Thái cực quyền
  { id: 'taichi-w', label: 'Các cụ tập dưỡng sinh bãi Tây', x: -34.2, z: -1.8, kind: 'taichi' },
  // Gánh quà quê (bà cụ bán hàng, mẹ dắt con nhỏ)
  { id: 'snack-e', label: 'Gánh quà quê bãi Đông', x: 34.5, z: 2.2, kind: 'snack-cart' },
  // Ghế băng già trẻ trò chuyện góc xa
  { id: 'bench-sw', label: 'Ghế băng trò chuyện Tây Nam', x: -34.8, z: 12.8, kind: 'bench-chat' },
  { id: 'bench-se', label: 'Ghế băng trò chuyện Đông Nam', x: 34.8, z: 12.8, kind: 'bench-chat' },
  // Bác nông dân trò chuyện bên đê & góc ruộng xa
  { id: 'farmer-nw', label: 'Nông dân đê Bắc Tây', x: -15.5, z: -24.5, kind: 'dike-farmers' },
  { id: 'farmer-ne', label: 'Nông dân đê Bắc Đông', x: 15.5, z: -24.5, kind: 'dike-farmers' },
  { id: 'farmer-sw', label: 'Nông dân ruộng xa Tây Nam', x: -35.0, z: 33.5, kind: 'dike-farmers' },
  { id: 'farmer-se', label: 'Nông dân ruộng xa Đông Nam', x: 35.0, z: 33.5, kind: 'dike-farmers' },
  // Đôi trẻ nhỏ chơi lồng đèn góc xa
  { id: 'kids-sw', label: 'Trẻ em rước đèn góc Nam Tây', x: -17.5, z: 37.0, kind: 'far-kids' },
  { id: 'kids-se', label: 'Trẻ em rước đèn góc Nam Đông', x: 17.5, z: 37.0, kind: 'far-kids' },
];

export interface OuterCornerSchedule {
  showTaiChi: boolean;
  showElderTeaChat: boolean;
  showKites: boolean;
  showLanternKids: boolean;
  showDaytimeSocial: boolean;
  showDayFarmers: boolean;
  showYouthGreet: boolean;
}

/**
 * Culturally authentic schedule for outer-corner activities:
 * - Dưỡng sinh / Thái cực quyền: early morning only (05:00-08:59), never Đêm 30 night.
 * - Các cụ uống trà kể chuyện Tết: daytime/afternoon/evening when not exercising (rest late night).
 * - Thả diều giấy: daylight only (07:00-17:29).
 * - Trẻ em rước đèn lồng: late afternoon & evening (16:00-21:59, and until 01:59 on Giao Thừa).
 * - Cờ tướng, đá cầu, ghế băng, gánh quà quê: active 07:00-21:59 (quiet deep night).
 * - Nông dân đê Bắc: daylight hours 06:00-17:59.
 * - Thanh niên chúc Tết: highlighted on Mùng 1-4 & Đêm 30 evening (plus casual daytime).
 */
export function getOuterCornerSchedule(dayId: string, hour: number): OuterCornerSchedule {
  const isEveNight = (dayId === '30-tet' && hour >= 19) || (dayId === 'mung-1' && hour < 2);
  const isEarlyMorning = hour >= 5 && hour < 8 && !isEveNight;
  const isLunchBreak = hour >= 11 && hour < 14;
  const isDaylight = hour >= 8 && hour < 17.5 && !isLunchBreak;
  const isAwakeHours = (hour >= 7 && hour < 22 && !isLunchBreak) || isEveNight;
  const isEveningLantern = (hour >= 16 && hour < 22) || isEveNight;
  const isNewYearDays = dayId === 'mung-1' || dayId === 'mung-2' || dayId === 'mung-3' || dayId === 'mung-4';
  const showDayFarmers = dayId !== 'mung-1' && ((hour >= 5 && hour < 11) || (hour >= 14 && hour < 18));
  return {
    showTaiChi: isEarlyMorning,
    showElderTeaChat: !isEarlyMorning && ((hour >= 8 && hour < 22) || isEveNight),
    showKites: isDaylight,
    showLanternKids: isEveningLantern,
    showDaytimeSocial: isAwakeHours,
    showDayFarmers,
    showYouthGreet: isAwakeHours && (isNewYearDays || isEveNight || hour >= 14),
  };
}

export interface OuterCornerLifeHandle {
  peopleGroup: THREE.Group;
  propsGroup: THREE.Group;
  npcCount: number;
  update: (elapsed: number) => void;
  setSchedule: (dayId: string, hour: number) => void;
  dispose: () => void;
}

const FESTIVE_AO_DAI = [0xb6322b, 0x2f6b56, 0xd49a35, 0x3b5998, 0x8d3b66, 0xc8553d];
const ELDER_COATS = [0x4c3a32, 0x3c4352, 0x5c342e, 0x465240, 0x57483a];
const KID_COATS = [0xd64035, 0xe8a436, 0x3d8a75, 0xc74e78, 0x4570b0, 0xe66c3c];

interface LimbsRef {
  armL: THREE.Group | null;
  armR: THREE.Group | null;
}

function getLimbs(person: THREE.Group): LimbsRef | undefined {
  return person.userData.limbs as LimbsRef | undefined;
}

export function buildOuterCornerLife(
  mats: TetMaterials,
  heightAt: (x: number, z: number) => number
): OuterCornerLifeHandle {
  const peopleGroup = new THREE.Group();
  peopleGroup.name = 'outer-corner-people';
  const propsGroup = new THREE.Group();
  propsGroup.name = 'outer-corner-props';

  // Time-of-day sub-groups so activities match authentic Vietnamese Tết hours
  const taiChiGroup = new THREE.Group();
  taiChiGroup.name = 'outer-taichi-morning';
  const elderTeaPeopleGroup = new THREE.Group();
  elderTeaPeopleGroup.name = 'outer-elder-tea-people';
  const elderTeaPropsGroup = new THREE.Group();
  elderTeaPropsGroup.name = 'outer-elder-tea-props';
  const kitePeopleGroup = new THREE.Group();
  kitePeopleGroup.name = 'outer-kite-people';
  const kitePropsGroup = new THREE.Group();
  kitePropsGroup.name = 'outer-kite-props';
  const lanternKidsGroup = new THREE.Group();
  lanternKidsGroup.name = 'outer-lantern-kids';
  const socialDayGroup = new THREE.Group();
  socialDayGroup.name = 'outer-social-day';
  const farmersDayGroup = new THREE.Group();
  farmersDayGroup.name = 'outer-farmers-day';
  const youthGreetGroup = new THREE.Group();
  youthGreetGroup.name = 'outer-youth-greet';

  peopleGroup.add(
    taiChiGroup,
    elderTeaPeopleGroup,
    kitePeopleGroup,
    lanternKidsGroup,
    socialDayGroup,
    farmersDayGroup,
    youthGreetGroup
  );
  propsGroup.add(elderTeaPropsGroup, kitePropsGroup);

  let taiChiActive = false;
  let kiteActive = false;
  let lanternKidsActive = true;
  let socialDayActive = true;

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  // Shared lightweight materials & geometries
  const chessBoardMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdec28f, roughness: 0.78 }));
  const chessRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb32c22, roughness: 0.55 }));
  const chessWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4ebd8, roughness: 0.6 }));
  const benchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.85 }));
  const shuttleFeatherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffd24c, roughness: 0.55, side: THREE.DoubleSide }));
  const kiteRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9382e, roughness: 0.62, side: THREE.DoubleSide }));
  const kiteGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.62, side: THREE.DoubleSide }));
  const stringMat = trackMat(new THREE.LineBasicMaterial({ color: 0xeee2cc, transparent: true, opacity: 0.55 }));
  const fruitOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeb7f24, roughness: 0.45 }));
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4c38,
      emissive: 0xff6e2e,
      emissiveIntensity: 1.05,
      roughness: 0.4,
    })
  );

  const tableTopGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.06, 0.62));
  const tableLegGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.42, 0.06));
  const stoolGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.16, 0.24, 8));
  const boardGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.02, 0.42));
  const pieceGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.015, 8));
  const shuttleBaseGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.024, 0.035, 7));
  const shuttleWingGeo = trackGeo(new THREE.ConeGeometry(0.065, 0.14, 6));
  const kiteDiamondGeo = trackGeo(new THREE.ConeGeometry(0.46, 0.85, 4));
  const kiteTailGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.72, 0.015));
  const benchTopGeo = trackGeo(new THREE.BoxGeometry(1.75, 0.08, 0.42));
  const benchLegGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.34, 0.34));
  const basketGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.24, 10));
  const potGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.16, 0.26, 8));
  const foliageGeo = trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
  const fruitGeo = trackGeo(new THREE.SphereGeometry(0.045, 6, 5));
  const woodBundleGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 6));
  const lanternBodyGeo = trackGeo(new THREE.SphereGeometry(0.085, 8, 6));

  // Animation lists (zero per-frame allocations!)
  const chessPlayers: Array<{ person: THREE.Group; phase: number }> = [];
  const shuttleCircles: Array<{
    cx: number;
    cz: number;
    yBase: number;
    radius: number;
    players: THREE.Group[];
    shuttle: THREE.Group;
    phase: number;
  }> = [];
  const kiteKids: Array<{
    kid: THREE.Group;
    kite: THREE.Group;
    line: THREE.Line;
    cx: number;
    cz: number;
    yBase: number;
    phase: number;
  }> = [];
  const familyWavers: Array<{ person: THREE.Group; baseY: number; phase: number; role: 'elder' | 'adult' | 'kid' }> = [];
  const youthGreeters: Array<{ person: THREE.Group; baseRy: number; phase: number; bow: boolean }> = [];
  const taiChiElders: Array<{ person: THREE.Group; phase: number }> = [];
  const snackActors: Array<{ person: THREE.Group; baseY: number; phase: number }> = [];
  const chatActors: Array<{ person: THREE.Group; baseRy: number; phase: number }> = [];
  const roamingKids: Array<{
    person: THREE.Group;
    cx: number;
    cz: number;
    rx: number;
    rz: number;
    phase: number;
    speed: number;
  }> = [];

  let npcCount = 0;
  const spawn = (opts: ChibiOptions, x: number, y: number, z: number, ry: number, parent: THREE.Group = peopleGroup): THREE.Group => {
    const p = buildChibiVillager({ ...opts, castShadow: false }, mats);
    p.position.set(x, y, z);
    p.rotation.y = ry;
    parent.add(p);
    npcCount += 1;
    return p;
  };

  OUTER_CORNER_ZONES.forEach((zone, zIdx) => {
    const gy = heightAt(zone.x, zone.z);

    if (zone.kind === 'chess') {
      // Wooden table + chess board + pieces
      const tbl = new THREE.Group();
      tbl.position.set(zone.x, gy, zone.z);
      const top = new THREE.Mesh(tableTopGeo, mats.woodWarm);
      top.position.y = 0.44;
      tbl.add(top);
      [
        [-0.4, -0.24],
        [0.4, -0.24],
        [-0.4, 0.24],
        [0.4, 0.24],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(tableLegGeo, mats.woodDark);
        leg.position.set(lx, 0.21, lz);
        tbl.add(leg);
      });
      const board = new THREE.Mesh(boardGeo, chessBoardMat);
      board.position.y = 0.48;
      tbl.add(board);
      for (let p = 0; p < 6; p++) {
        const red = new THREE.Mesh(pieceGeo, chessRedMat);
        red.position.set(-0.15 + (p % 3) * 0.14, 0.5, -0.14 + Math.floor(p / 3) * 0.08);
        const wht = new THREE.Mesh(pieceGeo, chessWhiteMat);
        wht.position.set(-0.14 + (p % 3) * 0.14, 0.5, 0.08 + Math.floor(p / 3) * 0.07);
        tbl.add(red, wht);
      }
      // Stools
      [-0.78, 0.78].forEach((sx) => {
        const st = new THREE.Mesh(stoolGeo, mats.woodDark);
        st.position.set(sx, 0.12, 0);
        tbl.add(st);
      });
      propsGroup.add(tbl);

      // 2 seated elders
      const eL = spawn(
        {
          robeColor: ELDER_COATS[(zIdx * 2) % ELDER_COATS.length],
          pantsColor: 0x201e24,
          hat: 'khan-dong',
          seated: true,
          beard: true,
          glasses: true,
          face: 'elder',
          scale: 0.96,
          styleSeed: 100 + zIdx * 7,
        },
        zone.x - 0.78,
        gy + 0.04,
        zone.z,
        Math.PI / 2,
        socialDayGroup
      );
      const eR = spawn(
        {
          robeColor: ELDER_COATS[(zIdx * 2 + 1) % ELDER_COATS.length],
          pantsColor: 0x242228,
          hat: 'bun',
          seated: true,
          beard: true,
          face: 'glasses',
          scale: 0.95,
          styleSeed: 120 + zIdx * 7,
        },
        zone.x + 0.78,
        gy + 0.04,
        zone.z,
        -Math.PI / 2,
        socialDayGroup
      );
      chessPlayers.push({ person: eL, phase: zIdx * 1.4 }, { person: eR, phase: zIdx * 1.4 + 2.8 });

      // 2 standing spectators (middle-aged uncle + curious youth)
      const s1 = spawn(
        {
          robeColor: FESTIVE_AO_DAI[(zIdx + 1) % FESTIVE_AO_DAI.length],
          pantsColor: 0x1e222b,
          hat: 'non-la',
          scale: 0.94,
          styleSeed: 140 + zIdx * 5,
        },
        zone.x - 0.35,
        gy,
        zone.z - 0.72,
        0.35,
        socialDayGroup
      );
      const s2 = spawn(
        {
          robeColor: FESTIVE_AO_DAI[(zIdx + 3) % FESTIVE_AO_DAI.length],
          pantsColor: 0x222630,
          hat: 'bun',
          scale: 0.86,
          face: 'cheerful',
          styleSeed: 160 + zIdx * 5,
        },
        zone.x + 0.45,
        gy,
        zone.z + 0.76,
        -2.6,
        socialDayGroup
      );
      chatActors.push({ person: s1, baseRy: 0.35, phase: zIdx }, { person: s2, baseRy: -2.6, phase: zIdx + 1.5 });
      return;
    }

    if (zone.kind === 'shuttlecock') {
      const players: THREE.Group[] = [];
      const radius = 1.05;
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2 + zIdx * 0.6;
        const px = zone.x + Math.cos(ang) * radius;
        const pz = zone.z + Math.sin(ang) * radius;
        const p = spawn(
          {
            robeColor: KID_COATS[(zIdx * 3 + i) % KID_COATS.length],
            pantsColor: 0x252834,
            hat: i === 1 ? 'twin-buns' : undefined,
            face: i === 0 ? 'kid' : 'joy',
            scale: i === 2 ? 0.82 : 0.7, // mix of older youth & younger kids
            styleSeed: 200 + zIdx * 11 + i,
          },
          px,
          heightAt(px, pz),
          pz,
          Math.atan2(zone.x - px, zone.z - pz),
          socialDayGroup
        );
        players.push(p);
      }
      const shuttle = new THREE.Group();
      const sBase = new THREE.Mesh(shuttleBaseGeo, chessRedMat);
      const sWing = new THREE.Mesh(shuttleWingGeo, shuttleFeatherMat);
      sWing.rotation.x = Math.PI;
      sWing.position.y = 0.08;
      shuttle.add(sBase, sWing);
      shuttle.position.set(zone.x, gy + 0.9, zone.z);
      propsGroup.add(shuttle);
      shuttleCircles.push({ cx: zone.x, cz: zone.z, yBase: gy, radius, players, shuttle, phase: zIdx * 2.2 });
      return;
    }

    if (zone.kind === 'kite') {
      const kid = spawn(
        {
          robeColor: KID_COATS[(zIdx + 2) % KID_COATS.length],
          pantsColor: 0x242834,
          hat: zIdx % 2 === 0 ? 'bun' : 'twin-buns',
          face: 'joy',
          scale: 0.66,
          styleSeed: 300 + zIdx,
        },
        zone.x,
        gy,
        zone.z,
        0,
        kitePeopleGroup
      );
      const kite = new THREE.Group();
      const kBody = new THREE.Mesh(kiteDiamondGeo, zIdx % 2 === 0 ? kiteRedMat : kiteGoldMat);
      kBody.scale.set(1, 1, 0.08);
      kBody.rotation.z = Math.PI;
      const tail = new THREE.Mesh(kiteTailGeo, zIdx % 2 === 0 ? kiteGoldMat : kiteRedMat);
      tail.position.y = -0.68;
      kite.add(kBody, tail);
      kite.position.set(zone.x + 1.2, gy + 3.6, zone.z - 0.8);
      kitePropsGroup.add(kite);

      const ownLineGeo = trackGeo(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(zone.x, gy + 0.78, zone.z),
          new THREE.Vector3(zone.x + 1.2, gy + 3.45, zone.z - 0.8),
        ])
      );
      const line = new THREE.Line(ownLineGeo, stringMat);
      kitePropsGroup.add(line);
      kiteKids.push({ kid, kite, line, cx: zone.x, cz: zone.z, yBase: gy, phase: zIdx * 1.9 });

      // Companion younger sibling cheering behind
      const sibling = spawn(
        {
          robeColor: KID_COATS[(zIdx + 5) % KID_COATS.length],
          pantsColor: 0x262632,
          face: 'cheerful',
          scale: 0.56,
          styleSeed: 320 + zIdx,
        },
        zone.x - 1.1,
        heightAt(zone.x - 1.1, zone.z + 0.8),
        zone.z + 0.8,
        0.9,
        kitePeopleGroup
      );
      familyWavers.push({ person: sibling, baseY: heightAt(zone.x - 1.1, zone.z + 0.8), phase: zIdx * 1.3, role: 'kid' });
      return;
    }

    if (zone.kind === 'family') {
      // Decorative kumquat pot tucked warmly beside the chatting family circle
      const pot = new THREE.Group();
      const pBase = new THREE.Mesh(potGeo, mats.clay);
      pBase.position.y = 0.13;
      const tree = new THREE.Mesh(foliageGeo, mats.foliageMid);
      tree.position.y = 0.52;
      pot.add(pBase, tree);
      [
        [0.18, 0.62, 0.14],
        [-0.16, 0.48, 0.18],
        [0.08, 0.72, -0.14],
        [-0.14, 0.56, -0.14],
      ].forEach(([fx, fy, fz]) => {
        const fr = new THREE.Mesh(fruitGeo, fruitOrangeMat);
        fr.position.set(fx, fy, fz);
        pot.add(fr);
      });
      pot.position.set(zone.x + 1.48, gy, zone.z - 0.55);
      propsGroup.add(pot);

      // Cozy 3-generation family huddle (túm tụm nói chuyện sum vầy đón Tết)
      const specs: Array<{ ang: number; rad: number; opts: ChibiOptions }> = [
        { ang: 0.15, rad: 0.92, opts: { robeColor: ELDER_COATS[zIdx % ELDER_COATS.length], pantsColor: 0x201e24, hat: 'khan-dong', beard: true, glasses: true, face: 'elder', scale: 0.96 } },
        { ang: 1.15, rad: 0.88, opts: { robeColor: 0x6d3640, pantsColor: 0x232026, hat: 'bun', face: 'grandma', flowerClip: true, scale: 0.93 } },
        { ang: 2.2, rad: 0.96, opts: { robeColor: FESTIVE_AO_DAI[(zIdx + 1) % FESTIVE_AO_DAI.length], pantsColor: 0x1e2430, face: 'smile', scale: 0.98 } },
        { ang: 3.3, rad: 0.94, opts: { robeColor: FESTIVE_AO_DAI[(zIdx + 2) % FESTIVE_AO_DAI.length], pantsColor: 0x28202b, hat: 'bun', face: 'cheerful', scale: 0.94 } },
        { ang: 4.35, rad: 0.76, opts: { robeColor: KID_COATS[zIdx % KID_COATS.length], pantsColor: 0x242834, hat: 'twin-buns', face: 'joy', scale: 0.68 } },
        { ang: 5.25, rad: 0.72, opts: { robeColor: KID_COATS[(zIdx + 3) % KID_COATS.length], pantsColor: 0x262832, face: 'kid', scale: 0.56 } },
      ];
      specs.forEach((sp, i) => {
        const px = zone.x + Math.cos(sp.ang) * sp.rad;
        const pz = zone.z + Math.sin(sp.ang) * sp.rad;
        const py = heightAt(px, pz);
        // Face inward toward family huddle center with slight casual turn
        const ry = Math.atan2(zone.x - px, zone.z - pz) + (i % 2 === 0 ? 0.12 : -0.12);
        const p = spawn({ ...sp.opts, styleSeed: 400 + zIdx * 17 + i }, px, py, pz, ry);
        chatActors.push({ person: p, baseRy: ry, phase: zIdx * 1.3 + i * 1.05 });
      });
      return;
    }

    if (zone.kind === 'youth-greet') {
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + 0.4;
        const px = zone.x + Math.cos(ang) * 0.85;
        const pz = zone.z + Math.sin(ang) * 0.85;
        const ry = Math.atan2(zone.x - px, zone.z - pz);
        const p = spawn(
          {
            robeColor: FESTIVE_AO_DAI[(zIdx * 2 + i) % FESTIVE_AO_DAI.length],
            pantsColor: i % 2 === 0 ? 0xf2e9dc : 0x222634,
            hat: i === 1 ? 'non-la' : i === 3 ? 'bun' : undefined,
            face: i % 2 === 0 ? 'cheerful' : 'wink',
            scale: 0.9 + (i % 2) * 0.04,
            styleSeed: 500 + zIdx * 13 + i,
          },
          px,
          heightAt(px, pz),
          pz,
          ry,
          youthGreetGroup
        );
        youthGreeters.push({ person: p, baseRy: ry, phase: zIdx * 2.1 + i * 1.2, bow: i % 2 === 0 });
      }
      return;
    }

    if (zone.kind === 'taichi') {
      // Morning-only (05:00-08:59): 4 silver-haired elders doing calm dưỡng sinh exercises
      for (let i = 0; i < 4; i++) {
        const px = zone.x + (i % 2 === 0 ? -0.75 : 0.75);
        const pz = zone.z + (i < 2 ? -0.75 : 0.75);
        const p = spawn(
          {
            robeColor: ELDER_COATS[(i + 1) % ELDER_COATS.length],
            pantsColor: 0x202228,
            hat: i % 2 === 0 ? 'khan-dong' : 'bun',
            beard: i === 0 || i === 2,
            glasses: i === 1,
            face: i % 2 === 0 ? 'elder' : 'grandma',
            scale: 0.95,
            styleSeed: 600 + i * 9,
          },
          px,
          heightAt(px, pz),
          pz,
          1.4,
          taiChiGroup
        );
        taiChiElders.push({ person: p, phase: i * 0.45 });
      }

      // Afternoon / Evening / Đêm 30 replacement: warm tea table & storytelling with elders + kids
      const teaTbl = new THREE.Group();
      teaTbl.position.set(zone.x, gy, zone.z);
      const tTop = new THREE.Mesh(tableTopGeo, mats.woodWarm);
      tTop.position.y = 0.44;
      teaTbl.add(tTop);
      [
        [-0.4, -0.24],
        [0.4, -0.24],
        [-0.4, 0.24],
        [0.4, 0.24],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(tableLegGeo, mats.woodDark);
        leg.position.set(lx, 0.21, lz);
        teaTbl.add(leg);
      });
      const teapot = new THREE.Mesh(lanternBodyGeo, chessRedMat);
      teapot.position.set(0, 0.53, 0);
      teaTbl.add(teapot);
      [-0.78, 0.78].forEach((sx) => {
        const st = new THREE.Mesh(stoolGeo, mats.woodDark);
        st.position.set(sx, 0.12, 0);
        teaTbl.add(st);
      });
      elderTeaPropsGroup.add(teaTbl);

      const gPa = spawn(
        { robeColor: ELDER_COATS[0], pantsColor: 0x201e24, hat: 'khan-dong', seated: true, beard: true, glasses: true, face: 'elder', scale: 0.96, styleSeed: 650 },
        zone.x - 0.78,
        gy + 0.04,
        zone.z,
        Math.PI / 2,
        elderTeaPeopleGroup
      );
      const gMa = spawn(
        { robeColor: 0x6d3640, pantsColor: 0x232026, hat: 'bun', seated: true, face: 'grandma', flowerClip: true, scale: 0.94, styleSeed: 651 },
        zone.x + 0.78,
        gy + 0.04,
        zone.z,
        -Math.PI / 2,
        elderTeaPeopleGroup
      );
      const listenerKid = spawn(
        { robeColor: KID_COATS[3], pantsColor: 0x242632, hat: 'twin-buns', face: 'joy', scale: 0.64, styleSeed: 652 },
        zone.x - 0.18,
        gy,
        zone.z + 0.76,
        3.05,
        elderTeaPeopleGroup
      );
      const listenerMom = spawn(
        { robeColor: FESTIVE_AO_DAI[1], pantsColor: 0x24202b, hat: 'bun', face: 'smile', scale: 0.93, styleSeed: 653 },
        zone.x + 0.42,
        gy,
        zone.z + 0.86,
        -2.75,
        elderTeaPeopleGroup
      );
      chatActors.push(
        { person: gPa, baseRy: Math.PI / 2, phase: 0.2 },
        { person: gMa, baseRy: -Math.PI / 2, phase: 1.8 },
        { person: listenerKid, baseRy: 3.05, phase: 3.1 },
        { person: listenerMom, baseRy: -2.75, phase: 4.4 }
      );
      return;
    }

    if (zone.kind === 'snack-cart') {
      // Grandmother vendor with two bamboo baskets of Tết snacks + young mother & toddler
      [-0.42, 0.42].forEach((bx, bi) => {
        const b = new THREE.Mesh(basketGeo, mats.bamboo);
        b.position.set(zone.x + bx, gy + 0.12, zone.z);
        const goods = new THREE.Mesh(fruitGeo, bi === 0 ? fruitOrangeMat : kiteGoldMat);
        goods.scale.set(4.8, 1.8, 4.8);
        goods.position.set(zone.x + bx, gy + 0.25, zone.z);
        propsGroup.add(b, goods);
      });
      const vendor = spawn(
        { robeColor: 0x5c342e, pantsColor: 0x222026, hat: 'non-la', seated: true, face: 'grandma', scale: 0.94, styleSeed: 700 },
        zone.x,
        gy + 0.02,
        zone.z - 0.58,
        0,
        socialDayGroup
      );
      const mom = spawn(
        { robeColor: FESTIVE_AO_DAI[0], pantsColor: 0x26202b, hat: 'bun', face: 'smile', scale: 0.94, styleSeed: 701 },
        zone.x - 0.28,
        heightAt(zone.x - 0.28, zone.z + 0.78),
        zone.z + 0.78,
        2.9,
        socialDayGroup
      );
      const child = spawn(
        { robeColor: KID_COATS[1], pantsColor: 0x262632, hat: 'twin-buns', face: 'kid', scale: 0.56, styleSeed: 702 },
        zone.x + 0.28,
        heightAt(zone.x + 0.28, zone.z + 0.74),
        zone.z + 0.74,
        -2.9,
        socialDayGroup
      );
      snackActors.push(
        { person: vendor, baseY: gy + 0.02, phase: 0 },
        { person: mom, baseY: heightAt(zone.x - 0.28, zone.z + 0.78), phase: 1.5 },
        { person: child, baseY: heightAt(zone.x + 0.28, zone.z + 0.74), phase: 2.9 }
      );
      return;
    }

    if (zone.kind === 'bench-chat') {
      // Wooden bench with elder woman & seated kid + 2 standing neighbors (middle-aged + youth)
      const bench = new THREE.Group();
      bench.position.set(zone.x, gy, zone.z);
      bench.rotation.y = zIdx % 2 === 0 ? 1.52 : -1.52;
      const bTop = new THREE.Mesh(benchTopGeo, benchMat);
      bTop.position.y = 0.34;
      bench.add(bTop);
      [-0.68, 0.68].forEach((lx) => {
        const leg = new THREE.Mesh(benchLegGeo, mats.woodDark);
        leg.position.set(lx, 0.17, 0);
        bench.add(leg);
      });
      propsGroup.add(bench);

      const dir = zIdx % 2 === 0 ? 1 : -1;
      const gran = spawn(
        { robeColor: 0x5c342e, pantsColor: 0x232026, hat: 'bun', seated: true, face: 'grandma', flowerClip: true, scale: 0.94, styleSeed: 750 + zIdx },
        zone.x,
        gy + 0.08,
        zone.z - 0.42,
        dir * 1.52,
        socialDayGroup
      );
      const kid = spawn(
        { robeColor: KID_COATS[(zIdx + 2) % KID_COATS.length], pantsColor: 0x262834, seated: true, face: 'joy', scale: 0.64, styleSeed: 760 + zIdx },
        zone.x,
        gy + 0.06,
        zone.z + 0.42,
        dir * 1.52,
        socialDayGroup
      );
      const uncle = spawn(
        { robeColor: ELDER_COATS[(zIdx + 2) % ELDER_COATS.length], pantsColor: 0x202228, hat: 'non-la', scale: 0.96, styleSeed: 770 + zIdx },
        zone.x + dir * 1.1,
        heightAt(zone.x + dir * 1.1, zone.z - 0.25),
        zone.z - 0.25,
        -dir * 1.65,
        socialDayGroup
      );
      const teen = spawn(
        { robeColor: FESTIVE_AO_DAI[(zIdx + 4) % FESTIVE_AO_DAI.length], pantsColor: 0x202430, face: 'cheerful', scale: 0.88, styleSeed: 780 + zIdx },
        zone.x + dir * 1.05,
        heightAt(zone.x + dir * 1.05, zone.z + 0.55),
        zone.z + 0.55,
        -dir * 1.9,
        socialDayGroup
      );
      chatActors.push(
        { person: gran, baseRy: dir * 1.52, phase: zIdx },
        { person: kid, baseRy: dir * 1.52, phase: zIdx + 1.1 },
        { person: uncle, baseRy: -dir * 1.65, phase: zIdx + 2.2 },
        { person: teen, baseRy: -dir * 1.9, phase: zIdx + 3.4 }
      );
      return;
    }

    if (zone.kind === 'dike-farmers') {
      // Pair of farmers chatting with a bundle of firewood nearby
      const bundle = new THREE.Mesh(woodBundleGeo, mats.woodWarm);
      bundle.rotation.z = Math.PI / 2;
      bundle.position.set(zone.x + 0.55, gy + 0.12, zone.z + 0.45);
      propsGroup.add(bundle);

      const f1 = spawn(
        { robeColor: ELDER_COATS[zIdx % ELDER_COATS.length], pantsColor: 0x202026, hat: 'non-la', scarfColor: 0xc2aa82, scale: 0.96, styleSeed: 800 + zIdx * 3 },
        zone.x - 0.55,
        gy,
        zone.z,
        1.45,
        farmersDayGroup
      );
      const f2 = spawn(
        { robeColor: 0x3b4d37, pantsColor: 0x222026, hat: 'non-la', scarfColor: 0xd0b892, scale: 0.95, styleSeed: 810 + zIdx * 3 },
        zone.x + 0.55,
        gy,
        zone.z - 0.12,
        -1.6,
        farmersDayGroup
      );
      chatActors.push({ person: f1, baseRy: 1.45, phase: zIdx * 1.7 }, { person: f2, baseRy: -1.6, phase: zIdx * 1.7 + 2.1 });
      return;
    }

    if (zone.kind === 'far-kids') {
      for (let i = 0; i < 2; i++) {
        const px = zone.x + (i === 0 ? -0.9 : 0.9);
        const p = spawn(
          {
            robeColor: KID_COATS[(zIdx + i * 2) % KID_COATS.length],
            pantsColor: 0x242632,
            hat: i === 0 ? 'twin-buns' : 'bun',
            face: 'joy',
            scale: 0.64 + i * 0.08,
            styleSeed: 900 + zIdx * 5 + i,
          },
          px,
          heightAt(px, zone.z),
          zone.z,
          0,
          lanternKidsGroup
        );
        const lant = new THREE.Mesh(lanternBodyGeo, lanternGlowMat);
        lant.position.set(0.24, 0.54, 0.18);
        p.add(lant);
        roamingKids.push({
          person: p,
          cx: zone.x,
          cz: zone.z,
          rx: 1.5,
          rz: 1.05,
          phase: zIdx * 1.8 + i * Math.PI,
          speed: 1.15 + i * 0.15,
        });
      }
    }
  });

  function update(elapsed: number) {
    // 1. Chess elders thinking & placing pieces
    for (let i = 0; i < chessPlayers.length; i++) {
      const cp = chessPlayers[i];
      const wave = Math.sin(elapsed * 1.2 + cp.phase);
      cp.person.rotation.x = 0.08 + Math.max(0, wave) * 0.08;
      const limbs = getLimbs(cp.person);
      if (limbs?.armR) {
        limbs.armR.rotation.x = -0.65 - Math.max(0, wave) * 0.55;
      }
    }

    // 2. Shuttlecock circles (quả cầu bay qua lại giữa 3 bạn nhỏ)
    if (socialDayActive) {
      for (let i = 0; i < shuttleCircles.length; i++) {
        const sc = shuttleCircles[i];
        const t = elapsed * 1.6 + sc.phase;
        const seg = Math.floor(t) % 3;
        const u = t - Math.floor(t);
        const fromA = (seg / 3) * Math.PI * 2 + (i % 2) * 0.6;
        const toA = (((seg + 1) % 3) / 3) * Math.PI * 2 + (i % 2) * 0.6;
        const sx = THREE.MathUtils.lerp(Math.cos(fromA), Math.cos(toA), u) * (sc.radius * 0.72);
        const sz = THREE.MathUtils.lerp(Math.sin(fromA), Math.sin(toA), u) * (sc.radius * 0.72);
        const arc = Math.sin(u * Math.PI) * 1.25;
        sc.shuttle.position.set(sc.cx + sx, sc.yBase + 0.38 + arc, sc.cz + sz);
        sc.shuttle.rotation.y = elapsed * 4.5;
        sc.shuttle.rotation.z = Math.cos(u * Math.PI) * 0.5;
        for (let p = 0; p < sc.players.length; p++) {
          const pl = sc.players[p];
          const kick = p === seg ? Math.max(0, Math.sin(u * Math.PI * 2)) : 0;
          pl.position.y = heightAt(pl.position.x, pl.position.z) + kick * 0.09;
          const limbs = getLimbs(pl);
          if (limbs?.armL) limbs.armL.rotation.x = -0.35 - kick * 0.4;
          if (limbs?.armR) limbs.armR.rotation.x = -0.35 - kick * 0.4;
        }
      }
    }

    // 3. Kite-flying kids running with soaring kites overhead (daylight only)
    if (kiteActive) {
      for (let i = 0; i < kiteKids.length; i++) {
        const kk = kiteKids[i];
        const ang = elapsed * 0.52 + kk.phase;
        const kx = kk.cx + Math.cos(ang) * 2.1;
        const kz = kk.cz + Math.sin(ang) * 1.3;
        const ky = heightAt(kx, kz);
        kk.kid.position.set(kx, ky + Math.abs(Math.sin(elapsed * 7 + kk.phase)) * 0.05, kz);
        kk.kid.rotation.y = Math.atan2(-Math.sin(ang) * 2.1, Math.cos(ang) * 1.3);
        const limbs = getLimbs(kk.kid);
        if (limbs?.armR) limbs.armR.rotation.x = -1.65;

        const kiteX = kx + 1.45 + Math.sin(elapsed * 1.1 + kk.phase) * 0.45;
        const kiteY = ky + 4.1 + Math.sin(elapsed * 1.8 + kk.phase) * 0.35;
        const kiteZ = kz - 1.2 + Math.cos(elapsed * 0.9 + kk.phase) * 0.35;
        kk.kite.position.set(kiteX, kiteY, kiteZ);
        kk.kite.rotation.z = Math.sin(elapsed * 1.6 + kk.phase) * 0.22;
        kk.kite.rotation.y = -0.4 + Math.cos(elapsed * 0.7 + kk.phase) * 0.2;

        const posAttr = kk.line.geometry.attributes.position as THREE.BufferAttribute;
        posAttr.setXYZ(0, kx, ky + 0.78, kz);
        posAttr.setXYZ(1, kiteX, kiteY - 0.15, kiteZ);
        posAttr.needsUpdate = true;
      }
    }

    // 4. Multi-generational family portrait waving happily
    for (let i = 0; i < familyWavers.length; i++) {
      const fw = familyWavers[i];
      const w = Math.sin(elapsed * 2.8 + fw.phase);
      if (fw.role === 'kid') {
        fw.person.position.y = fw.baseY + Math.max(0, w) * 0.06;
      }
      const limbs = getLimbs(fw.person);
      if (limbs?.armR) {
        limbs.armR.rotation.x = -1.45 + w * 0.25;
        limbs.armR.rotation.z = 0.28 + Math.cos(elapsed * 2.8 + fw.phase) * 0.12;
      }
    }

    // 5. Youth greeting (chúc Tết) with gentle bows & waves
    for (let i = 0; i < youthGreeters.length; i++) {
      const yg = youthGreeters[i];
      const w = Math.sin(elapsed * 2.0 + yg.phase);
      yg.person.rotation.y = yg.baseRy + Math.sin(elapsed * 0.9 + yg.phase) * 0.14;
      if (yg.bow) {
        yg.person.rotation.x = 0.04 + Math.max(0, w) * 0.16;
      }
      const limbs = getLimbs(yg.person);
      if (limbs?.armL) limbs.armL.rotation.x = -0.95 + w * 0.2;
      if (limbs?.armR) limbs.armR.rotation.x = -0.95 - w * 0.2;
    }

    // 6. Calm synchronized Tai Chi / dưỡng sinh elders (early morning only!)
    if (taiChiActive) {
      for (let i = 0; i < taiChiElders.length; i++) {
        const tc = taiChiElders[i];
        const s = Math.sin(elapsed * 0.95 + tc.phase);
        const c = Math.cos(elapsed * 0.95 + tc.phase);
        tc.person.rotation.y = 1.4 + s * 0.35;
        const limbs = getLimbs(tc.person);
        if (limbs?.armL) {
          limbs.armL.rotation.x = -0.95 - s * 0.55;
          limbs.armL.rotation.z = -0.25 + c * 0.2;
        }
        if (limbs?.armR) {
          limbs.armR.rotation.x = -0.95 - s * 0.55;
          limbs.armR.rotation.z = 0.25 - c * 0.2;
        }
      }
    }

    // 7. Snack cart vendor & mother/toddler
    for (let i = 0; i < snackActors.length; i++) {
      const sa = snackActors[i];
      sa.person.position.y = sa.baseY + Math.max(0, Math.sin(elapsed * 3.1 + sa.phase)) * 0.03;
      const limbs = getLimbs(sa.person);
      if (limbs?.armR) limbs.armR.rotation.x = -0.75 + Math.sin(elapsed * 2.1 + sa.phase) * 0.2;
    }

    // 8. Chatting neighbors, family huddles & bench groups (natural talking gestures & turns)
    for (let i = 0; i < chatActors.length; i++) {
      const ca = chatActors[i];
      const talk = Math.sin(elapsed * 2.5 + ca.phase);
      const nod = Math.sin(elapsed * 1.7 + ca.phase * 1.3);
      ca.person.rotation.y = ca.baseRy + Math.sin(elapsed * 0.95 + ca.phase) * 0.22;
      ca.person.rotation.x = Math.max(0, nod) * 0.06;
      const limbs = getLimbs(ca.person);
      if (limbs?.armR) limbs.armR.rotation.x = -0.58 + talk * 0.28;
      if (limbs?.armL) limbs.armL.rotation.x = -0.28 - talk * 0.16;
    }

    // 9. Far-corner lantern kids running in playful ovals (late afternoon / night)
    if (lanternKidsActive) {
      for (let i = 0; i < roamingKids.length; i++) {
        const rk = roamingKids[i];
        const ang = elapsed * rk.speed + rk.phase;
        const px = rk.cx + Math.cos(ang) * rk.rx;
        const pz = rk.cz + Math.sin(ang) * rk.rz;
        rk.person.position.set(px, heightAt(px, pz) + Math.abs(Math.sin(elapsed * 8 + rk.phase)) * 0.06, pz);
        rk.person.rotation.y = Math.atan2(-Math.sin(ang) * rk.rx, Math.cos(ang) * rk.rz);
      }
    }
  }

  function setSchedule(dayId: string, hour: number) {
    const sched = getOuterCornerSchedule(dayId, hour);
    taiChiActive = sched.showTaiChi;
    kiteActive = sched.showKites;
    lanternKidsActive = sched.showLanternKids;
    socialDayActive = sched.showDaytimeSocial;

    taiChiGroup.visible = sched.showTaiChi;
    elderTeaPeopleGroup.visible = sched.showElderTeaChat;
    elderTeaPropsGroup.visible = sched.showElderTeaChat;
    kitePeopleGroup.visible = sched.showKites;
    kitePropsGroup.visible = sched.showKites;
    lanternKidsGroup.visible = sched.showLanternKids;
    socialDayGroup.visible = sched.showDaytimeSocial;
    farmersDayGroup.visible = sched.showDayFarmers;
    youthGreetGroup.visible = sched.showYouthGreet;
  }

  // Default matches 27 Tết 16:00 (afternoon — no morning Tai Chi!)
  setSchedule('27-tet', 16);

  function dispose() {
    ownedGeos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  }

  return {
    peopleGroup,
    propsGroup,
    npcCount,
    update,
    setSchedule,
    dispose,
  };
}

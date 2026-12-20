import * as THREE from 'three';
import type { TetMaterials } from './materials';
import { buildChibiVillager, type ChibiOptions } from './chibi';

export type OpenHouseSceneKind = 'dinner' | 'tea' | 'banh-chung' | 'gathering';

export interface AnimatedIndoorActor {
  group: THREE.Group;
  baseRy: number;
  baseY: number;
  phase: number;
  activity: 'eat' | 'tea' | 'chat' | 'wrap' | 'serve';
  armL: THREE.Group | null;
  armR: THREE.Group | null;
}

export interface OpenHouseInteriorHandle {
  group: THREE.Group;
  actors: AnimatedIndoorActor[];
}

export interface OpenHouseThemePreset {
  id: string;
  scrollChar: string;
  scrollSub: string;
  scrollBg: string;
  wallColor: number;
  wallEmissive: number;
  ceilingColor: number;
  floorColor: number;
  rugColor: number;
  rugShape: 'rect' | 'round' | 'runner';
  tableShape: 'rect' | 'round' | 'low-wide';
  tableOffsetX: number;
  tableColor: number;
  lampStyle: 'red-cone' | 'bamboo-cone' | 'amber-globe' | 'twin-lantern' | 'lotus-cream' | 'oct-gold';
  blossomKind: 'dao' | 'mai' | 'quat';
  blossomSide: -1 | 1;
  altarOffsetX: number;
  hasFiveFruit: boolean;
  sideProp: 'gift-stack' | 'banh-stack' | 'la-dong-bundle' | 'tall-vase' | 'bench' | 'cabinet';
}

export const OPEN_HOUSE_THEMES: Record<number, OpenHouseThemePreset> = {
  // House #1 (West north, 2-story): Formal crimson & gold New Year's Eve banquet
  1: {
    id: 'feast-royal',
    scrollChar: '福',
    scrollSub: 'AN KHANG',
    scrollBg: '#9e1f1c',
    wallColor: 0xf4e3be,
    wallEmissive: 0x5c3614,
    ceilingColor: 0xe6cfa2,
    floorColor: 0x6f4428,
    rugColor: 0x9c2824,
    rugShape: 'rect',
    tableShape: 'rect',
    tableOffsetX: 0,
    tableColor: 0x5e3418,
    lampStyle: 'red-cone',
    blossomKind: 'dao',
    blossomSide: 1,
    altarOffsetX: 0,
    hasFiveFruit: false,
    sideProp: 'gift-stack',
  },
  // House #2 (West south, thatch): Rustic ochre & celadon tea cottage with sedge mat
  2: {
    id: 'tea-rustic',
    scrollChar: '春',
    scrollSub: 'TÂN XUÂN',
    scrollBg: '#8c2b1c',
    wallColor: 0xebd4a7,
    wallEmissive: 0x593a18,
    ceilingColor: 0xdcc08f,
    floorColor: 0x936841,
    rugColor: 0xa89254,
    rugShape: 'rect',
    tableShape: 'low-wide',
    tableOffsetX: -0.24,
    tableColor: 0x7a4f2c,
    lampStyle: 'bamboo-cone',
    blossomKind: 'mai',
    blossomSide: 1,
    altarOffsetX: -0.18,
    hasFiveFruit: false,
    sideProp: 'banh-stack',
  },
  // House #3 (Market SW, brick): Sage plaster family home wrapping green bánh chưng together
  3: {
    id: 'banh-chung-family',
    scrollChar: '壽',
    scrollSub: 'TRƯỜNG THỌ',
    scrollBg: '#a4241e',
    wallColor: 0xdae8cc,
    wallEmissive: 0x3b4d2a,
    ceilingColor: 0xd5dfc2,
    floorColor: 0x8a613a,
    rugColor: 0xb8663a,
    rugShape: 'round',
    tableShape: 'rect',
    tableOffsetX: 0.06,
    tableColor: 0x845532,
    lampStyle: 'amber-globe',
    blossomKind: 'dao',
    blossomSide: -1,
    altarOffsetX: 0.25,
    hasFiveFruit: false,
    sideProp: 'la-dong-bundle',
  },
  // House #5 (East south, ba-gian tile): Bright cream & indigo tea parlor with twin jade lanterns & ngũ quả
  5: {
    id: 'tea-indigo',
    scrollChar: '祿',
    scrollSub: 'TẤN LỘC',
    scrollBg: '#8f1d28',
    wallColor: 0xf7edd5,
    wallEmissive: 0x544224,
    ceilingColor: 0xebdcb8,
    floorColor: 0x5c3a22,
    rugColor: 0x2c4b75,
    rugShape: 'rect',
    tableShape: 'round',
    tableOffsetX: 0,
    tableColor: 0x4f2e18,
    lampStyle: 'twin-lantern',
    blossomKind: 'mai',
    blossomSide: 1,
    altarOffsetX: 0,
    hasFiveFruit: true,
    sideProp: 'tall-vase',
  },
  // House #6 (Market SE, laterite): Warm apricot & jade welcoming corner with thermos & kumquat tree
  6: {
    id: 'gathering-jade',
    scrollChar: '喜',
    scrollSub: 'HỶ SỰ',
    scrollBg: '#b32820',
    wallColor: 0xf5d6bc,
    wallEmissive: 0x5c341d,
    ceilingColor: 0xe8c8ad,
    floorColor: 0x7b5134,
    rugColor: 0x2f6b56,
    rugShape: 'round',
    tableShape: 'low-wide',
    tableOffsetX: 0.24,
    tableColor: 0x6b3e20,
    lampStyle: 'lotus-cream',
    blossomKind: 'quat',
    blossomSide: -1,
    altarOffsetX: -0.22,
    hasFiveFruit: false,
    sideProp: 'bench',
  },
  // House #8 (East north, 2-story): Peach-cream banquet with bánh tét, hotpot, standing host & bookshelf
  8: {
    id: 'feast-reunion',
    scrollChar: '團',
    scrollSub: 'SUM VẦY',
    scrollBg: '#8f1e26',
    wallColor: 0xf5dfd0,
    wallEmissive: 0x5e3a28,
    ceilingColor: 0xe9cfc0,
    floorColor: 0x633b24,
    rugColor: 0x7d2630,
    rugShape: 'runner',
    tableShape: 'rect',
    tableOffsetX: -0.1,
    tableColor: 0x573019,
    lampStyle: 'oct-gold',
    blossomKind: 'dao',
    blossomSide: -1,
    altarOffsetX: -0.18,
    hasFiveFruit: true,
    sideProp: 'cabinet',
  },
};

export function getOpenHouseTheme(seed: number): OpenHouseThemePreset {
  const keys = [1, 2, 3, 5, 6, 8];
  return OPEN_HOUSE_THEMES[seed] ?? OPEN_HOUSE_THEMES[keys[Math.abs(seed) % keys.length]];
}

interface InteriorSharedGeos {
  unitBoxGeo: THREE.BoxGeometry;
  unitPlaneGeo: THREE.PlaneGeometry;
  unitCylGeo: THREE.CylinderGeometry;
  dishGeo: THREE.CylinderGeometry;
  bowlGeo: THREE.CylinderGeometry;
  cupGeo: THREE.CylinderGeometry;
  banhChungGeo: THREE.BoxGeometry;
  banhTetGeo: THREE.CylinderGeometry;
  stoolTopGeo: THREE.CylinderGeometry;
  stoolLegGeo: THREE.BoxGeometry;
  candleGeo: THREE.CylinderGeometry;
  flameGeo: THREE.ConeGeometry;
  cordGeo: THREE.CylinderGeometry;
  shadeConeGeo: THREE.ConeGeometry;
  globeGeo: THREE.SphereGeometry;
  vaseGeo: THREE.CylinderGeometry;
  blossomGeo: THREE.SphereGeometry;
  chickenGeo: THREE.SphereGeometry;
  trayGeo: THREE.CylinderGeometry;
  knobGeo: THREE.SphereGeometry;
  potGeo: THREE.SphereGeometry;
  spoutGeo: THREE.CylinderGeometry;
  thermosGeo: THREE.CylinderGeometry;
  leafGeo: THREE.PlaneGeometry;
  fruitGeo: THREE.SphereGeometry;
  roundTableTopGeo: THREE.CylinderGeometry;
  roundRugGeo: THREE.CylinderGeometry;
}

interface InteriorAssets {
  geos: InteriorSharedGeos;
  altarRedMat: THREE.MeshStandardMaterial;
  altarDarkMat: THREE.MeshStandardMaterial;
  stoolMat: THREE.MeshStandardMaterial;
  bowlWhiteMat: THREE.MeshStandardMaterial;
  banhChungMat: THREE.MeshStandardMaterial;
  laDongMat: THREE.MeshStandardMaterial;
  xoiGacMat: THREE.MeshStandardMaterial;
  riceWhiteMat: THREE.MeshStandardMaterial;
  beanGoldMat: THREE.MeshStandardMaterial;
  melonRedMat: THREE.MeshStandardMaterial;
  melonRindMat: THREE.MeshStandardMaterial;
  chickenGoldMat: THREE.MeshStandardMaterial;
  mutBoxRedMat: THREE.MeshStandardMaterial;
  teaPotBlueMat: THREE.MeshStandardMaterial;
  teaPotJadeMat: THREE.MeshStandardMaterial;
  thermosRedMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  lampBulbMat: THREE.MeshBasicMaterial;
  lampGlowMat: THREE.SpriteMaterial;
  flameMat: THREE.MeshBasicMaterial;
  peachMat: THREE.MeshStandardMaterial;
  maiMat: THREE.MeshStandardMaterial;
  quatFruitMat: THREE.MeshStandardMaterial;
  leafDarkMat: THREE.MeshStandardMaterial;
  giftGoldMat: THREE.MeshStandardMaterial;
  bambooShadeMat: THREE.MeshStandardMaterial;
  lotusShadeMat: THREE.MeshStandardMaterial;
  jadeLanternMat: THREE.MeshStandardMaterial;
  goldLanternMat: THREE.MeshStandardMaterial;
  wallMats: Map<number, THREE.MeshStandardMaterial>;
  ceilMats: Map<number, THREE.MeshStandardMaterial>;
  stdMats: Map<number, THREE.MeshStandardMaterial>;
  scrollMats: Map<string, THREE.MeshStandardMaterial>;
}

const interiorAssetCache = new WeakMap<TetMaterials, InteriorAssets>();

function makeWarmScrollTexture(char: string, sub: string, bg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 128, 160);
    ctx.strokeStyle = '#f2cf78';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 112, 144);
    ctx.fillStyle = '#ffd97d';
    ctx.font = 'bold 54px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, 64, 74);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(sub, 64, 126);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getInteriorAssets(mats: TetMaterials): InteriorAssets {
  let cached = interiorAssetCache.get(mats);
  if (cached) return cached;

  cached = {
    geos: {
      unitBoxGeo: new THREE.BoxGeometry(1, 1, 1),
      unitPlaneGeo: new THREE.PlaneGeometry(1, 1),
      unitCylGeo: new THREE.CylinderGeometry(1, 1, 1, 10),
      dishGeo: new THREE.CylinderGeometry(0.16, 0.13, 0.028, 10),
      bowlGeo: new THREE.CylinderGeometry(0.068, 0.045, 0.046, 8),
      cupGeo: new THREE.CylinderGeometry(0.032, 0.026, 0.036, 7),
      banhChungGeo: new THREE.BoxGeometry(0.22, 0.085, 0.22),
      banhTetGeo: new THREE.CylinderGeometry(0.065, 0.065, 0.24, 9),
      stoolTopGeo: new THREE.CylinderGeometry(0.16, 0.15, 0.05, 8),
      stoolLegGeo: new THREE.BoxGeometry(0.045, 0.28, 0.045),
      candleGeo: new THREE.CylinderGeometry(0.018, 0.022, 0.16, 6),
      flameGeo: new THREE.ConeGeometry(0.028, 0.09, 6),
      cordGeo: new THREE.CylinderGeometry(0.012, 0.012, 1, 5),
      shadeConeGeo: new THREE.ConeGeometry(0.22, 0.13, 10, 1, true),
      globeGeo: new THREE.SphereGeometry(0.11, 8, 7),
      vaseGeo: new THREE.CylinderGeometry(0.06, 0.085, 0.26, 8),
      blossomGeo: new THREE.SphereGeometry(0.058, 6, 5),
      chickenGeo: new THREE.SphereGeometry(0.11, 8, 6),
      trayGeo: new THREE.CylinderGeometry(0.2, 0.18, 0.045, 8),
      knobGeo: new THREE.SphereGeometry(0.032, 6, 5),
      potGeo: new THREE.SphereGeometry(0.085, 8, 7),
      spoutGeo: new THREE.CylinderGeometry(0.015, 0.022, 0.08, 6),
      thermosGeo: new THREE.CylinderGeometry(0.055, 0.06, 0.26, 8),
      leafGeo: new THREE.PlaneGeometry(0.24, 0.16),
      fruitGeo: new THREE.SphereGeometry(0.052, 7, 6),
      roundTableTopGeo: new THREE.CylinderGeometry(0.62, 0.6, 0.06, 14),
      roundRugGeo: new THREE.CylinderGeometry(1, 1, 0.02, 18),
    },
    altarRedMat: new THREE.MeshStandardMaterial({ color: 0x741f18, roughness: 0.58 }),
    altarDarkMat: new THREE.MeshStandardMaterial({ color: 0x452618, roughness: 0.6 }),
    stoolMat: new THREE.MeshStandardMaterial({ color: 0x7d4c2a, roughness: 0.68 }),
    bowlWhiteMat: new THREE.MeshStandardMaterial({ color: 0xfcf9f0, roughness: 0.35 }),
    banhChungMat: new THREE.MeshStandardMaterial({ color: 0x3b6e2f, roughness: 0.72 }),
    laDongMat: new THREE.MeshStandardMaterial({ color: 0x2f7d3a, roughness: 0.68, side: THREE.DoubleSide }),
    xoiGacMat: new THREE.MeshStandardMaterial({ color: 0xd93824, roughness: 0.52 }),
    riceWhiteMat: new THREE.MeshStandardMaterial({ color: 0xf7f2e4, roughness: 0.7 }),
    beanGoldMat: new THREE.MeshStandardMaterial({ color: 0xe6c14a, roughness: 0.72 }),
    melonRedMat: new THREE.MeshStandardMaterial({ color: 0xe03d3c, roughness: 0.5 }),
    melonRindMat: new THREE.MeshStandardMaterial({ color: 0x2d6b34, roughness: 0.62 }),
    chickenGoldMat: new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.44 }),
    mutBoxRedMat: new THREE.MeshStandardMaterial({ color: 0xc22b26, roughness: 0.42 }),
    teaPotBlueMat: new THREE.MeshStandardMaterial({ color: 0x2b5d9a, roughness: 0.28, metalness: 0.15 }),
    teaPotJadeMat: new THREE.MeshStandardMaterial({ color: 0x3d8a72, roughness: 0.3, metalness: 0.1 }),
    thermosRedMat: new THREE.MeshStandardMaterial({ color: 0xd1332a, roughness: 0.32, metalness: 0.18 }),
    brassMat: new THREE.MeshStandardMaterial({ color: 0xd8b154, roughness: 0.3, metalness: 0.65 }),
    lampBulbMat: new THREE.MeshBasicMaterial({ color: 0xfff0be }),
    lampGlowMat: new THREE.SpriteMaterial({
      map: mats.glowDiscTex,
      color: 0xffc668,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    flameMat: new THREE.MeshBasicMaterial({ color: 0xffd56a }),
    peachMat: new THREE.MeshStandardMaterial({
      color: 0xff89b0,
      emissive: 0x451220,
      emissiveIntensity: 0.22,
      roughness: 0.58,
    }),
    maiMat: new THREE.MeshStandardMaterial({
      color: 0xffd23f,
      emissive: 0x4a3408,
      emissiveIntensity: 0.25,
      roughness: 0.56,
    }),
    quatFruitMat: new THREE.MeshStandardMaterial({
      color: 0xf57c20,
      emissive: 0x3d1c04,
      emissiveIntensity: 0.2,
      roughness: 0.46,
    }),
    leafDarkMat: new THREE.MeshStandardMaterial({ color: 0x2c612e, roughness: 0.78 }),
    giftGoldMat: new THREE.MeshStandardMaterial({ color: 0xe3af44, roughness: 0.42 }),
    bambooShadeMat: new THREE.MeshStandardMaterial({ color: 0xc29252, roughness: 0.85, side: THREE.DoubleSide }),
    lotusShadeMat: new THREE.MeshStandardMaterial({
      color: 0xfce6d2,
      emissive: 0x6b4628,
      emissiveIntensity: 0.4,
      roughness: 0.65,
      side: THREE.DoubleSide,
    }),
    jadeLanternMat: new THREE.MeshStandardMaterial({
      color: 0x5ea88d,
      emissive: 0x285440,
      emissiveIntensity: 0.35,
      roughness: 0.55,
    }),
    goldLanternMat: new THREE.MeshStandardMaterial({
      color: 0xe8b94d,
      emissive: 0x664210,
      emissiveIntensity: 0.42,
      roughness: 0.5,
    }),
    wallMats: new Map(),
    ceilMats: new Map(),
    stdMats: new Map(),
    scrollMats: new Map(),
  };

  interiorAssetCache.set(mats, cached);
  return cached;
}

function getWallMat(assets: InteriorAssets, color: number, emissive: number): THREE.MeshStandardMaterial {
  let m = assets.wallMats.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: 0.42,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    assets.wallMats.set(color, m);
  }
  return m;
}

function getCeilMat(assets: InteriorAssets, color: number): THREE.MeshStandardMaterial {
  let m = assets.ceilMats.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      emissive: 0x5a3614,
      emissiveIntensity: 0.32,
      roughness: 0.92,
    });
    assets.ceilMats.set(color, m);
  }
  return m;
}

function getStdMat(assets: InteriorAssets, color: number, roughness = 0.72): THREE.MeshStandardMaterial {
  const key = color * 100 + Math.round(roughness * 100);
  let m = assets.stdMats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness });
    assets.stdMats.set(key, m);
  }
  return m;
}

function getScrollMat(assets: InteriorAssets, theme: OpenHouseThemePreset): THREE.MeshStandardMaterial {
  const key = `${theme.id}:${theme.scrollChar}`;
  let m = assets.scrollMats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      map: makeWarmScrollTexture(theme.scrollChar, theme.scrollSub, theme.scrollBg),
      emissive: 0x3a140c,
      emissiveIntensity: 0.35,
      roughness: 0.65,
    });
    assets.scrollMats.set(key, m);
  }
  return m;
}

function makeStool(assets: InteriorAssets, tableMat: THREE.MeshStandardMaterial): THREE.Group {
  const s = new THREE.Group();
  const top = new THREE.Mesh(assets.geos.stoolTopGeo, assets.stoolMat);
  top.position.y = 0.29;
  s.add(top);
  [
    [-0.08, -0.08],
    [0.08, -0.08],
    [-0.08, 0.08],
    [0.08, 0.08],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(assets.geos.stoolLegGeo, tableMat);
    leg.position.set(lx, 0.14, lz);
    s.add(leg);
  });
  return s;
}

function addFloorBlossomPot(
  group: THREE.Group,
  assets: InteriorAssets,
  mats: TetMaterials,
  x: number,
  y: number,
  z: number,
  kind: 'dao' | 'mai' | 'quat'
): void {
  const pot = new THREE.Mesh(assets.geos.vaseGeo, kind === 'quat' ? mats.clay : assets.teaPotBlueMat);
  pot.scale.set(1.65, 1.35, 1.65);
  pot.position.set(x, y + 0.18, z);
  group.add(pot);

  const trunk = new THREE.Mesh(assets.geos.cordGeo, mats.woodDark);
  trunk.scale.set(3.2, 0.56, 3.2);
  trunk.position.set(x, y + 0.54, z);
  group.add(trunk);

  const flowerMat =
    kind === 'dao' ? assets.peachMat : kind === 'mai' ? assets.maiMat : assets.quatFruitMat;

  if (kind === 'quat') {
    const canopy = new THREE.Mesh(assets.geos.globeGeo, assets.leafDarkMat);
    canopy.scale.set(2.3, 2.5, 2.3);
    canopy.position.set(x, y + 0.78, z);
    group.add(canopy);
  }
  for (let b = 0; b < 7; b++) {
    const ang = b * 0.92;
    const rad = kind === 'quat' ? 0.24 : 0.14 + (b % 2) * 0.08;
    const bl = new THREE.Mesh(assets.geos.blossomGeo, flowerMat);
    bl.scale.setScalar(kind === 'quat' ? 0.72 : 1.05);
    bl.position.set(
      x + Math.cos(ang) * rad,
      y + (kind === 'quat' ? 0.72 + (b % 3) * 0.09 : 0.8 + (b % 3) * 0.12),
      z + Math.sin(ang) * rad * 0.8
    );
    group.add(bl);
  }
}

function addPendantLamp(
  group: THREE.Group,
  assets: InteriorAssets,
  mats: TetMaterials,
  ceilY: number,
  style: OpenHouseThemePreset['lampStyle'],
  offsetX = 0
): void {
  const { geos } = assets;
  const cordLen = 0.28;
  if (style === 'twin-lantern') {
    [-0.48, 0.48].forEach((lx) => {
      const c = new THREE.Mesh(geos.cordGeo, mats.woodDark);
      c.scale.set(1, cordLen, 1);
      c.position.set(lx, ceilY - cordLen / 2, 0.26);
      const body = new THREE.Mesh(geos.globeGeo, assets.jadeLanternMat);
      body.scale.set(1.1, 1.35, 1.1);
      body.position.set(lx, ceilY - cordLen - 0.12, 0.26);
      const bulb = new THREE.Mesh(geos.knobGeo, assets.lampBulbMat);
      bulb.position.set(lx, ceilY - cordLen - 0.26, 0.26);
      group.add(c, body, bulb);
    });
  } else {
    const x = offsetX;
    const c = new THREE.Mesh(geos.cordGeo, mats.woodDark);
    c.scale.set(1, cordLen, 1);
    c.position.set(x, ceilY - cordLen / 2, 0.26);
    group.add(c);

    if (style === 'amber-globe') {
      const g = new THREE.Mesh(geos.globeGeo, assets.lampBulbMat);
      g.scale.setScalar(1.25);
      g.position.set(x, ceilY - cordLen - 0.12, 0.26);
      group.add(g);
    } else if (style === 'oct-gold') {
      const body = new THREE.Mesh(geos.trayGeo, assets.goldLanternMat);
      body.scale.set(1.05, 4.8, 1.05);
      body.position.set(x, ceilY - cordLen - 0.11, 0.26);
      const b = new THREE.Mesh(geos.globeGeo, assets.lampBulbMat);
      b.scale.setScalar(0.68);
      b.position.set(x, ceilY - cordLen - 0.23, 0.26);
      group.add(body, b);
    } else {
      const shadeMat =
        style === 'bamboo-cone'
          ? assets.bambooShadeMat
          : style === 'lotus-cream'
          ? assets.lotusShadeMat
          : mats.lacquerRed;
      const shade = new THREE.Mesh(geos.shadeConeGeo, shadeMat);
      shade.position.set(x, ceilY - cordLen - 0.04, 0.26);
      const bulb = new THREE.Mesh(geos.globeGeo, assets.lampBulbMat);
      bulb.scale.setScalar(0.8);
      bulb.position.set(x, ceilY - cordLen - 0.11, 0.26);
      group.add(shade, bulb);
    }
  }

  const glow = new THREE.Sprite(assets.lampGlowMat);
  glow.scale.set(1.55, 1.15, 1);
  glow.position.set(offsetX, ceilY - cordLen - 0.22, 0.3);
  glow.renderOrder = 2;
  group.add(glow);
}

/**
 * Builds a warmly lit, uniquely decorated Vietnamese family interior for each open-door house.
 * All inner surfaces are physically inset well clear of outer shell walls, plinth, and attic skirts
 * to eliminate Z-fighting flicker, and all geometries/materials are cached & shared for performance.
 */
export function buildOpenHouseInterior(
  mats: TetMaterials,
  opts: {
    width: number;
    depth: number;
    wallH: number;
    plinthH: number;
    sceneKind: OpenHouseSceneKind;
    seed: number;
  }
): OpenHouseInteriorHandle {
  const { width, depth, wallH, plinthH, sceneKind, seed } = opts;
  const theme = getOpenHouseTheme(seed);
  const assets = getInteriorAssets(mats);
  const { geos } = assets;
  const group = new THREE.Group();
  group.name = `open-house-interior-${theme.id}`;
  const actors: AnimatedIndoorActor[] = [];

  // Physical inset clearance (wallT = 0.2 + 0.07 inset) prevents coplanar Z-fighting
  const wallT = 0.2;
  const inset = 0.07;
  const innerW = Math.max(2.0, width - (wallT + inset) * 2);
  const innerD = Math.max(1.8, depth - (wallT + inset) * 2);
  const backZ = -innerD / 2;

  const ceilY = plinthH + wallH - 0.26;
  const floorBotY = plinthH + 0.012;
  const floorH = 0.04;
  const floorY = floorBotY + floorH;
  const innerWallH = Math.max(1.5, ceilY - floorBotY);
  const innerWallCenterY = floorBotY + innerWallH / 2;

  const wallMat = getWallMat(assets, theme.wallColor, theme.wallEmissive);
  const ceilMat = getCeilMat(assets, theme.ceilingColor);
  const floorMat = getStdMat(assets, theme.floorColor, 0.78);
  const rugMat = getStdMat(assets, theme.rugColor, 0.92);
  const tableMat = getStdMat(assets, theme.tableColor, 0.56);

  // 1. Floor, inner wall liners, ceiling & distinct rug shape
  const floor = new THREE.Mesh(geos.unitBoxGeo, floorMat);
  floor.scale.set(innerW, floorH, innerD);
  floor.position.set(0, floorBotY + floorH / 2, 0);
  group.add(floor);

  const rugH = 0.02;
  const rugTopY = floorY + 0.01 + rugH;
  if (theme.rugShape === 'round') {
    const r = Math.min(1.22, innerD * 0.44);
    const rug = new THREE.Mesh(geos.roundRugGeo, rugMat);
    rug.scale.set(r * 1.15, 1, r);
    rug.position.set(theme.tableOffsetX, floorY + 0.01 + rugH / 2, 0.22);
    group.add(rug);
  } else {
    const rugW = theme.rugShape === 'runner' ? Math.min(3.1, innerW * 0.78) : Math.min(2.45, innerW * 0.64);
    const rugD = theme.rugShape === 'runner' ? Math.min(1.45, innerD * 0.56) : Math.min(1.8, innerD * 0.66);
    const rug = new THREE.Mesh(geos.unitBoxGeo, rugMat);
    rug.scale.set(rugW, rugH, rugD);
    rug.position.set(theme.tableOffsetX, floorY + 0.01 + rugH / 2, 0.18);
    group.add(rug);
  }

  const backPanel = new THREE.Mesh(geos.unitPlaneGeo, wallMat);
  backPanel.scale.set(innerW, innerWallH, 1);
  backPanel.position.set(0, innerWallCenterY, backZ);
  group.add(backPanel);

  const sideLPanel = new THREE.Mesh(geos.unitPlaneGeo, wallMat);
  sideLPanel.scale.set(innerD, innerWallH, 1);
  sideLPanel.rotation.y = Math.PI / 2;
  sideLPanel.position.set(-innerW / 2, innerWallCenterY, 0);
  group.add(sideLPanel);

  const sideRPanel = new THREE.Mesh(geos.unitPlaneGeo, wallMat);
  sideRPanel.scale.set(innerD, innerWallH, 1);
  sideRPanel.rotation.y = -Math.PI / 2;
  sideRPanel.position.set(innerW / 2, innerWallCenterY, 0);
  group.add(sideRPanel);

  const ceiling = new THREE.Mesh(geos.unitPlaneGeo, ceilMat);
  ceiling.scale.set(innerW, innerD, 1);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, ceilY, 0);
  group.add(ceiling);

  // 2. Varied hanging ceiling lamp
  addPendantLamp(group, assets, mats, ceilY, theme.lampStyle, theme.tableOffsetX);

  // 3. Back wall scroll, altar/cabinet & distinct side furnishings
  const altarX = theme.altarOffsetX;
  const scroll = new THREE.Mesh(geos.unitPlaneGeo, getScrollMat(assets, theme));
  scroll.scale.set(0.76, 0.92, 1);
  scroll.position.set(altarX, Math.min(ceilY - 0.5, floorY + 1.38), backZ + 0.06);
  group.add(scroll);

  const cabinetD = 0.36;
  const cabinetH = 0.7;
  const cabW = Math.min(1.55, innerW * 0.4);
  const cabZ = backZ + cabinetD / 2 + 0.05;
  const cabinet = new THREE.Mesh(geos.unitBoxGeo, seed % 2 === 0 ? assets.altarDarkMat : assets.altarRedMat);
  cabinet.scale.set(cabW, cabinetH, cabinetD);
  cabinet.position.set(altarX, floorY + cabinetH / 2 + 0.005, cabZ);
  group.add(cabinet);

  const cabTopY = floorY + cabinetH + 0.005;
  [-0.46, 0.46].forEach((cx) => {
    const candle = new THREE.Mesh(geos.candleGeo, mats.lacquerRed);
    candle.position.set(altarX + cx, cabTopY + 0.08, cabZ);
    const flame = new THREE.Mesh(geos.flameGeo, assets.flameMat);
    flame.position.set(altarX + cx, cabTopY + 0.21, cabZ);
    group.add(candle, flame);
  });

  if (theme.hasFiveFruit) {
    // Mâm ngũ quả (five-fruit Tết altar tray)
    const tray = new THREE.Mesh(geos.dishGeo, assets.brassMat);
    tray.scale.set(1.25, 1, 1.25);
    tray.position.set(altarX, cabTopY + 0.015, cabZ);
    group.add(tray);
    [
      [0, 0.08, assets.beanGoldMat],
      [-0.08, 0.05, assets.banhChungMat],
      [0.08, 0.05, assets.quatFruitMat],
      [0, 0.055, assets.melonRedMat],
    ].forEach(([fx, fy, fMat]) => {
      const fr = new THREE.Mesh(geos.fruitGeo, fMat as THREE.Material);
      fr.position.set(altarX + (fx as number), cabTopY + (fy as number), cabZ);
      group.add(fr);
    });
  } else {
    const vase = new THREE.Mesh(geos.vaseGeo, theme.blossomKind === 'mai' ? assets.teaPotJadeMat : assets.teaPotBlueMat);
    vase.position.set(altarX + 0.26 * theme.blossomSide, cabTopY + 0.13, cabZ);
    group.add(vase);
    const bMat = theme.blossomKind === 'mai' ? assets.maiMat : assets.peachMat;
    for (let b = 0; b < 4; b++) {
      const bl = new THREE.Mesh(geos.blossomGeo, bMat);
      bl.position.set(
        altarX + 0.26 * theme.blossomSide + Math.cos(b * 1.55) * 0.08,
        cabTopY + 0.34 + (b % 2) * 0.07,
        cabZ + Math.sin(b * 1.55) * 0.05
      );
      group.add(bl);
    }
  }

  // Floor blossom tree / potted kumquat in its assigned corner
  const blossomX = theme.blossomSide * Math.min(innerW * 0.39, 1.62);
  addFloorBlossomPot(group, assets, mats, blossomX, floorY, backZ + 0.45, theme.blossomKind);

  // Opposite-corner unique side prop
  const propX = -theme.blossomSide * Math.min(innerW * 0.38, 1.55);
  if (theme.sideProp === 'gift-stack') {
    const b1 = new THREE.Mesh(geos.unitBoxGeo, assets.mutBoxRedMat);
    b1.scale.set(0.38, 0.24, 0.3);
    b1.position.set(propX, floorY + 0.12, backZ + 0.36);
    const b2 = new THREE.Mesh(geos.unitBoxGeo, assets.giftGoldMat);
    b2.scale.set(0.3, 0.2, 0.24);
    b2.position.set(propX + 0.02, floorY + 0.34, backZ + 0.36);
    group.add(b1, b2);
  } else if (theme.sideProp === 'banh-stack') {
    for (let s = 0; s < 3; s++) {
      const bc = new THREE.Mesh(geos.banhChungGeo, assets.banhChungMat);
      bc.scale.set(1.2, 1.2, 1.2);
      bc.position.set(propX, floorY + 0.06 + s * 0.11, backZ + 0.36);
      bc.rotation.y = s * 0.18;
      group.add(bc);
    }
  } else if (theme.sideProp === 'la-dong-bundle') {
    for (let l = 0; l < 4; l++) {
      const lf = new THREE.Mesh(geos.leafGeo, assets.laDongMat);
      lf.scale.set(1.8, 1.6, 1);
      lf.position.set(propX + l * 0.05, floorY + 0.22, backZ + 0.28);
      lf.rotation.y = -0.3 + l * 0.16;
      lf.rotation.z = 0.2;
      group.add(lf);
    }
  } else if (theme.sideProp === 'tall-vase') {
    const tv = new THREE.Mesh(geos.vaseGeo, assets.teaPotBlueMat);
    tv.scale.set(1.7, 2.35, 1.7);
    tv.position.set(propX, floorY + 0.31, backZ + 0.32);
    group.add(tv);
  } else if (theme.sideProp === 'bench') {
    const bench = new THREE.Mesh(geos.unitBoxGeo, assets.altarDarkMat);
    bench.scale.set(1.15, 0.1, 0.42);
    bench.position.set(propX, floorY + 0.34, backZ + 0.42);
    group.add(bench);
    [-0.45, 0.45].forEach((lx) => {
      const leg = new THREE.Mesh(geos.unitBoxGeo, mats.woodDark);
      leg.scale.set(0.08, 0.34, 0.34);
      leg.position.set(propX + lx, floorY + 0.17, backZ + 0.42);
      group.add(leg);
    });
  } else if (theme.sideProp === 'cabinet') {
    const shelf = new THREE.Mesh(geos.unitBoxGeo, assets.altarDarkMat);
    shelf.scale.set(0.68, 1.28, 0.34);
    shelf.position.set(propX, floorY + 0.64, backZ + 0.24);
    group.add(shelf);
    const jar = new THREE.Mesh(geos.potGeo, assets.mutBoxRedMat);
    jar.position.set(propX, floorY + 1.37, backZ + 0.24);
    group.add(jar);
  }

  // 4. Centerpiece table (shaped, positioned & stocked uniquely per house!)
  const tableX = theme.tableOffsetX;
  const tableZ = 0.26;
  const tableH = theme.tableShape === 'low-wide' ? 0.38 : sceneKind === 'dinner' ? 0.56 : 0.46;
  const tableW = theme.tableShape === 'round' ? 1.15 : sceneKind === 'dinner' ? 1.4 : 1.22;
  const tableD = theme.tableShape === 'round' ? 1.15 : sceneKind === 'dinner' ? 0.86 : 0.78;

  if (theme.tableShape === 'round') {
    const top = new THREE.Mesh(geos.roundTableTopGeo, tableMat);
    top.scale.set(tableW / 1.24, 1, tableD / 1.24);
    top.position.set(tableX, rugTopY + tableH, tableZ);
    const ped = new THREE.Mesh(geos.unitCylGeo, mats.woodDark);
    ped.scale.set(0.11, tableH, 0.11);
    ped.position.set(tableX, rugTopY + tableH * 0.5, tableZ);
    group.add(top, ped);
  } else {
    const top = new THREE.Mesh(geos.unitBoxGeo, tableMat);
    top.scale.set(tableW, 0.06, tableD);
    top.position.set(tableX, rugTopY + tableH, tableZ);
    group.add(top);
    [
      [-tableW * 0.42, -tableD * 0.38],
      [tableW * 0.42, -tableD * 0.38],
      [-tableW * 0.42, tableD * 0.38],
      [tableW * 0.42, tableD * 0.38],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(geos.unitBoxGeo, mats.woodDark);
      leg.scale.set(0.06, tableH, 0.06);
      leg.position.set(tableX + lx, rugTopY + tableH * 0.5, tableZ + lz);
      group.add(leg);
    });
  }

  const tTopY = rugTopY + tableH + 0.03;

  if (sceneKind === 'banh-chung') {
    // House #3: Bánh chưng wrapping prep table (mâm tre, lá dong, bánh vuông, bát nếp & đậu xanh)
    const matTray = new THREE.Mesh(geos.trayGeo, assets.bambooShadeMat);
    matTray.scale.set(2.35, 0.55, 1.8);
    matTray.position.set(tableX, tTopY + 0.015, tableZ);
    group.add(matTray);

    const lf1 = new THREE.Mesh(geos.leafGeo, assets.laDongMat);
    lf1.rotation.x = -Math.PI / 2;
    lf1.position.set(tableX - 0.18, tTopY + 0.032, tableZ + 0.02);
    const lf2 = new THREE.Mesh(geos.leafGeo, assets.laDongMat);
    lf2.rotation.x = -Math.PI / 2;
    lf2.rotation.z = 0.6;
    lf2.position.set(tableX + 0.22, tTopY + 0.034, tableZ - 0.08);
    group.add(lf1, lf2);

    const b1 = new THREE.Mesh(geos.banhChungGeo, assets.banhChungMat);
    b1.position.set(tableX - 0.28, tTopY + 0.072, tableZ - 0.14);
    const b2 = new THREE.Mesh(geos.banhChungGeo, assets.banhChungMat);
    b2.position.set(tableX + 0.04, tTopY + 0.072, tableZ + 0.12);
    b2.rotation.y = 0.22;
    group.add(b1, b2);

    const riceBowl = new THREE.Mesh(geos.bowlGeo, assets.bowlWhiteMat);
    riceBowl.position.set(tableX + 0.34, tTopY + 0.024, tableZ + 0.12);
    const rice = new THREE.Mesh(geos.knobGeo, assets.riceWhiteMat);
    rice.scale.set(1.8, 0.9, 1.8);
    rice.position.set(tableX + 0.34, tTopY + 0.052, tableZ + 0.12);
    const beanBowl = new THREE.Mesh(geos.bowlGeo, assets.bowlWhiteMat);
    beanBowl.position.set(tableX + 0.32, tTopY + 0.024, tableZ - 0.14);
    const bean = new THREE.Mesh(geos.knobGeo, assets.beanGoldMat);
    bean.scale.set(1.7, 0.85, 1.7);
    bean.position.set(tableX + 0.32, tTopY + 0.052, tableZ - 0.14);
    group.add(riceBowl, rice, beanBowl, bean);
  } else if (sceneKind === 'gathering') {
    // House #6: Welcoming corner (phích nước đỏ, khay mứt Tết, đĩa hạt dưa & chén trà xanh)
    const thermos = new THREE.Mesh(geos.thermosGeo, assets.thermosRedMat);
    thermos.position.set(tableX - 0.36, tTopY + 0.13, tableZ - 0.12);
    const tCap = new THREE.Mesh(geos.knobGeo, assets.bowlWhiteMat);
    tCap.position.set(tableX - 0.36, tTopY + 0.27, tableZ - 0.12);
    group.add(thermos, tCap);

    const tray = new THREE.Mesh(geos.trayGeo, assets.mutBoxRedMat);
    tray.position.set(tableX + 0.08, tTopY + 0.024, tableZ + 0.02);
    const knob = new THREE.Mesh(geos.knobGeo, mats.gold);
    knob.position.set(tableX + 0.08, tTopY + 0.06, tableZ + 0.02);
    group.add(tray, knob);

    const seedPlate = new THREE.Mesh(geos.dishGeo, assets.bowlWhiteMat);
    seedPlate.scale.set(0.75, 1, 0.75);
    seedPlate.position.set(tableX + 0.36, tTopY + 0.015, tableZ - 0.16);
    group.add(seedPlate);

    [
      [-0.08, 0.22],
      [0.14, 0.24],
      [0.34, 0.18],
      [-0.14, -0.16],
    ].forEach(([cx, cz]) => {
      const cup = new THREE.Mesh(geos.cupGeo, assets.teaPotJadeMat);
      cup.position.set(tableX + cx, tTopY + 0.018, tableZ + cz);
      group.add(cup);
    });
  } else if (sceneKind === 'dinner') {
    if (theme.id === 'feast-reunion') {
      // House #8: Southern bánh tét + red xôi gấc + steaming brass hotpot + chicken
      const potDish = new THREE.Mesh(geos.trayGeo, assets.brassMat);
      potDish.scale.set(0.95, 2.2, 0.95);
      potDish.position.set(tableX, tTopY + 0.05, tableZ - 0.02);
      const potLid = new THREE.Mesh(geos.knobGeo, mats.gold);
      potLid.position.set(tableX, tTopY + 0.115, tableZ - 0.02);
      group.add(potDish, potLid);

      const bt = new THREE.Mesh(geos.banhTetGeo, assets.banhChungMat);
      bt.rotation.z = Math.PI / 2;
      bt.position.set(tableX - 0.42, tTopY + 0.065, tableZ + 0.12);
      const xoiDish = new THREE.Mesh(geos.dishGeo, assets.bowlWhiteMat);
      xoiDish.position.set(tableX + 0.42, tTopY + 0.015, tableZ + 0.08);
      const xoi = new THREE.Mesh(geos.globeGeo, assets.xoiGacMat);
      xoi.scale.set(1.05, 0.65, 1.05);
      xoi.position.set(tableX + 0.42, tTopY + 0.06, tableZ + 0.08);
      group.add(bt, xoiDish, xoi);
    } else {
      // House #1: Classic northern feast (bánh chưng, gà luộc, dưa hấu đỏ, bát đũa)
      const bcDish = new THREE.Mesh(geos.dishGeo, assets.bowlWhiteMat);
      bcDish.position.set(tableX - 0.28, tTopY + 0.014, tableZ - 0.04);
      const bc = new THREE.Mesh(geos.banhChungGeo, assets.banhChungMat);
      bc.position.set(tableX - 0.28, tTopY + 0.065, tableZ - 0.04);
      group.add(bcDish, bc);

      const chDish = new THREE.Mesh(geos.dishGeo, assets.bowlWhiteMat);
      chDish.position.set(tableX + 0.26, tTopY + 0.014, tableZ - 0.06);
      const ch = new THREE.Mesh(geos.chickenGeo, assets.chickenGoldMat);
      ch.scale.set(1.25, 0.72, 0.92);
      ch.position.set(tableX + 0.26, tTopY + 0.075, tableZ - 0.06);
      group.add(chDish, ch);

      const melonDish = new THREE.Mesh(geos.dishGeo, assets.bowlWhiteMat);
      melonDish.scale.set(0.85, 1, 0.85);
      melonDish.position.set(tableX, tTopY + 0.014, tableZ + 0.22);
      const mRed = new THREE.Mesh(geos.unitBoxGeo, assets.melonRedMat);
      mRed.scale.set(0.16, 0.05, 0.07);
      mRed.position.set(tableX, tTopY + 0.065, tableZ + 0.22);
      const mRind = new THREE.Mesh(geos.unitBoxGeo, assets.melonRindMat);
      mRind.scale.set(0.17, 0.022, 0.075);
      mRind.position.set(tableX, tTopY + 0.032, tableZ + 0.22);
      group.add(melonDish, mRed, mRind);
    }

    [
      [-0.48, -0.22],
      [0.48, -0.22],
      [-0.24, 0.26],
      [0.24, 0.26],
    ].forEach(([bx, bz]) => {
      const b = new THREE.Mesh(geos.bowlGeo, assets.bowlWhiteMat);
      b.position.set(tableX + bx, tTopY + 0.023, tableZ + bz);
      group.add(b);
    });
  } else {
    // Tea scenes (#2 rustic blue ceramic, #5 royal jade/gold with tangerines)
    const potMat = theme.id === 'tea-indigo' ? assets.teaPotJadeMat : assets.teaPotBlueMat;
    const tray = new THREE.Mesh(geos.trayGeo, theme.id === 'tea-indigo' ? assets.giftGoldMat : assets.mutBoxRedMat);
    tray.position.set(tableX - 0.2, tTopY + 0.022, tableZ + 0.02);
    const knob = new THREE.Mesh(geos.knobGeo, mats.gold);
    knob.position.set(tableX - 0.2, tTopY + 0.06, tableZ + 0.02);
    group.add(tray, knob);

    const pot = new THREE.Mesh(geos.potGeo, potMat);
    pot.scale.set(1, 0.85, 1);
    pot.position.set(tableX + 0.2, tTopY + 0.068, tableZ - 0.02);
    const spout = new THREE.Mesh(geos.spoutGeo, potMat);
    spout.position.set(tableX + 0.28, tTopY + 0.08, tableZ - 0.02);
    spout.rotation.z = -0.85;
    group.add(pot, spout);

    if (theme.id === 'tea-indigo') {
      const fPlate = new THREE.Mesh(geos.dishGeo, assets.bowlWhiteMat);
      fPlate.scale.set(0.85, 1, 0.85);
      fPlate.position.set(tableX + 0.04, tTopY + 0.015, tableZ + 0.28);
      group.add(fPlate);
      [-0.05, 0.04, 0.0].forEach((ox, fi) => {
        const tang = new THREE.Mesh(geos.fruitGeo, assets.quatFruitMat);
        tang.scale.setScalar(0.85);
        tang.position.set(tableX + 0.04 + ox, tTopY + 0.058, tableZ + 0.28 + (fi === 2 ? -0.04 : 0.03));
        group.add(tang);
      });
    }

    [
      [0.06, 0.14],
      [0.34, 0.14],
      [0.14, -0.2],
      [0.36, -0.14],
    ].forEach(([cx, cz]) => {
      const cup = new THREE.Mesh(geos.cupGeo, assets.bowlWhiteMat);
      cup.position.set(tableX + cx, tTopY + 0.018, tableZ + cz);
      group.add(cup);
    });
  }

  // 5. Distinct family cast, outfits, poses & seating per house!
  type FamilyMember = {
    x: number;
    z: number;
    ry: number;
    role: 'elder' | 'kid' | 'family';
    activity: AnimatedIndoorActor['activity'];
    standing?: boolean;
    opts: ChibiOptions;
  };

  let members: FamilyMember[];

  if (theme.id === 'tea-rustic') {
    // Cozy trio: grandma + young father + kid
    members = [
      {
        x: tableX - 0.36,
        z: tableZ - 0.62,
        ry: 0.32,
        role: 'elder',
        activity: 'tea',
        opts: { robeColor: 0x5c3e32, pantsColor: 0x262426, hat: 'bun', seated: true, face: 'grandma', scale: 0.94 },
      },
      {
        x: tableX + 0.42,
        z: tableZ - 0.56,
        ry: -0.45,
        role: 'family',
        activity: 'chat',
        opts: { robeColor: 0x3b5878, pantsColor: 0x24262c, hairStyle: 'side-part', seated: true, face: 'smile', scale: 0.95 },
      },
      {
        x: tableX - tableW * 0.5 - 0.28,
        z: tableZ + 0.18,
        ry: Math.PI / 2 - 0.28,
        role: 'kid',
        activity: 'chat',
        opts: { robeColor: 0xe68434, pantsColor: 0x282832, hairStyle: 'straight-bob', seated: true, face: 'kid', scale: 0.8 },
      },
    ];
  } else if (theme.id === 'banh-chung-family') {
    // 4 family members actively wrapping bánh chưng around the bamboo tray
    members = [
      {
        x: tableX - 0.44,
        z: tableZ - 0.62,
        ry: 0.35,
        role: 'family',
        activity: 'wrap',
        opts: { robeColor: 0x2e6f56, pantsColor: 0x24262c, hairStyle: 'short-spiky', seated: true, face: 'determined', scale: 0.95 },
      },
      {
        x: tableX + 0.44,
        z: tableZ - 0.62,
        ry: -0.35,
        role: 'family',
        activity: 'wrap',
        opts: { robeColor: 0xc2495b, pantsColor: 0x2a2428, hat: 'bun', flowerClip: true, seated: true, face: 'cheerful', scale: 0.94 },
      },
      {
        x: tableX - tableW * 0.5 - 0.32,
        z: tableZ + 0.1,
        ry: Math.PI / 2 - 0.22,
        role: 'elder',
        activity: 'chat',
        opts: { robeColor: 0x52463a, pantsColor: 0x262426, hairStyle: 'side-part', beard: true, seated: true, face: 'elder', scale: 0.96 },
      },
      {
        x: tableX + tableW * 0.5 + 0.3,
        z: tableZ + 0.14,
        ry: -Math.PI / 2 + 0.3,
        role: 'kid',
        activity: 'chat',
        opts: { robeColor: 0xd9483e, pantsColor: 0x282832, hat: 'twin-buns', seated: true, face: 'joy', scale: 0.8 },
      },
    ];
  } else if (theme.id === 'tea-indigo') {
    // 4 dressed-up indigo/pink/gold guests sipping tea around round table
    members = [
      {
        x: tableX - 0.42,
        z: tableZ - 0.66,
        ry: 0.32,
        role: 'elder',
        activity: 'tea',
        opts: { robeColor: 0x2b4a7a, pantsColor: 0x20242c, hat: 'khan-dong', beard: true, seated: true, face: 'elder', scale: 0.96 },
      },
      {
        x: tableX + 0.42,
        z: tableZ - 0.66,
        ry: -0.32,
        role: 'family',
        activity: 'chat',
        opts: { robeColor: 0xd9668a, pantsColor: 0x2a2428, hat: 'bun', flowerClip: true, seated: true, face: 'wink', scale: 0.94 },
      },
      {
        x: tableX - 0.78,
        z: tableZ + 0.12,
        ry: Math.PI / 2 - 0.24,
        role: 'family',
        activity: 'tea',
        opts: { robeColor: 0xdca534, pantsColor: 0x262426, hairStyle: 'scallop', seated: true, face: 'smile', scale: 0.92 },
      },
      {
        x: tableX + 0.76,
        z: tableZ + 0.12,
        ry: -Math.PI / 2 + 0.24,
        role: 'kid',
        activity: 'chat',
        opts: { robeColor: 0x3b72b5, pantsColor: 0x282832, hairStyle: 'short-spiky', seated: true, face: 'kid', scale: 0.8 },
      },
    ];
  } else if (theme.id === 'gathering-jade') {
    // Welcoming household: 3 seated + kid standing waving happily
    members = [
      {
        x: tableX - 0.4,
        z: tableZ - 0.58,
        ry: 0.3,
        role: 'elder',
        activity: 'tea',
        opts: { robeColor: 0x3e6e58, pantsColor: 0x24262c, hat: 'bun', seated: true, face: 'grandma', scale: 0.94 },
      },
      {
        x: tableX + 0.38,
        z: tableZ - 0.58,
        ry: -0.32,
        role: 'family',
        activity: 'chat',
        opts: { robeColor: 0xa8322c, pantsColor: 0x282426, hairStyle: 'side-part', seated: true, face: 'cheerful', scale: 0.95 },
      },
      {
        x: tableX + tableW * 0.5 + 0.28,
        z: tableZ + 0.14,
        ry: -Math.PI / 2 + 0.32,
        role: 'family',
        activity: 'tea',
        opts: { robeColor: 0xe3a83c, pantsColor: 0x262426, hairStyle: 'scallop', seated: true, face: 'smile', scale: 0.93 },
      },
      {
        x: tableX - 0.82,
        z: tableZ + 0.22,
        ry: 0.55,
        role: 'kid',
        activity: 'chat',
        standing: true,
        opts: { robeColor: 0xd9483e, pantsColor: 0x282832, hairStyle: 'straight-bob', face: 'joy', scale: 0.8 },
      },
    ];
  } else if (theme.id === 'feast-reunion') {
    // House #8: Standing mother serving hotpot + 3 seated family members
    members = [
      {
        x: tableX - 0.46,
        z: tableZ - 0.64,
        ry: 0.34,
        role: 'elder',
        activity: 'eat',
        opts: { robeColor: 0x3b485a, pantsColor: 0x262426, hairStyle: 'side-part', beard: true, seated: true, face: 'elder', scale: 0.96 },
      },
      {
        x: tableX + 0.44,
        z: tableZ - 0.68,
        ry: -0.22,
        role: 'family',
        activity: 'serve',
        standing: true,
        opts: { robeColor: 0x9b445e, pantsColor: 0x2a2428, hat: 'bun', apron: true, flowerClip: true, face: 'smile', scale: 0.95 },
      },
      {
        x: tableX - tableW * 0.5 - 0.32,
        z: tableZ + 0.08,
        ry: Math.PI / 2 - 0.25,
        role: 'family',
        activity: 'eat',
        opts: { robeColor: 0x2d6b56, pantsColor: 0x24262c, hairStyle: 'short-spiky', seated: true, face: 'cheerful', scale: 0.95 },
      },
      {
        x: tableX + tableW * 0.5 + 0.3,
        z: tableZ + 0.12,
        ry: -Math.PI / 2 + 0.28,
        role: 'kid',
        activity: 'eat',
        opts: { robeColor: 0xe69f34, pantsColor: 0x2b2b34, hairStyle: 'straight-bob', seated: true, face: 'joy', scale: 0.8 },
      },
    ];
  } else {
    // House #1: Royal crimson feast
    members = [
      {
        x: tableX - 0.46,
        z: tableZ - 0.62,
        ry: 0.35,
        role: 'elder',
        activity: 'eat',
        opts: { robeColor: 0x5c382c, pantsColor: 0x262426, hat: 'khan-dong', beard: true, seated: true, face: 'elder', scale: 0.96 },
      },
      {
        x: tableX + 0.46,
        z: tableZ - 0.62,
        ry: -0.35,
        role: 'family',
        activity: 'chat',
        opts: { robeColor: 0xb83834, pantsColor: 0x2a2428, hat: 'bun', flowerClip: true, seated: true, face: 'wink', scale: 0.94 },
      },
      {
        x: tableX - tableW * 0.5 - 0.34,
        z: tableZ + 0.08,
        ry: Math.PI / 2 - 0.25,
        role: 'family',
        activity: 'eat',
        opts: { robeColor: 0x3a5c94, pantsColor: 0x24262c, hairStyle: 'short-spiky', seated: true, face: 'smile', scale: 0.95 },
      },
      {
        x: tableX + tableW * 0.5 + 0.32,
        z: tableZ + 0.12,
        ry: -Math.PI / 2 + 0.28,
        role: 'kid',
        activity: 'chat',
        opts: { robeColor: 0xe69f34, pantsColor: 0x2b2b34, hairStyle: 'straight-bob', seated: true, face: 'kid', scale: 0.8 },
      },
    ];
  }

  members.forEach((fc, idx) => {
    if (!fc.standing) {
      const stool = makeStool(assets, tableMat);
      stool.position.set(fc.x, rugTopY, fc.z);
      group.add(stool);
    }

    const p = buildChibiVillager({ ...fc.opts, castShadow: false }, mats);
    const actorY = fc.standing ? rugTopY : rugTopY + 0.075;
    p.position.set(fc.x, actorY, fc.z);
    p.rotation.y = fc.ry;
    p.userData.npcInteraction = {
      role: fc.role,
      houseScene: sceneKind,
    };
    group.add(p);

    const limbs = p.userData.limbs as { armL: THREE.Group | null; armR: THREE.Group | null } | undefined;
    actors.push({
      group: p,
      baseRy: fc.ry,
      baseY: actorY,
      phase: seed * 1.7 + idx * 1.35,
      activity: fc.activity,
      armL: limbs?.armL ?? null,
      armR: limbs?.armR ?? null,
    });
  });

  return { group, actors };
}

/**
 * Animates indoor family members eating, raising tea cups, wrapping bánh chưng, serving, and chatting warmly.
 */
export function updateOpenHouseActors(actors: AnimatedIndoorActor[], elapsed: number): void {
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    if (!a.group.visible) continue;
    const wave = Math.sin(elapsed * 2.1 + a.phase);
    const slow = Math.sin(elapsed * 1.05 + a.phase * 1.4);
    a.group.rotation.y = a.baseRy + slow * 0.16;
    a.group.position.y = a.baseY + Math.max(0, wave) * 0.014;

    if (a.activity === 'eat') {
      if (a.armR) a.armR.rotation.x = -0.88 - Math.max(0, Math.sin(elapsed * 2.6 + a.phase)) * 0.42;
      if (a.armL) a.armL.rotation.x = -0.58 + slow * 0.08;
    } else if (a.activity === 'tea') {
      if (a.armR) a.armR.rotation.x = -0.78 - Math.max(0, Math.sin(elapsed * 1.6 + a.phase)) * 0.48;
      if (a.armL) a.armL.rotation.x = -0.32 + wave * 0.12;
    } else if (a.activity === 'wrap') {
      if (a.armR) a.armR.rotation.x = -0.95 + Math.sin(elapsed * 3.1 + a.phase) * 0.18;
      if (a.armL) a.armL.rotation.x = -0.95 - Math.sin(elapsed * 3.1 + a.phase) * 0.18;
    } else if (a.activity === 'serve') {
      if (a.armR) a.armR.rotation.x = -0.72 + Math.sin(elapsed * 1.8 + a.phase) * 0.25;
      if (a.armL) a.armL.rotation.x = -0.68 - Math.sin(elapsed * 1.8 + a.phase) * 0.2;
    } else {
      if (a.armR) a.armR.rotation.x = -0.64 + wave * 0.28;
      if (a.armL) a.armL.rotation.x = -0.46 - wave * 0.22;
    }
  }
}

import * as THREE from 'three';
import type { TetMaterials } from './materials';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates a curved Vietnamese hip-and-gable roof with gentle concave sag
 * and upturned flying corners (mái cong đầu đao).
 */
export function createCurvedRoofGeometry(
  w: number,
  d: number,
  rise: number,
  cornerLift = 0.28,
  segX = 18,
  segZ = 10
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(w, d, segX, segZ);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const hw = w * 0.5;
  const hd = d * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = Math.min(1, Math.max(0, Math.abs(x) / hw)); // 0 center -> 1 side
    const nz = Math.min(1, Math.max(0, Math.abs(z) / hd)); // 0 ridge -> 1 eave
    // traditional concave slope
    const slope = Math.pow(Math.max(0, 1 - nz), 1.38);
    let y = slope * rise;
    // gentle ridge dip & rising ends
    const endCurve = Math.pow(nx, 2.2) * (cornerLift * 0.45);
    y += endCurve * (1 - nz * 0.45);
    // dramatic upturned corner eaves (đầu đao)
    const cornerFactor = Math.pow(nx, 2.1) * Math.pow(nz, 1.8);
    y += cornerFactor * cornerLift;
    // subtle hip bevel on sides
    const hipX = nx > 0.72 ? (nx - 0.72) / 0.28 : 0;
    y -= hipX * hipX * rise * 0.14 * (1 - nz);
    pos.setY(i, Number.isFinite(y) ? y : 0);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a composite Hội An silk lantern with wooden caps, brass rings, and silk tassel.
 */
export function createLantern(
  mats: TetMaterials,
  variant: 'red' | 'amber' | 'gold' | 'pink' = 'red',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat =
    variant === 'amber'
      ? mats.lanternSilkAmber
      : variant === 'gold'
      ? mats.lanternSilkGold
      : variant === 'pink'
      ? mats.lanternSilkPink
      : mats.lanternSilkRed;

  // plump pear/oval silhouette via LatheGeometry
  const pts = [
    new THREE.Vector2(0.045, -0.17),
    new THREE.Vector2(0.11, -0.13),
    new THREE.Vector2(0.155, -0.05),
    new THREE.Vector2(0.165, 0.03),
    new THREE.Vector2(0.145, 0.11),
    new THREE.Vector2(0.095, 0.16),
    new THREE.Vector2(0.045, 0.18),
  ];
  const bodyGeo = new THREE.LatheGeometry(pts, 14);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  g.add(body);

  // top & bottom wooden lacquer caps
  const capGeo = new THREE.CylinderGeometry(0.055, 0.062, 0.036, 12);
  const topCap = new THREE.Mesh(capGeo, mats.lanternTrim);
  topCap.position.y = 0.185;
  const botCap = new THREE.Mesh(capGeo, mats.lanternTrim);
  botCap.position.y = -0.175;
  g.add(topCap, botCap);

  // gold collar rings
  const ringGeo = new THREE.TorusGeometry(0.054, 0.008, 6, 14);
  ringGeo.rotateX(Math.PI / 2);
  const topRing = new THREE.Mesh(ringGeo, mats.gold);
  topRing.position.y = 0.168;
  const botRing = new THREE.Mesh(ringGeo, mats.gold);
  botRing.position.y = -0.158;
  g.add(topRing, botRing);

  // hanging cord & bottom silk tassel
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 5), mats.gold);
  cord.position.y = 0.27;
  g.add(cord);

  const tasselTop = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mats.gold);
  tasselTop.position.y = -0.215;
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16, 8), mats.lacquerRed);
  tassel.position.y = -0.3;
  g.add(tasselTop, tassel);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Adds a curved ridge beam and upturned corner dragon finials to a roof group.
 */
function addRoofRidges(group: THREE.Group, w: number, d: number, rise: number, cornerLift: number, yBase: number, mats: TetMaterials) {
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.16, 0.18), mats.tileRidge);
  ridge.position.set(0, yBase + rise + 0.08, 0);
  group.add(ridge);

  // gilded end finials (kìm nóc)
  [-1, 1].forEach((sx) => {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), mats.gold);
    finial.position.set(sx * (w * 0.48), yBase + rise + 0.22, 0);
    finial.rotation.z = -sx * 0.22;
    group.add(finial);
  });

  // 4 upturned corner blade ornaments (đầu đao)
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * (w * 0.44), yBase + cornerLift * 0.72, sz * (d * 0.44)),
        new THREE.Vector3(sx * (w * 0.51), yBase + cornerLift + 0.12, sz * (d * 0.5)),
        new THREE.Vector3(sx * (w * 0.55), yBase + cornerLift + 0.42, sz * (d * 0.53)),
      ]);
      const blade = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.055, 6, false), mats.tileRidge);
      group.add(blade);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mats.gold);
      tip.position.set(sx * (w * 0.55), yBase + cornerLift + 0.42, sz * (d * 0.53));
      group.add(tip);
    });
  });
}

/**
 * Builds the majestic Đình Làng Bắc Bộ communal temple pavilion behind the market stalls.
 * Serves as the tall silhouette landmark directly visible from the hero spawn camera.
 */
export function buildDinhLang(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'dinh-lang';

  // Two-tier stepped stone plinth
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.38, 6.2), mats.stonePlinth);
  base1.position.y = 0.19;
  base1.receiveShadow = true;
  base1.castShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.32, 5.2), mats.stonePlinth);
  base2.position.y = 0.54;
  base2.receiveShadow = true;
  g.add(base2);

  // Front stone stairs + flanked low rails
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.36), mats.stonePlinth);
    step.position.set(0, 0.09 + i * 0.2, 3.6 - i * 0.32);
    step.receiveShadow = true;
    g.add(step);
  }
  [-1.72, 1.72].forEach((sx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 1.2), mats.stonePlinth);
    rail.position.set(sx, 0.38, 3.25);
    rail.rotation.x = 0.28;
    g.add(rail);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.stonePlinth);
    orb.position.set(sx, 0.58, 3.75);
    g.add(orb);
  });

  // Interior sanctuary wall radiating warm candlelit gold through lattice doors
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.9, 0.3), mats.plasterWall);
  backWall.position.set(0, 2.15, -2.0);
  g.add(backWall);

  [-4.25, 4.25].forEach((sx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.9, 4.0), mats.plasterWall);
    sideWall.position.set(sx, 2.15, -0.15);
    g.add(sideWall);
  });

  // Warm sanctuary glow backing behind front wooden lattice doors
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffb860,
    emissive: new THREE.Color(0xff9438),
    emissiveIntensity: 0.9,
    roughness: 0.6,
  });
  const doorBacking = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.1), glowMat);
  doorBacking.position.set(0, 1.78, -0.6);
  g.add(doorBacking);

  // Wooden lattice door mullions (cửa bức bàn)
  for (let x = -3.4; x <= 3.41; x += 0.68) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 0.14), mats.woodDark);
    bar.position.set(x, 1.82, -0.54);
    g.add(bar);
  }
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.12, 0.16), mats.woodDark);
  midRail.position.set(0, 1.65, -0.54);
  g.add(midRail);

  // 6 sturdy lacquered timber front columns sitting on stone drum bases
  const colXs = [-3.9, -2.05, -0.85, 0.85, 2.05, 3.9];
  colXs.forEach((cx) => {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.2, 12), mats.stonePlinth);
    drum.position.set(cx, 0.8, 1.9);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 2.75, 12), mats.lacquerRed);
    col.position.set(cx, 2.24, 1.9);
    col.castShadow = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.025, 8, 14), mats.gold);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(cx, 3.42, 1.9);
    g.add(drum, col, collar);
  });

  // Main front timber beam & gilded hoành phi plaque
  const beam = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.28, 0.34), mats.woodDark);
  beam.position.set(0, 3.66, 1.9);
  g.add(beam);

  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.92, 0.14), mats.woodDark);
  plaqueFrame.position.set(0, 3.38, 2.14);
  const plaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.68, 0.76),
    mats.makeSignMaterial('ĐÌNH LÀNG', '#5e1410', '#f7d574', 512, 148)
  );
  plaqueFace.position.set(0, 3.38, 2.22);
  g.add(plaqueFrame, plaqueFace);

  // Pair of crimson câu đối scrolls flanking central bay
  const scrollL = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1.65), mats.makeScrollMaterial('春', 'XUÂN'));
  scrollL.position.set(-0.85, 2.22, 2.1);
  const scrollR = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1.65), mats.makeScrollMaterial('福', 'PHÚC'));
  scrollR.position.set(0.85, 2.22, 2.1);
  g.add(scrollL, scrollR);

  // Hanging red & gold lanterns along the Đình eaves
  [-3.0, -1.45, 1.45, 3.0].forEach((lx, i) => {
    const lant = createLantern(mats, i % 2 === 0 ? 'red' : 'amber', 1.12);
    lant.position.set(lx, 3.16, 2.38);
    g.add(lant);
  });

  // Lower curved roof tier
  const lowerRoof = new THREE.Mesh(createCurvedRoofGeometry(11.8, 6.9, 1.45, 0.56, 22, 12), mats.tileRoof);
  lowerRoof.position.set(0, 3.55, 0);
  lowerRoof.castShadow = true;
  lowerRoof.receiveShadow = true;
  g.add(lowerRoof);
  addRoofRidges(g, 11.8, 6.9, 1.45, 0.56, 3.55, mats);

  // Upper neck clerestory & gilded trim
  const upperNeck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.9, 3.2), mats.lacquerRed);
  upperNeck.position.set(0, 4.95, 0);
  g.add(upperNeck);
  [-2.0, -0.7, 0.7, 2.0].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.45), glowMat);
    win.position.set(wx, 5.02, 1.62);
    g.add(win);
  });

  // Upper grand curved double-eave roof
  const upperRoof = new THREE.Mesh(createCurvedRoofGeometry(8.2, 4.9, 1.75, 0.62, 20, 10), mats.tileRoof);
  upperRoof.position.set(0, 5.25, 0);
  upperRoof.castShadow = true;
  g.add(upperRoof);
  addRoofRidges(g, 8.2, 4.9, 1.75, 0.62, 5.25, mats);

  // Central gilded rooftop medallion (lưỡng long / mặt nguyệt)
  const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 18), mats.gold);
  sunRing.position.set(0, 7.36, 0);
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mats.gold);
  sunCore.position.set(0, 7.36, 0);
  g.add(sunRing, sunCore);

  return g;
}

/**
 * Builds the Cổng Tam Quan village entrance gate on the south perimeter.
 */
export function buildVillageGate(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'village-gate';

  // 4 plaster pillars with stone plinths and red decorative trim
  const xs = [-3.6, -1.65, 1.65, 3.6];
  xs.forEach((px, i) => {
    const isMain = i === 1 || i === 2;
    const h = isMain ? 3.8 : 2.95;
    const w = isMain ? 0.56 : 0.44;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.36, w + 0.18), mats.stonePlinth);
    base.position.set(px, 0.18, 0);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mats.plasterWall);
    pillar.position.set(px, 0.36 + h / 2, 0);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.16, w + 0.22), mats.lacquerRed);
    cap.position.set(px, 0.36 + h + 0.08, 0);
    g.add(base, pillar, cap);
  });

  // Main central lintel & plaque
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.62, 0.48), mats.plasterWall);
  lintel.position.set(0, 3.7, 0);
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.62), mats.makeSignMaterial('CHỢ QUÊ TẾT', '#6b1812', '#f7d574', 512, 128));
  signBack.position.set(0, 3.7, -0.26);
  signBack.rotation.y = Math.PI;
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.62), mats.makeSignMaterial('CHỢ QUÊ TẾT', '#6b1812', '#f7d574', 512, 128));
  signFront.position.set(0, 3.7, 0.26);
  g.add(lintel, signFront, signBack);

  // Side lower lintels
  [-2.62, 2.62].forEach((cx) => {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.38, 0.38), mats.plasterWall);
    sl.position.set(cx, 2.95, 0);
    g.add(sl);
    const sRoof = new THREE.Mesh(createCurvedRoofGeometry(2.4, 1.45, 0.65, 0.22, 10, 6), mats.tileRoof);
    sRoof.position.set(cx, 3.22, 0);
    g.add(sRoof);
  });

  // Central curved tiled roof
  const cRoof = new THREE.Mesh(createCurvedRoofGeometry(4.9, 2.1, 1.1, 0.34, 14, 8), mats.tileRoof);
  cRoof.position.set(0, 4.18, 0);
  g.add(cRoof);
  addRoofRidges(g, 4.9, 2.1, 1.1, 0.34, 4.18, mats);

  // Twin entrance lanterns
  [-1.65, 1.65].forEach((lx) => {
    const lant = createLantern(mats, 'red', 1.05);
    lant.position.set(lx, 2.75, -0.58);
    g.add(lant);
  });

  return g;
}

/**
 * Builds a traditional Vietnamese 3-bay house (nhà ngói ba gian) with glowing shutter windows.
 */
export function buildVillageHouse(mats: TetMaterials, width = 5.4, depth = 3.4, wallH = 2.45): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.26, depth + 0.3), mats.stonePlinth);
  plinth.position.y = 0.13;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, wallH, depth), mats.plasterWall);
  body.position.y = 0.26 + wallH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(plinth, body);

  const glowWinMat = new THREE.MeshStandardMaterial({
    color: 0xffd794,
    emissive: new THREE.Color(0xffa445),
    emissiveIntensity: 0.98,
    roughness: 0.35,
  });

  // Front wooden door & two warm windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.72, 0.08), mats.woodDark);
  door.position.set(0, 0.26 + 0.86, depth / 2 + 0.02);
  g.add(door);

  [-width * 0.31, width * 0.31].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.78, 0.08), mats.woodDark);
    frame.position.set(wx, 1.48, depth / 2 + 0.02);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.6), glowWinMat);
    pane.position.set(wx, 1.48, depth / 2 + 0.07);
    g.add(frame, pane);
  });

  const roof = new THREE.Mesh(createCurvedRoofGeometry(width + 1.15, depth + 1.1, 1.38, 0.24, 14, 8), mats.tileRoof);
  roof.position.y = 0.26 + wallH - 0.1;
  roof.castShadow = true;
  g.add(roof);
  addRoofRidges(g, width + 1.15, depth + 1.1, 1.38, 0.24, 0.26 + wallH - 0.1, mats);

  // One small hanging lantern under front eave
  const lant = createLantern(mats, 'amber', 0.72);
  lant.position.set(0, 0.26 + wallH - 0.36, depth / 2 + 0.38);
  g.add(lant);

  return g;
}

/**
 * Lightweight glowing traditional cottage for mid-ground & distant rolling village terraces.
 * Uses fewer segments so 40+ layered houses render smoothly even on software WebGL.
 */
export function buildDistantHouse(
  mats: TetMaterials,
  width = 4.8,
  depth = 3.0,
  wallH = 2.35,
  glowMat?: THREE.Material,
  wallMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const baseH = 2.8; // deep foundation anchors 100% into sloping hillsides with zero floating corners
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, wallH + baseH, depth),
    wallMat ?? mats.plasterWall
  );
  body.position.y = (wallH - baseH) / 2;
  g.add(body);

  const winMat =
    glowMat ??
    new THREE.MeshBasicMaterial({
      color: 0xffc663,
    });

  // Traditional dark wooden central door with subtle warm interior crack
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.44, 0.08), mats.woodDark);
  doorFrame.position.set(0, 0.72, depth / 2 + 0.02);
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.15), winMat);
  doorGlow.position.set(0, 0.7, depth / 2 + 0.07);
  g.add(doorFrame, doorGlow);

  // Two framed warm shuttered windows
  [-width * 0.31, width * 0.31].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.74, 0.08), mats.woodDark);
    frame.position.set(wx, 1.32, depth / 2 + 0.02);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.54), winMat);
    pane.position.set(wx, 1.32, depth / 2 + 0.07);
    g.add(frame, pane);
  });

  // Deeper curved terracotta tiled roof matching Đình Làng & Tier 1 houses
  const roof = new THREE.Mesh(createCurvedRoofGeometry(width + 1.28, depth + 1.18, 1.66, 0.3, 8, 4), mats.tileRoof);
  roof.position.y = wallH - 0.14;
  g.add(roof);

  // Crisp roof ridge line
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.92, 0.15, 0.18), mats.tileRidge);
  ridge.position.y = wallH + 1.46;
  g.add(ridge);

  // Tiny warm lantern dot under front eave
  const lantDot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), winMat);
  lantDot.position.set(0, wallH - 0.34, depth / 2 + 0.44);
  g.add(lantDot);

  return g;
}

/**
 * Builds the Hero Cây Đào Nhật Tân (peach blossom tree) inside a glazed Bát Tràng pot.
 * Returns the group plus exact world-relative `lixiHooks` for the 3 dangling envelopes.
 */
export function buildPeachTree(mats: TetMaterials): {
  group: THREE.Group;
  lixiHooks: Array<[number, number, number]>;
  blossomMeshes: THREE.InstancedMesh;
} {
  const g = new THREE.Group();
  g.name = 'hero-peach-tree';
  const rand = seededRand(888);

  // 1. Octagonal glazed Bát Tràng ceramic planter
  const potPoints = [
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.42, 0.08),
    new THREE.Vector2(0.48, 0.34),
    new THREE.Vector2(0.56, 0.56),
    new THREE.Vector2(0.62, 0.62),
    new THREE.Vector2(0.52, 0.64),
    new THREE.Vector2(0.48, 0.54),
  ];
  const potGeo = new THREE.LatheGeometry(potPoints, 10);
  const pot = new THREE.Mesh(potGeo, mats.ceramicBlueWhite);
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  // Gold lip accent
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.02, 8, 20), mats.gold);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.61;
  g.add(lip);

  // Dark soil mound inside pot + moss tufts
  const soil = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0x2e2118, roughness: 0.96 })
  );
  soil.scale.set(1, 0.28, 1);
  soil.position.y = 0.54;
  g.add(soil);

  // 2. Sculpted gnarled peach trunk & curving limbs (TubeGeometry)
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.45, 0),
    new THREE.Vector3(-0.08, 1.05, 0.06),
    new THREE.Vector3(0.14, 1.65, -0.05),
    new THREE.Vector3(-0.04, 2.25, 0.08),
    new THREE.Vector3(0.12, 2.85, -0.02),
  ]);
  const mainTrunk = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 18, 0.115, 9, false), mats.peachBark);
  mainTrunk.castShadow = true;
  g.add(mainTrunk);

  const branchDefs: Array<Array<[number, number, number]>> = [
    [[0.02, 1.45, 0.04], [0.46, 1.75, 0.38], [0.95, 2.02, 0.68], [1.28, 2.38, 0.85]],
    [[-0.04, 1.55, 0.02], [-0.52, 1.88, 0.32], [-0.92, 2.08, 0.65], [-1.18, 2.32, 0.82]],
    [[0.08, 1.78, -0.05], [0.55, 2.22, -0.35], [0.98, 2.52, -0.68], [1.16, 2.75, -0.82]],
    [[-0.02, 1.98, -0.02], [-0.48, 2.38, -0.36], [-0.88, 2.66, -0.65], [-1.05, 2.95, -0.78]],
    [[0.05, 2.25, 0.08], [0.38, 2.72, 0.36], [0.68, 3.05, 0.56], [0.82, 3.3, 0.62]],
    [[-0.02, 2.38, 0.05], [-0.34, 2.82, 0.28], [-0.58, 3.22, 0.36]],
    [[0.12, 2.65, -0.02], [0.22, 3.12, -0.18], [0.18, 3.55, -0.08]],
    [[0.46, 1.75, 0.38], [0.58, 1.58, 0.72], [0.76, 1.52, 0.92]],
    [[-0.52, 1.88, 0.32], [-0.62, 1.72, 0.74], [-0.72, 1.66, 0.96]],
    [[0.55, 2.22, -0.35], [0.82, 2.28, -0.02], [1.06, 2.48, 0.22]],
    [[-0.48, 2.38, -0.36], [-0.78, 2.5, -0.05], [-1.02, 2.72, 0.14]],
  ];

  const blossomAnchors: THREE.Vector3[] = [];
  branchDefs.forEach((pts, bi) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const radius = bi < 5 ? 0.056 : bi < 7 ? 0.044 : 0.032;
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, radius, 7, false), mats.peachBark);
    mesh.castShadow = true;
    g.add(mesh);

    const samples = 10;
    for (let s = 1; s <= samples; s++) {
      blossomAnchors.push(curve.getPoint(s / samples));
    }
  });

  // Tapered flared root spurs gripping the soil
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.72, 0),
      new THREE.Vector3(Math.cos(a) * 0.2, 0.62, Math.sin(a) * 0.2),
      new THREE.Vector3(Math.cos(a) * 0.36, 0.52, Math.sin(a) * 0.36),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 6, 0.048, 6, false), mats.peachBark));
  }

  // 3. Layered 5-petal peach blossoms (InstancedMesh, ~520 clusters)
  const petalShape = new THREE.Shape();
  for (let p = 0; p < 5; p++) {
    const a0 = (p / 5) * Math.PI * 2;
    const aMid = a0 + Math.PI / 5;
    const rOut = 0.072;
    const rIn = 0.022;
    if (p === 0) petalShape.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    petalShape.quadraticCurveTo(
      Math.cos(aMid) * rOut * 1.18,
      Math.sin(aMid) * rOut * 1.18,
      Math.cos(a0 + (Math.PI * 2) / 5) * rIn,
      Math.sin(a0 + (Math.PI * 2) / 5) * rIn
    );
  }
  const flowerGeo = new THREE.ShapeGeometry(petalShape, 5);
  const count = 840;
  const blossomMeshes = new THREE.InstancedMesh(flowerGeo, mats.peachPetal, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = [0xff8fb1, 0xffa8c2, 0xf66b96, 0xffc6d8, 0xf25b88, 0xffe0ea];

  for (let i = 0; i < count; i++) {
    const anchor = blossomAnchors[i % blossomAnchors.length];
    const spread = 0.27;
    dummy.position.set(
      anchor.x + (rand() - 0.5) * spread * 2,
      anchor.y + (rand() - 0.36) * spread * 1.5,
      anchor.z + (rand() - 0.5) * spread * 2
    );
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    const sc = 0.74 + rand() * 1.05;
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    blossomMeshes.setMatrixAt(i, dummy.matrix);
    color.setHex(palette[Math.floor(rand() * palette.length)]);
    blossomMeshes.setColorAt(i, color);
  }
  blossomMeshes.instanceMatrix.needsUpdate = true;
  if (blossomMeshes.instanceColor) blossomMeshes.instanceColor.needsUpdate = true;
  blossomMeshes.computeBoundingSphere();
  g.add(blossomMeshes);

  // Small decorative red silk lantern & ribbon tags nestled in lower canopy
  const treeLantern = createLantern(mats, 'gold', 0.42);
  treeLantern.position.set(0.68, 1.98, 0.52);
  g.add(treeLantern);

  // 3 local outer branch tips for the dangling Lì xì envelopes
  const lixiHooks: Array<[number, number, number]> = [
    [1.12, 2.26, 0.72],
    [-1.02, 2.15, 0.76],
    [0.52, 2.66, -0.45],
  ];

  return { group: g, lixiHooks, blossomMeshes };
}

/**
 * Builds an ornate glazed pot with a branching Kumquat tree (Cây Quất Cảnh) bursting with orange fruit.
 */
export function buildKumquatPot(mats: TetMaterials, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(Math.round(scale * 777) + 41);

  const pot = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.18, 0),
        new THREE.Vector2(0.24, 0.14),
        new THREE.Vector2(0.28, 0.34),
        new THREE.Vector2(0.32, 0.39),
        new THREE.Vector2(0.25, 0.41),
      ],
      10
    ),
    mats.clay
  );
  pot.castShadow = true;
  g.add(pot);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.56, 7), mats.peachBark);
  trunk.position.y = 0.62;
  g.add(trunk);

  // tiered conical foliage clusters
  const leafGeo = new THREE.DodecahedronGeometry(0.2, 0);
  const tiers = [
    { y: 0.76, r: 0.27, n: 6 },
    { y: 0.98, r: 0.21, n: 5 },
    { y: 1.18, r: 0.12, n: 3 },
  ];
  const fruitMat = new THREE.MeshStandardMaterial({
    color: 0xf47a1a,
    emissive: new THREE.Color(0x522000),
    emissiveIntensity: 0.38,
    roughness: 0.28,
    metalness: 0.05,
  });
  const fruitGeo = new THREE.SphereGeometry(0.044, 8, 6);

  tiers.forEach((tier) => {
    for (let i = 0; i < tier.n; i++) {
      const a = (i / tier.n) * Math.PI * 2 + tier.y * 2;
      const cx = Math.cos(a) * tier.r;
      const cz = Math.sin(a) * tier.r;
      const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? mats.foliageMid : mats.foliageDark);
      leaf.position.set(cx, tier.y, cz);
      leaf.scale.set(0.95, 0.78, 0.95);
      leaf.rotation.set(rand(), rand(), rand());
      leaf.castShadow = true;
      g.add(leaf);

      for (let f = 0; f < 2; f++) {
        const fa = a + (f === 0 ? -0.35 : 0.35);
        const fruit = new THREE.Mesh(fruitGeo, fruitMat);
        fruit.position.set(cx + Math.cos(fa) * 0.15, tier.y + (f === 0 ? 0.04 : -0.05), cz + Math.sin(fa) * 0.15);
        g.add(fruit);
      }
    }
  });

  const topLeaf = new THREE.Mesh(leafGeo, mats.foliageLight);
  topLeaf.position.set(0, 1.32, 0);
  topLeaf.scale.set(0.68, 0.72, 0.68);
  g.add(topLeaf);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds an ancient banyan tree (Cây Đa) with flared roots, gnarled trunk, aerial roots, and sculpted layered canopy.
 */
export function buildBanyanTree(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(515);

  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.18, 1.6, 0.12),
    new THREE.Vector3(0.08, 3.1, -0.08),
    new THREE.Vector3(-0.06, 4.3, 0.05),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 12, 0.42, 9, false), mats.banyanBark);
  trunk.castShadow = true;
  g.add(trunk);

  // Flared root buttresses gripping ground
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.45, 0),
      new THREE.Vector3(Math.cos(a) * 0.68, 0.62, Math.sin(a) * 0.68),
      new THREE.Vector3(Math.cos(a) * 1.18, 0.0, Math.sin(a) * 1.18),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(rc, 6, 0.17, 6, false), mats.banyanBark));
  }

  // Spread limbs + hanging aerial roots + multi-puff layered foliage (zero giant balloons!)
  const limbs: Array<[number, number, number]> = [
    [2.5, 4.9, 1.2],
    [-2.5, 4.7, 1.4],
    [1.9, 5.2, -1.9],
    [-2.1, 5.0, -1.6],
    [0.2, 5.7, 0.3],
    [0.4, 4.6, 2.2],
  ];
  const puffGeo = new THREE.DodecahedronGeometry(0.92, 1);
  const leafColors = [0x244222, 0x2f562a, 0x3b6931, 0x4b7d39];
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });
  const totalPuffs = limbs.length * 6;
  const canopy = new THREE.InstancedMesh(puffGeo, leafMat, totalPuffs);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  let idx = 0;

  limbs.forEach((end) => {
    const lc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.9, 0),
      new THREE.Vector3(end[0] * 0.52, end[1] - 0.65, end[2] * 0.52),
      new THREE.Vector3(end[0], end[1], end[2]),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(lc, 8, 0.18, 7, false), mats.banyanBark));

    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2 + rand();
      const rad = p === 0 ? 0 : 0.72 + rand() * 0.55;
      dummy.position.set(
        end[0] + Math.cos(a) * rad,
        end[1] + 0.15 + (p === 0 ? 0.5 : (rand() - 0.4) * 0.55),
        end[2] + Math.sin(a) * rad
      );
      dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      dummy.scale.set(1.0 + rand() * 0.5, 0.58 + rand() * 0.25, 0.95 + rand() * 0.45);
      dummy.updateMatrix();
      canopy.setMatrixAt(idx, dummy.matrix);
      c.setHex(leafColors[idx % leafColors.length]);
      canopy.setColorAt(idx, c);
      idx++;
    }

    for (let k = 0; k < 2; k++) {
      const rx = end[0] * (0.62 + k * 0.2);
      const rz = end[2] * (0.62 + k * 0.2);
      const rLen = end[1] - 0.7;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, rLen, 5), mats.banyanBark);
      root.position.set(rx, rLen / 2, rz);
      g.add(root);
    }
  });
  canopy.instanceMatrix.needsUpdate = true;
  if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
  canopy.computeBoundingSphere();
  g.add(canopy);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.2, 7, 16), mats.stonePlinth);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.1;
  g.add(ring);

  return g;
}

/**
 * Builds slender curved areca palms (Cây Cau) with natural drooping arched fronds.
 */
export function buildArecaPalm(mats: TetMaterials, height = 5.4, lean = 0.35): THREE.Group {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(lean * 0.35, height * 0.45, lean * 0.2),
    new THREE.Vector3(lean, height, lean * 0.3),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.088, 7, false), mats.bambooDark);
  trunk.castShadow = true;
  g.add(trunk);

  const top = curve.getPoint(1);
  // Build arched tapering palm frond geometry
  const frondGeo = new THREE.PlaneGeometry(0.42, 1.85, 2, 7);
  frondGeo.rotateX(-Math.PI / 2);
  frondGeo.translate(0, 0, 0.92);
  const fpos = frondGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fpos.count; i++) {
    const x = fpos.getX(i);
    const z = fpos.getZ(i);
    const t = Math.min(1, Math.max(0, z / 1.85));
    const taper = Math.sin(t * Math.PI) * 0.95 + 0.08 * (1 - t);
    const archY = Math.sin(t * Math.PI * 0.85) * 0.36 - t * t * 0.65;
    fpos.setX(i, x * taper);
    fpos.setY(i, archY);
  }
  frondGeo.computeVertexNormals();

  const frondMatA = mats.foliageMid.clone();
  frondMatA.side = THREE.DoubleSide;
  const frondMatB = mats.foliageDark.clone();
  frondMatB.side = THREE.DoubleSide;

  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const frond = new THREE.Mesh(frondGeo, i % 2 === 0 ? frondMatA : frondMatB);
    frond.position.copy(top);
    frond.rotation.y = a;
    frond.rotation.x = i % 3 === 0 ? -0.18 : 0.14;
    g.add(frond);
  }
  return g;
}

/**
 * Builds a clustered grove of jointed bamboo stalks (Bụi Tre làng quê).
 */
export function buildBambooGrove(mats: TetMaterials, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(seed * 97 + 13);
  const stalkCount = 7;
  const leafGeo = new THREE.DodecahedronGeometry(0.46, 0);

  for (let i = 0; i < stalkCount; i++) {
    const a = (i / stalkCount) * Math.PI * 2 + rand() * 0.4;
    const dist = 0.15 + rand() * 0.55;
    const h = 3.2 + rand() * 2.2;
    const bx = Math.cos(a) * dist;
    const bz = Math.sin(a) * dist;
    const leanX = Math.cos(a) * (0.28 + rand() * 0.38);
    const leanZ = Math.sin(a) * (0.28 + rand() * 0.38);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, 0, bz),
      new THREE.Vector3(bx + leanX * 0.35, h * 0.52, bz + leanZ * 0.35),
      new THREE.Vector3(bx + leanX, h, bz + leanZ),
    ]);
    const stalk = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.042, 6, false), mats.foliageMid);
    g.add(stalk);

    // airy leaf tuft at top
    const top = curve.getPoint(0.92);
    const tuft = new THREE.Mesh(leafGeo, i % 2 === 0 ? mats.foliageLight : mats.foliageDark);
    tuft.position.copy(top);
    tuft.scale.set(1.25, 0.46, 0.95);
    tuft.rotation.set(rand(), rand(), rand());
    g.add(tuft);
  }
  return g;
}

/**
 * Builds the village lotus pond (Ao Sen) with mossy stone rim, lily pads, lotus blooms, and water lanterns.
 */
export function buildLotusPond(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ao-sen';

  // Water disc slightly raised over earth
  const waterGeo = new THREE.CircleGeometry(3.2, 28);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, mats.water);
  water.scale.set(1.2, 1, 0.85);
  water.position.y = 0.035;
  water.receiveShadow = true;
  g.add(water);

  // Mossy stone rim boulders
  const rockGeo = new THREE.DodecahedronGeometry(0.36, 0);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const rock = new THREE.Mesh(rockGeo, mats.stonePlinth);
    rock.position.set(Math.cos(a) * 3.82, 0.14, Math.sin(a) * 2.72);
    rock.scale.set(1.25 + (i % 3) * 0.25, 0.55 + (i % 2) * 0.3, 0.95);
    rock.rotation.y = a + 0.5;
    g.add(rock);
  }

  // Floating lotus pads & pale pink blooms
  const padGeo = new THREE.CircleGeometry(0.32, 12, 0.2, Math.PI * 1.85);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x2f6336, roughness: 0.72 });
  const lotusMat = new THREE.MeshStandardMaterial({
    color: 0xf4a8c0,
    emissive: new THREE.Color(0x4a1828),
    emissiveIntensity: 0.25,
    roughness: 0.48,
  });

  const padPositions: Array<[number, number, boolean]> = [
    [-1.4, -0.6, true],
    [-0.9, -0.2, false],
    [0.8, -0.9, true],
    [1.6, 0.4, false],
    [-0.2, 0.8, true],
    [1.1, 0.95, false],
    [-1.9, 0.75, false],
  ];
  padPositions.forEach(([px, pz, hasBloom], idx) => {
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(px, 0.055, pz);
    pad.rotation.y = idx * 1.1;
    g.add(pad);
    if (hasBloom) {
      const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.16, 7), lotusMat);
      bloom.rotation.x = Math.PI;
      bloom.position.set(px, 0.14, pz);
      g.add(bloom);
    }
  });

  // 3 glowing floating hoa đăng lanterns on the pond
  const hoaDangMat = new THREE.MeshStandardMaterial({
    color: 0xffe08a,
    emissive: new THREE.Color(0xff9c38),
    emissiveIntensity: 1.5,
    roughness: 0.4,
  });
  [
    [0.15, -0.25],
    [-1.05, 0.35],
    [1.15, -0.2],
  ].forEach(([lx, lz]) => {
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.1, 6), hoaDangMat);
    hd.position.set(lx, 0.09, lz);
    g.add(hd);
  });

  return g;
}

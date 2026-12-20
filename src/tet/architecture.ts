import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { TetMaterials } from './materials';
import {
  buildOpenHouseInterior,
  type AnimatedIndoorActor,
  type OpenHouseSceneKind,
} from './openHouses';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Exact height profile for a curved Vietnamese hip-and-gable roof (mái cong đầu đao).
 */
export function sampleCurvedRoofHeight(
  x: number,
  z: number,
  w: number,
  d: number,
  rise: number,
  cornerLift = 0.28
): number {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const nx = Math.min(1, Math.max(0, Math.abs(x) / hw));
  const nz = Math.min(1, Math.max(0, Math.abs(z) / hd));
  const slope = Math.pow(Math.max(0, 1 - nz), 1.38);
  let y = slope * rise;
  const endCurve = Math.pow(nx, 2.2) * (cornerLift * 0.45);
  y += endCurve * (1 - nz * 0.45);
  const cornerFactor = Math.pow(nx, 2.1) * Math.pow(nz, 1.8);
  y += cornerFactor * cornerLift;
  const hipX = nx > 0.72 ? (nx - 0.72) / 0.28 : 0;
  y -= hipX * hipX * rise * 0.14 * (1 - nz);
  return Number.isFinite(y) ? y : 0;
}

/**
 * Exact height profile for a pitched Vietnamese gable roof (mái hai dốc đầu hồi).
 */
export function sampleGableRoofHeight(
  _x: number,
  z: number,
  _w: number,
  d: number,
  rise: number,
  sag = 0.08
): number {
  const hd = d * 0.5;
  const nz = Math.min(1, Math.max(0, Math.abs(z) / hd));
  const y = (1 - nz) * rise - Math.sin(nz * Math.PI) * sag;
  return Number.isFinite(y) ? y : 0;
}

/**
 * Turns a single-surface displaced PlaneGeometry roof into a closed volumetric 3D slab
 * with top tile/thatch face, solid underside, and stitched perimeter edge rims.
 */
function thickenRoofGeometry(
  topGeom: THREE.BufferGeometry,
  segX: number,
  segZ: number,
  thickness = 0.07
): THREE.BufferGeometry {
  if (thickness <= 0.001) return topGeom;

  const posAttr = topGeom.attributes.position as THREE.BufferAttribute;
  const normAttr = topGeom.attributes.normal as THREE.BufferAttribute;
  const uvAttr = topGeom.attributes.uv as THREE.BufferAttribute;
  const idxAttr = topGeom.index;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  const getPos = (i: number) => [posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)] as const;
  const getNorm = (i: number) => [normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i)] as const;
  const getUv = (i: number) => [uvAttr.getX(i), uvAttr.getY(i)] as const;

  const pushVert = (p: readonly [number, number, number], n: readonly [number, number, number], uv: readonly [number, number]) => {
    positions.push(p[0], p[1], p[2]);
    normals.push(n[0], n[1], n[2]);
    uvs.push(uv[0], uv[1]);
  };

  // Top & Bottom faces from topGeom's triangles
  const triCount = idxAttr ? idxAttr.count : posAttr.count;
  for (let t = 0; t < triCount; t += 3) {
    const i0 = idxAttr ? idxAttr.getX(t) : t;
    const i1 = idxAttr ? idxAttr.getX(t + 1) : t + 1;
    const i2 = idxAttr ? idxAttr.getX(t + 2) : t + 2;

    const p0 = getPos(i0);
    const p1 = getPos(i1);
    const p2 = getPos(i2);
    const n0 = getNorm(i0);
    const n1 = getNorm(i1);
    const n2 = getNorm(i2);
    const u0 = getUv(i0);
    const u1 = getUv(i1);
    const u2 = getUv(i2);

    // Top triangle
    pushVert(p0, n0, u0);
    pushVert(p1, n1, u1);
    pushVert(p2, n2, u2);

    // Bottom triangle (shifted down by thickness, flipped normal & reversed winding)
    pushVert([p0[0], p0[1] - thickness, p0[2]], [-n0[0], -n0[1], -n0[2]], u0);
    pushVert([p2[0], p2[1] - thickness, p2[2]], [-n2[0], -n2[1], -n2[2]], u2);
    pushVert([p1[0], p1[1] - thickness, p1[2]], [-n1[0], -n1[1], -n1[2]], u1);
  }

  // Stitch the 4 perimeter edge rims with guaranteed outward-facing normals
  const cols = segX + 1;
  const pushRimSegment = (iA: number, iB: number) => {
    const pA = getPos(iA);
    const pB = getPos(iB);
    const uA = getUv(iA);
    const uB = getUv(iB);
    const bA: [number, number, number] = [pA[0], pA[1] - thickness, pA[2]];
    const bB: [number, number, number] = [pB[0], pB[1] - thickness, pB[2]];

    const dx = pB[0] - pA[0];
    const dy = pB[1] - pA[1];
    const dz = pB[2] - pA[2];
    // (pB - pA) x (bA - pA) where (bA - pA) = (0, -thickness, 0)
    let nx = dz * thickness;
    let nz = -dx * thickness;
    const ny = 0;
    const cx = (pA[0] + pB[0]) * 0.5;
    const cz = (pA[2] + pB[2]) * 0.5;
    const dotOut = nx * cx + nz * cz;
    const flip = dotOut < 0;
    if (flip) {
      nx = -nx;
      nz = -nz;
    }
    const len = Math.hypot(nx, ny, nz) || 1;
    const n: [number, number, number] = [nx / len, 0, nz / len];
    // Ensure edge thickness matches normal correctly using actual quad cross
    const t0 = flip ? pB : pA;
    const t1 = flip ? pA : pB;
    const b0 = flip ? bB : bA;
    const b1 = flip ? bA : bB;
    const uv0 = flip ? uB : uA;
    const uv1 = flip ? uA : uB;

    // Cross check: (b0 - t0) x (t1 - t0) = (0, -thickness, 0) x (dx', dy', dz')
    const qdx = t1[0] - t0[0];
    const qdz = t1[2] - t0[2];
    const cOut = (-thickness * qdz) * cx + (thickness * qdx) * cz;
    if (cOut >= 0) {
      pushVert(t0, n, uv0);
      pushVert(b0, n, uv0);
      pushVert(b1, n, uv1);
      pushVert(t0, n, uv0);
      pushVert(b1, n, uv1);
      pushVert(t1, n, uv1);
    } else {
      pushVert(t0, n, uv0);
      pushVert(b1, n, uv1);
      pushVert(b0, n, uv0);
      pushVert(t0, n, uv0);
      pushVert(t1, n, uv1);
      pushVert(b1, n, uv1);
    }
    void dy;
  };

  for (let ix = 0; ix < segX; ix++) {
    pushRimSegment(ix, ix + 1); // z boundary 0
    pushRimSegment(segZ * cols + ix, segZ * cols + ix + 1); // z boundary segZ
  }
  for (let iz = 0; iz < segZ; iz++) {
    pushRimSegment(iz * cols, (iz + 1) * cols); // x boundary 0
    pushRimSegment(iz * cols + segX, (iz + 1) * cols + segX); // x boundary segX
  }

  topGeom.dispose();
  const solid = new THREE.BufferGeometry();
  solid.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  solid.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  solid.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return solid;
}

/**
 * Generates a curved Vietnamese hip-and-gable roof with gentle concave sag,
 * upturned flying corners (mái cong đầu đao), and solid volumetric slab thickness.
 */
export function createCurvedRoofGeometry(
  w: number,
  d: number,
  rise: number,
  cornerLift = 0.28,
  segX = 18,
  segZ = 10,
  thickness = 0.068
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(w, d, segX, segZ);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, sampleCurvedRoofHeight(pos.getX(i), pos.getZ(i), w, d, rise, cornerLift));
  }
  geom.computeVertexNormals();
  return thickenRoofGeometry(geom, segX, segZ, thickness);
}

/**
 * Generates a pitched Vietnamese gable roof (mái tranh / mái ngói hai dốc đầu hồi)
 * with solid volumetric slab thickness so roof edges never look paper-thin.
 */
export function createGableRoofGeometry(
  w: number,
  d: number,
  rise: number,
  sag = 0.08,
  segX = 8,
  segZ = 6,
  thickness = 0.072
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(w, d, segX, segZ);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, sampleGableRoofHeight(pos.getX(i), pos.getZ(i), w, d, rise, sag));
  }
  geom.computeVertexNormals();
  return thickenRoofGeometry(geom, segX, segZ, thickness);
}

/**
 * Builds a watertight 4-walled attic & gable end crown that seals the space between
 * a building's rectangular walls and the exact underside of a curved or gable roof.
 * Eliminates every open gable triangle and above-eave horizontal gap from any angle.
 */
function createSealedAtticGeometry(opts: {
  wallW: number;
  wallD: number;
  roofW: number;
  roofD: number;
  rise: number;
  cornerLift?: number;
  isGable?: boolean;
  sag?: number;
  roofZOffset?: number;
  bottomY?: number;
  closeBottom?: boolean;
}): THREE.BufferGeometry {
  const {
    wallW,
    wallD,
    roofW,
    roofD,
    rise,
    cornerLift = 0.28,
    isGable = false,
    sag = 0.08,
    roofZOffset = 0,
    bottomY = -0.14,
    closeBottom = false,
  } = opts;

  const hW = wallW * 0.5;
  const hD = wallD * 0.5;
  const segX = 8;
  const segZ = 8; // even segment count samples exact ridge z=0

  const evalRoofTop = (x: number, z: number): number => {
    const rz = z - roofZOffset;
    const raw = isGable
      ? sampleGableRoofHeight(x, rz, roofW, roofD, rise, sag)
      : sampleCurvedRoofHeight(x, rz, roofW, roofD, rise, cornerLift);
    return Math.max(bottomY + 0.02, raw - 0.015);
  };

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    uv0: [number, number],
    uv1: [number, number],
    uv2: [number, number],
    n: [number, number, number]
  ) => {
    positions.push(...p0, ...p1, ...p2);
    normals.push(...n, ...n, ...n);
    uvs.push(...uv0, ...uv1, ...uv2);
  };

  // Front (+Z) and Back (-Z) eave closure strips
  for (let ix = 0; ix < segX; ix++) {
    const x0 = -hW + (ix / segX) * wallW;
    const x1 = -hW + ((ix + 1) / segX) * wallW;
    const u0 = x0 * 0.35 + 0.5;
    const u1 = x1 * 0.35 + 0.5;

    // Front (+Z)
    const fY0 = evalRoofTop(x0, hD);
    const fY1 = evalRoofTop(x1, hD);
    pushTri(
      [x0, bottomY, hD],
      [x1, bottomY, hD],
      [x1, fY1, hD],
      [u0, 0],
      [u1, 0],
      [u1, (fY1 - bottomY) * 0.45],
      [0, 0, 1]
    );
    pushTri(
      [x0, bottomY, hD],
      [x1, fY1, hD],
      [x0, fY0, hD],
      [u0, 0],
      [u1, (fY1 - bottomY) * 0.45],
      [u0, (fY0 - bottomY) * 0.45],
      [0, 0, 1]
    );

    // Back (-Z)
    const bY0 = evalRoofTop(x0, -hD);
    const bY1 = evalRoofTop(x1, -hD);
    pushTri(
      [x0, bottomY, -hD],
      [x1, bY1, -hD],
      [x1, bottomY, -hD],
      [u0, 0],
      [u1, (bY1 - bottomY) * 0.45],
      [u1, 0],
      [0, 0, -1]
    );
    pushTri(
      [x0, bottomY, -hD],
      [x0, bY0, -hD],
      [x1, bY1, -hD],
      [u0, 0],
      [u0, (bY0 - bottomY) * 0.45],
      [u1, (bY1 - bottomY) * 0.45],
      [0, 0, -1]
    );
  }

  // Right (+X) and Left (-X) gable end walls (đầu hồi kín tới tận nóc)
  for (let iz = 0; iz < segZ; iz++) {
    const z0 = -hD + (iz / segZ) * wallD;
    const z1 = -hD + ((iz + 1) / segZ) * wallD;
    const u0 = z0 * 0.35 + 0.5;
    const u1 = z1 * 0.35 + 0.5;

    // Right (+X)
    const rY0 = evalRoofTop(hW, z0);
    const rY1 = evalRoofTop(hW, z1);
    pushTri(
      [hW, bottomY, z1],
      [hW, bottomY, z0],
      [hW, rY0, z0],
      [u1, 0],
      [u0, 0],
      [u0, (rY0 - bottomY) * 0.45],
      [1, 0, 0]
    );
    pushTri(
      [hW, bottomY, z1],
      [hW, rY0, z0],
      [hW, rY1, z1],
      [u1, 0],
      [u0, (rY0 - bottomY) * 0.45],
      [u1, (rY1 - bottomY) * 0.45],
      [1, 0, 0]
    );

    // Left (-X)
    const lY0 = evalRoofTop(-hW, z0);
    const lY1 = evalRoofTop(-hW, z1);
    pushTri(
      [-hW, bottomY, z0],
      [-hW, bottomY, z1],
      [-hW, lY1, z1],
      [u0, 0],
      [u1, 0],
      [u1, (lY1 - bottomY) * 0.45],
      [-1, 0, 0]
    );
    pushTri(
      [-hW, bottomY, z0],
      [-hW, lY1, z1],
      [-hW, lY0, z0],
      [u0, 0],
      [u1, (lY1 - bottomY) * 0.45],
      [u0, (lY0 - bottomY) * 0.45],
      [-1, 0, 0]
    );
  }

  // Optional bottom ceiling soffit for open colonnades like Đình Làng
  if (closeBottom) {
    pushTri([-hW, bottomY, -hD], [hW, bottomY, -hD], [hW, bottomY, hD], [0, 0], [1, 0], [1, 1], [0, -1, 0]);
    pushTri([-hW, bottomY, -hD], [hW, bottomY, hD], [-hW, bottomY, hD], [0, 0], [1, 1], [0, 1], [0, -1, 0]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Builds a small traditional carved Vietnamese stone lantern (đèn đá).
 */
export function buildStoneLantern(mats: TetMaterials, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), mats.stonePlinth);
  base.position.y = 0.07;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.58, 6), mats.stonePlinth);
  shaft.position.y = 0.42;
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.38), mats.stonePlinth);
  shelf.position.y = 0.75;
  const fireBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.28, 0.24),
    new THREE.MeshStandardMaterial({
      color: 0xffd58a,
      emissive: new THREE.Color(0xff9b38),
      emissiveIntensity: 1.25,
      roughness: 0.45,
    })
  );
  fireBox.position.y = 0.93;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.22, 4), mats.stonePlinth);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 1.18;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mats.stonePlinth);
  knob.position.y = 1.32;
  g.add(base, shaft, shelf, fireBox, cap, knob);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds a rural golden rice straw haystack (đống rơm) grounded on a low bamboo base.
 */
export function buildHaystack(mats: TetMaterials, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.75, 10), mats.hay);
  body.position.y = 0.37;
  body.castShadow = true;
  const dome = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.05, 10), mats.hay);
  dome.position.y = 1.15;
  dome.castShadow = true;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.9, 6), mats.bambooDark);
  pole.position.y = 0.95;
  g.add(body, dome, pole);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds a low rustic bamboo fence segment (hàng rào tre) to separate house lots & line village lanes.
 */
export function buildBambooFence(length: number, mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  const posts = Math.max(2, Math.floor(length / 1.15) + 1);
  for (let i = 0; i < posts; i++) {
    const x = -length * 0.5 + (i / (posts - 1)) * length;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.88, 6), mats.bambooDark);
    post.position.set(x, 0.44, 0);
    g.add(post);
  }
  [0.28, 0.56, 0.78].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, length, 6), mats.bamboo);
    rail.rotation.z = Math.PI / 2;
    rail.position.y = ry;
    g.add(rail);
  });
  return g;
}

/**
 * Builds a ground-hugging curved road/pathway ribbon mesh that conforms to terrain height.
 */
export function buildPathRibbon(
  points: Array<[number, number]>,
  width: number,
  material: THREE.MeshStandardMaterial,
  heightAt: (x: number, z: number) => number,
  yOffset = 0.032,
  segments = 28,
  uvRepeatMeters = 3.2
): THREE.Mesh {
  const curvePts = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(curvePts);
  const totalLen = curve.getLength();
  const hw = width * 0.5;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    // perpendicular in XZ plane
    const nx = -tan.z;
    const nz = tan.x;
    const nLen = Math.hypot(nx, nz) || 1;
    const px = (nx / nLen) * hw;
    const pz = (nz / nLen) * hw;

    const lx = p.x - px;
    const lz = p.z - pz;
    const rx = p.x + px;
    const rz = p.z + pz;

    const ly = heightAt(lx, lz) + yOffset;
    const ry = heightAt(rx, rz) + yOffset;

    positions.push(lx, ly, lz, rx, ry, rz);
    const v = (t * totalLen) / uvRepeatMeters;
    uvs.push(0, v, 1, v);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Clone material only for clean per-ribbon repeat wrapping
  const mat = material.clone();
  if (mat.map) {
    mat.map = mat.map.clone();
    mat.map.wrapS = THREE.ClampToEdgeWrapping;
    mat.map.wrapT = THREE.RepeatWrapping;
    mat.map.needsUpdate = true;
  }
  if (mat.normalMap) {
    mat.normalMap = mat.normalMap.clone();
    mat.normalMap.wrapS = THREE.ClampToEdgeWrapping;
    mat.normalMap.wrapT = THREE.RepeatWrapping;
    mat.normalMap.needsUpdate = true;
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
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
 * Builds a realistic bare tungsten incandescent market bulb (bóng đèn dây tóc)
 * with dark rubber socket and glowing teardrop glass — iconic in Northern Vietnamese rural markets.
 */
export function createBareBulb(mats: TetMaterials, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 4), mats.bulbSocket);
  cord.position.y = 0.08;
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.048, 8), mats.bulbSocket);
  socket.position.y = -0.01;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mats.bulbGlass);
  bulb.scale.set(0.95, 1.25, 0.95);
  bulb.position.y = -0.068;
  g.add(cord, socket, bulb);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds a mossy Đường Lâm honeycomb laterite stone wall segment (tường đá ong phủ rêu)
 * lining narrow village lanes and enclosing traditional house courtyards.
 */
export function buildLateriteWallRun(
  length: number,
  mats: TetMaterials,
  height = 1.48,
  thickness = 0.36
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = mats.lateriteWall.clone();
  if (wallMat.map) {
    wallMat.map = wallMat.map.clone();
    wallMat.map.wrapS = wallMat.map.wrapT = THREE.RepeatWrapping;
    wallMat.map.repeat.set(Math.max(1, length / 2.6), 1);
    wallMat.map.needsUpdate = true;
  }
  if (wallMat.normalMap) {
    wallMat.normalMap = wallMat.normalMap.clone();
    wallMat.normalMap.wrapS = wallMat.normalMap.wrapT = THREE.RepeatWrapping;
    wallMat.normalMap.repeat.set(Math.max(1, length / 2.6), 1);
    wallMat.normalMap.needsUpdate = true;
  }
  const body = new THREE.Mesh(new THREE.BoxGeometry(length, height, thickness), wallMat);
  body.position.y = height * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;

  // Weathered stone/moss coping cap along the top edge of the wall
  const cap = new THREE.Mesh(new THREE.BoxGeometry(length + 0.04, 0.1, thickness + 0.08), mats.mossCap);
  cap.position.y = height + 0.04;
  cap.receiveShadow = true;

  // Subtle dark stone footing along the lane edge
  const footing = new THREE.Mesh(new THREE.BoxGeometry(length + 0.04, 0.18, thickness + 0.08), mats.stonePlinth);
  footing.position.y = 0.09;
  footing.receiveShadow = true;

  g.add(body, cap, footing);
  return g;
}

/**
 * Adds a weathered carved grey stone ridge beam with traditional stylized dragon finials (bờ nóc rồng chầu nguyệt)
 * and upturned corner blade ornaments (đầu đao) matching authentic Northern Vietnamese Đình roofs.
 */
function addRoofRidges(group: THREE.Group, w: number, d: number, rise: number, cornerLift: number, yBase: number, mats: TetMaterials, carvedCrest = false) {
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.18, 0.2), mats.tileRidge);
  ridge.position.set(0, yBase + rise + 0.08, 0);
  group.add(ridge);

  // carved stone end finials (kìm nóc)
  [-1, 1].forEach((sx) => {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 6), mats.tileRidge);
    finial.position.set(sx * (w * 0.48), yBase + rise + 0.24, 0);
    finial.rotation.z = -sx * 0.28;
    group.add(finial);
  });

  // Authentic twin stone scroll crests flanking the ridge center on Đình Làng
  if (carvedCrest) {
    [-1, 1].forEach((sx) => {
      const crestCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.42, yBase + rise + 0.14, 0),
        new THREE.Vector3(sx * 0.95, yBase + rise + 0.46, 0),
        new THREE.Vector3(sx * 1.48, yBase + rise + 0.3, 0),
        new THREE.Vector3(sx * 1.85, yBase + rise + 0.48, 0),
      ]);
      const dragon = new THREE.Mesh(new THREE.TubeGeometry(crestCurve, 12, 0.068, 6, false), mats.tileRidge);
      group.add(dragon);
      const scrollEnd = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.032, 6, 10), mats.tileRidge);
      scrollEnd.position.set(sx * 1.9, yBase + rise + 0.5, 0);
      group.add(scrollEnd);
    });
  }

  // 4 upturned corner blade ornaments (đầu đao)
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * (w * 0.44), yBase + cornerLift * 0.72, sz * (d * 0.44)),
        new THREE.Vector3(sx * (w * 0.51), yBase + cornerLift + 0.12, sz * (d * 0.5)),
        new THREE.Vector3(sx * (w * 0.56), yBase + cornerLift + 0.44, sz * (d * 0.53)),
      ]);
      const blade = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.06, 6, false), mats.tileRidge);
      group.add(blade);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mats.tileRidge);
      tip.position.set(sx * (w * 0.56), yBase + cornerLift + 0.44, sz * (d * 0.53));
      group.add(tip);
    });
  });
}

/**
 * Builds an authentic Northern Vietnamese Đình Làng Bắc Bộ communal house (inspired by Đình Mông Phụ / Đình Chu Quyến):
 * low, wide, monumental proportions dominated by a massive sweeping mossy fish-scale tile roof (~60% of total height),
 * carved stone ridge crest, open-fronted dark ironwood colonnade (tứ bề lộng gió), weathered limewash wing walls,
 * aged recessed cửa bức bàn wooden doors, and warm candlelit interior depth.
 */
export function buildDinhLang(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'dinh-lang';

  // Wide low stepped mossy stone plinth foundation (bệ đá xanh)
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.34, 6.8), mats.stonePlinth);
  base1.position.y = 0.17;
  base1.receiveShadow = true;
  base1.castShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.26, 5.9), mats.stonePlinth);
  base2.position.y = 0.47;
  base2.receiveShadow = true;
  g.add(base2);

  // Broad central stone steps flanked by low mossy stone cheek walls
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.38), mats.stonePlinth);
    step.position.set(0, 0.08 + i * 0.18, 3.85 - i * 0.34);
    step.receiveShadow = true;
    g.add(step);
  }
  [-2.05, 2.05].forEach((sx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 1.3), mats.stonePlinth);
    rail.position.set(sx, 0.34, 3.45);
    rail.rotation.x = 0.25;
    g.add(rail);
  });

  // Aged weathered grey-white limewash rear & wing walls (characteristic of real Northern Đình!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 2.55, 0.36), mats.wallWhitewash);
  backWall.position.set(0, 1.86, -2.35);
  backWall.receiveShadow = true;
  g.add(backWall);

  [-5.12, 5.12].forEach((sx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.55, 4.9), mats.wallWhitewash);
    sideWall.position.set(sx, 1.86, 0.05);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    g.add(sideWall);

    // Side wing pilaster with subtle red vertical couplet scroll
    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.55, 0.34), mats.wallWhitewash);
    frontWing.position.set(sx > 0 ? sx - 0.72 : sx + 0.72, 1.86, 2.38);
    g.add(frontWing);
    const wingScroll = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 1.5), mats.makeScrollMaterial(sx < 0 ? '春' : '福'));
    wingScroll.position.set(sx > 0 ? sx - 0.72 : sx + 0.72, 1.75, 2.57);
    g.add(wingScroll);
  });

  // Deep shadowy open-fronted sanctuary interior with soft warm altar candlelight
  const altarGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdba052,
    emissive: new THREE.Color(0xc97624),
    emissiveIntensity: 0.55,
    roughness: 0.72,
  });
  const innerBacking = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.1), new THREE.MeshStandardMaterial({ color: 0x22160f, roughness: 0.92 }));
  innerBacking.position.set(0, 1.72, -1.65);
  const altarGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.45), altarGlowMat);
  altarGlow.position.set(0, 1.55, -1.58);
  g.add(innerBacking, altarGlow);

  // Recessed carved dark ironwood cửa bức bàn panel doors inside the shadowed hall
  for (let x = -3.2; x <= 3.21; x += 0.64) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.25, 0.14), mats.woodDark);
    bar.position.set(x, 1.72, -0.58);
    g.add(bar);
  }
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.14, 0.18), mats.woodDark);
  midRail.position.set(0, 1.42, -0.56);
  const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.72, 0.12), mats.woodDark);
  lowerPanel.position.set(0, 0.98, -0.58);
  g.add(midRail, lowerPanel);

  // 6 thick sturdy weathered dark ironwood pillars (cột lim) seated on broad stone drum pads
  const colXs = [-3.65, -2.05, -0.88, 0.88, 2.05, 3.65];
  colXs.forEach((cx) => {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.22, 12), mats.stonePlinth);
    drum.position.set(cx, 0.7, 2.18);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.195, 2.25, 12), mats.woodDark);
    col.position.set(cx, 1.92, 2.18);
    col.castShadow = true;
    g.add(drum, col);
  });

  // Heavy dark timber front tie beam & traditional gilded hoành phi plaque tucked under deep eaves
  const beam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.3, 0.36), mats.woodDark);
  beam.position.set(0, 3.04, 2.18);
  g.add(beam);

  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.78, 0.12), mats.woodDark);
  plaqueFrame.position.set(0, 2.74, 2.38);
  const plaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.64),
    mats.makeSignMaterial('ĐÌNH LÀNG', '#4e1610', '#e8c468', 512, 148)
  );
  plaqueFace.position.set(0, 2.74, 2.45);
  g.add(plaqueFrame, plaqueFace);

  // Pair of crimson câu đối scrolls flanking central pillars
  const scrollL = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 1.6), mats.makeScrollMaterial('春', 'XUÂN'));
  scrollL.position.set(-0.88, 1.85, 2.4);
  const scrollR = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 1.6), mats.makeScrollMaterial('福', 'PHÚC'));
  scrollR.position.set(0.88, 1.85, 2.4);
  g.add(scrollL, scrollR);

  // Under-eave authentic mix: bare warm incandescent bulbs + 2 classic red silk lanterns
  [-2.85, -1.55, 1.55, 2.85].forEach((bx) => {
    const bulb = createBareBulb(mats, 1.15);
    bulb.position.set(bx, 2.66, 2.62);
    g.add(bulb);
  });
  [-4.1, 4.1].forEach((lx) => {
    const lant = createLantern(mats, 'red', 0.92);
    lant.position.set(lx, 2.45, 2.82);
    g.add(lant);
  });

  // ONE massive, wide, sweeping mossy fish-scale tile roof (dominating ~60% of Đình silhouette!)
  const mainRoof = new THREE.Mesh(createCurvedRoofGeometry(13.4, 8.2, 3.35, 0.68, 26, 14, 0.11), mats.tileRoofMoss);
  mainRoof.position.set(0, 2.82, 0.15);
  mainRoof.castShadow = true;
  mainRoof.receiveShadow = true;
  g.add(mainRoof);

  // Seal Đình Làng gable end walls (tường hồi bít đốc) & ceiling soffit above beam level
  const dinhAttic = new THREE.Mesh(
    createSealedAtticGeometry({
      wallW: 10.48,
      wallD: 4.82,
      roofW: 13.4,
      roofD: 8.2,
      rise: 3.35,
      cornerLift: 0.68,
      roofZOffset: 0.22,
      bottomY: 0.12,
      closeBottom: true,
    }),
    mats.wallWhitewash
  );
  dinhAttic.position.set(0, 2.82, -0.07);
  dinhAttic.castShadow = true;
  g.add(dinhAttic);
  addRoofRidges(g, 13.4, 8.2, 3.35, 0.68, 2.82, mats, true);

  // Traditional stone ridge moon medallion (mặt nguyệt) centered on roof peak
  const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 8, 16), mats.tileRidge);
  sunRing.position.set(0, 6.46, 0.15);
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mats.gold);
  sunCore.position.set(0, 6.46, 0.15);
  g.add(sunRing, sunCore);

  return g;
}

/**
 * Builds the iconic Đường Lâm Cổng Làng Mông Phụ village entrance gate:
 * a low arched weathered limewash & laterite stone house-gate with thick stone flanking walls,
 * aged recessed timber doors, curved mossy tiled roofs, and vertical calligraphic couplets.
 */
export function buildVillageGate(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'village-gate';

  // Wide mossy laterite stone wing walls seamlessly tying the village gate into the street edge
  [-4.4, 4.4].forEach((wx) => {
    const wing = buildLateriteWallRun(4.8, mats, 1.58, 0.42);
    wing.position.set(wx, 0, 0);
    g.add(wing);
  });

  // Left and right weathered stone-base piers supporting the arched gatehouse
  [-1.65, 1.65].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 1.18), mats.stonePlinth);
    base.position.set(px, 0.17, 0);
    base.receiveShadow = true;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.82, 0.98), mats.wallWhitewash);
    pier.position.set(px, 0.34 + 1.41, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    g.add(base, pier);

    // Recessed vertical calligraphic couplet strip on both faces
    const scrollF = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1.75), mats.makeScrollMaterial(px < 0 ? '福' : '祿'));
    scrollF.position.set(px, 1.68, 0.505);
    const scrollB = scrollF.clone();
    scrollB.position.z = -0.505;
    scrollB.rotation.y = Math.PI;
    g.add(scrollF, scrollB);
  });

  // Heavy mossy plaster arch lintel spanning between the piers
  const topLintel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.96, 1.04), mats.wallWhitewash);
  topLintel.position.set(0, 2.88, 0);
  topLintel.castShadow = true;
  topLintel.receiveShadow = true;
  g.add(topLintel);

  // Dark arched stone rim frame inside gateway opening (tạo vòm cổng cổ)
  const archRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.16, 8, 18, Math.PI),
    mats.stonePlinth
  );
  archRim.position.set(0, 1.48, 0.44);
  const archRimBack = archRim.clone();
  archRimBack.position.z = -0.44;
  g.add(archRim, archRimBack);

  // Aged wide-open double dark timber plank doors swung inward along inside walls
  [-1.08, 1.08].forEach((dx, i) => {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.95, 0.08), mats.woodDark);
    leaf.position.set(dx, 1.02, -0.35);
    leaf.rotation.y = i === 0 ? 1.32 : -1.32;
    g.add(leaf);
  });

  // Weathered front & back signboard plaque ("CHỢ QUÊ TẾT")
  const signFront = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 0.54),
    mats.makeSignMaterial('CỔNG LÀNG', '#4e1a12', '#ebd082', 512, 128)
  );
  signFront.position.set(0, 2.94, 0.535);
  const signBack = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 0.54),
    mats.makeSignMaterial('CHỢ QUÊ TẾT', '#4e1a12', '#ebd082', 512, 128)
  );
  signBack.position.set(0, 2.94, -0.535);
  signBack.rotation.y = Math.PI;
  g.add(signFront, signBack);

  // Lower curved mossy tile skirt eaves overhanging the piers (sealed completely)
  const lowerRoof = new THREE.Mesh(createCurvedRoofGeometry(5.1, 2.35, 0.92, 0.34, 16, 8, 0.08), mats.tileRoofMoss);
  lowerRoof.position.set(0, 3.22, 0);
  lowerRoof.castShadow = true;
  lowerRoof.receiveShadow = true;
  const lowerAttic = new THREE.Mesh(
    createSealedAtticGeometry({ wallW: 4.38, wallD: 1.02, roofW: 5.1, roofD: 2.35, rise: 0.92, cornerLift: 0.34, bottomY: -0.06 }),
    mats.wallWhitewash
  );
  lowerAttic.position.set(0, 3.22, 0);
  g.add(lowerRoof, lowerAttic);

  // Upper ancient gatehouse neck (cổng hai tầng mái như Cổng Mông Phụ)
  const upperBox = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 1.3), mats.wallWhitewash);
  upperBox.position.set(0, 4.08, 0);
  g.add(upperBox);

  // Upper sweeping curved mossy roof (sealed completely)
  const upperRoof = new THREE.Mesh(createCurvedRoofGeometry(3.85, 2.15, 1.15, 0.38, 16, 8, 0.08), mats.tileRoofMoss);
  upperRoof.position.set(0, 4.38, 0);
  upperRoof.castShadow = true;
  const upperAttic = new THREE.Mesh(
    createSealedAtticGeometry({ wallW: 2.78, wallD: 1.28, roofW: 3.85, roofD: 2.15, rise: 1.15, cornerLift: 0.38, bottomY: -0.08 }),
    mats.wallWhitewash
  );
  upperAttic.position.set(0, 4.38, 0);
  g.add(upperRoof, upperAttic);
  addRoofRidges(g, 3.85, 2.15, 1.15, 0.38, 4.38, mats);

  // Twin muted red lanterns hanging softly flanking the arched doorway
  [-1.55, 1.55].forEach((lx) => {
    const lant = createLantern(mats, 'red', 0.85);
    lant.position.set(lx, 2.38, 0.62);
    g.add(lant);
  });

  return g;
}

export type HouseVariant =
  | 'ba-gian-tile'
  | 'nha-tranh'
  | 'nha-gach-tran'
  | 'nha-hai-tang'
  | 'nha-chu-l'
  | 'nha-trinh-tuong';

function makeWarmWindowMat(intensity = 1.05, tint = 0xffe2a0, emissive = 0xffa83e): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: tint,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: intensity,
    roughness: 0.36,
  });
}

function addClayWaterJar(g: THREE.Group, mats: TetMaterials, x: number, z: number, scale = 1) {
  const jarGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.14, 0),
      new THREE.Vector2(0.24, 0.22),
      new THREE.Vector2(0.22, 0.44),
      new THREE.Vector2(0.15, 0.54),
      new THREE.Vector2(0.19, 0.58),
    ],
    10
  );
  const jar = new THREE.Mesh(jarGeo, mats.clay);
  jar.position.set(x, 0, z);
  jar.scale.setScalar(scale);
  jar.castShadow = true;
  g.add(jar);
}

/**
 * Builds a traditional Vietnamese village house with 6 distinct architectural variants
 * so the neighborhood feels organic, varied, and authentic instead of monotone clones.
 */
export function buildVillageHouse(
  mats: TetMaterials,
  width = 5.4,
  depth = 3.4,
  wallH = 2.45,
  variant: HouseVariant = 'ba-gian-tile',
  seed = 1,
  opts?: {
    openDoor?: OpenHouseSceneKind;
    onIndoorActors?: (actors: AnimatedIndoorActor[]) => void;
  }
): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(seed * 131 + 17);

  // Pick varied wall & roof pairings per style
  let wallMat = mats.plasterWall;
  let roofMat = mats.tileRoof;
  let isThatch = false;
  let isGable = false;
  let lanternVariant: 'red' | 'amber' | 'gold' | 'pink' = 'amber';

  switch (variant) {
    case 'nha-tranh':
      wallMat = mats.wallEarth;
      roofMat = mats.thatch;
      isThatch = true;
      isGable = true;
      lanternVariant = 'amber';
      break;
    case 'nha-gach-tran':
      wallMat = mats.wallTerracotta;
      roofMat = seed % 2 === 0 ? mats.tileRoofMoss : mats.tileRoofSlate;
      isGable = true;
      lanternVariant = 'red';
      break;
    case 'nha-hai-tang':
      wallMat = seed % 2 === 0 ? mats.wallWhitewash : mats.plasterWall;
      roofMat = seed % 2 === 0 ? mats.tileRoofSlate : mats.tileRoof;
      lanternVariant = 'gold';
      break;
    case 'nha-chu-l':
      wallMat = seed % 2 === 0 ? mats.wallSage : mats.wallWhitewash;
      roofMat = seed % 2 === 0 ? mats.tileRoof : mats.tileRoofMoss;
      lanternVariant = 'red';
      break;
    case 'nha-trinh-tuong':
      wallMat = seed % 2 === 0 ? mats.lateriteWall : mats.wallEarth;
      roofMat = mats.tileRoofMoss;
      isGable = false;
      lanternVariant = 'amber';
      break;
    default:
      wallMat = seed % 3 === 0 ? mats.wallWhitewash : seed % 3 === 1 ? mats.plasterWall : mats.wallSage;
      roofMat = seed % 2 === 0 ? mats.tileRoof : mats.tileRoofMoss;
      lanternVariant = seed % 2 === 0 ? 'red' : 'gold';
      break;
  }

  const glowMat = makeWarmWindowMat(1.0 + rand() * 0.42, 0xffe3a6, rand() > 0.35 ? 0xffa83b : 0xffbe55);
  const plinthH = variant === 'nha-tranh' ? 0.2 : 0.32;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.45, plinthH, depth + (variant === 'ba-gian-tile' ? 1.15 : 0.4)), mats.stonePlinth);
  plinth.position.set(0, plinthH / 2, variant === 'ba-gian-tile' ? 0.35 : 0);
  plinth.receiveShadow = true;
  g.add(plinth);

  const openDoor = opts?.openDoor;
  const openW = openDoor ? Math.min(2.38, width * 0.46) : 0;
  const openH = openDoor ? Math.min(1.88, wallH - 0.36) : 0;
  const wallT = 0.2;

  // Front wooden door dimensions (wide-open double doors when openDoor is set!)
  const doorW = openDoor ? openW : variant === 'nha-tranh' ? 0.96 : 1.18;
  const doorH = openDoor ? openH : variant === 'nha-trinh-tuong' ? 1.56 : 1.78;

  if (openDoor) {
    // Hollow 4-sided shell so the front doorway opens into a cozy lit room while roof/attic stay 100% sealed!
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, wallH, wallT), wallMat);
    backWall.position.set(0, plinthH + wallH / 2, -depth / 2 + wallT / 2);
    backWall.castShadow = true;
    backWall.receiveShadow = true;

    const sideD = Math.max(0.4, depth - wallT * 2);
    const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, sideD), wallMat);
    sideWallL.position.set(-width / 2 + wallT / 2, plinthH + wallH / 2, 0);
    sideWallL.castShadow = true;
    sideWallL.receiveShadow = true;

    const sideWallR = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, sideD), wallMat);
    sideWallR.position.set(width / 2 - wallT / 2, plinthH + wallH / 2, 0);
    sideWallR.castShadow = true;
    sideWallR.receiveShadow = true;

    const segW = Math.max(0.25, (width - openW) / 2);
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(segW, wallH, wallT), wallMat);
    frontL.position.set(-openW / 2 - segW / 2, plinthH + wallH / 2, depth / 2 - wallT / 2);
    frontL.castShadow = true;
    frontL.receiveShadow = true;

    const frontR = new THREE.Mesh(new THREE.BoxGeometry(segW, wallH, wallT), wallMat);
    frontR.position.set(openW / 2 + segW / 2, plinthH + wallH / 2, depth / 2 - wallT / 2);
    frontR.castShadow = true;
    frontR.receiveShadow = true;

    const lintelH = Math.max(0.22, wallH - openH);
    const frontTop = new THREE.Mesh(new THREE.BoxGeometry(openW, lintelH, wallT), wallMat);
    frontTop.position.set(0, plinthH + openH + lintelH / 2, depth / 2 - wallT / 2);
    g.add(backWall, sideWallL, sideWallR, frontL, frontR, frontTop);

    // Timber door jambs & top lintel frame
    [-openW / 2, openW / 2].forEach((jx) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.11, openH + 0.06, wallT + 0.08), mats.woodDark);
      jamb.position.set(jx, plinthH + openH / 2, depth / 2 - wallT / 2 + 0.01);
      g.add(jamb);
    });
    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(openW + 0.22, 0.11, wallT + 0.09), mats.woodDark);
    topFrame.position.set(0, plinthH + openH + 0.02, depth / 2 - wallT / 2 + 0.01);
    g.add(topFrame);

    // Twin carved wooden doors swung wide open to invite looking inside
    const leafW = openW * 0.44;
    [-1, 1].forEach((side) => {
      const hinge = new THREE.Group();
      hinge.position.set(side * (openW / 2 - 0.02), plinthH, depth / 2 + 0.02);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, openH - 0.04, 0.065), mats.woodDark);
      leaf.position.set(-side * (leafW / 2), openH / 2, 0);
      hinge.add(leaf);
      hinge.rotation.y = side * 2.08;
      g.add(hinge);
    });

    // Warm glowing interior family room (dinner feast or tea & chatting)
    const interior = buildOpenHouseInterior(mats, {
      width,
      depth,
      wallH,
      plinthH,
      sceneKind: openDoor,
      seed,
    });
    g.add(interior.group);
    opts?.onIndoorActors?.(interior.actors);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, wallH, depth), wallMat);
    body.position.y = plinthH + wallH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Closed front wooden door
    const door = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.08), mats.woodDark);
    door.position.set(0, plinthH + doorH / 2, depth / 2 + 0.03);
    g.add(door);

    // Warm crack / lattice transom above door
    const transom = new THREE.Mesh(new THREE.PlaneGeometry(doorW * 0.82, 0.26), glowMat);
    transom.position.set(0, plinthH + doorH - 0.22, depth / 2 + 0.075);
    g.add(transom);
  }

  // Side windows (shifted neatly outside wide doorway when openDoor is set)
  const winW = openDoor
    ? Math.min(0.68, Math.max(0.4, (width - openW) * 0.28))
    : variant === 'nha-trinh-tuong'
    ? 0.62
    : 0.86;
  const winH = variant === 'nha-trinh-tuong' ? 0.62 : 0.8;
  const winOffset = openDoor ? openW * 0.5 + (width - openW) * 0.28 + 0.08 : width * 0.32;
  [-winOffset, winOffset].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.12, winH + 0.14, 0.09), mats.woodDark);
    frame.position.set(wx, plinthH + 1.32, depth / 2 + 0.03);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glowMat);
    pane.position.set(wx, plinthH + 1.32, depth / 2 + 0.08);
    g.add(frame, pane);

    // open side shutters on terracotta & whitewash houses (when closed-door)
    if (!openDoor && (variant === 'nha-gach-tran' || variant === 'nha-chu-l')) {
      [-1, 1].forEach((s) => {
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(winW * 0.45, winH, 0.05), mats.woodWarm);
        shutter.position.set(wx + s * (winW * 0.68), plinthH + 1.32, depth / 2 + 0.12);
        shutter.rotation.y = s * -0.4;
        g.add(shutter);
      });
    }
  });

  // Roof construction
  const roofY = plinthH + wallH - 0.08;
  const roofRise = isThatch ? 1.72 : variant === 'nha-hai-tang' ? 1.05 : 1.38;
  const roofW = width + (isThatch ? 1.55 : 1.18);
  const roofD = depth + (isThatch ? 1.65 : variant === 'ba-gian-tile' ? 1.85 : 1.15);

  if (variant === 'nha-hai-tang') {
    // Ground floor eaves overhang skirt + sealed lower attic wall
    const skirt = new THREE.Mesh(createCurvedRoofGeometry(width + 1.2, depth + 1.25, 0.55, 0.16, 12, 6, 0.065), roofMat);
    skirt.position.set(0, roofY, 0.15);
    const lowerAttic = new THREE.Mesh(
      createSealedAtticGeometry({
        wallW: width - 0.01,
        wallD: depth - 0.01,
        roofW: width + 1.2,
        roofD: depth + 1.25,
        rise: 0.55,
        cornerLift: 0.16,
        roofZOffset: 0.15,
        bottomY: -0.14,
      }),
      wallMat
    );
    lowerAttic.position.set(0, roofY, 0);
    g.add(skirt, lowerAttic);

    // Second story timber loft & front balcony
    const upperW = width * 0.92;
    const upperD = depth * 0.84;
    const upperH = 1.95;
    const upperY = roofY + 0.48;
    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, upperD), mats.woodWarm);
    upperBody.position.set(0, upperY + upperH / 2, -0.15);
    upperBody.castShadow = true;
    g.add(upperBody);

    // Balcony deck & railing
    const deck = new THREE.Mesh(new THREE.BoxGeometry(upperW + 0.25, 0.12, 0.92), mats.woodDark);
    deck.position.set(0, upperY + 0.06, upperD / 2 + 0.18);
    g.add(deck);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(upperW + 0.2, 0.56, 0.08), mats.woodDark);
    rail.position.set(0, upperY + 0.36, upperD / 2 + 0.6);
    g.add(rail);
    for (let rx = -upperW * 0.44; rx <= upperW * 0.441; rx += 0.52) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.06), mats.lacquerRed);
      bal.position.set(rx, upperY + 0.36, upperD / 2 + 0.6);
      g.add(bal);
    }

    // Glowing balcony upper doors
    [-0.95, 0, 0.95].forEach((ux) => {
      const uWin = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.1), glowMat);
      uWin.position.set(ux, upperY + 0.96, upperD / 2 - 0.14 + 0.02);
      g.add(uWin);
    });

    // Upper curved roof + sealed timber attic crown
    const topRoof = new THREE.Mesh(createCurvedRoofGeometry(upperW + 1.1, upperD + 1.45, 1.32, 0.28, 14, 8, 0.075), roofMat);
    topRoof.position.set(0, upperY + upperH - 0.06, 0);
    topRoof.castShadow = true;
    const upperAttic = new THREE.Mesh(
      createSealedAtticGeometry({
        wallW: upperW - 0.01,
        wallD: upperD - 0.01,
        roofW: upperW + 1.1,
        roofD: upperD + 1.45,
        rise: 1.32,
        cornerLift: 0.28,
        roofZOffset: 0.15,
        bottomY: -0.14,
      }),
      mats.woodWarm
    );
    upperAttic.position.set(0, upperY + upperH - 0.06, -0.15);
    upperAttic.castShadow = true;
    g.add(topRoof, upperAttic);
    addRoofRidges(g, upperW + 1.1, upperD + 1.45, 1.32, 0.28, upperY + upperH - 0.06, mats);

    // Twin hanging gold lanterns on the upper eaves
    [-upperW * 0.36, upperW * 0.36].forEach((lx) => {
      const l = createLantern(mats, lanternVariant, 0.68);
      l.position.set(lx, upperY + upperH - 0.36, upperD / 2 + 0.52);
      g.add(l);
    });
  } else if (isGable) {
    // Gabled roof with sealed full-height attic + triangular end walls & brick/timber trim
    const roofSag = isThatch ? 0.14 : 0.06;
    const roof = new THREE.Mesh(createGableRoofGeometry(roofW, roofD, roofRise, roofSag, 10, 6, 0.075), roofMat);
    roof.position.y = roofY;
    roof.castShadow = true;
    const attic = new THREE.Mesh(
      createSealedAtticGeometry({
        wallW: width - 0.01,
        wallD: depth - 0.01,
        roofW,
        roofD,
        rise: roofRise,
        isGable: true,
        sag: roofSag,
        bottomY: -0.14,
      }),
      wallMat
    );
    attic.position.y = roofY;
    attic.castShadow = true;
    g.add(roof, attic);

    // Stepped brick parapet cap (đầu hồi tam cấp) on terracotta houses
    if (variant === 'nha-gach-tran') {
      [-1, 1].forEach((sx) => {
        const barge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, roofD * 0.96), mats.plasterTrim);
        barge.position.set(sx * (width * 0.5 + 0.06), roofY + 0.35, 0);
        g.add(barge);
      });
    }

    // Ridge pole (bờ nóc)
    const ridge = new THREE.Mesh(
      new THREE.CylinderGeometry(isThatch ? 0.14 : 0.09, isThatch ? 0.14 : 0.09, roofW * 0.98, 6),
      isThatch ? mats.bambooDark : mats.tileRidge
    );
    ridge.rotation.z = Math.PI / 2;
    ridge.position.y = roofY + roofRise + 0.02;
    g.add(ridge);

    // Rustic bamboo eaves posts for thatched cottage
    if (isThatch) {
      [-width * 0.44, 0, width * 0.44].forEach((px, i) => {
        if (i === 1) return;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, wallH + 0.1, 7), mats.bambooDark);
        post.position.set(px, plinthH + wallH * 0.5 - 0.05, depth / 2 + 0.62);
        g.add(post);
      });
      addClayWaterJar(g, mats, width * 0.48 + 0.25, depth * 0.32, 0.85);
    }

    const l = createLantern(mats, lanternVariant, 0.68);
    l.position.set(0, roofY - 0.28, depth / 2 + 0.52);
    g.add(l);
  } else {
    // Curved yin-yang tile roof (ba-gian-tile, nha-chu-l, nha-trinh-tuong) + watertight attic seal
    const cornerLift = variant === 'nha-trinh-tuong' ? 0.12 : 0.24;
    const roofZOffset = variant === 'ba-gian-tile' ? 0.32 : 0;
    const roof = new THREE.Mesh(
      createCurvedRoofGeometry(roofW, roofD, roofRise, cornerLift, 14, 8, 0.075),
      roofMat
    );
    roof.position.set(0, roofY, roofZOffset);
    roof.castShadow = true;
    const attic = new THREE.Mesh(
      createSealedAtticGeometry({
        wallW: width - 0.01,
        wallD: depth - 0.01,
        roofW,
        roofD,
        rise: roofRise,
        cornerLift,
        roofZOffset,
        bottomY: -0.14,
      }),
      wallMat
    );
    attic.position.set(0, roofY, 0);
    attic.castShadow = true;
    g.add(roof, attic);
    addRoofRidges(g, roofW, roofD, roofRise, cornerLift, roofY, mats);

    // Classic porch timber columns & front tie beam (hiên nhà) for 3-bay house
    if (variant === 'ba-gian-tile') {
      [-width * 0.44, -width * 0.16, width * 0.16, width * 0.44].forEach((cx) => {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 8), mats.stonePlinth);
        drum.position.set(cx, plinthH + 0.06, depth / 2 + 0.78);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, wallH - 0.2, 8), mats.woodDark);
        col.position.set(cx, plinthH + wallH * 0.46, depth / 2 + 0.78);
        g.add(drum, col);
      });
      const porchBeam = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.14, 0.15), mats.woodDark);
      porchBeam.position.set(0, plinthH + wallH - 0.12, depth / 2 + 0.78);
      g.add(porchBeam);
    }

    // Side L-wing kitchen/chái room for nha-chu-l (sealed gable ends & eaves!)
    if (variant === 'nha-chu-l') {
      const wingW = width * 0.42;
      const wingD = depth * 0.85;
      const wingH = wallH * 0.78;
      const wingX = width * 0.5 - wingW * 0.5;
      const wingZ = depth * 0.5 + wingD * 0.48;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(wingW, wingH, wingD), wallMat);
      wing.position.set(wingX, plinthH + wingH / 2, wingZ);
      wing.castShadow = true;
      const wingWin = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.55), glowMat);
      wingWin.position.set(width * 0.5 - wingW - 0.02, plinthH + 1.05, wingZ);
      wingWin.rotation.y = -Math.PI / 2;
      const wingRoof = new THREE.Mesh(createGableRoofGeometry(wingD + 0.65, wingW + 0.75, 0.92, 0.04, 6, 4, 0.068), roofMat);
      wingRoof.rotation.y = Math.PI / 2;
      wingRoof.position.set(wingX, plinthH + wingH - 0.05, wingZ);
      const wingAttic = new THREE.Mesh(
        createSealedAtticGeometry({
          wallW: wingD - 0.01,
          wallD: wingW - 0.01,
          roofW: wingD + 0.65,
          roofD: wingW + 0.75,
          rise: 0.92,
          isGable: true,
          sag: 0.04,
          bottomY: -0.14,
        }),
        wallMat
      );
      wingAttic.rotation.y = Math.PI / 2;
      wingAttic.position.copy(wingRoof.position);
      g.add(wing, wingWin, wingRoof, wingAttic);
      addClayWaterJar(g, mats, -width * 0.36, depth * 0.5 + 0.58, 0.92);
    }

    const l = createLantern(mats, lanternVariant, 0.72);
    l.position.set(0, roofY - 0.28, depth / 2 + (variant === 'ba-gian-tile' ? 0.92 : 0.44));
    g.add(l);
  }

  // Festive crimson câu đối scrolls, hoành phi banner, hanging dây pháo firecrackers, khánh charms & marigold pots
  const decor = getHouseTetDecorAssets(mats);
  const scrollPair = decor.scrollPairs[seed % decor.scrollPairs.length];
  const scrollX = doorW * 0.5 + 0.17;
  const scrollY = plinthH + 1.02;
  const scrollZ = depth / 2 + 0.055;

  [-1, 1].forEach((side) => {
    const sg = new THREE.Group();
    const mat = side < 0 ? scrollPair[0] : scrollPair[1];
    const cloth = new THREE.Mesh(decor.scrollPlaneGeo, mat);
    const topRod = new THREE.Mesh(decor.scrollRodGeo, mats.woodDark);
    topRod.position.y = 0.55;
    const botRod = new THREE.Mesh(decor.scrollRodGeo, mats.gold);
    botRod.position.y = -0.55;
    const tassel = new THREE.Mesh(decor.tasselGeo, mats.lacquerRed);
    tassel.position.y = -0.66;
    sg.add(cloth, topRod, botRod, tassel);
    sg.position.set(side * scrollX, scrollY, scrollZ);
    g.add(sg);
  });

  // Outer porch pillar câu đối banners on 3-bay tiled houses for classic Tết courtyard grandeur
  if (variant === 'ba-gian-tile') {
    [-width * 0.44, width * 0.44].forEach((cx, idx) => {
      const colBanner = new THREE.Mesh(
        decor.pillarScrollGeo,
        idx === 0 ? scrollPair[0] : scrollPair[1]
      );
      colBanner.position.set(cx, plinthH + wallH * 0.46, depth / 2 + 0.875);
      g.add(colBanner);
    });
  }

  // Crimson & gold Hoành Phi lintel banner above main entrance
  const lintelBanner = new THREE.Mesh(
    decor.hoanhPhiGeo,
    decor.hoanhPhiMats[seed % decor.hoanhPhiMats.length]
  );
  lintelBanner.position.set(0, plinthH + doorH + 0.2, depth / 2 + 0.065);
  g.add(lintelBanner);

  // Lucky diamond "Phúc" medallion mounted on closed front doors only
  if (!openDoor) {
    const doorDiamond = new THREE.Mesh(decor.diamondGeo, decor.diamondMat);
    doorDiamond.position.set(0, plinthH + doorH * 0.52, depth / 2 + 0.08);
    doorDiamond.rotation.z = Math.PI / 4;
    g.add(doorDiamond);
  }

  // Bright warm porch incandescent bulbs + subtle front-yard warm glow pool on every village house
  const porchZ = depth / 2 + (variant === 'ba-gian-tile' ? 0.92 : isThatch ? 0.62 : 0.46);
  const porchBulbXs =
    variant === 'ba-gian-tile' || variant === 'nha-hai-tang'
      ? [-width * 0.3, 0, width * 0.3]
      : [-width * 0.26, width * 0.26];
  porchBulbXs.forEach((bx) => {
    const bulb = createBareBulb(mats, 1.35);
    bulb.position.set(bx, roofY - 0.14, porchZ);
    g.add(bulb);
  });

  // Hanging crimson & gold Dây Pháo (firecracker strings) & lucky Khánh charms along porch eaves
  const phaoHooks: Array<[number, number, number]> =
    variant === 'nha-chu-l'
      ? [
          [-width * 0.36, roofY - 0.16, depth / 2 + 0.48],
          [width * 0.5 - width * 0.42 * 0.5, plinthH + wallH * 0.78 - 0.16, depth / 2 + depth * 0.85 + 0.24],
        ]
      : variant === 'ba-gian-tile'
      ? [
          [-width * 0.22, roofY - 0.16, depth / 2 + 0.92],
          [width * 0.22, roofY - 0.16, depth / 2 + 0.92],
        ]
      : variant === 'nha-tranh'
      ? [
          [-width * 0.43, roofY - 0.18, depth / 2 + 0.66],
          [width * 0.43, roofY - 0.18, depth / 2 + 0.66],
        ]
      : [
          [-width * 0.41, roofY - 0.16, depth / 2 + 0.52],
          [width * 0.41, roofY - 0.16, depth / 2 + 0.52],
        ];

  phaoHooks.forEach(([px, py, pz], pi) => {
    // Alternate full firecracker strings (both sides or one firecracker + one lucky khánh medallion)
    if (pi === 0 || seed % 2 === 0) {
      const phao = buildFirecrackerString(mats, decor);
      phao.position.set(px, py, pz);
      phao.rotation.y = pi === 0 ? 0.25 : -0.25;
      g.add(phao);
    } else {
      const khanh = buildLuckyKhanh(mats, decor);
      khanh.position.set(px, py, pz);
      g.add(khanh);
    }
  });

  // Extra corner silk lanterns hanging under outer porch eaves on single-lantern variants
  if (variant !== 'nha-hai-tang') {
    [-width * 0.5 - 0.08, width * 0.5 + 0.08].forEach((lx, li) => {
      if (variant === 'nha-chu-l' && li === 1) return;
      const eaveLantern = createLantern(mats, li === 0 ? 'red' : 'gold', 0.52);
      eaveLantern.position.set(lx, roofY - 0.24, porchZ - 0.06);
      g.add(eaveLantern);
    });
  }

  // Festive potted Cây Đào & Cây Mai flanking every village house porch (clear of doors, columns & L-wings)
  const leftKind: 'dao' | 'mai' = seed % 3 === 2 ? 'mai' : 'dao';
  const rightKind: 'dao' | 'mai' = seed % 3 === 1 ? 'dao' : 'mai';
  const potPlacements: Array<{ x: number; z: number; kind: 'dao' | 'mai'; scale: number; sOff: number }> =
    variant === 'nha-chu-l'
      ? [
          { x: -width * 0.2, z: depth * 0.5 + 0.78, kind: leftKind, scale: 0.68, sOff: 1 },
          { x: width * 0.5 + 0.56, z: depth * 0.5 + 0.62, kind: rightKind, scale: 0.74, sOff: 2 },
        ]
      : variant === 'ba-gian-tile'
      ? [
          { x: -width * 0.34, z: depth * 0.5 + 1.28, kind: leftKind, scale: 0.74, sOff: 1 },
          { x: width * 0.34, z: depth * 0.5 + 1.28, kind: rightKind, scale: 0.68, sOff: 2 },
        ]
      : variant === 'nha-tranh'
      ? [
          { x: -width * 0.34, z: depth * 0.5 + 1.02, kind: leftKind, scale: 0.68, sOff: 1 },
          { x: width * 0.34, z: depth * 0.5 + 1.02, kind: rightKind, scale: 0.64, sOff: 2 },
        ]
      : [
          { x: -width * 0.34, z: depth * 0.5 + 0.68, kind: leftKind, scale: 0.72, sOff: 1 },
          { x: width * 0.34, z: depth * 0.5 + 0.68, kind: rightKind, scale: 0.66, sOff: 2 },
        ];

  potPlacements.forEach((pp) => {
    const bt = buildBlossomTree(mats, pp.kind, {
      potted: true,
      scale: pp.scale,
      seed: seed * 17 + pp.sOff,
      density: 'rich',
    });
    bt.position.set(pp.x, 0, pp.z);
    bt.rotation.y = (pp.sOff === 1 ? 0.35 : -0.45) + (rand() - 0.5) * 0.5;
    g.add(bt);
  });

  // Low golden chrysanthemum / marigold pots tucked beside front steps (clear of doorway)
  if (variant !== 'nha-chu-l') {
    [-doorW * 0.68, doorW * 0.68].forEach((mx) => {
      const mPot = new THREE.Group();
      const pot = new THREE.Mesh(decor.miniPotGeo, mats.clay);
      pot.position.y = 0.09;
      const leaf = new THREE.Mesh(decor.miniBushGeo, mats.foliageMid);
      leaf.scale.set(1.0, 0.72, 1.0);
      leaf.position.y = 0.22;
      const fl = new THREE.Mesh(decor.miniBloomGeo, decor.marigoldMat);
      fl.position.y = 0.28;
      fl.scale.set(1.05, 0.68, 1.05);
      mPot.add(pot, leaf, fl);
      mPot.position.set(
        openDoor ? Math.sign(mx) * (openW * 0.5 + 0.24) : mx,
        0,
        variant === 'ba-gian-tile' ? depth * 0.5 + 1.05 : depth * 0.5 + 0.42
      );
      g.add(mPot);
    });
  }

  // Soft warm golden light pool spilled onto the front yard strictly outside the doorway (shared geo/mat, zero Z-fight)
  const yardGlow = new THREE.Mesh(decor.yardGlowGeo, decor.yardGlowMat);
  yardGlow.scale.set(width + 1.8, 2.8, 1);
  yardGlow.rotation.x = -Math.PI / 2;
  yardGlow.position.set(0, 0.08, depth / 2 + 1.95);
  g.add(yardGlow);

  return g;
}

/**
 * Lightweight glowing traditional cottage for mid-ground & distant rolling village terraces.
 * Now supports 4 distinct silhouettes (curved tile, thatched gable, brick gable, 2-story loft)
 * and varied roof/wall materials so the distant skyline feels richly organic.
 */
export function buildDistantHouse(
  mats: TetMaterials,
  width = 4.8,
  depth = 3.0,
  wallH = 2.35,
  glowMat?: THREE.Material,
  wallMat?: THREE.Material,
  opts?: { style?: 'tile' | 'thatch' | 'gable' | 'loft'; roofMat?: THREE.Material; litWindows?: boolean }
): THREE.Group {
  const g = new THREE.Group();
  const style = opts?.style ?? 'tile';
  const baseH = 2.8; // deep foundation anchors 100% into sloping hillsides with zero floating corners
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, wallH + baseH, depth),
    wallMat ?? mats.plasterWall
  );
  body.position.y = (wallH - baseH) / 2;
  g.add(body);

  const winMat =
    opts?.litWindows === false
      ? mats.woodDark
      : glowMat ?? new THREE.MeshBasicMaterial({ color: 0xffc663 });

  // Central wooden door
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.44, 0.08), mats.woodDark);
  doorFrame.position.set(0, 0.72, depth / 2 + 0.02);
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.15), winMat);
  doorGlow.position.set(0, 0.7, depth / 2 + 0.07);
  g.add(doorFrame, doorGlow);

  // Two framed windows
  [-width * 0.31, width * 0.31].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.72, 0.08), mats.woodDark);
    frame.position.set(wx, 1.32, depth / 2 + 0.02);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.52), winMat);
    pane.position.set(wx, 1.32, depth / 2 + 0.07);
    g.add(frame, pane);
  });

  const baseWallMat = wallMat ?? mats.plasterWall;
  if (style === 'loft') {
    const loftW = width * 0.86;
    const loftD = depth * 0.82;
    const loftH = wallH * 0.7;
    const loft = new THREE.Mesh(new THREE.BoxGeometry(loftW, loftH, loftD), mats.woodWarm);
    loft.position.y = wallH + loftH * 0.5 - 0.1;
    g.add(loft);
    const uWin = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.42, 0.55), winMat);
    uWin.position.set(0, wallH + loftH * 0.5, depth * 0.41 + 0.02);
    g.add(uWin);
    const rMat = opts?.roofMat ?? mats.tileRoofSlate;
    const roofW = width + 0.85;
    const roofD = depth + 0.9;
    const roof = new THREE.Mesh(createCurvedRoofGeometry(roofW, roofD, 1.15, 0.22, 6, 4, 0.065), rMat);
    roof.position.y = wallH + loftH - 0.16;
    const loftAttic = new THREE.Mesh(
      createSealedAtticGeometry({
        wallW: loftW - 0.01,
        wallD: loftD - 0.01,
        roofW,
        roofD,
        rise: 1.15,
        cornerLift: 0.22,
        bottomY: -0.14,
      }),
      mats.woodWarm
    );
    loftAttic.position.y = wallH + loftH - 0.16;
    g.add(roof, loftAttic);
  } else if (style === 'thatch' || style === 'gable') {
    const rMat = opts?.roofMat ?? (style === 'thatch' ? mats.thatch : mats.tileRoofMoss);
    const rise = style === 'thatch' ? 1.78 : 1.48;
    const sag = style === 'thatch' ? 0.1 : 0.04;
    const roofW = width + 1.18;
    const roofD = depth + 1.18;
    const roof = new THREE.Mesh(createGableRoofGeometry(roofW, roofD, rise, sag, 6, 4, 0.07), rMat);
    roof.position.y = wallH - 0.12;
    const attic = new THREE.Mesh(
      createSealedAtticGeometry({
        wallW: width - 0.01,
        wallD: depth - 0.01,
        roofW,
        roofD,
        rise,
        isGable: true,
        sag,
        bottomY: -0.14,
      }),
      baseWallMat
    );
    attic.position.y = wallH - 0.12;
    g.add(roof, attic);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 1.0, 0.14, 0.16), style === 'thatch' ? mats.bambooDark : mats.tileRidge);
    ridge.position.y = wallH + rise - 0.1;
    g.add(ridge);
  } else {
    const rMat = opts?.roofMat ?? mats.tileRoof;
    const roofW = width + 1.24;
    const roofD = depth + 1.14;
    const roof = new THREE.Mesh(createCurvedRoofGeometry(roofW, roofD, 1.56, 0.28, 8, 4, 0.07), rMat);
    roof.position.y = wallH - 0.14;
    const attic = new THREE.Mesh(
      createSealedAtticGeometry({
        wallW: width - 0.01,
        wallD: depth - 0.01,
        roofW,
        roofD,
        rise: 1.56,
        cornerLift: 0.28,
        bottomY: -0.14,
      }),
      baseWallMat
    );
    attic.position.y = wallH - 0.14;
    g.add(roof, attic);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.88, 0.14, 0.16), mats.tileRidge);
    ridge.position.y = wallH + 1.38;
    g.add(ridge);
  }

  if (opts?.litWindows !== false) {
    const decor = getHouseTetDecorAssets(mats);
    // Lightweight crimson câu đối & hanging firecracker string for distant cottages
    [-width * 0.165, width * 0.165].forEach((sx, si) => {
      const ds = new THREE.Mesh(decor.distantScrollGeo, decor.scrollPairs[0][si]);
      ds.position.set(sx, 0.78, depth / 2 + 0.04);
      g.add(ds);
    });
    const dp = buildFirecrackerString(mats, decor);
    dp.scale.setScalar(0.82);
    dp.position.set(width * 0.38, wallH - 0.12, depth / 2 + 0.42);
    g.add(dp);

    const bulb = createBareBulb(mats, 1.45);
    bulb.position.set(0, wallH - 0.18, depth / 2 + 0.48);
    g.add(bulb);
    const eaveHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.glowDiscTex,
        color: 0xffcc70,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    eaveHalo.scale.set(2.8, 2.2, 1);
    eaveHalo.position.set(0, wallH * 0.65, depth / 2 + 0.55);
    g.add(eaveHalo);
  }

  return g;
}

/**
 * Builds the iconic Vietnamese Village Well (Giếng Nước Làng) with stone apron, circular brick/stone curb,
 * reflective dark emerald water, timber pulley windlass frame, hanging bucket, clay jars, and stone lantern.
 */
export function buildVillageWell(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'gieng-nuoc';

  // Raised octagonal mossy stone apron (sân giếng)
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.18, 8), mats.stonePlinth);
  apron.position.y = 0.09;
  apron.receiveShadow = true;
  g.add(apron);

  // Subtle wet puddle ring around curb
  const wetRing = new THREE.Mesh(
    new THREE.RingGeometry(1.06, 1.55, 20),
    new THREE.MeshStandardMaterial({ color: 0x2f3b3c, roughness: 0.22, metalness: 0.12, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  );
  wetRing.rotation.x = -Math.PI / 2;
  wetRing.position.y = 0.186;
  g.add(wetRing);

  // Circular Đường Lâm laterite stone well curb wall (thành giếng đá ong rêu phong)
  const wallOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.18, 0.78, 18, 1, true), mats.lateriteWall);
  wallOuter.position.y = 0.18 + 0.39;
  wallOuter.castShadow = true;
  const wallInner = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.76, 18, 1, true), mats.stonePlinth);
  wallInner.material = mats.stonePlinth.clone();
  wallInner.material.side = THREE.BackSide;
  wallInner.position.y = 0.18 + 0.38;

  // Thick carved mossy stone rim coping
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.99, 0.15, 8, 22), mats.stonePlinth);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.94;
  rim.castShadow = true;
  const mossRim = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.06, 6, 20, Math.PI * 1.15), mats.mossCap);
  mossRim.rotation.x = Math.PI / 2;
  mossRim.rotation.z = 0.8;
  mossRim.position.y = 1.02;
  g.add(wallOuter, wallInner, rim, mossRim);

  // Reflective dark emerald well water inside
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), mats.wellWater);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.56;
  g.add(water);

  // Timber A-frame pulley structure with small tiled canopy (mái che ròng rọc)
  [-1.08, 1.08].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 2.25, 8), mats.woodDark);
    post.position.set(px, 0.18 + 1.12, 0);
    post.castShadow = true;
    g.add(post);
  });
  const crossBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.5, 8), mats.woodWarm);
  crossBeam.rotation.z = Math.PI / 2;
  crossBeam.position.set(0, 2.02, 0);
  g.add(crossBeam);

  // Small protective curved tiled roof over pulley
  const canopy = new THREE.Mesh(createCurvedRoofGeometry(2.75, 1.55, 0.62, 0.14, 10, 6), mats.tileRoofMoss);
  canopy.position.set(0, 2.38, 0);
  canopy.castShadow = true;
  g.add(canopy);
  const cRidge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.12), mats.tileRidge);
  cRidge.position.set(0, 3.0, 0);
  g.add(cRidge);

  // Wooden windlass drum, iron crank, rope & hanging wooden bucket
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.58, 10), mats.woodWarm);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 2.02, 0);
  const crank = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), mats.iron);
  crank.position.set(1.26, 1.88, 0);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), mats.woodDark);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(1.36, 1.72, 0);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 5), mats.hay);
  rope.position.set(0, 1.56, 0);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 10), mats.woodWarm);
  bucket.position.set(0, 1.18, 0);
  const bucketRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.015, 5, 12), mats.iron);
  bucketRim.rotation.x = Math.PI / 2;
  bucketRim.position.set(0, 1.28, 0);
  g.add(drum, crank, handle, rope, bucket, bucketRim);

  // Stone washing trough & two clay water jars (chum nước) beside the well
  const troughGroup = new THREE.Group();
  troughGroup.position.set(1.58, 0.18, 0.65);
  troughGroup.rotation.y = -0.35;
  const trough = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.52), mats.stonePlinth);
  trough.position.y = 0.18;
  const troughWater = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.34), mats.wellWater);
  troughWater.rotation.x = -Math.PI / 2;
  troughWater.position.y = 0.37;
  troughGroup.add(trough, troughWater);
  g.add(troughGroup);

  addClayWaterJar(g, mats, -1.55, 0.85, 0.92);
  addClayWaterJar(g, mats, -1.25, 1.22, 0.68);

  // Warm lantern hanging from well canopy
  const wellLantern = createLantern(mats, 'amber', 0.62);
  wellLantern.position.set(0.98, 2.02, 0.42);
  g.add(wellLantern);

  // Classic stone lantern grounded at apron edge
  const sLant = buildStoneLantern(mats, 0.85);
  sLant.position.set(-1.75, 0.18, -0.95);
  g.add(sLant);

  return g;
}

/**
 * Builds the dedicated Sân Đình brick courtyard platform with Trụ Biểu gate piers,
 * low mossy perimeter walls, central bronze/stone Lư Hương incense burner, and Đèn Đá stone lanterns.
 */
export function buildSanDinhCourtyard(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'san-dinh';

  // Wide rectangular Bát Tràng brick courtyard framing Đình Làng
  const plazaMat = mats.brickPath.clone();
  if (plazaMat.map) {
    plazaMat.map = plazaMat.map.clone();
    plazaMat.map.wrapS = plazaMat.map.wrapT = THREE.RepeatWrapping;
    plazaMat.map.repeat.set(9, 5);
    plazaMat.map.needsUpdate = true;
  }
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.08, 9.6), plazaMat);
  plaza.position.set(0, 0.04, 0);
  plaza.receiveShadow = true;
  g.add(plaza);

  // Stone border curbing along front & sides
  const frontCurbL = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 0.34), mats.stonePlinth);
  frontCurbL.position.set(-5.5, 0.08, 4.72);
  const frontCurbR = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 0.34), mats.stonePlinth);
  frontCurbR.position.set(5.5, 0.08, 4.72);
  g.add(frontCurbL, frontCurbR);

  // Low stepped Đường Lâm laterite stone perimeter walls topped with green moss on left/right sides of sân đình
  [-8.28, 8.28].forEach((sx) => {
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.05, 9.4), mats.lateriteWall);
    lowWall.position.set(sx, 0.52, 0);
    lowWall.castShadow = true;
    lowWall.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 9.55), mats.mossCap);
    cap.position.set(sx, 1.1, 0);
    g.add(lowWall, cap);
  });

  // Low front laterite wing walls leading inward to Trụ Biểu piers
  [-5.6, 5.6].forEach((wx) => {
    const fw = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.96, 0.36), mats.lateriteWall);
    fw.position.set(wx, 0.48, 4.7);
    fw.castShadow = true;
    fw.receiveShadow = true;
    const fc = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.12, 0.44), mats.mossCap);
    fc.position.set(wx, 1.01, 4.7);
    g.add(fw, fc);
  });

  // Two monumental weathered grey-limewash Trụ Biểu gate piers flanking the entrance into Sân Đình
  [-2.65, 2.65].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.44, 0.98), mats.stonePlinth);
    base.position.set(px, 0.22, 4.7);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.38, 0.68), mats.wallWhitewash);
    shaft.position.set(px, 0.44 + 1.19, 4.7);
    shaft.castShadow = true;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 1.65), mats.makeScrollMaterial(px < 0 ? '春' : '福'));
    panel.position.set(px, 1.64, 5.05);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 0.84), mats.tileRidge);
    neck.position.set(px, 2.9, 4.7);
    const lotus = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.tileRidge);
    lotus.position.set(px, 3.3, 4.7);
    lotus.scale.set(0.95, 1.35, 0.95);
    g.add(base, shaft, panel, neck, lotus);
  });

  // Central bronze/stone incense burner (Lư Hương) centered in Sân Đình
  const burnerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.85, 0.24, 8), mats.stonePlinth);
  burnerBase.position.set(0, 0.16, 1.45);
  const burnerPed = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.56, 0.52, 8), mats.stonePlinth);
  burnerPed.position.set(0, 0.52, 1.45);
  const burnerBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.36, 0.56, 12), mats.iron);
  burnerBowl.position.set(0, 1.02, 1.45);
  burnerBowl.castShadow = true;
  const burnerRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 6, 16), mats.gold);
  burnerRim.rotation.x = Math.PI / 2;
  burnerRim.position.set(0, 1.28, 1.45);
  const ash = new THREE.Mesh(
    new THREE.CircleGeometry(0.48, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b2f2a, emissive: new THREE.Color(0xff5218), emissiveIntensity: 0.35, roughness: 0.95 })
  );
  ash.rotation.x = -Math.PI / 2;
  ash.position.set(0, 1.24, 1.45);
  g.add(burnerBase, burnerPed, burnerBowl, burnerRim, ash);

  // Pair of glowing incense sticks in the burner
  [-0.1, 0, 0.1].forEach((ox, i) => {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 5), mats.lacquerRed);
    stick.position.set(ox, 1.45, 1.45 + (i === 1 ? -0.08 : 0.04));
    stick.rotation.z = ox * 0.6;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff8a30 }));
    tip.position.set(ox * 0.85, 1.67, 1.45 + (i === 1 ? -0.08 : 0.04));
    g.add(stick, tip);
  });

  // Flanking Đèn Đá stone lanterns on Sân Đình
  [
    [-4.6, 2.2],
    [4.6, 2.2],
    [-6.6, -2.4],
    [6.6, -2.4],
  ].forEach(([lx, lz]) => {
    const sl = buildStoneLantern(mats, 0.95);
    sl.position.set(lx, 0.08, lz);
    g.add(sl);
  });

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

  // Decorative silk lanterns & red luck tags nestled in canopy
  const treeLantern = createLantern(mats, 'gold', 0.42);
  treeLantern.position.set(0.68, 1.98, 0.52);
  const treeLanternRed = createLantern(mats, 'red', 0.38);
  treeLanternRed.position.set(-0.62, 1.88, 0.46);
  g.add(treeLantern, treeLanternRed);

  const wishGeo = new THREE.BoxGeometry(0.055, 0.14, 0.01);
  [
    [0.52, 1.62, 0.64],
    [-0.58, 1.68, 0.58],
    [0.72, 2.24, -0.34],
    [-0.68, 2.32, -0.32],
    [0.25, 2.86, 0.4],
  ].forEach(([wx, wy, wz], wi) => {
    const tag = new THREE.Mesh(wishGeo, wi % 2 === 0 ? mats.lacquerRed : mats.gold);
    tag.position.set(wx, wy, wz);
    tag.rotation.y = wi * 0.6;
    g.add(tag);
  });

  // 3 small glazed ceramic pots / bamboo buckets of peach twigs & marigolds nestled tightly around planter base
  const miniPotGeo = new THREE.CylinderGeometry(0.14, 0.1, 0.22, 8);
  const miniGoldMat = new THREE.MeshStandardMaterial({ color: 0xffc632, roughness: 0.58 });
  const miniBloomMat = new THREE.MeshStandardMaterial({ color: 0xff85ad, roughness: 0.56 });
  [
    [0.56, 0.34],
    [-0.56, 0.32],
    [0.18, -0.58],
  ].forEach(([px, pz], pi) => {
    const mPot = new THREE.Mesh(miniPotGeo, pi === 0 ? mats.ceramicBlueWhite : pi === 1 ? mats.celadon : mats.clay);
    mPot.position.set(px, 0.11, pz);
    mPot.castShadow = true;
    g.add(mPot);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 6), mats.foliageMid);
    bush.position.set(px, 0.28, pz);
    g.add(bush);
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + pi;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 4), pi % 2 === 0 ? miniGoldMat : miniBloomMat);
      fl.position.set(px + Math.cos(ang) * 0.11, 0.34 + (k % 2) * 0.05, pz + Math.sin(ang) * 0.11);
      g.add(fl);
    }
  });

  // 3 local outer branch tips for the dangling Lì xì envelopes
  const lixiHooks: Array<[number, number, number]> = [
    [1.12, 2.26, 0.72],
    [-1.02, 2.15, 0.76],
    [0.52, 2.66, -0.45],
  ];

  return { group: g, lixiHooks, blossomMeshes };
}

interface BlossomProto {
  woodGeo: THREE.BufferGeometry;
  blossomAnchors: THREE.Vector3[];
  budAnchors: THREE.Vector3[];
  tagAnchors: Array<[number, number, number]>;
}

interface BlossomAssets {
  protos: BlossomProto[];
  rootGeo: THREE.BufferGeometry;
  potGeos: THREE.BufferGeometry[];
  rimGeo: THREE.BufferGeometry;
  soilGeo: THREE.BufferGeometry;
  soilMat: THREE.MeshStandardMaterial;
  flowerGeo: THREE.BufferGeometry;
  budGeo: THREE.BufferGeometry;
  wishGeo: THREE.BufferGeometry;
  aoGeo: THREE.BufferGeometry;
  aoMat: THREE.MeshBasicMaterial;
}

const blossomAssetCache = new WeakMap<TetMaterials, BlossomAssets>();

function getBlossomAssets(mats: TetMaterials): BlossomAssets {
  const existing = blossomAssetCache.get(mats);
  if (existing) return existing;

  const branchSets: Array<{
    trunk: Array<[number, number, number]>;
    branches: Array<Array<[number, number, number]>>;
  }> = [
    // 0: Graceful sweeping S-curve (Dáng Long)
    {
      trunk: [
        [0, -0.06, 0],
        [-0.08, 0.46, 0.06],
        [0.14, 1.02, -0.05],
        [-0.05, 1.54, 0.06],
        [0.11, 1.98, -0.02],
      ],
      branches: [
        [[0.02, 0.88, 0.02], [0.42, 1.12, 0.34], [0.82, 1.36, 0.56], [1.08, 1.62, 0.68]],
        [[-0.04, 0.98, 0.0], [-0.46, 1.24, 0.28], [-0.84, 1.44, 0.54], [-1.04, 1.64, 0.66]],
        [[0.08, 1.22, -0.04], [0.48, 1.56, -0.32], [0.86, 1.82, -0.58]],
        [[-0.02, 1.34, -0.02], [-0.42, 1.68, -0.34], [-0.78, 1.94, -0.56]],
        [[0.04, 1.56, 0.06], [0.34, 1.94, 0.32], [0.58, 2.24, 0.44]],
        [[0.11, 1.82, -0.02], [-0.26, 2.14, 0.16], [-0.42, 2.38, 0.06]],
      ],
    },
    // 1: Upright full spreading crown (Dáng Trực)
    {
      trunk: [
        [0, -0.06, 0],
        [0.06, 0.5, 0.04],
        [-0.05, 1.08, -0.04],
        [0.04, 1.64, 0.03],
        [-0.04, 2.12, -0.02],
      ],
      branches: [
        [[0.04, 0.96, 0.02], [0.5, 1.28, 0.12], [0.92, 1.54, 0.22]],
        [[-0.04, 1.04, 0.0], [-0.48, 1.34, 0.18], [-0.88, 1.58, 0.28]],
        [[0.0, 1.18, -0.03], [0.18, 1.5, -0.48], [0.34, 1.8, -0.82]],
        [[0.02, 1.26, 0.03], [-0.14, 1.54, 0.46], [-0.26, 1.82, 0.82]],
        [[0.04, 1.52, 0.02], [0.42, 1.88, -0.26], [0.72, 2.16, -0.44]],
        [[-0.02, 1.62, 0.02], [-0.38, 1.96, -0.24], [-0.66, 2.24, -0.4]],
        [[-0.04, 1.88, -0.02], [0.18, 2.24, 0.22], [0.22, 2.48, 0.14]],
      ],
    },
    // 2: Leaning rustic garden silhouette (Dáng Hoành / Cổ thụ)
    {
      trunk: [
        [0, -0.06, 0],
        [0.14, 0.42, 0.1],
        [0.36, 0.92, 0.2],
        [0.18, 1.46, 0.06],
        [-0.06, 1.94, -0.05],
      ],
      branches: [
        [[0.26, 0.82, 0.16], [0.68, 1.02, 0.42], [1.06, 1.24, 0.62]],
        [[0.32, 0.96, 0.18], [0.74, 1.32, -0.18], [1.02, 1.6, -0.44]],
        [[0.22, 1.22, 0.08], [-0.24, 1.48, 0.34], [-0.68, 1.72, 0.56]],
        [[0.16, 1.42, 0.04], [-0.36, 1.74, -0.24], [-0.74, 1.98, -0.46]],
        [[0.06, 1.64, -0.02], [0.34, 1.98, 0.24], [0.54, 2.28, 0.36]],
        [[-0.06, 1.82, -0.04], [-0.26, 2.16, 0.08], [-0.36, 2.4, -0.12]],
      ],
    },
  ];

  const protos: BlossomProto[] = branchSets.map((def) => {
    const parts: THREE.BufferGeometry[] = [];
    const tCurve = new THREE.CatmullRomCurve3(def.trunk.map((p) => new THREE.Vector3(...p)));
    parts.push(new THREE.TubeGeometry(tCurve, 12, 0.084, 7, false));

    const blossomAnchors: THREE.Vector3[] = [];
    const budAnchors: THREE.Vector3[] = [];
    const tagAnchors: Array<[number, number, number]> = [];

    def.branches.forEach((bPts, bi) => {
      const bc = new THREE.CatmullRomCurve3(bPts.map((p) => new THREE.Vector3(...p)));
      parts.push(new THREE.TubeGeometry(bc, 8, bi < 3 ? 0.042 : 0.03, 6, false));
      const samples = 6;
      for (let s = 1; s <= samples; s++) {
        const pt = bc.getPoint(s / samples);
        blossomAnchors.push(pt);
        if (s === samples || s === 3) budAnchors.push(pt.clone());
      }
      if (bi < 3) {
        const tip = bc.getPoint(0.86);
        tagAnchors.push([tip.x, tip.y - 0.08, tip.z]);
      }
    });

    const woodGeo = mergeGeometries(parts, false) ?? parts[0];
    parts.forEach((g) => {
      if (g !== woodGeo) g.dispose();
    });

    return { woodGeo, blossomAnchors, budAnchors, tagAnchors };
  });

  // Flared root spurs for planted ground trees
  const rootParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.24, 0),
      new THREE.Vector3(Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16),
      new THREE.Vector3(Math.cos(a) * 0.32, -0.04, Math.sin(a) * 0.32),
    ]);
    rootParts.push(new THREE.TubeGeometry(rc, 5, 0.036, 5, false));
  }
  const rootGeo = mergeGeometries(rootParts, false) ?? rootParts[0];
  rootParts.forEach((g) => {
    if (g !== rootGeo) g.dispose();
  });

  // 2 shared glazed pot profiles (drop -0.06 below y=0 so porch pots never show edge gaps on gentle slopes)
  const potGeoA = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.2, -0.06),
      new THREE.Vector2(0.26, 0.04),
      new THREE.Vector2(0.32, 0.28),
      new THREE.Vector2(0.38, 0.44),
      new THREE.Vector2(0.42, 0.48),
      new THREE.Vector2(0.35, 0.5),
      new THREE.Vector2(0.31, 0.42),
    ],
    9
  );
  const potGeoB = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.22, -0.06),
      new THREE.Vector2(0.34, 0.16),
      new THREE.Vector2(0.36, 0.36),
      new THREE.Vector2(0.32, 0.46),
      new THREE.Vector2(0.38, 0.5),
      new THREE.Vector2(0.3, 0.49),
    ],
    9
  );
  const rimGeo = new THREE.TorusGeometry(0.38, 0.016, 6, 14);
  rimGeo.rotateX(Math.PI / 2);
  const soilGeo = new THREE.SphereGeometry(0.32, 9, 6);
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x2c2017, roughness: 0.96 });

  // Shared 5-petal blossom ShapeGeometry (generous bloom size for rich village visibility)
  const petalShape = new THREE.Shape();
  for (let p = 0; p < 5; p++) {
    const a0 = (p / 5) * Math.PI * 2;
    const aMid = a0 + Math.PI / 5;
    const rOut = 0.096;
    const rIn = 0.028;
    if (p === 0) petalShape.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    petalShape.quadraticCurveTo(
      Math.cos(aMid) * rOut * 1.18,
      Math.sin(aMid) * rOut * 1.18,
      Math.cos(a0 + (Math.PI * 2) / 5) * rIn,
      Math.sin(a0 + (Math.PI * 2) / 5) * rIn
    );
  }
  const flowerGeo = new THREE.ShapeGeometry(petalShape, 4);
  const budGeo = new THREE.DodecahedronGeometry(0.044, 0);
  const wishGeo = new THREE.BoxGeometry(0.052, 0.13, 0.009);
  const aoGeo = new THREE.PlaneGeometry(1.55, 1.55);
  aoGeo.rotateX(-Math.PI / 2);
  const aoMat = new THREE.MeshBasicMaterial({
    map: mats.aoDiscTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });

  const assets: BlossomAssets = {
    protos,
    rootGeo,
    potGeos: [potGeoA, potGeoB],
    rimGeo,
    soilGeo,
    soilMat,
    flowerGeo,
    budGeo,
    wishGeo,
    aoGeo,
    aoMat,
  };
  blossomAssetCache.set(mats, assets);
  return assets;
}

/**
 * Builds a reusable festive Cây Đào (pink peach blossom) or Cây Mai (golden yellow apricot blossom)
 * using shared trunk/branch prototypes and InstancedMesh blossoms for crisp silhouettes & minimal draw calls.
 */
export function buildBlossomTree(
  mats: TetMaterials,
  kind: 'dao' | 'mai',
  opts?: {
    potted?: boolean;
    scale?: number;
    seed?: number;
    density?: 'rich' | 'compact';
  }
): THREE.Group {
  const g = new THREE.Group();
  const assets = getBlossomAssets(mats);
  const seed = opts?.seed ?? (kind === 'dao' ? 11 : 23);
  const rand = seededRand(seed * 193 + (kind === 'mai' ? 79 : 37));
  const proto = assets.protos[Math.abs(seed) % assets.protos.length];
  const potted = opts?.potted ?? false;
  const density = opts?.density ?? 'rich';
  const yTreeOffset = potted ? 0.44 : 0;

  if (potted) {
    const potGeo = assets.potGeos[Math.abs(seed) % assets.potGeos.length];
    const potMat =
      seed % 3 === 0 ? mats.ceramicBlueWhite : seed % 3 === 1 ? mats.clay : mats.celadon;
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.castShadow = true;
    pot.receiveShadow = true;
    const rim = new THREE.Mesh(assets.rimGeo, mats.gold);
    rim.position.y = 0.48;
    const soil = new THREE.Mesh(assets.soilGeo, assets.soilMat);
    soil.scale.set(1, 0.25, 1);
    soil.position.y = 0.43;
    g.add(pot, rim, soil);
  } else {
    const ao = new THREE.Mesh(assets.aoGeo, assets.aoMat);
    ao.position.y = 0.015;
    const roots = new THREE.Mesh(assets.rootGeo, mats.peachBark);
    g.add(ao, roots);
  }

  const treeBody = new THREE.Group();
  treeBody.position.y = yTreeOffset;

  const wood = new THREE.Mesh(proto.woodGeo, mats.peachBark);
  wood.castShadow = density === 'rich';
  treeBody.add(wood);

  // Lush 5-petal blossoms (InstancedMesh)
  const flowerCount = density === 'compact' ? 145 : potted ? 340 : 440;
  const petalMat = kind === 'mai' ? mats.maiPetal : mats.peachPetal;
  const palette =
    kind === 'mai'
      ? [0xffcc12, 0xffdf36, 0xf5ab00, 0xffe864, 0xffbd10]
      : [0xff5e94, 0xff7da8, 0xf0487e, 0xff9ec0, 0xffbdd4];

  const blossoms = new THREE.InstancedMesh(assets.flowerGeo, petalMat, flowerCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const spread = density === 'compact' ? 0.32 : 0.29;

  for (let i = 0; i < flowerCount; i++) {
    const anchor = proto.blossomAnchors[i % proto.blossomAnchors.length];
    dummy.position.set(
      anchor.x + (rand() - 0.5) * spread * 2,
      anchor.y + (rand() - 0.35) * spread * 1.55,
      anchor.z + (rand() - 0.5) * spread * 2
    );
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.setScalar((density === 'compact' ? 1.25 : 0.96) + rand() * 0.95);
    dummy.updateMatrix();
    blossoms.setMatrixAt(i, dummy.matrix);
    color.setHex(palette[Math.floor(rand() * palette.length)]);
    blossoms.setColorAt(i, color);
  }
  blossoms.instanceMatrix.needsUpdate = true;
  if (blossoms.instanceColor) blossoms.instanceColor.needsUpdate = true;
  blossoms.computeBoundingSphere();
  treeBody.add(blossoms);

  // Fresh spring green leaf shoots & red Tết luck tags on rich trees
  if (density === 'rich') {
    const budCount = proto.budAnchors.length;
    const buds = new THREE.InstancedMesh(assets.budGeo, mats.foliageLight, budCount);
    for (let i = 0; i < budCount; i++) {
      const ba = proto.budAnchors[i];
      dummy.position.set(
        ba.x + (rand() - 0.5) * 0.14,
        ba.y + 0.04 + rand() * 0.08,
        ba.z + (rand() - 0.5) * 0.14
      );
      dummy.rotation.set(rand(), rand(), rand());
      dummy.scale.set(0.85 + rand() * 0.4, 1.1, 0.85 + rand() * 0.4);
      dummy.updateMatrix();
      buds.setMatrixAt(i, dummy.matrix);
    }
    buds.instanceMatrix.needsUpdate = true;
    buds.computeBoundingSphere();
    treeBody.add(buds);

    proto.tagAnchors.forEach(([tx, ty, tz], ti) => {
      const tag = new THREE.Mesh(assets.wishGeo, ti % 2 === 0 ? mats.lacquerRed : mats.gold);
      tag.position.set(tx, ty, tz);
      tag.rotation.y = ti * 0.7 + rand() * 0.5;
      treeBody.add(tag);
    });
  }

  g.add(treeBody);
  if (opts?.scale !== undefined && opts.scale !== 1) {
    g.scale.setScalar(opts.scale);
  }
  return g;
}

interface HouseTetDecorAssets {
  scrollPairs: Array<[THREE.MeshStandardMaterial, THREE.MeshStandardMaterial]>;
  hoanhPhiMats: THREE.MeshStandardMaterial[];
  diamondMat: THREE.MeshStandardMaterial;
  phaoRedMat: THREE.MeshStandardMaterial;
  marigoldMat: THREE.MeshStandardMaterial;
  scrollPlaneGeo: THREE.PlaneGeometry;
  pillarScrollGeo: THREE.PlaneGeometry;
  distantScrollGeo: THREE.PlaneGeometry;
  scrollRodGeo: THREE.CylinderGeometry;
  tasselGeo: THREE.ConeGeometry;
  hoanhPhiGeo: THREE.BoxGeometry;
  diamondGeo: THREE.BoxGeometry;
  phaoBodyGeo: THREE.BufferGeometry;
  phaoGoldGeo: THREE.BufferGeometry;
  khanhBodyGeo: THREE.CylinderGeometry;
  khanhBorderGeo: THREE.CylinderGeometry;
  khanhTasselGeo: THREE.ConeGeometry;
  miniPotGeo: THREE.CylinderGeometry;
  miniBushGeo: THREE.DodecahedronGeometry;
  miniBloomGeo: THREE.DodecahedronGeometry;
  yardGlowGeo: THREE.PlaneGeometry;
  yardGlowMat: THREE.MeshBasicMaterial;
}

const houseDecorCache = new WeakMap<TetMaterials, HouseTetDecorAssets>();

function getHouseTetDecorAssets(mats: TetMaterials): HouseTetDecorAssets {
  const existing = houseDecorCache.get(mats);
  if (existing) return existing;

  const scrollPairs: Array<[THREE.MeshStandardMaterial, THREE.MeshStandardMaterial]> = [
    [mats.makeScrollMaterial('福', 'AN KHANG'), mats.makeScrollMaterial('祿', 'THỊNH VƯỢNG')],
    [mats.makeScrollMaterial('春', 'TÂN XUÂN'), mats.makeScrollMaterial('壽', 'VẠN THỌ')],
    [mats.makeScrollMaterial('心', 'BÌNH AN'), mats.makeScrollMaterial('德', 'NHƯ Ý')],
  ];
  const hoanhPhiMats = [
    mats.makeSignMaterial('CHÚC MỪNG NĂM MỚI', '#8a1614', '#f7d56c', 512, 128),
    mats.makeSignMaterial('XUÂN AN KHANG', '#7e1513', '#f5cf64', 512, 128),
    mats.makeSignMaterial('VẠN SỰ NHƯ Ý', '#8f1916', '#fad870', 512, 128),
  ];
  const diamondMat = mats.makeScrollMaterial('福');
  const phaoRedMat = new THREE.MeshStandardMaterial({
    color: 0xd9251e,
    emissive: new THREE.Color(0x4f0a06),
    emissiveIntensity: 0.28,
    roughness: 0.42,
    metalness: 0.04,
  });
  const marigoldMat = new THREE.MeshStandardMaterial({
    color: 0xf6bc24,
    emissive: new THREE.Color(0x4a2f00),
    emissiveIntensity: 0.2,
    roughness: 0.56,
  });

  const scrollPlaneGeo = new THREE.PlaneGeometry(0.22, 1.06);
  const pillarScrollGeo = new THREE.PlaneGeometry(0.15, 1.24);
  const distantScrollGeo = new THREE.PlaneGeometry(0.18, 0.88);
  const scrollRodGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.27, 6);
  scrollRodGeo.rotateZ(Math.PI / 2);
  const tasselGeo = new THREE.ConeGeometry(0.028, 0.16, 6);
  const hoanhPhiGeo = new THREE.BoxGeometry(1.42, 0.26, 0.035);
  const diamondGeo = new THREE.BoxGeometry(0.26, 0.26, 0.016);

  // Merge herringbone firecracker tubes + ribbon tassel into 1 red BufferGeometry
  const redParts: THREE.BufferGeometry[] = [];
  const goldParts: THREE.BufferGeometry[] = [];

  const headerPlaque = new THREE.CylinderGeometry(0.095, 0.095, 0.028, 6);
  headerPlaque.rotateX(Math.PI / 2);
  headerPlaque.translate(0, -0.06, 0);
  redParts.push(headerPlaque);

  const headerRing = new THREE.TorusGeometry(0.095, 0.014, 5, 12);
  headerRing.translate(0, -0.06, 0.012);
  goldParts.push(headerRing);

  const centerCord = new THREE.CylinderGeometry(0.01, 0.01, 1.02, 5);
  centerCord.translate(0, -0.58, 0);
  goldParts.push(centerCord);

  const tubeCount = 26;
  for (let i = 0; i < tubeCount; i++) {
    const t = i / (tubeCount - 1);
    const y = -0.16 - t * 0.88;
    const ang = (i % 2 === 0 ? 1 : -1) * 0.62 + Math.sin(i * 1.9) * 0.18;
    const yaw = (i % 4) * 0.55;

    const tube = new THREE.CylinderGeometry(0.022, 0.022, 0.135, 6);
    tube.rotateZ(ang);
    tube.rotateY(yaw);
    tube.translate(Math.cos(yaw) * (i % 2 === 0 ? 0.038 : -0.038), y, Math.sin(yaw) * 0.026);
    redParts.push(tube);

    const cap = new THREE.CylinderGeometry(0.024, 0.024, 0.026, 6);
    cap.rotateZ(ang);
    cap.rotateY(yaw);
    const dirSign = ang >= 0 ? 1 : -1;
    cap.translate(
      Math.cos(yaw) * (i % 2 === 0 ? 0.038 : -0.038) + Math.sin(ang) * dirSign * 0.055,
      y - Math.cos(ang) * 0.055,
      Math.sin(yaw) * 0.026
    );
    goldParts.push(cap);
  }

  const endBow = new THREE.ConeGeometry(0.042, 0.16, 6);
  endBow.translate(0, -1.14, 0);
  redParts.push(endBow);

  const phaoBodyGeo = mergeGeometries(redParts, false) ?? redParts[0];
  redParts.forEach((p) => {
    if (p !== phaoBodyGeo) p.dispose();
  });
  const phaoGoldGeo = mergeGeometries(goldParts, false) ?? goldParts[0];
  goldParts.forEach((p) => {
    if (p !== phaoGoldGeo) p.dispose();
  });

  const khanhBodyGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.022, 6);
  khanhBodyGeo.rotateX(Math.PI / 2);
  const khanhBorderGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.012, 6);
  khanhBorderGeo.rotateX(Math.PI / 2);
  const khanhTasselGeo = new THREE.ConeGeometry(0.03, 0.22, 6);

  const miniPotGeo = new THREE.CylinderGeometry(0.13, 0.09, 0.18, 8);
  const miniBushGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const miniBloomGeo = new THREE.DodecahedronGeometry(0.15, 0);
  const yardGlowGeo = new THREE.PlaneGeometry(1, 1);
  const yardGlowMat = new THREE.MeshBasicMaterial({
    map: mats.glowDiscTex,
    color: 0xffc870,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const assets: HouseTetDecorAssets = {
    scrollPairs,
    hoanhPhiMats,
    diamondMat,
    phaoRedMat,
    marigoldMat,
    scrollPlaneGeo,
    pillarScrollGeo,
    distantScrollGeo,
    scrollRodGeo,
    tasselGeo,
    hoanhPhiGeo,
    diamondGeo,
    phaoBodyGeo,
    phaoGoldGeo,
    khanhBodyGeo,
    khanhBorderGeo,
    khanhTasselGeo,
    miniPotGeo,
    miniBushGeo,
    miniBloomGeo,
    yardGlowGeo,
    yardGlowMat,
  };
  houseDecorCache.set(mats, assets);
  return assets;
}

function buildFirecrackerString(mats: TetMaterials, decor: HouseTetDecorAssets): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(decor.phaoBodyGeo, decor.phaoRedMat);
  const trim = new THREE.Mesh(decor.phaoGoldGeo, mats.gold);
  g.add(body, trim);
  return g;
}

function buildLuckyKhanh(mats: TetMaterials, decor: HouseTetDecorAssets): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(decor.khanhBodyGeo, decor.phaoRedMat);
  body.position.y = -0.18;
  const border = new THREE.Mesh(decor.khanhBorderGeo, mats.gold);
  border.position.y = -0.18;
  const tassel = new THREE.Mesh(decor.khanhTasselGeo, mats.lacquerRed);
  tassel.position.y = -0.4;
  g.add(border, body, tassel);
  return g;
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

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.24, 7, 16), mats.wallTerracotta);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.22;
  const ringCap = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.18, 6, 16), mats.stonePlinth);
  ringCap.rotation.x = Math.PI / 2;
  ringCap.scale.set(1, 1, 0.32);
  ringCap.position.y = 0.44;
  g.add(ring, ringCap);

  // Tiny roadside shrine (am thờ / miếu gốc đa) nestled against the roots
  const shrinePed = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.56), mats.stonePlinth);
  shrinePed.position.set(1.85, 0.23, 0.72);
  const shrineBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.44), mats.lacquerRed);
  shrineBox.position.set(1.85, 0.72, 0.72);
  const shrineGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xffd78c, emissive: new THREE.Color(0xff922e), emissiveIntensity: 1.4, roughness: 0.4 })
  );
  shrineGlow.position.set(1.85, 0.72, 0.95);
  const shrineRoof = new THREE.Mesh(createCurvedRoofGeometry(0.88, 0.74, 0.32, 0.1, 8, 6), mats.tileRoof);
  shrineRoof.position.set(1.85, 0.98, 0.72);
  g.add(shrinePed, shrineBox, shrineGlow, shrineRoof);

  // Festive hanging silk lanterns on lower banyan branches for Tết eve
  [
    [1.85, 3.65, 1.05],
    [-1.75, 3.5, 1.15],
  ].forEach(([lx, ly, lz], i) => {
    const l = createLantern(mats, i === 0 ? 'red' : 'gold', 0.72);
    l.position.set(lx, ly, lz);
    g.add(l);
  });

  return g;
}

const palmAssetCache = new WeakMap<
  TetMaterials,
  { frondGeo: THREE.PlaneGeometry; frondMatA: THREE.MeshStandardMaterial; frondMatB: THREE.MeshStandardMaterial }
>();
const bambooLeafGeoCache = new WeakMap<TetMaterials, THREE.DodecahedronGeometry>();

function getPalmAssets(mats: TetMaterials) {
  let cached = palmAssetCache.get(mats);
  if (!cached) {
    const frondGeo = new THREE.PlaneGeometry(0.42, 1.85, 2, 5);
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
    cached = { frondGeo, frondMatA, frondMatB };
    palmAssetCache.set(mats, cached);
  }
  return cached;
}

/**
 * Builds slender curved areca palms (Cây Cau) with natural drooping arched fronds.
 */
export function buildArecaPalm(
  mats: TetMaterials,
  height = 5.4,
  lean = 0.35,
  opts?: { castShadow?: boolean }
): THREE.Group {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(lean * 0.35, height * 0.45, lean * 0.2),
    new THREE.Vector3(lean, height, lean * 0.3),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.088, 6, false), mats.bambooDark);
  trunk.castShadow = opts?.castShadow ?? true;
  g.add(trunk);

  const top = curve.getPoint(1);
  const { frondGeo, frondMatA, frondMatB } = getPalmAssets(mats);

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
  let leafGeo = bambooLeafGeoCache.get(mats);
  if (!leafGeo) {
    leafGeo = new THREE.DodecahedronGeometry(0.46, 0);
    bambooLeafGeoCache.set(mats, leafGeo);
  }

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
    const stalk = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.042, 5, false), mats.foliageMid);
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

  // Stone village landing steps descending to the pond water (bến nước đá làng quê)
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 0.36), mats.stonePlinth);
    step.position.set(-2.9 + s * 0.22, 0.24 - s * 0.065, -0.2);
    step.rotation.y = Math.PI / 2;
    g.add(step);
  }

  // Tiny weathered wooden village rowboat (thuyền nan) moored by the stone landing
  const boat = new THREE.Group();
  boat.position.set(-1.35, 0.08, -1.15);
  boat.rotation.y = 0.42;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 0.46), mats.woodDark);
  hull.scale.set(1, 0.9, 1);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 4), mats.woodDark);
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.position.set(0.82, 0.05, 0);
  const stern = bow.clone();
  stern.rotation.z = Math.PI / 2;
  stern.position.set(-0.82, 0.05, 0);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.44), mats.woodWarm);
  seat.position.set(0, 0.09, 0);
  boat.add(hull, bow, stern, seat);
  g.add(boat);

  // Waterside reeds & swaying rushes (cỏ lau / sậy) framing pond boulders
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x3b6333, roughness: 0.85 });
  const reedPlumeMat = new THREE.MeshStandardMaterial({ color: 0xc2b08e, roughness: 0.92 });
  const reedAngles = [0.25, 0.45, 1.35, 1.55, 2.35, 2.55, 4.1, 4.3, 5.2, 5.45];
  reedAngles.forEach((ang, idx) => {
    const rx = Math.cos(ang) * 3.92;
    const rz = Math.sin(ang) * 2.8;
    for (let k = 0; k < 3; k++) {
      const h = 0.65 + ((idx + k) % 3) * 0.24;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, h, 4), reedMat);
      stalk.position.set(rx + (k - 1) * 0.14, h * 0.5, rz + (k % 2) * 0.1);
      stalk.rotation.z = (k - 1) * 0.12;
      g.add(stalk);
      if (k === 1) {
        const plume = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.18, 5), reedPlumeMat);
        plume.position.set(rx, h + 0.06, rz + 0.1);
        g.add(plume);
      }
    }
  });

  return g;
}

/**
 * Builds the iconic Vietnamese Tết bamboo pole (Cây Nêu Ngày Tết) erected in front of Đình Làng.
 * Includes curved bamboo pole, woven basket ring, clay wind bells, fluttering red votive banners,
 * and leafy bamboo crown. Returns the group + swayer reference for breeze animation.
 */
export function buildCayNeu(mats: TetMaterials): { group: THREE.Group; banner: THREE.Object3D } {
  const g = new THREE.Group();
  g.name = 'cay-neu';

  // Stone collar anchor at base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.22, 8), mats.stonePlinth);
  base.position.y = 0.11;
  g.add(base);

  // Tall graceful arching bamboo pole
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.1, 0),
    new THREE.Vector3(0.04, 2.5, 0.02),
    new THREE.Vector3(0.18, 5.2, 0.08),
    new THREE.Vector3(0.55, 7.6, 0.16),
    new THREE.Vector3(1.15, 8.2, 0.2),
  ]);
  const pole = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.065, 7, false), mats.bamboo);
  pole.castShadow = true;
  g.add(pole);

  // Bamboo crown tuft at the tip
  const tip = curve.getPoint(0.95);
  const leafGeo = new THREE.DodecahedronGeometry(0.36, 0);
  for (let i = 0; i < 4; i++) {
    const tuft = new THREE.Mesh(leafGeo, i % 2 === 0 ? mats.foliageLight : mats.foliageMid);
    tuft.position.set(tip.x + (i - 1.5) * 0.18, tip.y + 0.15 + (i % 2) * 0.18, tip.z);
    tuft.scale.set(1.2, 0.55, 0.85);
    g.add(tuft);
  }

  // Hanging ornate cross-ring, clay wind chimes & crimson votive banner
  const hook = curve.getPoint(0.84);
  const banner = new THREE.Group();
  banner.position.set(hook.x + 0.22, hook.y - 0.15, hook.z);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 4), mats.gold);
  cord.position.y = -0.22;
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.026, 6, 16), mats.bambooDark);
  hoop.rotation.x = Math.PI / 2;
  hoop.position.y = -0.5;
  banner.add(cord, hoop);

  // 4 hanging clay bells (khánh đất nung) & gold tassels around hoop
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), mats.clay);
    bell.position.set(Math.cos(a) * 0.3, -0.66, Math.sin(a) * 0.3);
    banner.add(bell);
  }

  // Long crimson Tết paper banner with gold trim hanging down
  const clothMat = mats.makeScrollMaterial('春', 'TẾT');
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1.85), clothMat);
  cloth.position.y = -1.48;
  banner.add(cloth);

  // Glowing golden silk lantern hung mid-way up the pole for warm evening silhouette
  const neuLantern = createLantern(mats, 'red', 0.82);
  neuLantern.position.set(0.0, -2.55, 0);
  banner.add(neuLantern);

  g.add(banner);
  return { group: g, banner };
}

/**
 * Builds a traditional flooded Northern Vietnamese rice paddy terrace (ruộng nước mạ non)
 * with raised muddy bunds (bờ ruộng), calm water sheet, young green seedlings, and plank bridge.
 */
export function buildRicePaddy(mats: TetMaterials, width = 9.0, depth = 5.6, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(seed * 211 + 31);

  // Shallow reflective paddy water sheet
  const water = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mats.paddyWater);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.03;
  water.receiveShadow = true;
  g.add(water);

  // Muddy raised earthen bunds framing the paddy (bờ ruộng)
  const bundMat = mats.wallEarth;
  const bundH = 0.24;
  const bundT = 0.42;
  [
    { x: 0, z: depth * 0.5, w: width + bundT, d: bundT },
    { x: 0, z: -depth * 0.5, w: width + bundT, d: bundT },
    { x: width * 0.5, z: 0, w: bundT, d: depth },
    { x: -width * 0.5, z: 0, w: bundT, d: depth },
  ].forEach((b) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, bundH, b.d), bundMat);
    m.position.set(b.x, bundH * 0.5 - 0.02, b.z);
    m.receiveShadow = true;
    g.add(m);
  });

  // Instanced young tender rice seedling tufts (mạ non) arranged in neat rural rows
  const cols = Math.floor(width / 0.85);
  const rows = Math.floor(depth / 0.85);
  const count = cols * rows;
  const tuftGeo = new THREE.ConeGeometry(0.11, 0.34, 4);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x5c8c38, roughness: 0.78 });
  const mesh = new THREE.InstancedMesh(tuftGeo, tuftMat, count);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = -width * 0.5 + 0.55 + c * 0.85 + (rand() - 0.5) * 0.14;
      const pz = -depth * 0.5 + 0.55 + r * 0.85 + (rand() - 0.5) * 0.14;
      dummy.position.set(px, 0.14, pz);
      dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI, (rand() - 0.5) * 0.25);
      const sc = 0.78 + rand() * 0.45;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  g.add(mesh);

  return g;
}

/**
 * Builds raised rural vegetable garden beds (luống rau xanh) beside village houses.
 */
export function buildVegetablePatch(mats: TetMaterials, width = 3.2, depth = 2.0): THREE.Group {
  const g = new THREE.Group();
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.96 });
  const bedCount = 2;
  const bedW = (width - 0.4) / bedCount;
  const cabbageGeo = new THREE.DodecahedronGeometry(0.18, 0);

  for (let b = 0; b < bedCount; b++) {
    const bx = -width * 0.5 + bedW * 0.5 + b * (bedW + 0.4);
    const mound = new THREE.Mesh(new THREE.BoxGeometry(bedW, 0.18, depth), soilMat);
    mound.position.set(bx, 0.09, 0);
    g.add(mound);

    const rows = 4;
    for (let r = 0; r < rows; r++) {
      const pz = -depth * 0.36 + (r / (rows - 1)) * depth * 0.72;
      const plant = new THREE.Mesh(cabbageGeo, (r + b) % 2 === 0 ? mats.foliageLight : mats.foliageMid);
      plant.position.set(bx, 0.24, pz);
      plant.scale.set(1.0, 0.72, 1.0);
      g.add(plant);
    }
  }
  return g;
}

/**
 * Builds a small authentic Đường Lâm household laterite courtyard gate arch (cổng ngõ nhà cổ).
 */
export function buildLateriteGateArch(mats: TetMaterials): THREE.Group {
  const g = new THREE.Group();
  [-0.95, 0.95].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.05, 0.46), mats.lateriteWall);
    pier.position.set(px, 1.02, 0);
    pier.castShadow = true;
    g.add(pier);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.38, 0.5), mats.lateriteWall);
  lintel.position.set(0, 2.15, 0);
  const capRoof = new THREE.Mesh(createCurvedRoofGeometry(2.8, 1.25, 0.52, 0.12, 10, 6), mats.tileRoofMoss);
  capRoof.position.set(0, 2.34, 0);
  capRoof.castShadow = true;
  // Slightly ajar double timber garden gate doors
  [-0.5, 0.5].forEach((dx, i) => {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.45, 0.06), mats.woodDark);
    leaf.position.set(dx + (i === 0 ? -0.18 : 0.18), 0.75, i === 0 ? 0.22 : -0.18);
    leaf.rotation.y = i === 0 ? 0.65 : -0.5;
    g.add(leaf);
  });
  const mossTop = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.09, 0.56), mats.mossCap);
  mossTop.position.set(0, 2.36, 0);
  g.add(lintel, capRoof, mossTop);
  return g;
}

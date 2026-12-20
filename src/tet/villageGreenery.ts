import * as THREE from 'three';
import type { TetMaterials } from './materials';

export interface GreeneryOptions {
  placedHouses: Array<{ x: number; z: number }>;
  isNearRoad: (x: number, z: number, pad: number) => boolean;
  heightAt: (x: number, z: number) => number;
  buildArecaPalm: (
    mats: TetMaterials,
    height: number,
    lean: number,
    opts?: { castShadow?: boolean }
  ) => THREE.Group;
  buildBambooGrove: (mats: TetMaterials, seed: number) => THREE.Group;
  buildBlossomTree: (
    mats: TetMaterials,
    kind: 'dao' | 'mai',
    opts: { potted?: boolean; scale?: number; seed?: number; density?: 'compact' | 'rich' }
  ) => THREE.Group;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * Populates the gaps between both near village houses and distant hillside hamlet houses
 * with authentic Northern Vietnamese trees, banana clumps, flowering shrubs, bamboo groves,
 * areca palms, and terracotta water jars—keeping all roads, central market, and house walls clear.
 *
 * Uses InstancedMesh batches for all repeated trunks, canopies, banana stems/fronds, shrubs,
 * blossom dots, and jars so hundreds of village plants cost only ~8 WebGL draw calls total.
 */
export function buildInterHouseGreenery(
  mats: TetMaterials,
  opts: GreeneryOptions
): THREE.Group {
  const { placedHouses, isNearRoad, heightAt, buildArecaPalm, buildBambooGrove, buildBlossomTree } = opts;
  const group = new THREE.Group();
  group.name = 'inter-house-greenery';

  // Deterministic PRNG
  let s = 88442211;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Instance transform & tint queues
  const shadeTrunkInst: Array<{ x: number; y: number; z: number; sc: number; ry: number }> = [];
  const shadeMainInst: Array<{ x: number; y: number; z: number; sc: number; ry: number; color: number }> = [];
  const shadeSubInst: Array<{ x: number; y: number; z: number; sc: number; ry: number; color: number }> = [];
  const bananaStemInst: Array<{ x: number; y: number; z: number; sc: number; ry: number }> = [];
  const bananaFrondInst: Array<{ x: number; y: number; z: number; sc: number; ry: number; color: number }> = [];
  const shrubInst: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; color: number }> = [];
  const dotInst: Array<{ x: number; y: number; z: number; sc: number; color: number }> = [];
  const jarInst: Array<{ x: number; y: number; z: number; ry: number }> = [];

  const canopyPalette = [0x2c4b27, 0x3b5e31, 0x4b6c36];
  const bananaPalette = [0x477b34, 0x52883a, 0x3f6e2d];
  const shrubPalette = [0x30512a, 0x3b5e31, 0x284723];
  const blossomPalette = [0xe66a87, 0xe0483e, 0xf0be4a]; // hoa giấy / dâm bụt / cúc vàng

  const isClearOfStructures = (x: number, z: number, housePad = 3.25): boolean => {
    // Keep central market, Sân Đình, Ao Sen & Giếng Nước clear
    if (Math.hypot(x, z + 0.5) < 11.4) return false;
    if (Math.abs(x) < 6.4 && z < -4.2 && z > -16.8) return false; // Sân Đình & Đình Làng
    if (Math.hypot(x - 11.6, z + 0.4) < 5.1) return false; // Ao Sen pond
    if (Math.hypot(x + 7.5, z + 6.5) < 2.6) return false; // Giếng nước
    if (Math.hypot(x + 10.8, z + 8.8) < 3.6) return false; // Cây Đa
    if (isNearRoad(x, z, 2.35)) return false;
    for (let i = 0; i < placedHouses.length; i++) {
      if (Math.hypot(x - placedHouses[i].x, z - placedHouses[i].z) < housePad) return false;
    }
    return true;
  };

  const queueShadeTree = (x: number, y: number, z: number, scale: number, ry: number, matIdx: number) => {
    const c = Math.cos(ry);
    const sn = Math.sin(ry);
    shadeTrunkInst.push({ x, y: y + 1.05 * scale, z, sc: scale, ry });
    shadeMainInst.push({
      x,
      y: y + 2.45 * scale,
      z,
      sc: scale,
      ry,
      color: canopyPalette[matIdx % canopyPalette.length],
    });
    const o1x = 0.75 * scale;
    const o1z = 0.42 * scale;
    shadeSubInst.push({
      x: x + o1x * c + o1z * sn,
      y: y + 2.15 * scale,
      z: z - o1x * sn + o1z * c,
      sc: scale * 0.92,
      ry: ry + 0.8,
      color: canopyPalette[(matIdx + 1) % canopyPalette.length],
    });
    const o2x = -0.72 * scale;
    const o2z = -0.38 * scale;
    shadeSubInst.push({
      x: x + o2x * c + o2z * sn,
      y: y + 2.28 * scale,
      z: z - o2x * sn + o2z * c,
      sc: scale * 0.88,
      ry: ry + 2.1,
      color: canopyPalette[(matIdx + 2) % canopyPalette.length],
    });
  };

  const queueBananaClump = (x: number, y: number, z: number, scale: number, ry: number) => {
    const c = Math.cos(ry);
    const sn = Math.sin(ry);
    const stems = [
      { ox: 0, oz: 0, h: 1.0 },
      { ox: 0.36, oz: 0.18, h: 0.78 },
      { ox: -0.28, oz: 0.24, h: 0.65 },
    ];
    stems.forEach((st, idx) => {
      const lx = st.ox * scale;
      const lz = st.oz * scale;
      const wx = x + lx * c + lz * sn;
      const wz = z - lx * sn + lz * c;
      const ssc = scale * st.h;
      bananaStemInst.push({ x: wx, y: y + 0.72 * ssc, z: wz, sc: ssc, ry });
      const frondCount = idx === 0 ? 5 : 4;
      for (let f = 0; f < frondCount; f++) {
        bananaFrondInst.push({
          x: wx,
          y: y + 1.38 * ssc,
          z: wz,
          sc: ssc * 0.92,
          ry: ry + (f / frondCount) * Math.PI * 2 + idx * 0.7,
          color: bananaPalette[(idx + f) % bananaPalette.length],
        });
      }
    });
  };

  const queueFloweringShrub = (x: number, y: number, z: number, scale: number, ry: number, colorIdx: number) => {
    const c = Math.cos(ry);
    const sn = Math.sin(ry);
    shrubInst.push({
      x,
      y: y + 0.32 * scale,
      z,
      sx: scale * 1.18,
      sy: scale * 0.78,
      sz: scale * 1.05,
      ry,
      color: shrubPalette[colorIdx % shrubPalette.length],
    });
    const o1x = 0.42 * scale;
    const o1z = 0.2 * scale;
    shrubInst.push({
      x: x + o1x * c + o1z * sn,
      y: y + 0.26 * scale,
      z: z - o1x * sn + o1z * c,
      sx: scale * 0.78,
      sy: scale * 0.64,
      sz: scale * 0.76,
      ry: ry + 1.1,
      color: shrubPalette[(colorIdx + 1) % shrubPalette.length],
    });
    const dotCol = blossomPalette[colorIdx % blossomPalette.length];
    for (let d = 0; d < 5; d++) {
      const ang = (d / 5) * Math.PI * 2 + colorIdx + ry;
      dotInst.push({
        x: x + Math.cos(ang) * 0.42 * scale,
        y: y + (0.42 + (d % 2) * 0.14) * scale,
        z: z + Math.sin(ang) * 0.38 * scale,
        sc: scale * 0.9,
        color: dotCol,
      });
    }
  };

  const placedGreenery: Array<{ x: number; z: number; r: number }> = [];
  const canPlaceProp = (x: number, z: number, minGap: number, housePad = 3.25): boolean => {
    if (!isClearOfStructures(x, z, housePad)) return false;
    for (let i = 0; i < placedGreenery.length; i++) {
      const p = placedGreenery[i];
      if (Math.hypot(x - p.x, z - p.z) < minGap + p.r * 0.5) return false;
    }
    return true;
  };

  // 1. Hand-picked lush fills right in the gaps between our 22 near village houses!
  const nearGapTrees: Array<{ x: number; z: number; kind: 'shade' | 'banana' | 'shrub' | 'palm' | 'bamboo' | 'jar'; sc: number }> = [
    // West near neighborhood gaps
    { x: -16.8, z: -8.6, kind: 'shade', sc: 1.05 },
    { x: -23.8, z: 3.4, kind: 'banana', sc: 0.98 },
    { x: -23.4, z: 9.2, kind: 'shade', sc: 1.12 },
    { x: -15.4, z: 14.2, kind: 'shrub', sc: 1.05 },
    { x: -19.2, z: 11.4, kind: 'banana', sc: 0.92 },
    { x: -23.8, z: -3.2, kind: 'palm', sc: 5.8 },
    { x: -29.8, z: -1.8, kind: 'banana', sc: 1.02 },
    { x: -30.5, z: 4.8, kind: 'shrub', sc: 1.12 },
    { x: -18.2, z: 3.0, kind: 'shrub', sc: 0.88 },
    { x: -19.6, z: -9.8, kind: 'jar', sc: 1.0 },
    // East near neighborhood gaps
    { x: 16.8, z: -8.8, kind: 'shade', sc: 1.05 },
    { x: 24.4, z: 3.2, kind: 'banana', sc: 0.96 },
    { x: 24.0, z: 9.4, kind: 'shade', sc: 1.08 },
    { x: 15.6, z: 14.0, kind: 'shrub', sc: 1.06 },
    { x: 19.6, z: 11.6, kind: 'banana', sc: 0.9 },
    { x: 24.2, z: -3.6, kind: 'palm', sc: 5.9 },
    { x: 30.2, z: -1.8, kind: 'banana', sc: 1.0 },
    { x: 30.8, z: 4.6, kind: 'shrub', sc: 1.1 },
    { x: 18.6, z: 3.0, kind: 'shrub', sc: 0.9 },
    { x: 19.8, z: -9.6, kind: 'jar', sc: 1.0 },
    // South cottage neighborhood gaps
    { x: -7.2, z: 22.8, kind: 'shrub', sc: 1.0 },
    { x: 7.4, z: 22.8, kind: 'shrub', sc: 1.0 },
    { x: -15.4, z: 24.4, kind: 'shade', sc: 1.1 },
    { x: 15.4, z: 24.4, kind: 'shade', sc: 1.08 },
    { x: -23.4, z: 24.6, kind: 'banana', sc: 0.95 },
    { x: 23.4, z: 24.6, kind: 'banana', sc: 0.95 },
    { x: -6.4, z: 41.2, kind: 'palm', sc: 5.4 },
    { x: 6.4, z: 41.2, kind: 'palm', sc: 5.6 },
    { x: -16.2, z: 43.4, kind: 'shade', sc: 1.12 },
    { x: 16.4, z: 43.4, kind: 'shade', sc: 1.12 },
    { x: -19.8, z: 42.6, kind: 'banana', sc: 0.94 },
    { x: 20.0, z: 42.6, kind: 'banana', sc: 0.94 },
    // Far West & East house gaps
    { x: -42.4, z: 7.2, kind: 'shade', sc: 1.14 },
    { x: 42.4, z: 7.4, kind: 'shade', sc: 1.14 },
    { x: -45.6, z: 7.4, kind: 'banana', sc: 1.02 },
    { x: 45.6, z: 7.4, kind: 'banana', sc: 1.02 },
    { x: -40.2, z: 16.0, kind: 'shrub', sc: 1.08 },
    { x: 40.2, z: 16.0, kind: 'shrub', sc: 1.08 },
  ];

  nearGapTrees.forEach((item, idx) => {
    const pad = item.kind === 'jar' ? 2.5 : item.kind === 'shrub' ? 2.6 : 3.05;
    if (!canPlaceProp(item.x, item.z, item.kind === 'jar' ? 0.9 : 1.4, pad)) return;
    const y = heightAt(item.x, item.z);
    const ry = rand() * Math.PI * 2;
    if (item.kind === 'shade') {
      queueShadeTree(item.x, y, item.z, item.sc, ry, idx);
    } else if (item.kind === 'banana') {
      queueBananaClump(item.x, y, item.z, item.sc, ry);
    } else if (item.kind === 'shrub') {
      queueFloweringShrub(item.x, y, item.z, item.sc, ry, idx);
    } else if (item.kind === 'jar') {
      jarInst.push({ x: item.x, y, z: item.z, ry });
    } else if (item.kind === 'palm') {
      const obj = buildArecaPalm(mats, item.sc, (idx % 2 === 0 ? 1 : -1) * 0.28, { castShadow: false });
      obj.position.set(item.x, y, item.z);
      obj.rotation.y = ry;
      group.add(obj);
    } else {
      const obj = buildBambooGrove(mats, idx + 40);
      obj.position.set(item.x, y, item.z);
      obj.rotation.y = ry;
      group.add(obj);
    }
    placedGreenery.push({ x: item.x, z: item.z, r: item.kind === 'shade' ? 1.8 : 1.0 });
  });

  // 2. Automatic lush orchard, bamboo, banana & shrub framing around EVERY placed house (both near & far hamlets!)
  for (let hIdx = 0; hIdx < placedHouses.length; hIdx++) {
    const h = placedHouses[hIdx];
    const isFar = Math.hypot(h.x, h.z) > 26;
    const targetProps = isFar ? 3 : 2;
    for (let k = 0; k < targetProps; k++) {
      let placed = false;
      for (let attempt = 0; attempt < 8 && !placed; attempt++) {
        const ang = rand() * Math.PI * 2;
        const rad = 3.55 + rand() * 3.1;
        const px = h.x + Math.cos(ang) * rad;
        const pz = h.z + Math.sin(ang) * rad;
        if (!canPlaceProp(px, pz, 1.85, 3.2)) continue;
        const py = heightAt(px, pz);
        const ry = rand() * Math.PI * 2;
        const roll = rand();
        let radius = 1.4;
        if (roll < 0.34) {
          queueShadeTree(px, py, pz, 0.88 + rand() * 0.42, ry, hIdx + k);
          radius = 1.9;
        } else if (roll < 0.56) {
          queueBananaClump(px, py, pz, 0.82 + rand() * 0.34, ry);
          radius = 1.1;
        } else if (roll < 0.72) {
          queueFloweringShrub(px, py, pz, 0.85 + rand() * 0.45, ry, hIdx * 3 + k);
          radius = 0.9;
        } else if (roll < 0.84) {
          const obj = buildArecaPalm(mats, 5.2 + rand() * 1.4, (rand() - 0.5) * 0.55, { castShadow: false });
          obj.position.set(px, py, pz);
          obj.rotation.y = ry;
          group.add(obj);
          radius = 0.8;
        } else if (roll < 0.92) {
          const obj = buildBambooGrove(mats, hIdx * 7 + k + 100);
          obj.position.set(px, py, pz);
          obj.rotation.y = ry;
          group.add(obj);
          radius = 1.4;
        } else {
          const obj = buildBlossomTree(mats, rand() < 0.5 ? 'dao' : 'mai', {
            potted: false,
            scale: 0.92 + rand() * 0.34,
            seed: hIdx * 11 + k,
            density: 'compact',
          });
          obj.position.set(px, py, pz);
          obj.rotation.y = ry;
          group.add(obj);
          radius = 1.3;
        }
        placedGreenery.push({ x: px, z: pz, r: radius });
        placed = true;
      }
    }
  }

  // 3. Emit shared InstancedMesh batches (only 8 draw calls for ALL shade trees, bananas, shrubs & jars!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x564130, roughness: 0.94 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.89 });
  const bananaLeafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.91 });
  const blossomDotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const jarMat = new THREE.MeshStandardMaterial({ color: 0x6f432b, roughness: 0.72 });

  if (shadeTrunkInst.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.22, 2.2, 6);
    const mesh = new THREE.InstancedMesh(trunkGeo, trunkMat, shadeTrunkInst.length);
    for (let i = 0; i < shadeTrunkInst.length; i++) {
      const it = shadeTrunkInst[i];
      _dummy.position.set(it.x, it.y, it.z);
      _dummy.rotation.set(0, it.ry, 0);
      _dummy.scale.setScalar(it.sc);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  if (shadeMainInst.length > 0) {
    const canopyMainGeo = new THREE.DodecahedronGeometry(1.18, 1);
    const mesh = new THREE.InstancedMesh(canopyMainGeo, canopyMat, shadeMainInst.length);
    for (let i = 0; i < shadeMainInst.length; i++) {
      const it = shadeMainInst[i];
      _dummy.position.set(it.x, it.y, it.z);
      _dummy.rotation.set(0, it.ry, 0);
      _dummy.scale.set(it.sc * 1.15, it.sc * 0.82, it.sc * 1.05);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(it.color);
      mesh.setColorAt(i, _color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  if (shadeSubInst.length > 0) {
    const canopySubGeo = new THREE.DodecahedronGeometry(0.82, 0);
    const mesh = new THREE.InstancedMesh(canopySubGeo, canopyMat, shadeSubInst.length);
    for (let i = 0; i < shadeSubInst.length; i++) {
      const it = shadeSubInst[i];
      _dummy.position.set(it.x, it.y, it.z);
      _dummy.rotation.set(0, it.ry, 0);
      _dummy.scale.setScalar(it.sc);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(it.color);
      mesh.setColorAt(i, _color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  if (bananaStemInst.length > 0) {
    const bananaStemGeo = new THREE.CylinderGeometry(0.08, 0.13, 1.45, 6);
    const mesh = new THREE.InstancedMesh(bananaStemGeo, bananaLeafMat, bananaStemInst.length);
    for (let i = 0; i < bananaStemInst.length; i++) {
      const it = bananaStemInst[i];
      _dummy.position.set(it.x, it.y, it.z);
      _dummy.rotation.set(0, it.ry, 0);
      _dummy.scale.setScalar(it.sc);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(0x477b34);
      mesh.setColorAt(i, _color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  if (bananaFrondInst.length > 0) {
    const bananaFrondGeo = new THREE.PlaneGeometry(0.36, 1.45, 1, 3);
    const bPos = bananaFrondGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < bPos.count; i++) {
      const py = bPos.getY(i) + 0.725;
      const t = py / 1.45;
      bPos.setY(i, py * 0.55 - t * t * 0.32);
      bPos.setZ(i, t * 1.12);
      bPos.setX(i, bPos.getX(i) * (1 - t * 0.45));
    }
    bananaFrondGeo.computeVertexNormals();
    const mesh = new THREE.InstancedMesh(bananaFrondGeo, bananaLeafMat, bananaFrondInst.length);
    for (let i = 0; i < bananaFrondInst.length; i++) {
      const it = bananaFrondInst[i];
      _dummy.position.set(it.x, it.y, it.z);
      _dummy.rotation.set(0, it.ry, 0);
      _dummy.scale.setScalar(it.sc);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(it.color);
      mesh.setColorAt(i, _color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  if (shrubInst.length > 0) {
    const shrubGeo = new THREE.DodecahedronGeometry(0.58, 0);
    const mesh = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubInst.length);
    for (let i = 0; i < shrubInst.length; i++) {
      const it = shrubInst[i];
      _dummy.position.set(it.x, it.y, it.z);
      _dummy.rotation.set(0, it.ry, 0);
      _dummy.scale.set(it.sx, it.sy, it.sz);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(it.color);
      mesh.setColorAt(i, _color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  if (dotInst.length > 0) {
    const dotGeo = new THREE.SphereGeometry(0.1, 5, 4);
    const mesh = new THREE.InstancedMesh(dotGeo, blossomDotMat, dotInst.length);
    for (let i = 0; i < dotInst.length; i++) {
      const it = dotInst[i];
      _dummy.position.set(it.x, it.y, it.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(it.sc);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(it.color);
      mesh.setColorAt(i, _color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  if (jarInst.length > 0) {
    const jarGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0),
        new THREE.Vector2(0.19, 0.02),
        new THREE.Vector2(0.28, 0.24),
        new THREE.Vector2(0.26, 0.44),
        new THREE.Vector2(0.17, 0.56),
        new THREE.Vector2(0.21, 0.62),
      ],
      9
    );
    const mesh = new THREE.InstancedMesh(jarGeo, jarMat, jarInst.length);
    for (let i = 0; i < jarInst.length; i++) {
      const it = jarInst[i];
      _dummy.position.set(it.x, it.y, it.z);
      _dummy.rotation.set(0, it.ry, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  return group;
}

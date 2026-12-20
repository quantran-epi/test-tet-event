import * as THREE from 'three';
import type { TetMaterials } from './materials';

export interface GreeneryOptions {
  placedHouses: Array<{ x: number; z: number }>;
  isNearRoad: (x: number, z: number, pad: number) => boolean;
  heightAt: (x: number, z: number) => number;
  buildArecaPalm: (mats: TetMaterials, height: number, lean: number) => THREE.Group;
  buildBambooGrove: (mats: TetMaterials, seed: number) => THREE.Group;
  buildBlossomTree: (
    mats: TetMaterials,
    kind: 'dao' | 'mai',
    opts: { potted?: boolean; scale?: number; seed?: number; density?: 'compact' | 'rich' }
  ) => THREE.Group;
}

/**
 * Populates the gaps between both near village houses and distant hillside hamlet houses
 * with authentic Northern Vietnamese trees, banana clumps, flowering shrubs, bamboo groves,
 * areca palms, and terracotta water jars—keeping all roads, central market, and house walls clear.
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

  // Shared lightweight materials & geometries (zero shadow casting to keep FPS silky!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x564130, roughness: 0.94 });
  const canopyMats = [
    new THREE.MeshStandardMaterial({ color: 0x2c4b27, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x3b5e31, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x4b6c36, roughness: 0.88 }),
  ];
  const bananaLeafMat = new THREE.MeshStandardMaterial({
    color: 0x477b34,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x30512a, roughness: 0.92 });
  const blossomDots = [
    new THREE.MeshStandardMaterial({ color: 0xe66a87, roughness: 0.65 }), // hoa giấy / đào nhạt
    new THREE.MeshStandardMaterial({ color: 0xe0483e, roughness: 0.65 }), // dâm bụt đỏ
    new THREE.MeshStandardMaterial({ color: 0xf0be4a, roughness: 0.65 }), // cúc / mai vàng
  ];
  const jarMat = new THREE.MeshStandardMaterial({ color: 0x6f432b, roughness: 0.72 });

  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.22, 2.2, 6);
  const canopyMainGeo = new THREE.DodecahedronGeometry(1.18, 1);
  const canopySubGeo = new THREE.DodecahedronGeometry(0.82, 0);
  const bananaStemGeo = new THREE.CylinderGeometry(0.08, 0.13, 1.45, 6);
  const bananaFrondGeo = new THREE.PlaneGeometry(0.36, 1.45, 1, 3);
  // Gently droop frond tip along local Y
  const bPos = bananaFrondGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    const py = bPos.getY(i) + 0.725; // 0..1.45
    const t = py / 1.45;
    bPos.setY(i, py * 0.55 - t * t * 0.32);
    bPos.setZ(i, t * 1.12);
    // Taper tip slightly
    bPos.setX(i, bPos.getX(i) * (1 - t * 0.45));
  }
  bananaFrondGeo.computeVertexNormals();

  const shrubGeo = new THREE.DodecahedronGeometry(0.58, 0);
  const dotGeo = new THREE.SphereGeometry(0.1, 5, 4);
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

  const makeShadeTree = (scale: number, matIdx: number): THREE.Group => {
    const g = new THREE.Group();
    const tr = new THREE.Mesh(trunkGeo, trunkMat);
    tr.position.y = 1.05 * scale;
    tr.scale.set(scale, scale, scale);
    const main = new THREE.Mesh(canopyMainGeo, canopyMats[matIdx % canopyMats.length]);
    main.position.y = 2.45 * scale;
    main.scale.set(scale * 1.15, scale * 0.82, scale * 1.05);
    const sub1 = new THREE.Mesh(canopySubGeo, canopyMats[(matIdx + 1) % canopyMats.length]);
    sub1.position.set(0.75 * scale, 2.15 * scale, 0.42 * scale);
    sub1.scale.setScalar(scale * 0.92);
    const sub2 = new THREE.Mesh(canopySubGeo, canopyMats[(matIdx + 2) % canopyMats.length]);
    sub2.position.set(-0.72 * scale, 2.28 * scale, -0.38 * scale);
    sub2.scale.setScalar(scale * 0.88);
    g.add(tr, main, sub1, sub2);
    return g;
  };

  const makeBananaClump = (scale: number): THREE.Group => {
    const g = new THREE.Group();
    const stems = [
      { ox: 0, oz: 0, h: 1.0 },
      { ox: 0.36, oz: 0.18, h: 0.78 },
      { ox: -0.28, oz: 0.24, h: 0.65 },
    ];
    stems.forEach((st, idx) => {
      const stem = new THREE.Mesh(bananaStemGeo, bananaLeafMat);
      stem.position.set(st.ox * scale, 0.72 * st.h * scale, st.oz * scale);
      stem.scale.set(scale * st.h, scale * st.h, scale * st.h);
      g.add(stem);
      const frondCount = idx === 0 ? 5 : 4;
      for (let f = 0; f < frondCount; f++) {
        const frond = new THREE.Mesh(bananaFrondGeo, bananaLeafMat);
        frond.position.set(st.ox * scale, 1.38 * st.h * scale, st.oz * scale);
        frond.rotation.y = (f / frondCount) * Math.PI * 2 + idx * 0.7;
        frond.scale.setScalar(scale * st.h * 0.92);
        g.add(frond);
      }
    });
    return g;
  };

  const makeFloweringShrub = (scale: number, colorIdx: number): THREE.Group => {
    const g = new THREE.Group();
    const m1 = new THREE.Mesh(shrubGeo, shrubMat);
    m1.scale.set(scale * 1.18, scale * 0.78, scale * 1.05);
    m1.position.y = 0.32 * scale;
    const m2 = new THREE.Mesh(shrubGeo, canopyMats[1]);
    m2.scale.set(scale * 0.78, scale * 0.64, scale * 0.76);
    m2.position.set(0.42 * scale, 0.26 * scale, 0.2 * scale);
    g.add(m1, m2);
    const dotMat = blossomDots[colorIdx % blossomDots.length];
    for (let d = 0; d < 5; d++) {
      const ang = (d / 5) * Math.PI * 2 + colorIdx;
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(Math.cos(ang) * 0.42 * scale, (0.42 + (d % 2) * 0.14) * scale, Math.sin(ang) * 0.38 * scale);
      dot.scale.setScalar(scale * 0.9);
      g.add(dot);
    }
    return g;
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
    let obj: THREE.Object3D;
    if (item.kind === 'shade') {
      obj = makeShadeTree(item.sc, idx);
    } else if (item.kind === 'banana') {
      obj = makeBananaClump(item.sc);
    } else if (item.kind === 'shrub') {
      obj = makeFloweringShrub(item.sc, idx);
    } else if (item.kind === 'palm') {
      obj = buildArecaPalm(mats, item.sc, (idx % 2 === 0 ? 1 : -1) * 0.28);
    } else if (item.kind === 'bamboo') {
      obj = buildBambooGrove(mats, idx + 40);
    } else {
      obj = new THREE.Mesh(jarGeo, jarMat);
    }
    obj.position.set(item.x, y, item.z);
    obj.rotation.y = rand() * Math.PI * 2;
    group.add(obj);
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
        const roll = rand();
        let obj: THREE.Object3D;
        let radius = 1.4;
        if (roll < 0.34) {
          obj = makeShadeTree(0.88 + rand() * 0.42, hIdx + k);
          radius = 1.9;
        } else if (roll < 0.56) {
          obj = makeBananaClump(0.82 + rand() * 0.34);
          radius = 1.1;
        } else if (roll < 0.72) {
          obj = makeFloweringShrub(0.85 + rand() * 0.45, hIdx * 3 + k);
          radius = 0.9;
        } else if (roll < 0.84) {
          obj = buildArecaPalm(mats, 5.2 + rand() * 1.4, (rand() - 0.5) * 0.55);
          radius = 0.8;
        } else if (roll < 0.92) {
          obj = buildBambooGrove(mats, hIdx * 7 + k + 100);
          radius = 1.4;
        } else {
          obj = buildBlossomTree(mats, rand() < 0.5 ? 'dao' : 'mai', {
            potted: false,
            scale: 0.92 + rand() * 0.34,
            seed: hIdx * 11 + k,
            density: 'compact',
          });
          radius = 1.3;
        }
        obj.position.set(px, py, pz);
        obj.rotation.y = rand() * Math.PI * 2;
        group.add(obj);
        placedGreenery.push({ x: px, z: pz, r: radius });
        placed = true;
      }
    }
  }

  return group;
}

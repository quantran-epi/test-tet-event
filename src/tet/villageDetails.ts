import * as THREE from 'three';
import type { TetMaterials } from './materials';
import { createBareBulb } from './architecture';

export interface VillageDetailsHandle {
  group: THREE.Group;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

interface DuckAnim {
  group: THREE.Group;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
  baseY: number;
}

interface DogAnim {
  tailPivot: THREE.Group;
  headPivot: THREE.Group;
  phase: number;
}

interface BuffaloAnim {
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  phase: number;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Populates the village with rich authentic Northern Vietnamese micro-details using
 * strictly SHARED geometries and materials so performance stays silky-smooth even on laptops:
 * banana groves with red hoa chuối, pomelo trees, drying trays of corn/chili/paddy,
 * gourd trellises, stone mortars, pickle jars & firewood, chrysanthemum pots, wooden lane signpost,
 * warm rural lamp poles, festival bunting, wagging yellow dogs, grazing water buffaloes,
 * swimming ducks on Ao Sen, plank footbridges, and drifting golden fireflies!
 */
export function buildVillageDetails(
  mats: TetMaterials,
  heightAt: (x: number, z: number) => number
): VillageDetailsHandle {
  const group = new THREE.Group();
  group.name = 'village-micro-details';

  const ducks: DuckAnim[] = [];
  const dogs: DogAnim[] = [];
  const buffaloes: BuffaloAnim[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  /* ---------- Shared Material Palette (Zero per-prop shader bloat!) ---------- */
  const bananaStemMat = track(new THREE.MeshStandardMaterial({ color: 0x4b7438, roughness: 0.72 }));
  const bananaLeafMat = track(new THREE.MeshStandardMaterial({ color: 0x3b722b, roughness: 0.62, side: THREE.DoubleSide }));
  const bananaBudMat = track(new THREE.MeshStandardMaterial({ color: 0x8f2438, roughness: 0.56 }));
  const bananaFruitMat = track(new THREE.MeshStandardMaterial({ color: 0x769f34, roughness: 0.5 }));
  const pomeloMat = track(new THREE.MeshStandardMaterial({ color: 0xe6bf38, roughness: 0.48 }));
  const cornMat = track(new THREE.MeshStandardMaterial({ color: 0xe6ad24, roughness: 0.64 }));
  const chiliMat = track(new THREE.MeshStandardMaterial({ color: 0xc92c24, roughness: 0.42 }));
  const vineMat = track(new THREE.MeshStandardMaterial({ color: 0x3b6c2c, roughness: 0.78 }));
  const gourdMat = track(new THREE.MeshStandardMaterial({ color: 0x8db85a, roughness: 0.48 }));
  const riceBowlMat = track(new THREE.MeshStandardMaterial({ color: 0xe6dac2, roughness: 0.85 }));
  const jarLidMat = track(new THREE.MeshStandardMaterial({ color: 0x6b3a28, roughness: 0.46 }));
  const marigoldMat = track(new THREE.MeshStandardMaterial({ color: 0xf4b824, roughness: 0.56 }));
  const dogFurMat = track(new THREE.MeshStandardMaterial({ color: 0xc98b44, roughness: 0.8 }));
  const dogCreamMat = track(new THREE.MeshStandardMaterial({ color: 0xf2dfc0, roughness: 0.82 }));
  const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x221a18, roughness: 0.3 }));
  const whiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.75 }));
  const beakMat = track(new THREE.MeshStandardMaterial({ color: 0xe69422, roughness: 0.48 }));
  const hideMat = track(new THREE.MeshStandardMaterial({ color: 0x3b383d, roughness: 0.78 }));
  const hornMat = track(new THREE.MeshStandardMaterial({ color: 0x222024, roughness: 0.42 }));
  const ropeMat = track(new THREE.LineBasicMaterial({ color: 0x3b2c20 }));
  const glowPoolMat = track(
    new THREE.MeshBasicMaterial({
      map: mats.glowDiscTex,
      color: 0xffd07a,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const flagMats = [0xc92c24, 0xe8a828, 0x2f7d46, 0xd8557a, 0x2e6e9e].map((hex) =>
    track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72, side: THREE.DoubleSide }))
  );

  /* ---------- Shared Geometries ---------- */
  const bananaLeafGeo = track(new THREE.PlaneGeometry(0.46, 1.82, 2, 5));
  bananaLeafGeo.rotateX(-Math.PI / 2);
  bananaLeafGeo.translate(0, 0, 0.91);
  {
    const pos = bananaLeafGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const t = Math.min(1, Math.max(0, z / 1.82));
      const taper = Math.sin(t * Math.PI) * 0.95 + 0.14 * (1 - t);
      const arch = Math.sin(t * Math.PI * 0.8) * 0.34 - t * t * 0.68;
      pos.setX(i, x * taper);
      pos.setY(i, arch + Math.abs(x) * 0.14);
    }
    bananaLeafGeo.computeVertexNormals();
  }
  const stemGeo = track(new THREE.CylinderGeometry(0.088, 0.11, 2.2, 6));
  const handGeo = track(new THREE.TorusGeometry(0.09, 0.032, 4, 8, Math.PI * 1.1));
  const budGeo = track(new THREE.ConeGeometry(0.068, 0.22, 6));
  const pomeloTrunkGeo = track(new THREE.CylinderGeometry(0.075, 0.12, 1.45, 6));
  const puffGeo = track(new THREE.DodecahedronGeometry(0.55, 0));
  const pomeloFruitGeo = track(new THREE.SphereGeometry(0.088, 6, 5));
  const rackLegGeo = track(new THREE.CylinderGeometry(0.022, 0.024, 0.56, 4));
  const trayDiscGeo = track(new THREE.CylinderGeometry(0.58, 0.54, 0.04, 12));
  const trayRimGeo = track(new THREE.TorusGeometry(0.58, 0.02, 5, 14));
  const cornGeo = track(new THREE.CapsuleGeometry(0.04, 0.18, 4, 5));
  const chiliGeo = track(new THREE.CapsuleGeometry(0.022, 0.08, 3, 5));
  const paddyPileGeo = track(new THREE.CylinderGeometry(0.46, 0.5, 0.055, 10));
  const jarGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.14, 0),
        new THREE.Vector2(0.22, 0.18),
        new THREE.Vector2(0.21, 0.36),
        new THREE.Vector2(0.15, 0.44),
        new THREE.Vector2(0.18, 0.48),
      ],
      8
    )
  );
  const logGeo = track(new THREE.CylinderGeometry(0.045, 0.048, 0.58, 5));
  const potGeo = track(new THREE.CylinderGeometry(0.19, 0.13, 0.24, 8));
  const bloomGeo = track(new THREE.SphereGeometry(0.068, 5, 5));
  const gourdGeo = track(new THREE.CapsuleGeometry(0.068, 0.26, 4, 6));
  const poleGeo = track(new THREE.CylinderGeometry(0.055, 0.082, 4.15, 6));
  const armGeo = track(new THREE.CylinderGeometry(0.024, 0.028, 0.86, 5));
  const shadeGeo = track(new THREE.ConeGeometry(0.2, 0.12, 8, 1, true));
  const poolGeo = track(new THREE.PlaneGeometry(3.8, 3.8));
  const triFlagGeo = track(new THREE.ConeGeometry(0.11, 0.26, 3));
  triFlagGeo.rotateX(Math.PI);

  /* ---------- 1. Banana Tree Groves (Bụi chuối sau nhà & ven ao) ---------- */
  const bananaSpots: Array<[number, number, number]> = [
    [-19.2, 10.6, 1],
    [15.4, 3.4, 2],
    [15.8, -3.6, 3],
    [23.2, 1.4, 4],
    [-14.2, -16.8, 5],
    [14.6, -16.5, 6],
    [-39.0, 14.5, 7],
    [39.0, 14.5, 8],
    [-11.8, 44.5, 9],
    [12.2, 44.5, 10],
  ];
  bananaSpots.forEach(([x, z, seed]) => {
    const rand = seededRand(seed * 97 + 19);
    const g = new THREE.Group();
    for (let s = 0; s < 2; s++) {
      const h = 1.9 + s * 0.45;
      const ox = (s - 0.5) * 0.42;
      const oz = s === 0 ? 0.16 : -0.16;
      const st = new THREE.Mesh(stemGeo, bananaStemMat);
      st.scale.y = h / 2.2;
      st.position.set(ox, h * 0.5, oz);
      st.rotation.z = (s - 0.5) * 0.12;
      g.add(st);
      for (let l = 0; l < 5; l++) {
        const lf = new THREE.Mesh(bananaLeafGeo, bananaLeafMat);
        lf.position.set(ox, h, oz);
        lf.rotation.y = (l / 5) * Math.PI * 2 + rand() * 0.3;
        lf.rotation.x = -0.18 + rand() * 0.3;
        g.add(lf);
      }
      if (s === 1) {
        const hand = new THREE.Mesh(handGeo, bananaFruitMat);
        hand.position.set(ox + 0.24, h - 0.32, oz + 0.16);
        hand.rotation.x = Math.PI / 2 - 0.2;
        const bud = new THREE.Mesh(budGeo, bananaBudMat);
        bud.rotation.x = Math.PI;
        bud.position.set(ox + 0.24, h - 0.58, oz + 0.16);
        g.add(hand, bud);
      }
    }
    g.position.set(x, heightAt(x, z), z);
    g.rotation.y = seed * 1.15;
    group.add(g);
  });

  /* ---------- 2. Golden Pomelo Trees (Cây bưởi Tết) ---------- */
  [
    [-15.8, 0.2, 0.95, 1],
    [18.8, 10.4, 1.0, 2],
    [-12.2, 21.8, 0.9, 3],
    [12.8, 21.6, 0.92, 4],
    [-36.5, -10.5, 1.05, 5],
    [36.5, -10.5, 1.05, 6],
  ].forEach(([x, z, sc, seed]) => {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(pomeloTrunkGeo, mats.peachBark);
    trunk.position.y = 0.72;
    g.add(trunk);
    [
      [0, 1.95, 0, 1.05],
      [0.48, 1.65, 0.24, 0.8],
      [-0.46, 1.68, 0.22, 0.8],
      [0.12, 1.72, -0.46, 0.78],
    ].forEach(([cx, cy, cz, s], idx) => {
      const puff = new THREE.Mesh(puffGeo, idx % 2 === 0 ? mats.foliageMid : mats.foliageDark);
      puff.position.set(cx, cy, cz);
      puff.scale.set(s * 1.15, s * 0.82, s * 1.05);
      const fr = new THREE.Mesh(pomeloFruitGeo, pomeloMat);
      fr.position.set(cx + (idx % 2 === 0 ? 0.3 : -0.3), cy - 0.1, cz + 0.22);
      g.add(puff, fr);
    });
    g.scale.setScalar(sc);
    g.position.set(x, heightAt(x, z), z);
    g.rotation.y = seed * 0.9;
    group.add(g);
  });

  /* ---------- 3. Drying Racks (Nong/mẹt phơi ngô, ớt đỏ, thóc vàng) ---------- */
  const dryingSpots: Array<[number, number, number, 'corn' | 'chili' | 'paddy']> = [
    [-17.8, 8.2, 0.4, 'corn'],
    [18.2, 4.2, -0.35, 'chili'],
    [-11.8, 14.0, 0.85, 'paddy'],
    [12.0, 14.2, -0.75, 'corn'],
    [-8.6, 22.8, 0.2, 'chili'],
    [8.6, 22.8, -0.25, 'paddy'],
  ];
  dryingSpots.forEach(([x, z, ry, goods]) => {
    const g = new THREE.Group();
    [-0.42, 0.42].forEach((lx) => {
      [-0.26, 0.26].forEach((lz) => {
        const leg = new THREE.Mesh(rackLegGeo, mats.bambooDark);
        leg.position.set(lx, 0.28, lz);
        g.add(leg);
      });
    });
    const tray = new THREE.Mesh(trayDiscGeo, mats.metTre);
    tray.position.y = 0.58;
    const rim = new THREE.Mesh(trayRimGeo, mats.bambooDark);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.6;
    g.add(tray, rim);
    if (goods === 'corn') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const cob = new THREE.Mesh(cornGeo, cornMat);
        cob.rotation.set(0, a * 0.7, Math.PI / 2);
        cob.position.set(Math.cos(a) * 0.22, 0.635, Math.sin(a) * 0.2);
        g.add(cob);
      }
    } else if (goods === 'chili') {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = 0.14 + (i % 2) * 0.14;
        const p = new THREE.Mesh(chiliGeo, chiliMat);
        p.rotation.set(0, i * 0.9, Math.PI / 2);
        p.position.set(Math.cos(a) * r, 0.625, Math.sin(a) * r);
        g.add(p);
      }
    } else {
      const pile = new THREE.Mesh(paddyPileGeo, mats.hay);
      pile.position.y = 0.625;
      g.add(pile);
    }
    g.position.set(x, heightAt(x, z), z);
    g.rotation.y = ry;
    group.add(g);
  });

  /* ---------- 4. Bamboo Gourd Trellises (Giàn bầu / giàn mướp quê) ---------- */
  const trPostGeo = track(new THREE.CylinderGeometry(0.042, 0.052, 2.15, 5));
  const trBeamGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 3.0, 4));
  [
    [-23.8, 4.5, 1.48],
    [23.8, 4.2, -1.48],
    [-14.8, 25.0, 0.1],
    [14.8, 25.0, -0.1],
  ].forEach(([x, z, ry]) => {
    const g = new THREE.Group();
    [-1.35, 1.35].forEach((px) => {
      [-0.85, 0.85].forEach((pz) => {
        const post = new THREE.Mesh(trPostGeo, mats.bambooDark);
        post.position.set(px, 1.075, pz);
        g.add(post);
      });
    });
    [-0.65, 0, 0.65].forEach((pz) => {
      const b = new THREE.Mesh(trBeamGeo, mats.bamboo);
      b.rotation.z = Math.PI / 2;
      b.position.set(0, 2.15, pz);
      g.add(b);
    });
    [-0.75, 0, 0.75].forEach((cx, i) => {
      const p = new THREE.Mesh(puffGeo, i % 2 === 0 ? vineMat : mats.foliageMid);
      p.position.set(cx, 2.24, 0);
      p.scale.set(1.3, 0.3, 1.65);
      const gd = new THREE.Mesh(gourdGeo, gourdMat);
      gd.position.set(cx + 0.15, 1.88, (i - 1) * 0.32);
      g.add(p, gd);
    });
    g.position.set(x, heightAt(x, z), z);
    g.rotation.y = ry;
    group.add(g);
  });

  /* ---------- 5. Stone Rice Mortars, Pickle Jars & Firewood Piles ---------- */
  const mortarBaseGeo = track(new THREE.CylinderGeometry(0.28, 0.22, 0.46, 8));
  const mortarBowlGeo = track(new THREE.CylinderGeometry(0.22, 0.16, 0.08, 8));
  const pestleGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.85, 5));
  [
    [-18.6, 4.8, 0.8],
    [18.6, -4.5, -0.6],
    [-11.6, 24.4, 2.4],
  ].forEach(([x, z, ry]) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(mortarBaseGeo, mats.stonePlinth);
    base.position.y = 0.23;
    const bowl = new THREE.Mesh(mortarBowlGeo, riceBowlMat);
    bowl.position.y = 0.45;
    const pestle = new THREE.Mesh(pestleGeo, mats.woodWarm);
    pestle.position.set(0.18, 0.52, 0);
    pestle.rotation.z = -0.62;
    g.add(base, bowl, pestle);
    g.position.set(x, heightAt(x, z), z);
    g.rotation.y = ry;
    group.add(g);
  });
  const lidGeo = track(new THREE.CylinderGeometry(0.16, 0.17, 0.04, 8));
  [
    [-18.2, 6.8, 1.5],
    [18.4, 7.6, -1.5],
    [-15.2, -12.2, 0.55],
    [15.4, -12.0, -0.58],
    [-8.4, 16.0, 0.0],
    [8.4, 16.0, 0.0],
  ].forEach(([x, z, ry]) => {
    const g = new THREE.Group();
    [0, 0.48].forEach((ox, i) => {
      const jar = new THREE.Mesh(jarGeo, mats.clay);
      jar.position.set(ox, 0, i * 0.12);
      jar.scale.setScalar(i === 0 ? 1.0 : 0.78);
      const lid = new THREE.Mesh(lidGeo, jarLidMat);
      lid.position.set(ox, i === 0 ? 0.5 : 0.39, i * 0.12);
      g.add(jar, lid);
    });
    for (let k = 0; k < 4; k++) {
      const log = new THREE.Mesh(logGeo, mats.peachBark);
      log.rotation.z = Math.PI / 2;
      log.position.set(-0.56, 0.048 + Math.floor(k / 2) * 0.08, (k % 2) * 0.1 - 0.05);
      g.add(log);
    }
    g.position.set(x, heightAt(x, z), z);
    g.rotation.y = ry;
    group.add(g);
  });

  /* ---------- 6. Golden Marigold / Chrysanthemum Pots ---------- */
  [
    [-2.5, 17.5, 0.92],
    [2.5, 17.5, 0.92],
    [-2.4, 15.8, 0.82],
    [2.4, 15.8, 0.82],
    [-17.9, -1.8, 0.88],
    [18.0, -1.5, 0.88],
    [-3.6, -10.8, 0.9],
    [3.6, -10.8, 0.9],
  ].forEach(([x, z, sc]) => {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(potGeo, mats.ceramicBlueWhite);
    pot.position.y = 0.12;
    const foliage = new THREE.Mesh(puffGeo, mats.foliageMid);
    foliage.position.y = 0.32;
    foliage.scale.set(0.45, 0.28, 0.45);
    g.add(pot, foliage);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const fl = new THREE.Mesh(bloomGeo, marigoldMat);
      fl.position.set(Math.cos(a) * 0.11, 0.44, Math.sin(a) * 0.11);
      g.add(fl);
    }
    g.scale.setScalar(sc);
    g.position.set(x, heightAt(x, z), z);
    group.add(g);
  });

  /* ---------- 7. Wooden Village Signpost ---------- */
  {
    const g = new THREE.Group();
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.075, 2.35, 6)), mats.woodDark);
    post.position.y = 1.17;
    g.add(post);
    const boardGeo = track(new THREE.BoxGeometry(0.95, 0.24, 0.04));
    const faceGeo = track(new THREE.PlaneGeometry(0.92, 0.22));
    [
      { text: 'ĐÌNH LÀNG →', y: 2.02, ry: 0.18 },
      { text: '← GIẾNG NƯỚC', y: 1.72, ry: -0.25 },
      { text: 'AO SEN →', y: 1.42, ry: 0.72 },
    ].forEach((b) => {
      const mat = mats.makeSignMaterial(b.text, '#5d331d', '#f5dca4', 256, 68);
      const bg = new THREE.Group();
      const board = new THREE.Mesh(boardGeo, mats.woodDark);
      const f1 = new THREE.Mesh(faceGeo, mat);
      f1.position.z = 0.022;
      const f2 = new THREE.Mesh(faceGeo, mat);
      f2.position.z = -0.022;
      f2.rotation.y = Math.PI;
      bg.position.y = b.y;
      bg.rotation.y = b.ry;
      bg.add(board, f1, f2);
      g.add(bg);
    });
    g.position.set(-2.9, heightAt(-2.9, 13.8), 13.8);
    g.rotation.y = 0.28;
    group.add(g);
  }

  /* ---------- 8. Rural Bamboo Lamp Poles Lighting Outer Lanes ---------- */
  [
    [-6.2, 18.8, 0.4],
    [6.2, 18.8, 2.74],
    [-15.2, 16.5, 1.5],
    [15.2, 16.5, -1.5],
    [-28.0, -6.5, -1.5],
    [28.0, -6.2, 1.6],
    [-34.5, 12.0, 0.0],
    [34.5, 12.0, Math.PI],
    [-1.8, 28.5, 0.0],
    [1.8, 38.0, Math.PI],
    [-22.0, 36.2, 1.5],
    [22.0, 36.2, 1.5],
  ].forEach(([x, z, ry]) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, mats.bambooDark);
    pole.position.y = 2.07;
    const arm = new THREE.Mesh(armGeo, mats.woodDark);
    arm.rotation.z = Math.PI / 2 - 0.18;
    arm.position.set(0.38, 3.85, 0);
    const shade = new THREE.Mesh(shadeGeo, mats.iron);
    shade.position.set(0.75, 3.84, 0);
    const bulb = createBareBulb(mats, 1.35);
    bulb.position.set(0.75, 3.74, 0);
    const pool = new THREE.Mesh(poolGeo, glowPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0.75, 0.04, 0);
    g.add(pole, arm, shade, bulb, pool);
    g.position.set(x, heightAt(x, z), z);
    g.rotation.y = ry;
    group.add(g);
  });

  /* ---------- 9. Festive Hội Làng Bunting Flags ---------- */
  [
    [new THREE.Vector3(-8.2, 3.6, -6.2), new THREE.Vector3(-2.65, 3.6, -6.1), 11],
    [new THREE.Vector3(2.65, 3.6, -6.1), new THREE.Vector3(8.2, 3.6, -6.2), 11],
    [new THREE.Vector3(-4.2, 3.85, 16.6), new THREE.Vector3(-1.8, 4.1, 16.6), 7],
    [new THREE.Vector3(1.8, 4.1, 16.6), new THREE.Vector3(4.2, 3.85, 16.6), 7],
  ].forEach(([a, b, count]) => {
    const mid = (a as THREE.Vector3).clone().lerp(b as THREE.Vector3, 0.5);
    mid.y -= 0.45;
    const curve = new THREE.QuadraticBezierCurve3(a as THREE.Vector3, mid, b as THREE.Vector3);
    const ropeGeo = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(14)));
    group.add(new THREE.Line(ropeGeo, ropeMat));
    for (let i = 1; i < (count as number); i++) {
      const pt = curve.getPoint(i / (count as number));
      const flag = new THREE.Mesh(triFlagGeo, flagMats[i % flagMats.length]);
      flag.position.set(pt.x, pt.y - 0.14, pt.z);
      group.add(flag);
    }
  });

  /* ---------- 10. Rustic Plank Footbridges Over Paddy Channels ---------- */
  const plankGeo = track(new THREE.BoxGeometry(0.95, 0.06, 0.34));
  const brPostGeo = track(new THREE.CylinderGeometry(0.028, 0.032, 0.72, 4));
  const brRailGeo = track(new THREE.CylinderGeometry(0.026, 0.026, 2.5, 4));
  [
    [-20.6, 10.6, 1.57],
    [21.0, 10.2, 1.57],
    [-3.2, 26.8, 1.57],
    [3.2, 26.8, 1.57],
  ].forEach(([x, z, ry]) => {
    const g = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const pz = -1.2 + (i / 6) * 2.4;
      const plank = new THREE.Mesh(plankGeo, mats.woodWarm);
      plank.position.set(0, 0.16 + Math.sin((i / 6) * Math.PI) * 0.08, pz);
      g.add(plank);
    }
    [-1.05, 1.05].forEach((pz) => {
      const post = new THREE.Mesh(brPostGeo, mats.bambooDark);
      post.position.set(0.46, 0.46, pz);
      g.add(post);
    });
    const rail = new THREE.Mesh(brRailGeo, mats.bamboo);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(0.46, 0.8, 0);
    g.add(rail);
    g.position.set(x, heightAt(x, z), z);
    g.rotation.y = ry;
    group.add(g);
  });

  /* ---------- 11. Cute Wagging Village Yellow Dogs ---------- */
  const dBodyGeo = track(new THREE.CapsuleGeometry(0.12, 0.28, 5, 8));
  const dLegGeo = track(new THREE.CapsuleGeometry(0.036, 0.14, 4, 6));
  const dHeadGeo = track(new THREE.SphereGeometry(0.125, 8, 7));
  const dSnoutGeo = track(new THREE.SphereGeometry(0.065, 6, 5));
  const dEarGeo = track(new THREE.ConeGeometry(0.042, 0.09, 4));
  const dTailGeo = track(new THREE.TorusGeometry(0.075, 0.02, 4, 8, Math.PI * 1.15));
  const dEyeGeo = track(new THREE.SphereGeometry(0.019, 5, 5));
  [
    [-17.2, -1.6, 1.35],
    [17.6, -4.0, -1.4],
    [-10.2, 12.0, 2.2],
    [11.0, 11.8, -2.0],
  ].forEach(([x, z, ry], idx) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(dBodyGeo, dogFurMat);
    body.rotation.x = Math.PI / 2 - 0.55;
    body.position.set(0, 0.22, -0.04);
    g.add(body);
    [-0.08, 0.08].forEach((lx) => {
      const fl = new THREE.Mesh(dLegGeo, dogFurMat);
      fl.position.set(lx, 0.11, 0.12);
      g.add(fl);
    });
    const collar = new THREE.Mesh(track(new THREE.TorusGeometry(0.095, 0.016, 4, 10)), mats.lacquerRed);
    collar.rotation.x = Math.PI / 2 + 0.3;
    collar.position.set(0, 0.34, 0.06);
    g.add(collar);
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.41, 0.1);
    const head = new THREE.Mesh(dHeadGeo, dogFurMat);
    const snout = new THREE.Mesh(dSnoutGeo, dogCreamMat);
    snout.scale.set(1.0, 0.78, 1.15);
    snout.position.set(0, -0.025, 0.11);
    const nose = new THREE.Mesh(dEyeGeo, darkMat);
    nose.position.set(0, -0.008, 0.175);
    headPivot.add(head, snout, nose);
    [-0.088, 0.088].forEach((ex) => {
      const ear = new THREE.Mesh(dEarGeo, dogFurMat);
      ear.position.set(ex, 0.105, -0.01);
      ear.rotation.z = ex < 0 ? 0.38 : -0.38;
      headPivot.add(ear);
    });
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.15, -0.22);
    const tail = new THREE.Mesh(dTailGeo, dogFurMat);
    tail.rotation.y = Math.PI / 2;
    tail.position.set(0, 0.07, -0.04);
    tailPivot.add(tail);
    g.add(headPivot, tailPivot);
    g.position.set(x, heightAt(x, z), z);
    g.rotation.y = ry;
    group.add(g);
    dogs.push({ tailPivot, headPivot, phase: idx * 1.4 });
  });

  /* ---------- 12. Gentle Water Buffaloes Grazing Near Rice Fields ---------- */
  const bfBodyGeo = track(new THREE.CapsuleGeometry(0.46, 0.92, 6, 10));
  const bfLegGeo = track(new THREE.CylinderGeometry(0.11, 0.09, 0.62, 6));
  const bfHeadGeo = track(new THREE.SphereGeometry(0.28, 8, 7));
  const bfMuzzleGeo = track(new THREE.CylinderGeometry(0.16, 0.14, 0.24, 7));
  const bfTailGeo = track(new THREE.CylinderGeometry(0.028, 0.018, 0.55, 4));
  const bfHornGeoL = track(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.16, 0.12, 0.02),
        new THREE.Vector3(-0.48, 0.26, -0.04),
        new THREE.Vector3(-0.56, 0.42, -0.22),
      ]),
      6,
      0.042,
      5,
      false
    )
  );
  const bfHornGeoR = track(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.16, 0.12, 0.02),
        new THREE.Vector3(0.48, 0.26, -0.04),
        new THREE.Vector3(0.56, 0.42, -0.22),
      ]),
      6,
      0.042,
      5,
      false
    )
  );
  [
    [-32.5, 11.2, 0.65],
    [33.2, 10.8, -0.8],
    [-18.8, 36.2, 1.15],
    [20.2, 35.8, -1.2],
  ].forEach(([x, z, ry], idx) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bfBodyGeo, hideMat);
    body.rotation.x = Math.PI / 2;
    body.scale.set(1.02, 1.0, 0.92);
    body.position.set(0, 0.72, 0);
    g.add(body);
    [-0.28, 0.28].forEach((lx) => {
      [-0.44, 0.44].forEach((lz) => {
        const leg = new THREE.Mesh(bfLegGeo, hideMat);
        leg.position.set(lx, 0.31, lz);
        g.add(leg);
      });
    });
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.92, 0.72);
    const head = new THREE.Mesh(bfHeadGeo, hideMat);
    head.scale.set(0.95, 0.9, 1.25);
    const muzzle = new THREE.Mesh(bfMuzzleGeo, mats.stonePlinth);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, -0.08, 0.28);
    headPivot.add(head, muzzle, new THREE.Mesh(bfHornGeoL, hornMat), new THREE.Mesh(bfHornGeoR, hornMat));
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.76, -0.82);
    const tail = new THREE.Mesh(bfTailGeo, hideMat);
    tail.position.y = -0.25;
    tail.rotation.x = -0.2;
    tailPivot.add(tail);
    g.add(headPivot, tailPivot);
    g.position.set(x, heightAt(x, z), z);
    g.rotation.y = ry;
    group.add(g);
    buffaloes.push({ headPivot, tailPivot, phase: idx * 1.9 });
  });

  /* ---------- 13. Swimming White Ducks on Ao Sen & South Paddies ---------- */
  const dkBodyGeo = track(new THREE.SphereGeometry(0.14, 7, 6));
  const dkHeadGeo = track(new THREE.SphereGeometry(0.066, 6, 5));
  const dkBeakGeo = track(new THREE.BoxGeometry(0.052, 0.026, 0.08));
  [
    { cx: 12.4, cz: -0.6, rx: 1.45, rz: 1.05, speed: 0.42, phase: 0.0, y: 0.035 },
    { cx: 12.4, cz: -0.6, rx: 1.45, rz: 1.05, speed: 0.42, phase: 0.45, y: 0.035 },
    { cx: 10.6, cz: 0.6, rx: 0.9, rz: 0.72, speed: -0.36, phase: 1.8, y: 0.035 },
    { cx: -6.8, cz: 26.8, rx: 2.2, rz: 1.2, speed: 0.32, phase: 0.7, y: 0.035 },
    { cx: 6.8, cz: 26.8, rx: 2.0, rz: 1.15, speed: -0.34, phase: 2.4, y: 0.035 },
  ].forEach((dc) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(dkBodyGeo, whiteMat);
    body.scale.set(0.85, 0.68, 1.38);
    body.position.y = 0.06;
    const head = new THREE.Mesh(dkHeadGeo, whiteMat);
    head.position.set(0, 0.2, 0.13);
    const beak = new THREE.Mesh(dkBeakGeo, beakMat);
    beak.position.set(0, 0.185, 0.2);
    g.add(body, head, beak);
    group.add(g);
    ducks.push({ group: g, cx: dc.cx, cz: dc.cz, rx: dc.rx, rz: dc.rz, speed: dc.speed, phase: dc.phase, baseY: dc.y });
  });

  /* ---------- 14. Lightweight Golden Fireflies Over Ao Sen & Paddies ---------- */
  const flyCount = 26;
  const flyPos = new Float32Array(flyCount * 3);
  const flyBase = new Float32Array(flyCount * 3);
  const flyPhase = new Float32Array(flyCount);
  const rand = seededRand(404);
  for (let i = 0; i < flyCount; i++) {
    const fx = i < 10 ? 11.6 + (rand() - 0.5) * 8.0 : (rand() - 0.5) * 44;
    const fz = i < 10 ? -0.4 + (rand() - 0.5) * 6.0 : 24 + rand() * 14;
    const fy = heightAt(fx, fz) + 0.65 + rand() * 1.4;
    flyBase[i * 3] = fx;
    flyBase[i * 3 + 1] = fy;
    flyBase[i * 3 + 2] = fz;
    flyPos[i * 3] = fx;
    flyPos[i * 3 + 1] = fy;
    flyPos[i * 3 + 2] = fz;
    flyPhase[i] = rand() * Math.PI * 2;
  }
  const flyGeo = track(new THREE.BufferGeometry());
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  const flyMat = track(
    new THREE.PointsMaterial({
      map: mats.softDotTex,
      color: 0xffe484,
      size: 0.24,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(new THREE.Points(flyGeo, flyMat));

  function update(elapsed: number, _dt: number) {
    for (let i = 0; i < ducks.length; i++) {
      const d = ducks[i];
      const t = elapsed * d.speed + d.phase;
      const nx = d.cx + Math.cos(t) * d.rx;
      const nz = d.cz + Math.sin(t) * d.rz;
      d.group.position.set(nx, d.baseY + Math.sin(elapsed * 3.1 + d.phase) * 0.015, nz);
      d.group.rotation.y = Math.atan2(-Math.sin(t) * d.rx * d.speed, Math.cos(t) * d.rz * d.speed);
    }
    for (let i = 0; i < dogs.length; i++) {
      const dg = dogs[i];
      dg.tailPivot.rotation.z = Math.sin(elapsed * 8.5 + dg.phase) * 0.45;
      dg.headPivot.rotation.z = Math.sin(elapsed * 1.6 + dg.phase) * 0.1;
    }
    for (let i = 0; i < buffaloes.length; i++) {
      const bf = buffaloes[i];
      bf.headPivot.rotation.x = 0.28 + Math.sin(elapsed * 0.85 + bf.phase) * 0.14;
      bf.tailPivot.rotation.z = Math.sin(elapsed * 2.2 + bf.phase) * 0.25;
    }
    const pos = flyGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < flyCount; i++) {
      const ph = flyPhase[i];
      pos.setXYZ(
        i,
        flyBase[i * 3] + Math.sin(elapsed * 0.9 + ph) * 0.65,
        flyBase[i * 3 + 1] + Math.sin(elapsed * 1.4 + ph * 1.3) * 0.28,
        flyBase[i * 3 + 2] + Math.cos(elapsed * 0.75 + ph) * 0.55
      );
    }
    pos.needsUpdate = true;
    flyMat.opacity = 0.58 + Math.sin(elapsed * 2.1) * 0.28;
  }

  function dispose() {
    disposables.forEach((d) => d.dispose());
  }

  return { group, update, dispose };
}

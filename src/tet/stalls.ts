import * as THREE from 'three';
import { STALLS, CROWD_PATHS, type StallSpec } from './layout';
import type { TetMaterials } from './materials';
import { createCurvedRoofGeometry, createLantern } from './architecture';

export interface VendorAnim {
  group: THREE.Group;
  phase: number;
  baseY: number;
  baseScale: number;
}

export interface CrowdAnim {
  group: THREE.Group;
  pathIndex: number;
}

export interface ShopperTarget {
  x: number;
  z: number;
  lookX: number;
  lookZ: number;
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
 * Builds an adorable, smooth, high-segment CHIBI Vietnamese figure (áo dài / áo bà ba,
 * big glossy sparkle eyes, rosy blush cheeks, tiny smile, rounded nón lá / khăn đóng / buns).
 */
export function createPersonFigure(
  opts: {
    robeColor: number;
    pantsColor: number;
    skinColor?: number;
    hat?: 'non-la' | 'khan-dong' | 'bun' | 'twin-buns';
    seated?: boolean;
    scale?: number;
    scarfColor?: number;
    beard?: boolean;
    flowerClip?: boolean;
  },
  mats: TetMaterials
): THREE.Group {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: opts.skinColor ?? 0xf3cfb6, roughness: 0.62, metalness: 0.0 });
  const robeMat = new THREE.MeshStandardMaterial({ color: opts.robeColor, roughness: 0.58, metalness: 0.03 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: opts.pantsColor, roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x221b1d, roughness: 0.42, metalness: 0.08 });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf48ba0,
    roughness: 0.85,
    transparent: true,
    opacity: 0.68,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1316, roughness: 0.14, metalness: 0.15 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2a1f1e, roughness: 0.55 });

  // Chibi proportions: compact plump body + oversized smooth round head!
  const hipY = opts.seated ? 0.24 : 0.34;

  // Rounded stubby chibi legs & soft pill shoes
  if (opts.seated) {
    const lap = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.18, 10, 14), pantsMat);
    lap.rotation.z = Math.PI / 2;
    lap.position.set(0, hipY - 0.1, 0.08);
    g.add(lap);
  } else {
    [-0.088, 0.088].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.18, 8, 14), pantsMat);
      leg.position.set(lx, 0.19, 0);
      leg.castShadow = true;
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 10), shoeMat);
      shoe.scale.set(0.95, 0.62, 1.32);
      shoe.position.set(lx, 0.045, 0.04);
      g.add(leg, shoe);
    });
  }

  // Smooth bell-shaped chibi tunic / áo dài silhouette (LatheGeometry, zero sharp edges)
  const bodyPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.245, 0.02),
    new THREE.Vector2(0.255, 0.12),
    new THREE.Vector2(0.22, 0.3),
    new THREE.Vector2(0.175, 0.44),
    new THREE.Vector2(0.12, 0.52),
    new THREE.Vector2(0.0, 0.54),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyPts, 24);
  const bodyMat = robeMat.clone();
  bodyMat.side = THREE.DoubleSide;
  const torso = new THREE.Mesh(bodyGeo, bodyMat);
  torso.position.y = hipY - 0.06;
  torso.castShadow = true;
  g.add(torso);

  // Cute decorative collar / scarf / golden button trim
  const collarColor = opts.scarfColor ?? 0xf4d27c;
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.125, 0.028, 10, 22),
    new THREE.MeshStandardMaterial({ color: collarColor, roughness: 0.52 })
  );
  collar.rotation.x = Math.PI / 2 - 0.06;
  collar.position.y = hipY + 0.455;
  g.add(collar);

  // Tiny gold front knot button for Vietnamese áo dài charm
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mats.gold);
  knot.position.set(0, hipY + 0.38, 0.195);
  g.add(knot);

  // Smooth plump rounded chibi arms + tiny round hands
  [-0.22, 0.22].forEach((ax) => {
    const side = ax < 0 ? -1 : 1;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.16, 8, 14), robeMat);
    arm.position.set(ax, hipY + 0.26, 0.06);
    arm.rotation.z = -side * 0.45;
    arm.rotation.x = -0.28;
    arm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), skinMat);
    hand.position.set(ax * 1.18, hipY + 0.16, 0.12);
    g.add(arm, hand);
  });

  // Oversized ultra-smooth cute CHIBI Head
  const headY = hipY + 0.72;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.255, 26, 22), skinMat);
  head.scale.set(1.06, 0.96, 1.0);
  head.position.y = headY;
  head.castShadow = true;
  g.add(head);

  // Cute round ears peeking out on sides
  [-0.265, 0.265].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), skinMat);
    ear.position.set(ex, headY - 0.02, 0.0);
    g.add(ear);
  });

  // Expressive glossy chibi eyes + dual sparkle catchlights (pulled clearly forward below bangs)
  [-0.088, 0.088].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), eyeMat);
    eye.scale.set(0.94, 1.15, 0.56);
    eye.position.set(ex, headY - 0.018, 0.24);
    g.add(eye);

    const glintBig = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), glintMat);
    glintBig.position.set(ex - 0.012, headY + 0.004, 0.262);
    const glintSmall = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), glintMat);
    glintSmall.position.set(ex + 0.014, headY - 0.028, 0.262);
    g.add(glintBig, glintSmall);
  });

  // Rosy pink chibi cheek blushes
  [-0.148, 0.148].forEach((cx) => {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), blushMat);
    blush.scale.set(1.32, 0.72, 0.36);
    blush.position.set(cx, headY - 0.072, 0.224);
    g.add(blush);
  });

  // Cute tiny smiling mouth arc
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.03, 0.007, 8, 16, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xb0535a, roughness: 0.6 })
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, headY - 0.074, 0.248);
  g.add(smile);

  // Smooth rounded hair cap hugging the upper chibi head (never clipping eyes)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.268, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.5),
    hairMat
  );
  hairCap.scale.set(1.06, 0.98, 1.03);
  hairCap.position.set(0, headY + 0.045, -0.022);
  g.add(hairCap);

  // Soft arched chibi forehead bangs seated cleanly above the eyes
  [-0.115, -0.038, 0.038, 0.115].forEach((bx, bi) => {
    const bang = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), hairMat);
    bang.scale.set(1.08, 0.68, 0.52);
    const arch = bi === 1 || bi === 2 ? 0.008 : -0.012;
    bang.position.set(bx, headY + 0.155 + arch, 0.195);
    bang.rotation.z = bx < 0 ? 0.2 : -0.2;
    g.add(bang);
  });

  // Optional cute fluffy beard for Cụ Đồ
  if (opts.beard) {
    const beardMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.85 });
    const beard = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.14, 10, 14), beardMat);
    beard.position.set(0, headY - 0.19, 0.18);
    g.add(beard);
  }

  // Smooth traditional headwear
  if (opts.hat === 'non-la') {
    const nonLa = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.2, 28, 1, true), mats.sedgeMat);
    nonLa.position.y = headY + 0.255;
    nonLa.material = mats.sedgeMat.clone();
    nonLa.material.side = THREE.DoubleSide;
    nonLa.castShadow = true;
    // cute tiny rounded tip cap on nón lá
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.012, 8, 28), mats.bambooDark);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = headY + 0.156;
    g.add(nonLa, rim);
  } else if (opts.hat === 'khan-dong') {
    const turbanMat = new THREE.MeshStandardMaterial({ color: 0x2a1f20, roughness: 0.62 });
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.065, 14, 28), turbanMat);
    turban.rotation.x = Math.PI / 2 - 0.12;
    turban.position.y = headY + 0.14;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      turbanMat
    );
    cap.position.y = headY + 0.1;
    const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.012, 8, 24), mats.gold);
    goldBand.rotation.x = Math.PI / 2 - 0.12;
    goldBand.position.y = headY + 0.155;
    g.add(turban, cap, goldBand);
  } else if (opts.hat === 'twin-buns') {
    [-0.19, 0.19].forEach((bx) => {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), hairMat);
      bun.position.set(bx, headY + 0.22, -0.06);
      const ribbon = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.018, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xe63c4b, roughness: 0.48 })
      );
      ribbon.position.set(bx, headY + 0.19, -0.02);
      ribbon.rotation.x = Math.PI / 2 - 0.35;
      g.add(bun, ribbon);
    });
  } else {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), hairMat);
    bun.position.set(0, headY + 0.12, -0.255);
    g.add(bun);
  }

  // Optional cute pink peach-blossom hairclip (for Cô Hạnh & festive girls)
  if (opts.flowerClip) {
    const clip = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xff8bb2, emissive: new THREE.Color(0x4a1226), emissiveIntensity: 0.35, roughness: 0.45 })
    );
    clip.position.set(0.22, headY + 0.13, 0.14);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mats.gold);
    core.position.set(0.235, headY + 0.13, 0.185);
    g.add(clip, core);
  }

  g.scale.setScalar(opts.scale ?? 1.0);
  return g;
}

function addCounterProps(s: StallSpec, g: THREE.Group, counterY: number, mats: TetMaterials): { hearthPos?: THREE.Vector3 } {
  const res: { hearthPos?: THREE.Vector3 } = {};

  if (s.kind === 'banh-chung') {
    // Stacked square green bánh chưng tied with golden lạt
    const banhMat = new THREE.MeshStandardMaterial({ color: 0x2f6b2f, roughness: 0.72 });
    const latMat = new THREE.MeshStandardMaterial({ color: 0xdcc070, roughness: 0.65 });
    const stackPos: Array<[number, number, number]> = [
      [-0.55, 0.08, 0.2],
      [-0.25, 0.08, 0.2],
      [-0.4, 0.22, 0.2],
      [-0.55, 0.08, -0.12],
      [-0.25, 0.08, -0.12],
    ];
    stackPos.forEach(([x, y, z]) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.26), banhMat);
      box.position.set(x, counterY + y, z);
      box.castShadow = true;
      const tie1 = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.14, 0.02), latMat);
      tie1.position.copy(box.position);
      const tie2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.27), latMat);
      tie2.position.copy(box.position);
      g.add(box, tie1, tie2);
    });

    // Platter of crimson xôi gấc
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.04, 14), mats.celadon);
    plate.position.set(0.45, counterY + 0.02, 0.12);
    const xoi = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0xc83e22, roughness: 0.68 })
    );
    xoi.scale.set(1, 0.45, 1);
    xoi.position.set(0.45, counterY + 0.09, 0.12);
    g.add(plate, xoi);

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
    // Banana-leaf tray + sliced giò lụa & golden nem rán
    const mat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 0.72), mats.bananaLeaf);
    mat.position.set(0, counterY + 0.015, 0.15);
    g.add(mat);
    const gioMat = new THREE.MeshStandardMaterial({ color: 0xe6d3b2, roughness: 0.64 });
    [-0.45, -0.1, 0.25].forEach((gx) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 12), mats.bananaLeaf);
      log.rotation.z = Math.PI / 2;
      log.position.set(gx, counterY + 0.12, 0.05);
      const cut = new THREE.Mesh(new THREE.CircleGeometry(0.105, 12), gioMat);
      cut.rotation.y = Math.PI / 2;
      cut.position.set(gx + 0.182, counterY + 0.12, 0.05);
      g.add(log, cut);
    });
    // Basket of golden nem rán
    const bsk = createWovenBasket(0.24, 0.18, 0.12, mats);
    bsk.position.set(0.62, counterY, 0.22);
    g.add(bsk);
    const nemMat = new THREE.MeshStandardMaterial({ color: 0xd08930, roughness: 0.52 });
    for (let i = 0; i < 6; i++) {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 7), nemMat);
      roll.rotation.z = Math.PI / 2;
      roll.rotation.y = i * 0.45;
      roll.position.set(0.62 + (i % 2 - 0.5) * 0.08, counterY + 0.13 + Math.floor(i / 2) * 0.03, 0.22);
      g.add(roll);
    }
  } else if (s.kind === 'cau-doi') {
    // Low calligraphy desk, woven sedge mat (chiếu cói), hanging Phúc-Lộc-Thọ scrolls
    const sedge = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.03, 1.45), mats.sedgeMat);
    sedge.position.set(0, 0.02, 0.15);
    g.add(sedge);

    // Three hanging crimson silk scrolls on back beam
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

    // Unrolled red paper sheet + inkstone + brush stand on desk
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.46),
      new THREE.MeshStandardMaterial({ color: 0xc8231d, roughness: 0.72 })
    );
    paper.rotation.x = -Math.PI / 2;
    paper.position.set(-0.08, counterY + 0.012, 0.18);
    const ink = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.12), mats.iron);
    ink.position.set(0.55, counterY + 0.025, 0.18);
    const brushStand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.16, 8), mats.ceramicBlueWhite);
    brushStand.position.set(-0.62, counterY + 0.08, 0.12);
    g.add(paper, ink, brushStand);
  } else if (s.kind === 'banh-keo') {
    // Red lacquer octagonal hộp mứt Tết + colorful candied fruits & tangerines
    const trayColors = [0xf2c65a, 0xd8553a, 0x8cc265, 0xf4a8c0, 0xefe0c2, 0xe88d2c];
    [-0.45, 0.35].forEach((tx, ti) => {
      const box = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.08, 8), mats.lacquerRed);
      box.position.set(tx, counterY + 0.04, 0.16);
      const lid = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.015, 6, 8), mats.gold);
      lid.rotation.x = Math.PI / 2;
      lid.position.set(tx, counterY + 0.08, 0.16);
      g.add(box, lid);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const candy = new THREE.Mesh(
          new THREE.SphereGeometry(0.068, 8, 6),
          new THREE.MeshStandardMaterial({ color: trayColors[(i + ti) % trayColors.length], roughness: 0.48 })
        );
        candy.scale.set(1.1, 0.6, 1.1);
        candy.position.set(tx + Math.cos(a) * 0.13, counterY + 0.09, 0.16 + Math.sin(a) * 0.13);
        g.add(candy);
      }
    });
  } else if (s.kind === 'ga-thit') {
    // Ceremonial golden rooster (gà luộc) on celadon plate + red rose
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.05, 16), mats.celadon);
    plate.position.set(-0.32, counterY + 0.025, 0.12);
    const chickenMat = new THREE.MeshStandardMaterial({ color: 0xe6ac3c, roughness: 0.36 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), chickenMat);
    body.scale.set(1.25, 0.85, 0.92);
    body.position.set(-0.32, counterY + 0.16, 0.12);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.16, 8), chickenMat);
    neck.position.set(-0.14, counterY + 0.28, 0.12);
    neck.rotation.z = -0.3;
    const comb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), mats.lacquerRed);
    comb.position.set(-0.1, counterY + 0.36, 0.12);
    g.add(plate, body, neck, comb);

    // Bowls of thịt đông & thịt kho trứng
    [0.32, 0.68].forEach((bx, bi) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.09, 12), mats.ceramicBlueWhite);
      bowl.position.set(bx, counterY + 0.045, 0.18);
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.135, 0.135, 0.02, 12),
        new THREE.MeshStandardMaterial({ color: bi === 0 ? 0xc2986e : 0x7d3a1a, roughness: 0.28 })
      );
      fill.position.set(bx, counterY + 0.085, 0.18);
      g.add(bowl, fill);
    });
  } else if (s.kind === 'rau-cu') {
    // 3 overflowing bamboo baskets with cabbages, red chilies, pickled onion jars
    const veggies: Array<[number, number, number]> = [
      [-0.55, 0x5c9e44, 0.14],
      [-0.02, 0xc82c22, 0.07],
      [0.52, 0x8bc256, 0.12],
    ];
    veggies.forEach(([vx, col, size], i) => {
      const bsk = createWovenBasket(0.24, 0.18, 0.16, mats);
      bsk.position.set(vx, counterY, 0.18);
      g.add(bsk);
      const vMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.62 });
      for (let k = 0; k < 5; k++) {
        const veg = new THREE.Mesh(new THREE.SphereGeometry(size * (0.75 + (k % 2) * 0.25), 8, 6), vMat);
        veg.position.set(vx + Math.cos(k * 1.4 + i) * 0.09, counterY + 0.17 + (k % 2) * 0.04, 0.18 + Math.sin(k * 1.4) * 0.09);
        g.add(veg);
      }
    });
  } else if (s.kind === 'do-ma') {
    // Gold votive ingots, crimson incense bundle, glowing candles
    const goldBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.28), mats.gold);
    goldBlock.position.set(-0.45, counterY + 0.11, 0.16);
    const goldTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.2), mats.gold);
    goldTop.position.set(-0.45, counterY + 0.28, 0.16);
    const incensePot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.18, 10), mats.gold);
    incensePot.position.set(0.28, counterY + 0.09, 0.16);
    const candleMat = new THREE.MeshStandardMaterial({
      color: 0xffc66e,
      emissive: new THREE.Color(0xff9a2e),
      emissiveIntensity: 1.4,
    });
    [-0.08, 0.62].forEach((cx) => {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.26, 8), mats.lacquerRed);
      stick.position.set(cx, counterY + 0.13, 0.22);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 6), candleMat);
      flame.position.set(cx, counterY + 0.3, 0.22);
      g.add(stick, flame);
    });
    g.add(goldBlock, goldTop, incensePot);
  } else if (s.kind === 'bat-dia') {
    // Gleaming Bát Tràng ceramic bowls, tall vase, teapot
    [-0.55, -0.15, 0.25].forEach((bx, bi) => {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.14 + (bi % 2) * 0.08, 14), mats.ceramicBlueWhite);
      stack.position.set(bx, counterY + 0.07 + (bi % 2) * 0.04, 0.16);
      g.add(stack);
    });
    const vase = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.07, 0),
          new THREE.Vector2(0.14, 0.16),
          new THREE.Vector2(0.12, 0.3),
          new THREE.Vector2(0.05, 0.42),
          new THREE.Vector2(0.08, 0.48),
        ],
        14
      ),
      mats.ceramicBlueWhite
    );
    vase.position.set(0.62, counterY, 0.08);
    g.add(vase);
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
    }
  > = {
    0: { robe: 0x7c4a32, pants: 0x262228, hat: 'non-la', seated: true, scarf: 0xd83b2c }, // Bà Tư
    1: { robe: 0x8f221c, pants: 0x28201e, hat: 'khan-dong', seated: true, beard: true, scarf: 0xeec464 }, // Cụ Đồ
    2: { robe: 0xe65c86, pants: 0xf4ecdf, hat: 'bun', scarf: 0xf7d26a, flowerClip: true }, // Cô Hạnh
    3: { robe: 0x2f5f82, pants: 0x26242a, hat: 'khan-dong' }, // Chú Bảy
    4: { robe: 0x427c4e, pants: 0x282428, hat: 'bun' }, // Anh Tám
    5: { robe: 0xf0a63e, pants: 0x302428, hat: 'twin-buns', scale: 0.86, flowerClip: true }, // Bé Na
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

    // Curved roof (thatch for rustic stalls, terracotta tiles for Cụ Đồ)
    const roofRise = s.roof === 2 ? 0.92 : s.roof === 1 ? 0.85 : 0.68;
    const roofMat = s.roof === 2 ? mats.tileRoof : mats.thatch;
    const roof = new THREE.Mesh(
      createCurvedRoofGeometry(s.w + 0.72, s.d + 0.76, roofRise, s.roof === 2 ? 0.24 : 0.12, 12, 8),
      roofMat
    );
    roof.position.y = postH - 0.08;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    // Roof ridge pole
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, s.w + 0.66, 8), s.roof === 2 ? mats.tileRidge : mats.bambooDark);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.y = postH + roofRise - 0.06;
    g.add(ridge);

    // Counter table (lower desk for Cụ Đồ, waist-height timber table for food/crafts)
    const counterH = s.kind === 'cau-doi' ? 0.44 : 0.8;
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
      // Short carved desk legs for Cụ Đồ
      [-0.78, 0.78].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, counterH, 0.62), mats.woodDark);
        leg.position.set(lx, counterH / 2, 0.18);
        g.add(leg);
      });
    }

    // Stall signboard centered under front eave
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.34),
      mats.makeSignMaterial(s.label, s.roof === 2 ? '#5d1410' : '#4e2716', '#f7d67c', 360, 108)
    );
    sign.position.set(0, postH - 0.22, s.d / 2 + 0.06);
    g.add(sign);

    // Twin Hội An silk lanterns hanging from left & right front eaves
    const lColors: Array<'red' | 'amber' | 'gold' | 'pink'> = ['red', 'amber', 'gold', 'pink'];
    const leftL = createLantern(mats, lColors[s.index % 4], 0.76);
    leftL.position.set(-(s.w / 2 + 0.12), postH - 0.42, s.d / 2 + 0.12);
    const rightL = createLantern(mats, lColors[(s.index + 1) % 4], 0.76);
    rightL.position.set(s.w / 2 + 0.12, postH - 0.42, s.d / 2 + 0.12);
    g.add(leftL, rightL);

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
        scale: vendorScale,
      },
      mats
    );
    vendor.position.set(s.kind === 'cau-doi' ? 0 : 0.25, s.kind === 'cau-doi' ? 0.08 : 0.26, -0.45);
    g.add(vendor);
    vendors.push({ group: vendor, phase: s.index * 1.1, baseY: vendor.position.y, baseScale: vendorScale });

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

    const roofMat = es.roof === 2 ? mats.tileRoof : mats.thatch;
    const roof = new THREE.Mesh(createCurvedRoofGeometry(es.w + 0.62, es.d + 0.62, roofRise, 0.14, 9, 6), roofMat);
    roof.position.y = postH - 0.06;
    g.add(roof);

    const counterH = 0.78;
    const top = new THREE.Mesh(new THREE.BoxGeometry(es.w - 0.2, 0.07, 0.8), mats.woodWarm);
    top.position.set(0, counterH, 0.16);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(es.w - 0.26, counterH - 0.06, 0.72), mats.weave);
    skirt.position.set(0, (counterH - 0.06) / 2, 0.16);
    g.add(top, skirt);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.32),
      mats.makeSignMaterial(es.label, es.roof === 2 ? '#5d1410' : '#4a2414', '#f7d67c', 320, 96)
    );
    sign.position.set(0, postH - 0.22, es.d / 2 + 0.05);
    g.add(sign);

    const lColors: Array<'red' | 'amber' | 'gold' | 'pink'> = ['red', 'gold', 'pink', 'amber'];
    const lL = createLantern(mats, lColors[idx % 4], 0.66);
    lL.position.set(-(es.w / 2 + 0.1), postH - 0.38, es.d / 2 + 0.1);
    const lR = createLantern(mats, lColors[(idx + 2) % 4], 0.66);
    lR.position.set(es.w / 2 + 0.1, postH - 0.38, es.d / 2 + 0.1);
    g.add(lL, lR);

    // Distinct festive goods per extra stall
    const gy = counterH + 0.035;
    if (es.kind === 'den-long') {
      [-0.55, 0, 0.55].forEach((lx, li) => {
        const dl = createLantern(mats, lColors[li % 4], 0.78);
        dl.position.set(lx, postH - 0.56, 0.28);
        g.add(dl);
      });
    } else if (es.kind === 'hoa-cuc' || es.kind === 'hoa-mai' || es.kind === 'quat-canh') {
      const fMat = es.kind === 'hoa-mai' ? maiMat : es.kind === 'quat-canh' ? new THREE.MeshStandardMaterial({ color: 0xff7b1f, roughness: 0.38 }) : daisyMat;
      [-0.55, 0, 0.55].forEach((px, pi) => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.22, 8), mats.ceramicBlueWhite);
        pot.position.set(px, gy + 0.11, 0.22);
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2e642e, roughness: 0.8 }));
        bush.position.set(px, gy + 0.32, 0.22);
        g.add(pot, bush);
        for (let b = 0; b < 5; b++) {
          const ang = (b / 5) * Math.PI * 2 + pi;
          const bl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), fMat);
          bl.position.set(px + Math.cos(ang) * 0.16, gy + 0.38 + (b % 2) * 0.06, 0.22 + Math.sin(ang) * 0.15);
          g.add(bl);
        }
      });
    } else if (es.kind === 'dua-hau') {
      [
        [-0.45, 0.17, 0.16],
        [-0.08, 0.17, 0.2],
        [0.32, 0.17, 0.18],
        [-0.25, 0.42, 0.18],
        [0.14, 0.42, 0.18],
      ].forEach(([mx, my, mz]) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), melonMat);
        m.scale.set(1.12, 0.95, 1.0);
        m.position.set(mx, gy + my, mz);
        g.add(m);
      });
      const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10, 1, false, 0, Math.PI), melonCutMat);
      slice.position.set(0.62, gy + 0.06, 0.26);
      slice.rotation.z = Math.PI / 2;
      g.add(slice);
    } else if (es.kind === 'tra-sen') {
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mats.ceramicBlueWhite);
      pot.position.set(-0.22, gy + 0.14, 0.22);
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10), mats.lacquerRed);
      t1.position.set(0.35, gy + 0.14, 0.18);
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 10), mats.gold);
      t2.position.set(0.62, gy + 0.12, 0.26);
      g.add(pot, t1, t2);
    } else if (es.kind === 'to-he') {
      toHeColors.forEach((col, ti) => {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.56, 4), mats.bambooDark);
        stick.position.set(-0.48 + ti * 0.24, gy + 0.28, 0.24);
        const topToy = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }));
        topToy.position.set(-0.48 + ti * 0.24, gy + 0.56, 0.24);
        g.add(stick, topToy);
      });
    } else if (es.kind === 'li-xi') {
      for (let i = 0; i < 6; i++) {
        const env = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.03), mats.lixiFront);
        env.position.set(-0.62 + i * 0.25, gy + 0.14, 0.25);
        env.rotation.x = -0.35;
        g.add(env);
      }
    } else if (es.kind === 'non-la') {
      [-0.45, 0.05, 0.52].forEach((nx, ni) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.14, 18), mats.sedgeMat);
        cone.position.set(nx, gy + 0.08 + ni * 0.04, 0.2);
        const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.14, 18), mats.sedgeMat);
        cone2.position.set(nx, gy + 0.18 + ni * 0.04, 0.2);
        g.add(cone, cone2);
      });
    } else if (es.kind === 'ruou-bau') {
      [-0.45, 0, 0.45].forEach((rx) => {
        const jug = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), jugMat);
        jug.scale.set(0.95, 1.25, 0.95);
        jug.position.set(rx, gy + 0.2, 0.22);
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 12), mats.lacquerRed);
        rib.rotation.x = Math.PI / 2;
        rib.position.set(rx, gy + 0.28, 0.22);
        g.add(jug, rib);
      });
    } else {
      // banh-gai / huong-tram trays
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.05, 14), mats.woodDark);
      tray.position.set(-0.25, gy + 0.03, 0.22);
      g.add(tray);
      for (let i = 0; i < 4; i++) {
        const pkg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), es.kind === 'huong-tram' ? mats.lacquerRed : gaiMat);
        pkg.position.set(-0.4 + (i % 2) * 0.22, gy + 0.11 + Math.floor(i / 2) * 0.11, 0.22);
        g.add(pkg);
      }
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 10), mats.ceramicBlueWhite);
      jar.position.set(0.42, gy + 0.17, 0.22);
      g.add(jar);
    }

    const vScale = es.scale ?? 0.98;
    const ev = createPersonFigure(
      {
        robeColor: es.robe,
        pantsColor: 0x282226,
        hat: es.hat,
        flowerClip: es.hat === 'bun' || es.hat === 'twin-buns',
        scale: vScale,
      },
      mats
    );
    ev.position.set(0.12, 0.22, -0.44);
    g.add(ev);
    vendors.push({ group: ev, phase: 2.0 + idx * 0.77, baseY: ev.position.y, baseScale: vScale });

    stallsGroup.add(g);
  });

  // 20 lively chibi villagers strolling around the market courtyard & village lanes
  const crowdGroup = new THREE.Group();
  crowdGroup.name = 'crowd';
  const crowd: CrowdAnim[] = [];
  const palettes: Array<{
    robe: number;
    pants: number;
    hat: 'non-la' | 'khan-dong' | 'bun' | 'twin-buns';
    scarf?: number;
    scale?: number;
    flowerClip?: boolean;
  }> = [
    { robe: 0xd93e38, pants: 0x26222a, hat: 'bun', scarf: 0xf7d066, flowerClip: true },
    { robe: 0x32699a, pants: 0x26242c, hat: 'khan-dong' },
    { robe: 0x528c50, pants: 0x2a2426, hat: 'non-la' },
    { robe: 0xf2aa3e, pants: 0x2e2428, hat: 'twin-buns', scale: 0.78, flowerClip: true },
    { robe: 0xa24682, pants: 0xf4ede0, hat: 'bun', flowerClip: true },
    { robe: 0x3f7c7a, pants: 0x24262c, hat: 'non-la' },
    { robe: 0xc95232, pants: 0x282224, hat: 'khan-dong' },
    { robe: 0xe6729a, pants: 0xf5ede2, hat: 'bun', scale: 0.94, flowerClip: true },
    { robe: 0xe8b848, pants: 0x282226, hat: 'khan-dong', scale: 0.96 },
    { robe: 0x5c68b2, pants: 0xf2eadc, hat: 'twin-buns', scale: 0.75 },
    { robe: 0xc8324c, pants: 0xf4ecdf, hat: 'bun', scarf: 0xf8d87a, flowerClip: true },
    { robe: 0x4b8a62, pants: 0x262428, hat: 'non-la', scale: 0.92 },
    { robe: 0xd96838, pants: 0x282022, hat: 'khan-dong', scale: 0.8 },
    { robe: 0x865aa8, pants: 0xf2eade, hat: 'bun', flowerClip: true },
    { robe: 0x3c78a8, pants: 0x24242a, hat: 'khan-dong' },
    { robe: 0xf08c9e, pants: 0xf5ede4, hat: 'twin-buns', scale: 0.72, flowerClip: true },
    { robe: 0x6c8c3e, pants: 0x282424, hat: 'non-la' },
    { robe: 0xb83834, pants: 0x241e22, hat: 'khan-dong', scarf: 0xf2c860 },
    { robe: 0xe8a448, pants: 0x2a2426, hat: 'bun', scale: 0.9 },
    { robe: 0x4c929c, pants: 0xf0e8da, hat: 'twin-buns', scale: 0.76 },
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
        scale: pal.scale ?? 0.95,
      },
      mats
    );
    p.position.set(path.x, 0, path.z);
    crowdGroup.add(p);
    crowd.push({ group: p, pathIndex: idx });
  });

  // Build exact stall-front browsing spots (so chibi shoppers gather right in front of counters!)
  const stallFrontSpots: ShopperTarget[] = [];
  const addFrontSpot = (sx: number, sz: number, ry: number, d: number, lateral: number) => {
    const fwdX = Math.sin(ry);
    const fwdZ = Math.cos(ry);
    const rightX = Math.cos(ry);
    const rightZ = -Math.sin(ry);
    const dist = d / 2 + 0.56;
    stallFrontSpots.push({
      x: sx + fwdX * dist + rightX * lateral,
      z: sz + fwdZ * dist + rightZ * lateral,
      lookX: sx,
      lookZ: sz,
    });
  };
  STALLS.forEach((s) => {
    if (s.kind === 'dao') {
      stallFrontSpots.push({ x: s.x + 1.25, z: s.z + 0.85, lookX: s.x, lookZ: s.z });
      stallFrontSpots.push({ x: s.x + 0.95, z: s.z + 1.35, lookX: s.x, lookZ: s.z });
      return;
    }
    addFrontSpot(s.x, s.z, s.ry, s.d, -0.45);
    addFrontSpot(s.x, s.z, s.ry, s.d, 0.45);
  });
  extraStalls.forEach((es) => {
    addFrontSpot(es.x, es.z, es.ry, es.d, -0.35);
    addFrontSpot(es.x, es.z, es.ry, es.d, 0.35);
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
    const jitterR = i % 3 === 0 ? 0.08 : 0.28 + (i % 4) * 0.06;
    const sx = spot.x + Math.cos(jitterAngle) * jitterR;
    const sz = spot.z + Math.sin(jitterAngle) * jitterR;
    const p = createPersonFigure(
      {
        robeColor: pal.robe,
        pantsColor: pal.pants,
        hat: pal.hat,
        scarfColor: pal.scarf,
        flowerClip: pal.flowerClip,
        scale: pal.scale ?? 0.94,
      },
      mats
    );
    p.position.set(sx, 0, sz);
    p.rotation.y = Math.atan2(spot.lookX - sx, spot.lookZ - sz);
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
      speed: 1.1 + (i % 5) * 0.14,
      phase: i * 1.13,
    });
  }

  return { stallsGroup, vendors, crowdGroup, crowd, shoppers, stallFrontSpots, hearthPositions, hitBoxes };
}

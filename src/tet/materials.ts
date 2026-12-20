import * as THREE from 'three';

function makeCanvas(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g, w, h);
  return c;
}

function makeTex(
  canvas: HTMLCanvasElement,
  opts?: { repeat?: [number, number]; linear?: boolean; anisotropy?: number }
): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = opts?.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (opts?.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  t.anisotropy = opts?.anisotropy ?? 4;
  t.needsUpdate = true;
  return t;
}

function makeNormalFromCanvas(src: HTMLCanvasElement, strength = 1.6): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return c;
  g.drawImage(src, 0, 0);
  const px = g.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    lum[i] = (px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114) / 255;
  }
  const out = g.createImageData(w, h);
  const o = out.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const xl = lum[y * w + ((x - 1 + w) % w)];
      const xr = lum[y * w + ((x + 1) % w)];
      const yt = lum[((y - 1 + h) % h) * w + x];
      const yb = lum[((y + 1) % h) * w + x];
      let nx = (xl - xr) * strength;
      let ny = (yt - yb) * strength;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      const i4 = (y * w + x) * 4;
      o[i4] = Math.round((nx * 0.5 + 0.5) * 255);
      o[i4 + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      o[i4 + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      o[i4 + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
  return c;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface TetMaterials {
  courtyard: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  stonePlinth: THREE.MeshStandardMaterial;
  mossCap: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  bamboo: THREE.MeshStandardMaterial;
  bambooDark: THREE.MeshStandardMaterial;
  weave: THREE.MeshStandardMaterial;
  metTre: THREE.MeshStandardMaterial;
  thatch: THREE.MeshStandardMaterial;
  tileRoof: THREE.MeshStandardMaterial;
  tileRidge: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  plasterTrim: THREE.MeshStandardMaterial;
  wallWhitewash: THREE.MeshStandardMaterial;
  wallTerracotta: THREE.MeshStandardMaterial;
  lateriteWall: THREE.MeshStandardMaterial;
  wallEarth: THREE.MeshStandardMaterial;
  wallSage: THREE.MeshStandardMaterial;
  tileRoofMoss: THREE.MeshStandardMaterial;
  tileRoofSlate: THREE.MeshStandardMaterial;
  brickPath: THREE.MeshStandardMaterial;
  dirtRoad: THREE.MeshStandardMaterial;
  tarpBlue: THREE.MeshStandardMaterial;
  tarpRedWhite: THREE.MeshStandardMaterial;
  tarpBlueOrange: THREE.MeshStandardMaterial;
  bulbGlass: THREE.MeshStandardMaterial;
  bulbSocket: THREE.MeshStandardMaterial;
  wellWater: THREE.MeshPhysicalMaterial;
  paddyWater: THREE.MeshPhysicalMaterial;
  hay: THREE.MeshStandardMaterial;
  lacquerRed: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  ceramicBlueWhite: THREE.MeshStandardMaterial;
  celadon: THREE.MeshStandardMaterial;
  clay: THREE.MeshStandardMaterial;
  bananaLeaf: THREE.MeshStandardMaterial;
  sedgeMat: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  water: THREE.MeshPhysicalMaterial;
  lanternSilkRed: THREE.MeshStandardMaterial;
  lanternSilkAmber: THREE.MeshStandardMaterial;
  lanternSilkGold: THREE.MeshStandardMaterial;
  lanternSilkPink: THREE.MeshStandardMaterial;
  lanternTrim: THREE.MeshStandardMaterial;
  lixiFront: THREE.MeshStandardMaterial;
  lixiBack: THREE.MeshStandardMaterial;
  peachBark: THREE.MeshStandardMaterial;
  banyanBark: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageMid: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  peachPetal: THREE.MeshStandardMaterial;
  maiPetal: THREE.MeshStandardMaterial;
  aoDiscTex: THREE.CanvasTexture;
  glowDiscTex: THREE.CanvasTexture;
  softDotTex: THREE.CanvasTexture;
  makeSignMaterial: (text: string, bg?: string, fg?: string, w?: number, h?: number) => THREE.MeshStandardMaterial;
  makeScrollMaterial: (char: string, sub?: string) => THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createTetMaterials(renderer: THREE.WebGLRenderer): TetMaterials {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Helper: draw weathered mossy vertical stains + peeling patches on plaster walls
  const addWallWeathering = (
    g: CanvasRenderingContext2D,
    w: number,
    h: number,
    r: () => number,
    opts?: { mossStrength?: number; dampStrength?: number; crackCount?: number }
  ) => {
    const moss = opts?.mossStrength ?? 0.34;
    const damp = opts?.dampStrength ?? 0.56;
    const cracks = opts?.crackCount ?? 6;

    // Vertical dark rain-streak algae dripping from roofline
    for (let i = 0; i < 42; i++) {
      const sx = r() * w;
      const sw = 4 + r() * 18;
      const sh = h * (0.28 + r() * 0.65);
      const grad = g.createLinearGradient(0, 0, 0, sh);
      const isGreen = r() > 0.45;
      grad.addColorStop(0, isGreen ? `rgba(38, 46, 30, ${0.28 + r() * moss})` : `rgba(34, 30, 26, ${0.24 + r() * moss})`);
      grad.addColorStop(1, 'rgba(34, 34, 28, 0)');
      g.fillStyle = grad;
      g.fillRect(sx, 0, sw, sh);
    }

    // Blotchy damp mottling across wall
    for (let i = 0; i < 220; i++) {
      const rad = 8 + r() * 34;
      const pick = r();
      if (pick < 0.36) g.fillStyle = `rgba(42, 46, 34, ${0.06 + r() * 0.14})`;
      else if (pick < 0.68) g.fillStyle = `rgba(32, 26, 22, ${0.05 + r() * 0.13})`;
      else g.fillStyle = `rgba(218, 208, 190, ${0.04 + r() * 0.08})`;
      g.beginPath();
      g.arc(r() * w, r() * h, rad, 0, Math.PI * 2);
      g.fill();
    }

    // Fine peeling patches hinting old brick beneath limewash
    for (let p = 0; p < cracks; p++) {
      const px = r() * w * 0.8 + w * 0.1;
      const py = h * 0.32 + r() * h * 0.56;
      const pw = 12 + r() * 26;
      const ph = 8 + r() * 18;
      g.fillStyle = 'rgba(104, 64, 48, 0.42)';
      g.beginPath();
      g.ellipse(px, py, pw, ph, (r() - 0.5) * 0.6, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(42, 32, 26, 0.35)';
      g.lineWidth = 1.5;
      g.stroke();
    }

    // Heavy dark rising damp & moss skirt at base of wall
    const botGrad = g.createLinearGradient(0, h * 0.58, 0, h);
    botGrad.addColorStop(0, 'rgba(34, 40, 26, 0)');
    botGrad.addColorStop(0.55, `rgba(34, 42, 26, ${damp * 0.52})`);
    botGrad.addColorStop(1, `rgba(26, 34, 20, ${damp})`);
    g.fillStyle = botGrad;
    g.fillRect(0, h * 0.58, w, h * 0.42);
  };

  // 1. Weathered Square Bát Tràng Courtyard Brick (gạch bát sân đình / sân chợ quê)
  const courtyardCanvas = makeCanvas(512, 512, (g, w, h) => {
    const r = seededRandom(101);
    g.fillStyle = '#2d241f';
    g.fillRect(0, 0, w, h);
    const rows = 8;
    const cols = 4;
    const bh = h / rows;
    const bw = w / cols;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + off;
        const y = row * bh;
        const v = r();
        const hue = 15 + (v - 0.5) * 12;
        const sat = 30 + (r() - 0.5) * 16;
        const lit = 24 + (v - 0.5) * 12;
        g.fillStyle = `hsl(${hue}, ${sat}%, ${lit}%)`;
        g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        // subtle aged clay mottling + damp grime
        for (let k = 0; k < 14; k++) {
          const isLight = r() > 0.56;
          g.fillStyle = isLight ? 'rgba(205, 165, 130, 0.08)' : 'rgba(18, 13, 11, 0.16)';
          g.fillRect(x + 3 + r() * (bw - 14), y + 3 + r() * (bh - 12), 6 + r() * 22, 4 + r() * 12);
        }
        g.strokeStyle = 'rgba(210, 175, 145, 0.07)';
        g.lineWidth = 1.2;
        g.strokeRect(x + 3, y + 3, bw - 6, bh - 6);
      }
    }
    // damp earthy silt & scattered market leaf debris tint
    for (let m = 0; m < 190; m++) {
      const isMoss = r() > 0.35;
      g.fillStyle = isMoss
        ? `rgba(48, 68, 36, ${0.14 + r() * 0.18})`
        : `rgba(26, 20, 16, ${0.14 + r() * 0.18})`;
      g.beginPath();
      g.arc(r() * w, Math.floor(r() * rows) * bh + (r() - 0.5) * 9, 2 + r() * 6, 0, Math.PI * 2);
      g.fill();
    }
  });
  const courtyardMap = track(makeTex(courtyardCanvas, { repeat: [11, 11], anisotropy: maxAniso }));
  const courtyardNormal = track(makeTex(makeNormalFromCanvas(courtyardCanvas, 2.3), { repeat: [11, 11], linear: true, anisotropy: maxAniso }));

  // 2. Authentic Đường Lâm Herringbone Red Brick Lane (Ngõ gạch nghiêng xương cá)
  const brickPathCanvas = makeCanvas(512, 512, (g, w, h) => {
    const r = seededRandom(808);
    g.fillStyle = '#2b231d';
    g.fillRect(0, 0, w, h);

    // Draw authentic 45° herringbone brick pattern
    const cell = 32;
    const brickL = cell * 1.41;
    const brickW = cell * 0.64;
    for (let gy = -2; gy < h / cell + 2; gy++) {
      for (let gx = -2; gx < w / cell + 2; gx++) {
        const cx = gx * cell + (gy % 2) * (cell * 0.5);
        const cy = gy * cell;
        const dir = (gx + gy) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;
        const v = r();
        const hue = 13 + (v - 0.5) * 11;
        const sat = 36 + r() * 18;
        const lit = 26 + (v - 0.5) * 12;
        g.save();
        g.translate(cx, cy);
        g.rotate(dir);
        g.fillStyle = `hsl(${hue}, ${sat}%, ${lit}%)`;
        g.fillRect(-brickL * 0.5 + 1.5, -brickW * 0.5 + 1.5, brickL - 3, brickW - 3);
        g.fillStyle = r() > 0.5 ? 'rgba(210,165,130,0.08)' : 'rgba(22,14,10,0.16)';
        g.fillRect(-brickL * 0.36, -brickW * 0.3, brickL * 0.55, brickW * 0.45);
        g.restore();
      }
    }
    // Slight mossy & muddy edges at U=0 and U=1 of lane
    const edgeL = g.createLinearGradient(0, 0, w * 0.16, 0);
    edgeL.addColorStop(0, 'rgba(38, 52, 28, 0.72)');
    edgeL.addColorStop(1, 'rgba(38, 52, 28, 0)');
    g.fillStyle = edgeL;
    g.fillRect(0, 0, w * 0.16, h);
    const edgeR = g.createLinearGradient(w, 0, w * 0.84, 0);
    edgeR.addColorStop(0, 'rgba(38, 52, 28, 0.72)');
    edgeR.addColorStop(1, 'rgba(38, 52, 28, 0)');
    g.fillStyle = edgeR;
    g.fillRect(w * 0.84, 0, w * 0.16, h);

    for (let m = 0; m < 150; m++) {
      g.fillStyle = `rgba(48, 70, 36, ${0.12 + r() * 0.16})`;
      g.beginPath();
      g.arc(r() * w, r() * h, 2 + r() * 5, 0, Math.PI * 2);
      g.fill();
    }
  });
  const brickPathMap = track(makeTex(brickPathCanvas, { repeat: [1, 1], anisotropy: maxAniso }));
  const brickPathNormal = track(makeTex(makeNormalFromCanvas(brickPathCanvas, 2.5), { repeat: [1, 1], linear: true, anisotropy: maxAniso }));

  // 3. Weathered Old Mossy Terracotta Fish-Scale Roof Tiles (Ngói mũi hài / ngói di rêu phong)
  const tileCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(202);
    g.fillStyle = '#241410';
    g.fillRect(0, 0, w, h);
    const cols = 10;
    const rows = 10;
    const cw = w / cols;
    const rh = h / rows;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * cw;
        const py = y * rh;
        const offX = (y % 2) * (cw * 0.5);
        const shade = r() * 20;
        const mossTint = r() > 0.72 ? 14 : 0;
        const grad = g.createLinearGradient(px, py, px, py + rh);
        grad.addColorStop(0, `rgb(${78 + shade - mossTint * 0.3}, ${40 + shade * 0.55 + mossTint * 0.8}, ${30 + shade * 0.4})`);
        grad.addColorStop(0.65, `rgb(${62 + shade * 0.7}, ${30 + shade * 0.4 + mossTint * 0.6}, ${22 + shade * 0.3})`);
        grad.addColorStop(1, `rgb(${28 + shade * 0.3}, ${14 + mossTint * 0.3}, ${12})`);
        g.fillStyle = grad;
        g.beginPath();
        g.roundRect(px + offX - cw * 0.5 + 1, py, cw - 1.5, rh + 5, [0, 0, cw * 0.48, cw * 0.48]);
        g.fill();
        g.strokeStyle = 'rgba(12, 6, 4, 0.65)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(px + offX, py + rh - 2, cw * 0.45, 0.08 * Math.PI, 0.92 * Math.PI);
        g.stroke();
      }
    }
    // Natural moss patches growing between aged tiles
    for (let m = 0; m < 85; m++) {
      g.fillStyle = `rgba(54, 72, 34, ${0.18 + r() * 0.25})`;
      g.beginPath();
      g.ellipse(r() * w, r() * h, 4 + r() * 14, 3 + r() * 10, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  });
  const tileMap = track(makeTex(tileCanvas, { repeat: [4.5, 2.5], anisotropy: maxAniso }));
  const tileNormal = track(makeTex(makeNormalFromCanvas(tileCanvas, 3.0), { repeat: [4.5, 2.5], linear: true, anisotropy: maxAniso }));

  // 4. Shaggy Dry Palm Thatch (Mái rạ / lá gồi chợ quê)
  const thatchCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(303);
    g.fillStyle = '#473620';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      const x = r() * w;
      const y = r() * h;
      const len = 16 + r() * 38;
      const lit = 22 + r() * 26;
      g.strokeStyle = `hsl(${34 + r() * 12}, ${34 + r() * 18}%, ${lit}%)`;
      g.lineWidth = 1.2 + r() * 2.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 8, y + len);
      g.stroke();
    }
    for (let row = 0; row < 6; row++) {
      g.fillStyle = 'rgba(20, 14, 8, 0.38)';
      g.fillRect(0, (row * h) / 6, w, 6);
    }
  });
  const thatchMap = track(makeTex(thatchCanvas, { repeat: [3.2, 2.4], anisotropy: maxAniso }));
  const thatchNormal = track(makeTex(makeNormalFromCanvas(thatchCanvas, 2.9), { repeat: [3.2, 2.4], linear: true, anisotropy: maxAniso }));

  // 5. Woven Bamboo (Phên tre đan)
  const weaveCanvas = makeCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#5c4324';
    g.fillRect(0, 0, w, h);
    const step = 16;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const horiz = ((x + y) / step) % 2 === 0;
        g.fillStyle = horiz ? '#96723e' : '#73532a';
        g.fillRect(x + 1, y + 1, step - 2, step - 2);
        g.fillStyle = horiz ? 'rgba(235,205,155,0.18)' : 'rgba(18,10,0,0.28)';
        if (horiz) g.fillRect(x + 1, y + 3, step - 2, 3);
        else g.fillRect(x + 3, y + 1, 3, step - 2);
      }
    }
  });
  const weaveMap = track(makeTex(weaveCanvas, { repeat: [3, 3], anisotropy: maxAniso }));
  const weaveNormal = track(makeTex(makeNormalFromCanvas(weaveCanvas, 2.6), { repeat: [3, 3], linear: true, anisotropy: maxAniso }));

  // 6. Round bamboo winnowing tray (Mẹt tre tròn)
  const metCanvas = makeCanvas(256, 256, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    g.fillStyle = '#8b6a3c';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 8) {
        const alt = ((x + y) / 8) % 2 === 0;
        g.fillStyle = alt ? '#b8945c' : '#967340';
        g.fillRect(x + 0.5, y + 0.5, 7, 7);
      }
    }
    const gr = g.createRadialGradient(cx, cy, w * 0.2, cx, cy, w * 0.5);
    gr.addColorStop(0, 'rgba(255,235,190,0.08)');
    gr.addColorStop(1, 'rgba(42,26,10,0.48)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  const metMap = track(makeTex(metCanvas, { anisotropy: maxAniso }));
  const metNormal = track(makeTex(makeNormalFromCanvas(metCanvas, 2.2), { linear: true, anisotropy: maxAniso }));

  // 7. Timber Wood (Gỗ lim cổ)
  const woodCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(404);
    g.fillStyle = '#3b2518';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      const y = r() * h;
      g.strokeStyle = r() > 0.45 ? 'rgba(98, 62, 38, 0.26)' : 'rgba(16, 10, 6, 0.42)';
      g.lineWidth = 1 + r() * 3;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) {
        g.lineTo(x, y + Math.sin(x * 0.04 + i) * 3);
      }
      g.stroke();
    }
  });
  const woodMap = track(makeTex(woodCanvas, { repeat: [2, 2], anisotropy: maxAniso }));
  const woodNormal = track(makeTex(makeNormalFromCanvas(woodCanvas, 1.8), { repeat: [2, 2], linear: true, anisotropy: maxAniso }));

  // 8. Weathered Aged Yellow-Ochre Limewash Plaster (Tường vôi vàng rêu phong)
  const plasterCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(505);
    g.fillStyle = '#a8926d';
    g.fillRect(0, 0, w, h);
    addWallWeathering(g, w, h, r, { mossStrength: 0.34, dampStrength: 0.58, crackCount: 5 });
  });
  const plasterMap = track(makeTex(plasterCanvas, { repeat: [1.5, 1], anisotropy: maxAniso }));
  const plasterNormal = track(makeTex(makeNormalFromCanvas(plasterCanvas, 1.35), { repeat: [1.5, 1], linear: true, anisotropy: maxAniso }));

  // 9. Weathered Grey-White Limewash Wall (Tường vôi trắng cổ loang rêu như Đình làng)
  const whitewashCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(515);
    g.fillStyle = '#bdb9af';
    g.fillRect(0, 0, w, h);
    addWallWeathering(g, w, h, r, { mossStrength: 0.48, dampStrength: 0.65, crackCount: 7 });
  });
  const whitewashMap = track(makeTex(whitewashCanvas, { repeat: [1.5, 1], anisotropy: maxAniso }));
  const whitewashNormal = track(makeTex(makeNormalFromCanvas(whitewashCanvas, 1.5), { repeat: [1.5, 1], linear: true, anisotropy: maxAniso }));

  // 10. Aged Mossy Granite / Stone Plinth texture (đá xanh rêu phong)
  const stoneCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(611);
    g.fillStyle = '#5c5a54';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 360; i++) {
      const pick = r();
      g.fillStyle =
        pick < 0.35
          ? `rgba(42, 54, 34, ${0.14 + r() * 0.2})`
          : pick < 0.72
          ? `rgba(38, 36, 32, ${0.12 + r() * 0.16})`
          : `rgba(175, 170, 160, ${0.08 + r() * 0.12})`;
      g.beginPath();
      g.ellipse(r() * w, r() * h, 4 + r() * 14, 3 + r() * 10, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  });
  const stoneMap = track(makeTex(stoneCanvas, { repeat: [2, 2], anisotropy: maxAniso }));
  const stoneNormal = track(makeTex(makeNormalFromCanvas(stoneCanvas, 1.8), { repeat: [2, 2], linear: true, anisotropy: maxAniso }));

  // 11. Striped Poly Tarpaulins (Bạt dứa kẻ sọc chợ quê Bắc Bộ)
  const makeTarpCanvas = (stripes: string[], seedNum: number) =>
    makeCanvas(256, 256, (g, w, h) => {
      const r = seededRandom(seedNum);
      const sw = w / 10;
      for (let x = 0; x < 10; x++) {
        g.fillStyle = stripes[x % stripes.length];
        g.fillRect(x * sw, 0, sw + 1, h);
      }
      // Woven poly cross-grid
      g.fillStyle = 'rgba(255,255,255,0.06)';
      for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1.5);
      // Wrinkle/fold creases & light weathering dust
      for (let i = 0; i < 26; i++) {
        const fx = r() * w;
        const grad = g.createLinearGradient(fx - 12, 0, fx + 12, 0);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.5, r() > 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.1)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.fillRect(fx - 12, 0, 24, h);
      }
      // Slight dust/rain darkening near edges
      const dust = g.createLinearGradient(0, h * 0.72, 0, h);
      dust.addColorStop(0, 'rgba(40,34,26,0)');
      dust.addColorStop(1, 'rgba(40,34,26,0.28)');
      g.fillStyle = dust;
      g.fillRect(0, h * 0.72, w, h * 0.28);
    });

  const tarpBlueCanvas = makeTarpCanvas(['#1e4b86', '#215496', '#194175'], 1301);
  const tarpRedWhiteCanvas = makeTarpCanvas(['#9a2c24', '#ccc6bc', '#264d7d', '#ccc6bc'], 1302);
  const tarpBlueOrangeCanvas = makeTarpCanvas(['#c25d27', '#26588c', '#c25d27', '#26588c'], 1303);

  const tarpBlueMap = track(makeTex(tarpBlueCanvas, { anisotropy: maxAniso }));
  const tarpBlueNormal = track(makeTex(makeNormalFromCanvas(tarpBlueCanvas, 1.1), { linear: true, anisotropy: maxAniso }));
  const tarpRedWhiteMap = track(makeTex(tarpRedWhiteCanvas, { anisotropy: maxAniso }));
  const tarpRedWhiteNormal = track(makeTex(makeNormalFromCanvas(tarpRedWhiteCanvas, 1.1), { linear: true, anisotropy: maxAniso }));
  const tarpBlueOrangeMap = track(makeTex(tarpBlueOrangeCanvas, { anisotropy: maxAniso }));
  const tarpBlueOrangeNormal = track(makeTex(makeNormalFromCanvas(tarpBlueOrangeCanvas, 1.1), { linear: true, anisotropy: maxAniso }));

  // 12. Blue-and-White Bát Tràng Ceramic glaze
  const ceramicCanvas = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#e8e3d9';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1f4d8c';
    g.fillStyle = '#1f4d8c';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, 22);
    g.lineTo(w, 22);
    g.moveTo(0, h - 22);
    g.lineTo(w, h - 22);
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const cx = (i + 0.5) * (w / 8);
      g.beginPath();
      g.ellipse(cx, h * 0.52, 14, 34, 0, 0, Math.PI * 2);
      g.lineWidth = 3;
      g.stroke();
      g.beginPath();
      g.arc(cx, h * 0.52, 6, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 16; i++) {
      const cx = (i + 0.5) * (w / 16);
      g.beginPath();
      g.arc(cx, 38, 6, 0, Math.PI);
      g.stroke();
      g.beginPath();
      g.arc(cx, h - 38, 6, Math.PI, Math.PI * 2);
      g.stroke();
    }
  });
  const ceramicMap = track(makeTex(ceramicCanvas, { repeat: [1, 1], anisotropy: maxAniso }));

  // 13. Chiếu cói (sedge mat with traditional red border)
  const sedgeCanvas = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#b99b62';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      g.fillStyle = y % 12 === 0 ? 'rgba(110,80,32,0.24)' : 'rgba(240,220,170,0.2)';
      g.fillRect(0, y, w, 3);
    }
    g.fillStyle = '#8b241d';
    g.fillRect(0, 0, w, 18);
    g.fillRect(0, h - 18, w, 18);
    g.fillStyle = '#d4ad55';
    g.fillRect(0, 18, w, 4);
    g.fillRect(0, h - 22, w, 4);
  });
  const sedgeMap = track(makeTex(sedgeCanvas, { anisotropy: maxAniso }));

  // 14. Lì Xì red-and-gold embossed envelope texture
  const lixiFrontCanvas = makeCanvas(256, 384, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#c82620');
    grad.addColorStop(0.55, '#a61816');
    grad.addColorStop(1, '#7a1010');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#eec45a';
    g.lineWidth = 6;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#bf1e1a';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, 0);
    g.lineTo(w, 82);
    g.quadraticCurveTo(w / 2, 128, 0, 82);
    g.closePath();
    g.fill();
    g.strokeStyle = '#eec45a';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 82);
    g.quadraticCurveTo(w / 2, 128, w, 82);
    g.stroke();
    g.fillStyle = '#eec45a';
    g.beginPath();
    g.arc(w / 2, h * 0.48, 56, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#921412';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(w / 2, h * 0.48, 48, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#921412';
    g.font = 'bold 58px "Playfair Display", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('福', w / 2, h * 0.49);
    g.fillStyle = '#eec45a';
    g.font = '600 22px "Be Vietnam Pro", sans-serif';
    g.fillText('LÌ XÌ TẾT', w / 2, h * 0.78);
  });
  const lixiFrontMap = track(makeTex(lixiFrontCanvas, { anisotropy: maxAniso }));

  // 15. Silk lantern ribbing map
  const lanternCanvas = makeCanvas(256, 128, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ffd49b');
    grad.addColorStop(0.5, '#fff0cc');
    grad.addColorStop(1, '#d88c48');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120, 42, 16, 0.34)';
    g.lineWidth = 3;
    for (let x = 0; x < w; x += 22) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
  });
  const lanternMap = track(makeTex(lanternCanvas, { anisotropy: maxAniso }));

  // 16. Contact shadow & subtle warm light discs
  const aoDiscTex = track(
    makeTex(
      makeCanvas(128, 128, (g, w, h) => {
        const grad = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
        grad.addColorStop(0, 'rgba(10, 8, 8, 0.72)');
        grad.addColorStop(0.55, 'rgba(10, 8, 8, 0.3)');
        grad.addColorStop(1, 'rgba(10, 8, 8, 0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
      })
    )
  );

  const glowDiscTex = track(
    makeTex(
      makeCanvas(128, 128, (g, w, h) => {
        const grad = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
        grad.addColorStop(0, 'rgba(255, 200, 118, 0.38)');
        grad.addColorStop(0.45, 'rgba(255, 148, 68, 0.14)');
        grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
      })
    )
  );

  const softDotTex = track(
    makeTex(
      makeCanvas(64, 64, (g, w, h) => {
        const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.35, 'rgba(255, 224, 168, 0.65)');
        grad.addColorStop(1, 'rgba(255, 180, 90, 0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
      })
    )
  );

  // 17. Earthy winter rural ground grass & soil (muted olive-brown Northern December)
  const grassCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(606);
    g.fillStyle = '#2d3523';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 480; i++) {
      const isDirt = r() > 0.72;
      g.fillStyle = isDirt
        ? `hsl(${28 + r() * 12}, ${22 + r() * 10}%, ${18 + r() * 9}%)`
        : `hsl(${82 + (r() - 0.5) * 28}, ${22 + r() * 12}%, ${16 + r() * 10}%)`;
      g.fillRect(r() * w, r() * h, 4 + r() * 16, 4 + r() * 16);
    }
  });
  const grassMap = track(makeTex(grassCanvas, { repeat: [14, 14], anisotropy: maxAniso }));

  // 18. Exposed old terracotta brick wall (Nhà gạch trần cũ rêu phong)
  const brickWallCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(707);
    g.fillStyle = '#473e36';
    g.fillRect(0, 0, w, h);
    const rows = 12;
    const cols = 6;
    const bh = h / rows;
    const bw = w / cols;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + off;
        const y = row * bh;
        const v = r();
        const lit = 26 + (v - 0.5) * 14;
        g.fillStyle = `hsl(${12 + (r() - 0.5) * 10}, ${38 + r() * 16}%, ${lit}%)`;
        g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
    addWallWeathering(g, w, h, r, { mossStrength: 0.35, dampStrength: 0.52, crackCount: 0 });
  });
  const brickWallMap = track(makeTex(brickWallCanvas, { repeat: [2.2, 1.2], anisotropy: maxAniso }));
  const brickWallNormal = track(makeTex(makeNormalFromCanvas(brickWallCanvas, 2.4), { repeat: [2.2, 1.2], linear: true, anisotropy: maxAniso }));

  // 19. Packed village dirt / laterite lane texture
  const dirtRoadCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(909);
    g.fillStyle = '#5d4f3d';
    g.fillRect(0, 0, w, h);
    const leftEdge = g.createLinearGradient(0, 0, w * 0.18, 0);
    leftEdge.addColorStop(0, 'rgba(42, 54, 30, 0.72)');
    leftEdge.addColorStop(1, 'rgba(42, 54, 30, 0)');
    g.fillStyle = leftEdge;
    g.fillRect(0, 0, w * 0.18, h);
    const rightEdge = g.createLinearGradient(w, 0, w * 0.82, 0);
    rightEdge.addColorStop(0, 'rgba(42, 54, 30, 0.72)');
    rightEdge.addColorStop(1, 'rgba(42, 54, 30, 0)');
    g.fillStyle = rightEdge;
    g.fillRect(w * 0.82, 0, w * 0.18, h);
    for (let i = 0; i < 340; i++) {
      g.fillStyle = r() > 0.5 ? `rgba(155, 132, 102, ${0.12 + r() * 0.14})` : `rgba(42, 32, 24, ${0.14 + r() * 0.2})`;
      g.beginPath();
      g.ellipse(r() * w, r() * h, 3 + r() * 9, 2 + r() * 5, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  });
  const dirtRoadMap = track(makeTex(dirtRoadCanvas, { repeat: [1, 1], anisotropy: maxAniso }));
  const dirtRoadNormal = track(makeTex(makeNormalFromCanvas(dirtRoadCanvas, 1.5), { repeat: [1, 1], linear: true, anisotropy: maxAniso }));

  // 20. Đường Lâm Honeycomb Laterite Stone (Đá ong xứ Đoài — deep brown porous blocks topped with green moss)
  const lateriteCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(1111);
    g.fillStyle = '#362d26';
    g.fillRect(0, 0, w, h);
    const rows = 7;
    const cols = 3;
    const bh = h / rows;
    const bw = w / cols;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + off;
        const y = row * bh;
        const v = r();
        g.fillStyle = `hsl(${18 + (v - 0.5) * 10}, ${32 + r() * 16}%, ${24 + (v - 0.5) * 10}%)`;
        g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        // dense porous honeycomb cavities
        for (let p = 0; p < 28; p++) {
          const px = x + 5 + r() * (bw - 10);
          const py = y + 5 + r() * (bh - 10);
          const pr = 1.6 + r() * 4.2;
          g.fillStyle = r() > 0.25 ? 'rgba(20, 12, 8, 0.62)' : 'rgba(126, 78, 48, 0.25)';
          g.beginPath();
          g.ellipse(px, py, pr, pr * (0.55 + r() * 0.5), r() * Math.PI, 0, Math.PI * 2);
          g.fill();
        }
        if (r() > 0.35) {
          g.fillStyle = `rgba(56, 80, 38, ${0.22 + r() * 0.24})`;
          g.fillRect(x + 3, y + 2, 16 + r() * 38, 5 + r() * 10);
        }
      }
    }
    // Lush dark green moss band along the top & bottom of the stone wall
    const topMoss = g.createLinearGradient(0, 0, 0, h * 0.16);
    topMoss.addColorStop(0, 'rgba(54, 78, 34, 0.72)');
    topMoss.addColorStop(1, 'rgba(54, 78, 34, 0)');
    g.fillStyle = topMoss;
    g.fillRect(0, 0, w, h * 0.16);

    const botMoss = g.createLinearGradient(0, h * 0.68, 0, h);
    botMoss.addColorStop(0, 'rgba(40, 56, 28, 0)');
    botMoss.addColorStop(1, 'rgba(34, 48, 22, 0.56)');
    g.fillStyle = botMoss;
    g.fillRect(0, h * 0.68, w, h * 0.32);
  });
  const lateriteMap = track(makeTex(lateriteCanvas, { repeat: [2, 1], anisotropy: maxAniso }));
  const lateriteNormal = track(makeTex(makeNormalFromCanvas(lateriteCanvas, 3.2), { repeat: [2, 1], linear: true, anisotropy: maxAniso }));

  const makeSignMaterial = (text: string, bg = '#5b1913', fg = '#f2cf74', w = 512, h = 140) => {
    const c = makeCanvas(w, h, (g, cw, ch) => {
      const grad = g.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, bg);
      grad.addColorStop(1, '#32100b');
      g.fillStyle = grad;
      g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#d4aa52';
      g.lineWidth = 7;
      g.strokeRect(8, 8, cw - 16, ch - 16);
      g.lineWidth = 2;
      g.strokeRect(18, 18, cw - 36, ch - 36);
      g.fillStyle = fg;
      g.font = `700 ${Math.round(ch * 0.42)}px "Playfair Display", Georgia, serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, cw / 2, ch / 2 + 2);
    });
    const tex = track(makeTex(c, { anisotropy: maxAniso }));
    return track(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.56,
        metalness: 0.12,
        emissive: new THREE.Color(0x1f0b05),
        emissiveMap: tex,
        emissiveIntensity: 0.18,
      })
    );
  };

  const makeScrollMaterial = (char: string, sub?: string) => {
    const c = makeCanvas(160, 420, (g, cw, ch) => {
      const grad = g.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, '#ae211c');
      grad.addColorStop(1, '#7a1512');
      g.fillStyle = grad;
      g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#dab556';
      g.lineWidth = 5;
      g.strokeRect(10, 12, cw - 20, ch - 24);
      g.fillStyle = '#efd078';
      g.font = 'bold 88px "Playfair Display", Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(char, cw / 2, ch * 0.45);
      if (sub) {
        g.font = '600 24px "Be Vietnam Pro", sans-serif';
        g.fillStyle = '#f2dfb0';
        g.fillText(sub, cw / 2, ch * 0.78);
      }
    });
    const tex = track(makeTex(c, { anisotropy: maxAniso }));
    return track(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.68,
        metalness: 0.08,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(0x280906),
        emissiveMap: tex,
        emissiveIntensity: 0.15,
      })
    );
  };

  return {
    courtyard: track(
      new THREE.MeshStandardMaterial({
        map: courtyardMap,
        normalMap: courtyardNormal,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughness: 0.72,
        metalness: 0.05,
      })
    ),
    grass: track(
      new THREE.MeshStandardMaterial({
        map: grassMap,
        roughness: 0.96,
        metalness: 0.0,
      })
    ),
    stonePlinth: track(
      new THREE.MeshStandardMaterial({
        map: stoneMap,
        normalMap: stoneNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughness: 0.88,
        metalness: 0.04,
      })
    ),
    mossCap: track(
      new THREE.MeshStandardMaterial({
        color: 0x3b4d2a,
        roughness: 0.96,
        metalness: 0.0,
      })
    ),
    woodDark: track(
      new THREE.MeshStandardMaterial({
        map: woodMap,
        normalMap: woodNormal,
        color: 0x452b1d,
        roughness: 0.68,
        metalness: 0.04,
      })
    ),
    woodWarm: track(
      new THREE.MeshStandardMaterial({
        map: woodMap,
        normalMap: woodNormal,
        color: 0x825938,
        roughness: 0.78,
        metalness: 0.02,
      })
    ),
    bamboo: track(
      new THREE.MeshStandardMaterial({
        color: 0xa6854d,
        roughness: 0.64,
        metalness: 0.02,
      })
    ),
    bambooDark: track(
      new THREE.MeshStandardMaterial({
        color: 0x614626,
        roughness: 0.74,
        metalness: 0.02,
      })
    ),
    weave: track(
      new THREE.MeshStandardMaterial({
        map: weaveMap,
        normalMap: weaveNormal,
        normalScale: new THREE.Vector2(1.0, 1.0),
        roughness: 0.88,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    ),
    metTre: track(
      new THREE.MeshStandardMaterial({
        map: metMap,
        normalMap: metNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.86,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    ),
    thatch: track(
      new THREE.MeshStandardMaterial({
        map: thatchMap,
        normalMap: thatchNormal,
        normalScale: new THREE.Vector2(1.35, 1.35),
        roughness: 0.96,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    ),
    tileRoof: track(
      new THREE.MeshStandardMaterial({
        map: tileMap,
        normalMap: tileNormal,
        normalScale: new THREE.Vector2(1.5, 1.5),
        roughness: 0.76,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    ),
    tileRidge: track(
      new THREE.MeshStandardMaterial({
        map: stoneMap,
        normalMap: stoneNormal,
        color: 0x625f58,
        roughness: 0.84,
        metalness: 0.04,
      })
    ),
    plasterWall: track(
      new THREE.MeshStandardMaterial({
        map: plasterMap,
        normalMap: plasterNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.94,
        metalness: 0.0,
      })
    ),
    plasterTrim: track(
      new THREE.MeshStandardMaterial({
        color: 0xc8bc9e,
        roughness: 0.9,
        metalness: 0.0,
      })
    ),
    wallWhitewash: track(
      new THREE.MeshStandardMaterial({
        map: whitewashMap,
        normalMap: whitewashNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.94,
        metalness: 0.0,
      })
    ),
    wallTerracotta: track(
      new THREE.MeshStandardMaterial({
        map: brickWallMap,
        normalMap: brickWallNormal,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughness: 0.94,
        metalness: 0.0,
      })
    ),
    lateriteWall: track(
      new THREE.MeshStandardMaterial({
        map: lateriteMap,
        normalMap: lateriteNormal,
        normalScale: new THREE.Vector2(1.6, 1.6),
        roughness: 0.97,
        metalness: 0.0,
      })
    ),
    wallEarth: track(
      new THREE.MeshStandardMaterial({
        map: plasterMap,
        normalMap: plasterNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        color: 0x8d6c4c,
        roughness: 0.97,
        metalness: 0.0,
      })
    ),
    wallSage: track(
      new THREE.MeshStandardMaterial({
        map: whitewashMap,
        normalMap: whitewashNormal,
        normalScale: new THREE.Vector2(0.6, 0.6),
        color: 0x8d9a86,
        roughness: 0.93,
        metalness: 0.0,
      })
    ),
    tileRoofMoss: track(
      new THREE.MeshStandardMaterial({
        map: tileMap,
        normalMap: tileNormal,
        normalScale: new THREE.Vector2(1.4, 1.4),
        color: 0x6c6855,
        roughness: 0.84,
        metalness: 0.03,
        side: THREE.DoubleSide,
      })
    ),
    tileRoofSlate: track(
      new THREE.MeshStandardMaterial({
        map: tileMap,
        normalMap: tileNormal,
        normalScale: new THREE.Vector2(1.35, 1.35),
        color: 0x525252,
        roughness: 0.78,
        metalness: 0.05,
        side: THREE.DoubleSide,
      })
    ),
    brickPath: track(
      new THREE.MeshStandardMaterial({
        map: brickPathMap,
        normalMap: brickPathNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughness: 0.74,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    ),
    dirtRoad: track(
      new THREE.MeshStandardMaterial({
        map: dirtRoadMap,
        normalMap: dirtRoadNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.95,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    ),
    tarpBlue: track(
      new THREE.MeshStandardMaterial({
        map: tarpBlueMap,
        normalMap: tarpBlueNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.48,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    ),
    tarpRedWhite: track(
      new THREE.MeshStandardMaterial({
        map: tarpRedWhiteMap,
        normalMap: tarpRedWhiteNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.48,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    ),
    tarpBlueOrange: track(
      new THREE.MeshStandardMaterial({
        map: tarpBlueOrangeMap,
        normalMap: tarpBlueOrangeNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.48,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    ),
    bulbGlass: track(
      new THREE.MeshStandardMaterial({
        color: 0xffe8b0,
        emissive: new THREE.Color(0xffb44c),
        emissiveIntensity: 2.2,
        roughness: 0.2,
        metalness: 0.0,
      })
    ),
    bulbSocket: track(
      new THREE.MeshStandardMaterial({
        color: 0x22201e,
        roughness: 0.6,
        metalness: 0.5,
      })
    ),
    wellWater: track(
      new THREE.MeshPhysicalMaterial({
        color: 0x0e2a30,
        roughness: 0.08,
        metalness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      })
    ),
    paddyWater: track(
      new THREE.MeshPhysicalMaterial({
        color: 0x24362f,
        roughness: 0.12,
        metalness: 0.18,
        clearcoat: 0.95,
        clearcoatRoughness: 0.1,
      })
    ),
    hay: track(
      new THREE.MeshStandardMaterial({
        map: thatchMap,
        normalMap: thatchNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        color: 0xb89652,
        roughness: 0.96,
        metalness: 0.0,
      })
    ),
    lacquerRed: track(
      new THREE.MeshStandardMaterial({
        color: 0x7d1e18,
        roughness: 0.36,
        metalness: 0.06,
      })
    ),
    gold: track(
      new THREE.MeshStandardMaterial({
        color: 0xd4aa52,
        roughness: 0.3,
        metalness: 0.85,
      })
    ),
    ceramicBlueWhite: track(
      new THREE.MeshStandardMaterial({
        map: ceramicMap,
        roughness: 0.18,
        metalness: 0.04,
      })
    ),
    celadon: track(
      new THREE.MeshStandardMaterial({
        color: 0x9ab3a6,
        roughness: 0.22,
        metalness: 0.05,
      })
    ),
    clay: track(
      new THREE.MeshStandardMaterial({
        color: 0x8a4e33,
        roughness: 0.82,
        metalness: 0.02,
      })
    ),
    bananaLeaf: track(
      new THREE.MeshStandardMaterial({
        color: 0x356228,
        roughness: 0.56,
        metalness: 0.02,
        side: THREE.DoubleSide,
      })
    ),
    sedgeMat: track(
      new THREE.MeshStandardMaterial({
        map: sedgeMap,
        roughness: 0.86,
        metalness: 0.0,
      })
    ),
    iron: track(
      new THREE.MeshStandardMaterial({
        color: 0x262628,
        roughness: 0.46,
        metalness: 0.72,
      })
    ),
    water: track(
      new THREE.MeshPhysicalMaterial({
        color: 0x162c30,
        roughness: 0.12,
        metalness: 0.16,
        clearcoat: 0.92,
        clearcoatRoughness: 0.1,
      })
    ),
    lanternSilkRed: track(
      new THREE.MeshStandardMaterial({
        map: lanternMap,
        color: 0xd83b2e,
        emissive: new THREE.Color(0xe04224),
        emissiveMap: lanternMap,
        emissiveIntensity: 0.92,
        roughness: 0.68,
      })
    ),
    lanternSilkAmber: track(
      new THREE.MeshStandardMaterial({
        map: lanternMap,
        color: 0xe69838,
        emissive: new THREE.Color(0xe08424),
        emissiveMap: lanternMap,
        emissiveIntensity: 0.95,
        roughness: 0.68,
      })
    ),
    lanternSilkGold: track(
      new THREE.MeshStandardMaterial({
        map: lanternMap,
        color: 0xebbf50,
        emissive: new THREE.Color(0xdfa836),
        emissiveMap: lanternMap,
        emissiveIntensity: 0.9,
        roughness: 0.68,
      })
    ),
    lanternSilkPink: track(
      new THREE.MeshStandardMaterial({
        map: lanternMap,
        color: 0xdc6a84,
        emissive: new THREE.Color(0xcc4b6e),
        emissiveMap: lanternMap,
        emissiveIntensity: 0.82,
        roughness: 0.68,
      })
    ),
    lanternTrim: track(
      new THREE.MeshStandardMaterial({
        color: 0x3b1812,
        roughness: 0.45,
        metalness: 0.3,
      })
    ),
    lixiFront: track(
      new THREE.MeshStandardMaterial({
        map: lixiFrontMap,
        emissive: new THREE.Color(0x961e14),
        emissiveMap: lixiFrontMap,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.22,
      })
    ),
    lixiBack: track(
      new THREE.MeshStandardMaterial({
        color: 0xad1b18,
        emissive: new THREE.Color(0x4a0c0a),
        emissiveIntensity: 0.3,
        roughness: 0.4,
        metalness: 0.16,
      })
    ),
    peachBark: track(
      new THREE.MeshStandardMaterial({
        map: woodMap,
        normalMap: woodNormal,
        color: 0x422d26,
        roughness: 0.9,
        metalness: 0.0,
      })
    ),
    banyanBark: track(
      new THREE.MeshStandardMaterial({
        map: woodMap,
        normalMap: woodNormal,
        color: 0x473d31,
        roughness: 0.94,
        metalness: 0.0,
      })
    ),
    foliageDark: track(
      new THREE.MeshStandardMaterial({
        color: 0x263f22,
        roughness: 0.82,
        metalness: 0.0,
      })
    ),
    foliageMid: track(
      new THREE.MeshStandardMaterial({
        color: 0x35582a,
        roughness: 0.78,
        metalness: 0.0,
      })
    ),
    foliageLight: track(
      new THREE.MeshStandardMaterial({
        color: 0x4c7032,
        roughness: 0.76,
        metalness: 0.0,
      })
    ),
    peachPetal: track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(0x3a1220),
        emissiveIntensity: 0.28,
        roughness: 0.6,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    ),
    maiPetal: track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(0x4f3806),
        emissiveIntensity: 0.3,
        roughness: 0.56,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    ),
    aoDiscTex,
    glowDiscTex,
    softDotTex,
    makeSignMaterial,
    makeScrollMaterial,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

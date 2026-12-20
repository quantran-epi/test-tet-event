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
  woodDark: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  bamboo: THREE.MeshStandardMaterial;
  bambooDark: THREE.MeshStandardMaterial;
  weave: THREE.MeshStandardMaterial;
  thatch: THREE.MeshStandardMaterial;
  tileRoof: THREE.MeshStandardMaterial;
  tileRidge: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  plasterTrim: THREE.MeshStandardMaterial;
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

  // 1. Gạch Bát Tràng courtyard paving (warm terracotta-slate bricks + mossy mortar)
  const courtyardCanvas = makeCanvas(512, 512, (g, w, h) => {
    const r = seededRandom(101);
    g.fillStyle = '#3b322e';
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
        const hue = 18 + (v - 0.5) * 14;
        const sat = 24 + (r() - 0.5) * 12;
        const lit = 26 + (v - 0.5) * 9;
        g.fillStyle = `hsl(${hue}, ${sat}%, ${lit}%)`;
        g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
        // subtle wear & mottling
        for (let k = 0; k < 10; k++) {
          g.fillStyle = r() > 0.5 ? 'rgba(225,190,155,0.06)' : 'rgba(25,18,16,0.12)';
          g.fillRect(x + 4 + r() * (bw - 18), y + 4 + r() * (bh - 14), 8 + r() * 20, 4 + r() * 10);
        }
        // inner highlight bevel
        g.strokeStyle = 'rgba(240,210,175,0.08)';
        g.lineWidth = 1.5;
        g.strokeRect(x + 4, y + 4, bw - 8, bh - 8);
      }
    }
    // subtle moss specks along joints
    for (let m = 0; m < 120; m++) {
      g.fillStyle = `rgba(62, 82, 52, ${0.12 + r() * 0.14})`;
      g.beginPath();
      g.arc(r() * w, Math.floor(r() * rows) * bh + (r() - 0.5) * 6, 2 + r() * 5, 0, Math.PI * 2);
      g.fill();
    }
  });
  const courtyardMap = track(makeTex(courtyardCanvas, { repeat: [12, 12], anisotropy: maxAniso }));
  const courtyardNormal = track(makeTex(makeNormalFromCanvas(courtyardCanvas, 2.1), { repeat: [12, 12], linear: true, anisotropy: maxAniso }));

  // 2. Curved yin-yang roof tiles (Ngói mũi hài / âm dương)
  const tileCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(202);
    g.fillStyle = '#3b1812';
    g.fillRect(0, 0, w, h);
    const cols = 8;
    const rows = 8;
    const cw = w / cols;
    const rh = h / rows;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * cw;
        const py = y * rh;
        const grad = g.createLinearGradient(px, py, px + cw, py + rh);
        const shade = r() * 14;
        grad.addColorStop(0, `rgb(${128 + shade}, ${50 + shade * 0.5}, ${36 + shade * 0.4})`);
        grad.addColorStop(0.55, `rgb(${96 + shade}, ${34 + shade * 0.3}, ${24 + shade * 0.3})`);
        grad.addColorStop(1, `rgb(${54 + shade * 0.4}, ${20}, ${16})`);
        g.fillStyle = grad;
        g.beginPath();
        g.roundRect(px + 1, py, cw - 2, rh + 6, [0, 0, cw * 0.45, cw * 0.45]);
        g.fill();
        // dark overlap shadow under lip
        g.strokeStyle = 'rgba(20, 8, 6, 0.55)';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(px + cw * 0.5, py + rh - 2, cw * 0.46, 0.1 * Math.PI, 0.9 * Math.PI);
        g.stroke();
      }
    }
  });
  const tileMap = track(makeTex(tileCanvas, { repeat: [4, 2.2], anisotropy: maxAniso }));
  const tileNormal = track(makeTex(makeNormalFromCanvas(tileCanvas, 2.8), { repeat: [4, 2.2], linear: true, anisotropy: maxAniso }));

  // 3. Palm Thatch (Mái lá cọ)
  const thatchCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(303);
    g.fillStyle = '#5e4526';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = r() * w;
      const y = r() * h;
      const len = 18 + r() * 34;
      const lit = 30 + r() * 24;
      g.strokeStyle = `hsl(${34 + r() * 10}, ${38 + r() * 18}%, ${lit}%)`;
      g.lineWidth = 1.5 + r() * 2.2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 6, y + len);
      g.stroke();
    }
    for (let row = 0; row < 5; row++) {
      g.fillStyle = 'rgba(30, 18, 8, 0.28)';
      g.fillRect(0, (row * h) / 5, w, 5);
    }
  });
  const thatchMap = track(makeTex(thatchCanvas, { repeat: [3, 2], anisotropy: maxAniso }));
  const thatchNormal = track(makeTex(makeNormalFromCanvas(thatchCanvas, 2.5), { repeat: [3, 2], linear: true, anisotropy: maxAniso }));

  // 4. Woven Bamboo (Phên tre đan)
  const weaveCanvas = makeCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#6f502a';
    g.fillRect(0, 0, w, h);
    const step = 16;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const horiz = ((x + y) / step) % 2 === 0;
        g.fillStyle = horiz ? '#a97d42' : '#855f30';
        g.fillRect(x + 1, y + 1, step - 2, step - 2);
        g.fillStyle = horiz ? 'rgba(255,220,165,0.22)' : 'rgba(20,10,0,0.22)';
        if (horiz) g.fillRect(x + 1, y + 3, step - 2, 3);
        else g.fillRect(x + 3, y + 1, 3, step - 2);
      }
    }
  });
  const weaveMap = track(makeTex(weaveCanvas, { repeat: [3, 3], anisotropy: maxAniso }));
  const weaveNormal = track(makeTex(makeNormalFromCanvas(weaveCanvas, 2.6), { repeat: [3, 3], linear: true, anisotropy: maxAniso }));

  // 5. Timber Wood (Gỗ lim)
  const woodCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(404);
    g.fillStyle = '#4e2f1e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const y = r() * h;
      g.strokeStyle = r() > 0.45 ? 'rgba(120, 74, 42, 0.25)' : 'rgba(26, 13, 8, 0.35)';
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
  const woodNormal = track(makeTex(makeNormalFromCanvas(woodCanvas, 1.5), { repeat: [2, 2], linear: true, anisotropy: maxAniso }));

  // 6. Aged Vietnamese Plaster Wall (Tường vôi vàng)
  const plasterCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(505);
    g.fillStyle = '#b99b6a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      const rad = 12 + r() * 36;
      g.fillStyle = r() > 0.5 ? 'rgba(235,214,170,0.08)' : 'rgba(92,68,42,0.1)';
      g.beginPath();
      g.arc(r() * w, r() * h, rad, 0, Math.PI * 2);
      g.fill();
    }
    // damp stain at bottom
    const grad = g.createLinearGradient(0, h * 0.65, 0, h);
    grad.addColorStop(0, 'rgba(65, 55, 42, 0)');
    grad.addColorStop(1, 'rgba(55, 48, 36, 0.45)');
    g.fillStyle = grad;
    g.fillRect(0, h * 0.65, w, h * 0.35);
  });
  const plasterMap = track(makeTex(plasterCanvas, { repeat: [2, 1], anisotropy: maxAniso }));
  const plasterNormal = track(makeTex(makeNormalFromCanvas(plasterCanvas, 1.1), { repeat: [2, 1], linear: true, anisotropy: maxAniso }));

  // 7. Blue-and-White Bát Tràng Ceramic glaze
  const ceramicCanvas = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#ece8df';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1f4d8c';
    g.fillStyle = '#1f4d8c';
    // top & bottom classic bands
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, 22);
    g.lineTo(w, 22);
    g.moveTo(0, h - 22);
    g.lineTo(w, h - 22);
    g.stroke();
    // lotus petals motif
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
    // cloud scrolls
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

  // 8. Chiếu cói (sedge mat with traditional red border)
  const sedgeCanvas = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#c8aa6c';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      g.fillStyle = y % 12 === 0 ? 'rgba(130,96,42,0.22)' : 'rgba(255,236,185,0.22)';
      g.fillRect(0, y, w, 3);
    }
    // woven crimson end borders
    g.fillStyle = '#9c261f';
    g.fillRect(0, 0, w, 18);
    g.fillRect(0, h - 18, w, 18);
    g.fillStyle = '#e5be62';
    g.fillRect(0, 18, w, 4);
    g.fillRect(0, h - 22, w, 4);
    // center diamond floral weave
    g.strokeStyle = 'rgba(156, 38, 31, 0.55)';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w / 2, 48);
    g.lineTo(w - 48, h / 2);
    g.lineTo(w / 2, h - 48);
    g.lineTo(48, h / 2);
    g.closePath();
    g.stroke();
  });
  const sedgeMap = track(makeTex(sedgeCanvas, { anisotropy: maxAniso }));

  // 9. Lì Xì red-and-gold embossed envelope texture
  const lixiFrontCanvas = makeCanvas(256, 384, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#d62822');
    grad.addColorStop(0.55, '#b81a18');
    grad.addColorStop(1, '#8c1110');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // subtle silk brocade dots
    g.fillStyle = 'rgba(255, 210, 110, 0.08)';
    for (let y = 24; y < h; y += 36) {
      for (let x = 24; x < w; x += 36) {
        g.beginPath();
        g.arc(x + ((y / 36) % 2) * 18, y, 5, 0, Math.PI * 2);
        g.fill();
      }
    }

    // gold ornate border
    g.strokeStyle = '#f4cb63';
    g.lineWidth = 6;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.lineWidth = 2;
    g.strokeRect(24, 24, w - 48, h - 48);

    // top flap curve
    g.fillStyle = '#c9211d';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, 0);
    g.lineTo(w, 82);
    g.quadraticCurveTo(w / 2, 128, 0, 82);
    g.closePath();
    g.fill();
    g.strokeStyle = '#f4cb63';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 82);
    g.quadraticCurveTo(w / 2, 128, w, 82);
    g.stroke();

    // center golden medallion
    g.fillStyle = '#f4cb63';
    g.beginPath();
    g.arc(w / 2, h * 0.48, 56, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#a31614';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(w / 2, h * 0.48, 48, 0, Math.PI * 2);
    g.stroke();

    // calligraphy Phúc
    g.fillStyle = '#9e1312';
    g.font = 'bold 58px "Playfair Display", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('福', w / 2, h * 0.49);

    // bottom festive label
    g.fillStyle = '#f4cb63';
    g.font = '600 22px "Be Vietnam Pro", sans-serif';
    g.fillText('LÌ XÌ TẾT', w / 2, h * 0.78);
  });
  const lixiFrontMap = track(makeTex(lixiFrontCanvas, { anisotropy: maxAniso }));

  // 10. Silk lantern ribbing map
  const lanternCanvas = makeCanvas(256, 128, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ffd49b');
    grad.addColorStop(0.5, '#fff4d6');
    grad.addColorStop(1, '#e89d58');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(130, 50, 20, 0.28)';
    g.lineWidth = 3;
    for (let x = 0; x < w; x += 22) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    g.lineWidth = 1.5;
    for (let y = 0; y < h; y += 18) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  });
  const lanternMap = track(makeTex(lanternCanvas, { anisotropy: maxAniso }));

  // 11. Soft contact shadow & lantern glow discs
  const aoDiscTex = track(
    makeTex(
      makeCanvas(128, 128, (g, w, h) => {
        const grad = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
        grad.addColorStop(0, 'rgba(8, 6, 12, 0.78)');
        grad.addColorStop(0.55, 'rgba(8, 6, 12, 0.35)');
        grad.addColorStop(1, 'rgba(8, 6, 12, 0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
      })
    )
  );

  const glowDiscTex = track(
    makeTex(
      makeCanvas(128, 128, (g, w, h) => {
        const grad = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
        grad.addColorStop(0, 'rgba(255, 198, 118, 0.42)');
        grad.addColorStop(0.45, 'rgba(255, 148, 68, 0.16)');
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

  // Subtle grass / moss earth canvas for outer perimeter
  const grassCanvas = makeCanvas(256, 256, (g, w, h) => {
    const r = seededRandom(606);
    g.fillStyle = '#253122';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `hsl(${92 + (r() - 0.5) * 28}, ${26 + r() * 14}%, ${15 + r() * 10}%)`;
      g.fillRect(r() * w, r() * h, 4 + r() * 14, 4 + r() * 14);
    }
  });
  const grassMap = track(makeTex(grassCanvas, { repeat: [14, 14], anisotropy: maxAniso }));

  const makeSignMaterial = (text: string, bg = '#6b1c15', fg = '#f6d67a', w = 512, h = 140) => {
    const c = makeCanvas(w, h, (g, cw, ch) => {
      const grad = g.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, bg);
      grad.addColorStop(1, '#3d0e0a');
      g.fillStyle = grad;
      g.fillRect(0, 0, cw, ch);
      // gold frame
      g.strokeStyle = '#e6b85c';
      g.lineWidth = 8;
      g.strokeRect(8, 8, cw - 16, ch - 16);
      g.lineWidth = 2;
      g.strokeRect(18, 18, cw - 36, ch - 36);
      // text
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
        roughness: 0.42,
        metalness: 0.18,
        emissive: new THREE.Color(0x2a0f08),
        emissiveMap: tex,
        emissiveIntensity: 0.28,
      })
    );
  };

  const makeScrollMaterial = (char: string, sub?: string) => {
    const c = makeCanvas(160, 420, (g, cw, ch) => {
      const grad = g.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, '#c4211b');
      grad.addColorStop(1, '#8c1512');
      g.fillStyle = grad;
      g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#efc660';
      g.lineWidth = 6;
      g.strokeRect(10, 12, cw - 20, ch - 24);
      // diamond gold ink plate
      g.fillStyle = 'rgba(244, 200, 96, 0.18)';
      g.fillRect(22, 60, cw - 44, ch - 120);
      g.fillStyle = '#f8d573';
      g.font = 'bold 92px "Playfair Display", Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(char, cw / 2, ch * 0.45);
      if (sub) {
        g.font = '600 26px "Be Vietnam Pro", sans-serif';
        g.fillStyle = '#fbe8b0';
        g.fillText(sub, cw / 2, ch * 0.78);
      }
    });
    const tex = track(makeTex(c, { anisotropy: maxAniso }));
    return track(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.62,
        metalness: 0.12,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(0x3a0c08),
        emissiveMap: tex,
        emissiveIntensity: 0.22,
      })
    );
  };

  return {
    courtyard: track(
      new THREE.MeshStandardMaterial({
        map: courtyardMap,
        normalMap: courtyardNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.82,
        metalness: 0.04,
      })
    ),
    grass: track(
      new THREE.MeshStandardMaterial({
        map: grassMap,
        roughness: 0.95,
        metalness: 0.0,
      })
    ),
    stonePlinth: track(
      new THREE.MeshStandardMaterial({
        color: 0x6f6860,
        roughness: 0.88,
        metalness: 0.04,
      })
    ),
    woodDark: track(
      new THREE.MeshStandardMaterial({
        map: woodMap,
        normalMap: woodNormal,
        color: 0x5c3622,
        roughness: 0.58,
        metalness: 0.06,
      })
    ),
    woodWarm: track(
      new THREE.MeshStandardMaterial({
        map: woodMap,
        normalMap: woodNormal,
        color: 0x9e6c40,
        roughness: 0.72,
        metalness: 0.03,
      })
    ),
    bamboo: track(
      new THREE.MeshStandardMaterial({
        color: 0xb99352,
        roughness: 0.55,
        metalness: 0.02,
      })
    ),
    bambooDark: track(
      new THREE.MeshStandardMaterial({
        color: 0x6e4e28,
        roughness: 0.68,
        metalness: 0.02,
      })
    ),
    weave: track(
      new THREE.MeshStandardMaterial({
        map: weaveMap,
        normalMap: weaveNormal,
        normalScale: new THREE.Vector2(1.0, 1.0),
        roughness: 0.86,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    ),
    thatch: track(
      new THREE.MeshStandardMaterial({
        map: thatchMap,
        normalMap: thatchNormal,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughness: 0.94,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    ),
    tileRoof: track(
      new THREE.MeshStandardMaterial({
        map: tileMap,
        normalMap: tileNormal,
        normalScale: new THREE.Vector2(1.3, 1.3),
        roughness: 0.66,
        metalness: 0.08,
        side: THREE.DoubleSide,
      })
    ),
    tileRidge: track(
      new THREE.MeshStandardMaterial({
        color: 0x5e5854,
        roughness: 0.75,
        metalness: 0.08,
      })
    ),
    plasterWall: track(
      new THREE.MeshStandardMaterial({
        map: plasterMap,
        normalMap: plasterNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.92,
        metalness: 0.0,
      })
    ),
    plasterTrim: track(
      new THREE.MeshStandardMaterial({
        color: 0xdccaa6,
        roughness: 0.85,
        metalness: 0.0,
      })
    ),
    lacquerRed: track(
      new THREE.MeshStandardMaterial({
        color: 0x8d1f18,
        roughness: 0.28,
        metalness: 0.08,
      })
    ),
    gold: track(
      new THREE.MeshStandardMaterial({
        color: 0xe6b85c,
        roughness: 0.24,
        metalness: 0.9,
      })
    ),
    ceramicBlueWhite: track(
      new THREE.MeshStandardMaterial({
        map: ceramicMap,
        roughness: 0.16,
        metalness: 0.04,
      })
    ),
    celadon: track(
      new THREE.MeshStandardMaterial({
        color: 0xa2c0b2,
        roughness: 0.2,
        metalness: 0.06,
      })
    ),
    clay: track(
      new THREE.MeshStandardMaterial({
        color: 0x9b5436,
        roughness: 0.76,
        metalness: 0.02,
      })
    ),
    bananaLeaf: track(
      new THREE.MeshStandardMaterial({
        color: 0x3b6e2c,
        roughness: 0.56,
        metalness: 0.02,
        side: THREE.DoubleSide,
      })
    ),
    sedgeMat: track(
      new THREE.MeshStandardMaterial({
        map: sedgeMap,
        roughness: 0.84,
        metalness: 0.0,
      })
    ),
    iron: track(
      new THREE.MeshStandardMaterial({
        color: 0x26262a,
        roughness: 0.42,
        metalness: 0.78,
      })
    ),
    water: track(
      new THREE.MeshPhysicalMaterial({
        color: 0x16333f,
        roughness: 0.14,
        metalness: 0.15,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      })
    ),
    lanternSilkRed: track(
      new THREE.MeshStandardMaterial({
        map: lanternMap,
        color: 0xeb4034,
        emissive: new THREE.Color(0xff4a2b),
        emissiveMap: lanternMap,
        emissiveIntensity: 1.15,
        roughness: 0.65,
      })
    ),
    lanternSilkAmber: track(
      new THREE.MeshStandardMaterial({
        map: lanternMap,
        color: 0xffa642,
        emissive: new THREE.Color(0xff942e),
        emissiveMap: lanternMap,
        emissiveIntensity: 1.2,
        roughness: 0.65,
      })
    ),
    lanternSilkGold: track(
      new THREE.MeshStandardMaterial({
        map: lanternMap,
        color: 0xffd25b,
        emissive: new THREE.Color(0xffbe42),
        emissiveMap: lanternMap,
        emissiveIntensity: 1.15,
        roughness: 0.65,
      })
    ),
    lanternSilkPink: track(
      new THREE.MeshStandardMaterial({
        map: lanternMap,
        color: 0xf46c8e,
        emissive: new THREE.Color(0xf0527c),
        emissiveMap: lanternMap,
        emissiveIntensity: 1.05,
        roughness: 0.65,
      })
    ),
    lanternTrim: track(
      new THREE.MeshStandardMaterial({
        color: 0x4b1a12,
        roughness: 0.4,
        metalness: 0.35,
      })
    ),
    lixiFront: track(
      new THREE.MeshStandardMaterial({
        map: lixiFrontMap,
        emissive: new THREE.Color(0xa62014),
        emissiveMap: lixiFrontMap,
        emissiveIntensity: 0.55,
        roughness: 0.32,
        metalness: 0.25,
      })
    ),
    lixiBack: track(
      new THREE.MeshStandardMaterial({
        color: 0xba1c19,
        emissive: new THREE.Color(0x5a0d0a),
        emissiveIntensity: 0.35,
        roughness: 0.36,
        metalness: 0.18,
      })
    ),
    peachBark: track(
      new THREE.MeshStandardMaterial({
        map: woodMap,
        normalMap: woodNormal,
        color: 0x4a312b,
        roughness: 0.88,
        metalness: 0.0,
      })
    ),
    banyanBark: track(
      new THREE.MeshStandardMaterial({
        map: woodMap,
        normalMap: woodNormal,
        color: 0x524234,
        roughness: 0.92,
        metalness: 0.0,
      })
    ),
    foliageDark: track(
      new THREE.MeshStandardMaterial({
        color: 0x2c4e29,
        roughness: 0.78,
        metalness: 0.0,
      })
    ),
    foliageMid: track(
      new THREE.MeshStandardMaterial({
        color: 0x3d6d34,
        roughness: 0.74,
        metalness: 0.0,
      })
    ),
    foliageLight: track(
      new THREE.MeshStandardMaterial({
        color: 0x5a8c3c,
        roughness: 0.72,
        metalness: 0.0,
      })
    ),
    peachPetal: track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff, // tinted per instance via setColorAt
        emissive: new THREE.Color(0x3a101b),
        emissiveIntensity: 0.32,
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

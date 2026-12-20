import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CAMERA_PRESETS,
  CROWD_PATHS,
  MOOD_CONFIGS,
  STALLS,
  buildLixiSpots,
  type LightingMood,
} from './layout';
import { createTetMaterials } from './materials';
import {
  buildArecaPalm,
  buildBambooGrove,
  buildBanyanTree,
  buildDinhLang,
  buildDistantHouse,
  buildKumquatPot,
  buildLotusPond,
  buildPeachTree,
  buildVillageGate,
  buildVillageHouse,
  createLantern,
} from './architecture';
import { buildMarketStallsAndPeople, createPersonFigure } from './stalls';

export type SceneTapEvent =
  | { type: 'lixi'; index: number; source: 'stall-eave' | 'basket' | 'dao-branch' }
  | { type: 'stall'; index: number };

export interface TetSceneHandle {
  flyToPreset: (presetId: string) => void;
  flyToStall: (index: number) => void;
  setMood: (mood: LightingMood) => void;
  setFireworks: (enabled: boolean) => void;
  setCrowdVisible: (visible: boolean) => void;
  setLixiHidden: (index: number, hidden: boolean) => void;
  resetAllLixi: () => void;
  setPaused: (paused: boolean) => void;
  getState: () => {
    mood: LightingMood;
    fireworks: boolean;
    crowdVisible: boolean;
    activePreset: string;
    cameraPos: [number, number, number];
  };
  dispose: () => void;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _vecA = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

export function mountTetMarketScene(
  container: HTMLElement,
  callbacks: { onTap?: (ev: SceneTapEvent) => void; onPresetArrive?: (presetId: string) => void }
): TetSceneHandle {
  const isSoftwareGl = detectSoftwareGl();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = MOOD_CONFIGS.night.exposure;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const initialMood = MOOD_CONFIGS.night;
  scene.background = new THREE.Color(initialMood.bgColor);
  scene.fog = new THREE.Fog(initialMood.fogColor, initialMood.fogNear, initialMood.fogFar);

  // Studio environment reflections on every device
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = initialMood.envIntensity;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(
    46,
    (container.clientWidth || 1280) / (container.clientHeight || 720),
    0.1,
    260
  );
  const homePreset = CAMERA_PRESETS[0];
  camera.position.set(...homePreset.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...homePreset.target);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.07;
  controls.minDistance = 2.6;
  controls.maxDistance = 42;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.minPolarAngle = 0.25;
  controls.update();

  const mats = createTetMaterials(renderer);

  /* ---------- Sky Dome Shader + Stars + Moon ---------- */
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(initialMood.skyTop) },
    uMidColor: { value: new THREE.Color(initialMood.skyMid) },
    uHorizonColor: { value: new THREE.Color(initialMood.skyHorizon) },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(130, 24, 16),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t1 = smoothstep(-0.08, 0.28, h);
          float t2 = smoothstep(0.24, 0.85, h);
          vec3 col = mix(uHorizonColor, uMidColor, t1);
          col = mix(col, uTopColor, t2);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  scene.add(skyDome);

  // Rich star-filled night sky: 1,800 multi-tinted stars spanning the entire dome
  const starCount = 1800;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xfff1c4),
    new THREE.Color(0xcde2ff),
    new THREE.Color(0xffdcb0),
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const u = Math.random();
    const phi = Math.acos(1 - u * 0.94);
    const r = 86 + Math.random() * 20;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 3.2;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = starPalette[i % starPalette.length];
    const bright = 0.7 + Math.random() * 0.3;
    starColors[i * 3] = c.r * bright;
    starColors[i * 3 + 1] = c.g * bright;
    starColors[i * 3 + 2] = c.b * bright;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      map: mats.softDotTex,
      size: 1.12,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  scene.add(stars);

  // 260 brighter twinkling constellation stars for enchanting depth
  const brightCount = 260;
  const brightPos = new Float32Array(brightCount * 3);
  for (let i = 0; i < brightCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.46;
    const r = 82;
    brightPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    brightPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 4.5;
    brightPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const brightGeo = new THREE.BufferGeometry();
  brightGeo.setAttribute('position', new THREE.BufferAttribute(brightPos, 3));
  const brightStars = new THREE.Points(
    brightGeo,
    new THREE.PointsMaterial({
      map: mats.softDotTex,
      color: 0xfff5dc,
      size: 2.05,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  scene.add(brightStars);

  // Glowing Lunar New Year Moon positioned cleanly high-left, clear of Đình Làng & fireworks
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-16.5, 18.2, -62);
  const moonDisc = new THREE.Mesh(
    new THREE.SphereGeometry(3.3, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff2cf, fog: false })
  );
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.glowDiscTex,
      color: 0xffe4a8,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  moonHalo.scale.set(22, 22, 1);
  moonGroup.add(moonDisc, moonHalo);
  scene.add(moonGroup);

  /* ---------- Lighting Rig (3-point warm/cool contrast) ---------- */
  const hemi = new THREE.HemisphereLight(initialMood.hemiSky, initialMood.hemiGround, initialMood.hemiIntensity);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(initialMood.keyColor, initialMood.keyIntensity);
  keyLight.position.set(...initialMood.keyPos);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -15;
    keyLight.shadow.camera.right = 15;
    keyLight.shadow.camera.top = 15;
    keyLight.shadow.camera.bottom = -15;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(initialMood.rimColor, initialMood.rimIntensity);
  rimLight.position.set(10, 8, -12);
  scene.add(rimLight);

  // Warm lantern point lights (capped at 4 for crisp FPS & SwiftShader efficiency)
  const lanternLights: THREE.PointLight[] = [];
  const lanternLightSpots: Array<[number, number, number]> = [
    [-2.8, 3.0, -0.4],
    [2.6, 3.0, -0.6],
    [0.0, 3.2, -5.8],
    [-3.1, 2.5, 2.1],
  ];
  lanternLightSpots.forEach(([x, y, z]) => {
    const pl = new THREE.PointLight(initialMood.lanternColor, initialMood.lanternIntensity, 13, 1.85);
    pl.position.set(x, y, z);
    scene.add(pl);
    lanternLights.push(pl);
  });

  // Hearth ember flickering point light
  const fireLight = new THREE.PointLight(0xff7220, 7.5, 6.5, 2.0);
  fireLight.position.set(-3.8, 0.8, -0.1);
  scene.add(fireLight);

  /* ---------- Terrain & Courtyard Paving ---------- */
  // Outer village earth / grass extending to horizon fog
  const outerGround = new THREE.Mesh(new THREE.CircleGeometry(96, 40), mats.grass);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.02;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // Main paved Bát Tràng brick market courtyard (expanded for 33 bustling stalls)
  const courtyard = new THREE.Mesh(new THREE.CircleGeometry(18.0, 40), mats.courtyard);
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.position.y = 0.0;
  courtyard.receiveShadow = true;
  scene.add(courtyard);

  // Warm stone border ring around the courtyard
  const borderRing = new THREE.Mesh(new THREE.RingGeometry(17.8, 18.4, 48), mats.stonePlinth);
  borderRing.rotation.x = -Math.PI / 2;
  borderRing.position.y = 0.015;
  scene.add(borderRing);

  // South flagstone walkway leading from Cổng Tam Quan into the market
  const walkway = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 11.4), mats.stonePlinth);
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(0, 0.018, 12.2);
  walkway.receiveShadow = true;
  scene.add(walkway);

  // Soft warm golden light pools projected onto the courtyard under lantern clusters
  const poolGeo = new THREE.PlaneGeometry(4.4, 4.4);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMat = new THREE.MeshBasicMaterial({
    map: mats.glowDiscTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const poolSpots: Array<[number, number]> = [
    [-3.6, -0.4],
    [3.4, -0.8],
    [0.0, -3.2],
    [-2.9, 1.4],
    [0.2, 1.2],
    [-0.2, -6.2],
  ];
  poolSpots.forEach(([px, pz]) => {
    const p = new THREE.Mesh(poolGeo, poolMat);
    p.position.set(px, 0.025, pz);
    scene.add(p);
  });

  /* ---------- Village Architecture & Natural Surroundings ---------- */
  // 1. Hero Đình Làng Bắc Bộ directly behind the market stalls
  const dinhLang = buildDinhLang(mats);
  dinhLang.position.set(0, 0, -9.8);
  scene.add(dinhLang);

  // 2. Southern entrance gate Cổng Tam Quan
  const gate = buildVillageGate(mats);
  gate.position.set(0, 0, 16.6);
  scene.add(gate);

  // 3. Near Village Frame: 10 detailed traditional houses surrounding the expanded market
  const nearHouseConfigs: Array<[number, number, number, number, number, number?]> = [
    [-16.4, -7.2, 0.68, 5.4, 3.4, 2.45],
    [16.2, -7.6, -0.65, 5.4, 3.4, 2.45],
    [-16.8, 1.8, 1.38, 5.0, 3.2, 2.35],
    [16.8, 4.8, -1.42, 4.8, 3.2, 2.35],
    [-13.8, 12.8, 2.22, 5.0, 3.2, 2.4],
    [13.8, 12.6, -2.22, 5.0, 3.2, 2.4],
    [-19.2, -11.8, 0.42, 4.8, 3.0, 2.25],
    [19.4, -12.0, -0.45, 4.8, 3.0, 2.25],
    [-19.8, -2.8, 1.15, 4.6, 3.0, 2.2],
    [19.8, -0.6, -1.18, 4.6, 3.0, 2.2],
  ];
  nearHouseConfigs.forEach(([hx, hz, ry, w, d, wh]) => {
    const h = buildVillageHouse(mats, w, d, wh ?? 2.4);
    h.position.set(hx, 0, hz);
    h.rotation.y = ry;
    scene.add(h);
  });

  // 3b. Continuous rolling hillside terrain + organic tightly clustered village hamlets (true perspective!)
  const getVillageHeight = (x: number, z: number): number => {
    // Keep the expanded market plaza & southern entry valley flat at y = 0
    const distCenter = Math.hypot(x * 0.92, (z - 1.5) * 1.0);
    if (distCenter < 19.5) return 0;
    const ramp = Math.min(1, Math.max(0, (distCenter - 19.5) / 48));
    const northSlope = z < -12 ? Math.min(1, (-z - 12) / 56) : 0;
    const southOpen = z > 10 && Math.abs(x) < 12 ? 0.12 : 1.0;
    const baseRise = (northSlope * 11.2 + ramp * ramp * 5.8) * southOpen;
    const hills =
      (Math.sin(x * 0.085 + 0.5) * 1.45 +
        Math.cos(z * 0.095 - x * 0.04) * 1.2 +
        Math.sin((x + z) * 0.14) * 0.55) *
      ramp *
      southOpen;
    return Math.max(0, baseRise + hills);
  };

  // Sculpted continuous hillside ground mesh wrapping around the entire northern/east/west horizon
  const hillGeo = new THREE.PlaneGeometry(176, 136, 48, 36);
  hillGeo.rotateX(-Math.PI / 2);
  const hPos = hillGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    const vx = hPos.getX(i);
    const vz = hPos.getZ(i) - 36;
    hPos.setZ(i, vz);
    hPos.setY(i, getVillageHeight(vx, vz) - 0.08);
  }
  hillGeo.computeVertexNormals();
  const hillsideMat = new THREE.MeshStandardMaterial({
    color: 0x1a281c,
    roughness: 0.97,
    metalness: 0.0,
  });
  const hillsideMesh = new THREE.Mesh(hillGeo, hillsideMat);
  hillsideMesh.receiveShadow = true;
  scene.add(hillsideMesh);

  // Subtle deterministic PRNG for organic non-uniform Vietnamese hamlet clusters
  let seed = 20250129;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const distantWallMats = [
    new THREE.MeshStandardMaterial({ color: 0x917a5e, roughness: 0.92, metalness: 0.0 }),
    new THREE.MeshStandardMaterial({ color: 0x725f51, roughness: 0.94, metalness: 0.0 }),
    new THREE.MeshStandardMaterial({ color: 0x524852, roughness: 0.95, metalness: 0.0 }),
    new THREE.MeshStandardMaterial({ color: 0x3b3847, roughness: 0.96, metalness: 0.0 }),
  ];
  const winGlowNear = new THREE.MeshBasicMaterial({ color: 0xffc86a });
  const winGlowMid = new THREE.MeshBasicMaterial({ color: 0xffb352 });
  const winGlowFar = new THREE.MeshBasicMaterial({ color: 0xe69f48 });
  const ridgeFoliageMat = new THREE.MeshStandardMaterial({ color: 0x192e1f, roughness: 0.94 });

  // 18 organic hamlet clusters (xóm làng) packed tightly with overlapping eaves & narrow alleys!
  // Perspective shrinks them naturally from near (z ≈ -16) to far horizon (z ≈ -76)
  const hamlets: Array<{ cx: number; cz: number; count: number; spreadX: number; spreadZ: number }> = [
    // Close behind Đình Làng & flanking wings (dense overlapping rooftops!)
    { cx: -11.5, cz: -17.5, count: 5, spreadX: 6.5, spreadZ: 4.2 },
    { cx: 11.2, cz: -18.0, count: 5, spreadX: 6.5, spreadZ: 4.0 },
    { cx: -24.0, cz: -14.5, count: 6, spreadX: 7.5, spreadZ: 5.5 },
    { cx: 24.5, cz: -14.0, count: 6, spreadX: 7.5, spreadZ: 5.5 },
    { cx: -1.2, cz: -23.5, count: 6, spreadX: 8.5, spreadZ: 4.6 },
    // Mid-distance sweeping valley hamlets
    { cx: -20.0, cz: -28.5, count: 7, spreadX: 9.0, spreadZ: 6.0 },
    { cx: 18.5, cz: -29.0, count: 7, spreadX: 9.0, spreadZ: 6.0 },
    { cx: -35.5, cz: -24.0, count: 5, spreadX: 8.0, spreadZ: 6.0 },
    { cx: 36.0, cz: -24.5, count: 5, spreadX: 8.0, spreadZ: 6.0 },
    { cx: -4.5, cz: -36.5, count: 7, spreadX: 10.0, spreadZ: 6.5 },
    { cx: 12.0, cz: -40.0, count: 6, spreadX: 8.5, spreadZ: 6.0 },
    { cx: -25.5, cz: -43.0, count: 6, spreadX: 9.0, spreadZ: 6.0 },
    // Far receding hillside clusters dissolving softly toward the starry horizon
    { cx: -14.0, cz: -54.0, count: 7, spreadX: 11.0, spreadZ: 7.0 },
    { cx: 8.5, cz: -56.5, count: 7, spreadX: 11.5, spreadZ: 7.0 },
    { cx: 30.0, cz: -50.5, count: 5, spreadX: 9.5, spreadZ: 6.5 },
    { cx: -36.0, cz: -50.0, count: 5, spreadX: 9.5, spreadZ: 6.5 },
    { cx: -2.0, cz: -69.0, count: 6, spreadX: 14.0, spreadZ: 6.0 },
    { cx: 22.0, cz: -68.0, count: 5, spreadX: 12.0, spreadZ: 6.0 },
  ];

  const placedHouses: Array<{ x: number; z: number; r: number }> = [];
  hamlets.forEach((hCluster) => {
    for (let i = 0; i < hCluster.count; i++) {
      let hx = 0;
      let hz = 0;
      let ok = false;
      // Tightly pack cottages side-by-side in natural groups (preventing exact overlaps while allowing snug eaves!)
      for (let attempt = 0; attempt < 12; attempt++) {
        const ang = rand() * Math.PI * 2;
        const rad = Math.pow(rand(), 0.72); // denser toward hamlet core
        hx = hCluster.cx + Math.cos(ang) * hCluster.spreadX * rad;
        hz = hCluster.cz + Math.sin(ang) * hCluster.spreadZ * rad;
        // Keep clear of central Đình Làng & front courtyard
        if (Math.hypot(hx * 0.95, hz - 1) < 15.8) continue;
        const tooClose = placedHouses.some((p) => Math.hypot(p.x - hx, p.z - hz) < 3.9);
        if (!tooClose) {
          ok = true;
          break;
        }
      }
      if (!ok) continue;
      placedHouses.push({ x: hx, z: hz, r: 2.2 });

      // True physical scale (NEVER scaled larger far away!) so natural perspective shrinks receding rows
      const dist = Math.hypot(hx, hz);
      const naturalScale = 0.78 + rand() * 0.24;
      const w = (4.1 + rand() * 1.45) * naturalScale;
      const d = (2.6 + rand() * 0.75) * naturalScale;
      const wh = (2.05 + rand() * 0.45) * naturalScale;
      const yGround = getVillageHeight(hx, hz);

      const matTier = dist < 30 ? 0 : dist < 44 ? 1 : dist < 58 ? 2 : 3;
      const gMat = dist < 32 ? winGlowNear : dist < 50 ? winGlowMid : winGlowFar;

      const cottage = buildDistantHouse(mats, w, d, wh, gMat, distantWallMats[matTier]);
      cottage.position.set(hx, yGround, hz);
      // Organic village alley orientation (roughly facing market center with lively variance)
      cottage.rotation.y = Math.atan2(-hx, -hz) + (rand() - 0.5) * 0.65;
      scene.add(cottage);

      // Cozy dark garden trees scattered irregularly between cottages
      if (rand() < 0.68) {
        const side = rand() < 0.5 ? -1 : 1;
        const tx = hx + side * (w * 0.62 + rand() * 1.2);
        const tz = hz + (rand() - 0.5) * 2.4;
        const ty = getVillageHeight(tx, tz);
        const tree = new THREE.Mesh(
          new THREE.SphereGeometry(0.95 + rand() * 0.65, 8, 6),
          ridgeFoliageMat
        );
        tree.scale.set(1.15, 0.9, 1.05);
        tree.position.set(tx, ty + 0.75, tz);
        scene.add(tree);
      }
    }
  });

  // 4. Village Lotus Pond (Ao Sen) on the east flank
  const pond = buildLotusPond(mats);
  pond.position.set(10.6, 0, -1.2);
  scene.add(pond);

  // 5. Ancient Banyan Tree (Cây Đa) framing the northwest corner
  const banyan = buildBanyanTree(mats);
  banyan.position.set(-10.1, 0, -6.4);
  scene.add(banyan);

  // 6. Areca palms (Cây Cau) & Bamboo groves (Bụi Tre) encircling both near & distant village
  const palmSpots: Array<[number, number, number, number]> = [
    [-7.2, -10.8, 6.2, 0.4],
    [7.4, -10.5, 5.8, -0.35],
    [9.4, -9.2, 5.1, 0.25],
    [-10.4, -2.4, 5.9, 0.45],
    [13.4, 1.8, 5.6, -0.38],
    [-6.2, 11.4, 5.2, 0.22],
    [6.1, 11.6, 5.4, -0.24],
    [-14.8, -16.5, 6.4, 0.3],
    [15.2, -16.8, 6.2, -0.28],
    [-1.6, -18.8, 6.8, 0.25],
    [2.8, -19.2, 6.5, -0.32],
    [-19.5, -4.5, 5.8, 0.38],
    [19.6, -4.2, 6.0, -0.34],
  ];
  palmSpots.forEach(([x, z, h, lean]) => {
    const palm = buildArecaPalm(mats, h, lean);
    palm.position.set(x, 0, z);
    scene.add(palm);
  });

  const bambooSpots: Array<[number, number, number]> = [
    [-10.8, -11.6, 1],
    [10.8, -11.2, 2],
    [-15.2, -1.2, 3],
    [15.4, -3.2, 4],
    [-13.8, 7.6, 5],
    [13.6, 8.2, 6],
    [-4.8, -14.2, 7],
    [5.2, -14.2, 8],
    [-8.6, -19.5, 9],
    [9.2, -19.2, 10],
    [-19.2, -13.2, 11],
    [19.4, -12.8, 12],
    [-20.5, 6.8, 13],
    [20.2, 7.2, 14],
  ];
  bambooSpots.forEach(([x, z, seed]) => {
    const grove = buildBambooGrove(mats, seed);
    grove.position.set(x, 0, z);
    scene.add(grove);
  });

  // 7. Decorative Kumquat Pots (Chậu Quất Cảnh) framing Đình Làng stairs & market entry
  const quatSpots: Array<[number, number, number]> = [
    [-2.4, -5.8, 1.05],
    [2.4, -5.8, 1.05],
    [-2.1, 4.4, 0.92],
    [2.1, 4.4, 0.92],
    [-5.8, 3.6, 0.85],
    [5.8, 3.4, 0.85],
  ];
  quatSpots.forEach(([x, z, sc]) => {
    const qp = buildKumquatPot(mats, sc);
    qp.position.set(x, 0, z);
    scene.add(qp);
  });

  /* ---------- Hero Cây Đào Nhật Tân (STALLS[8]) ---------- */
  const daoSpec = STALLS[8];
  const { group: daoGroup, lixiHooks: daoLocalHooks } = buildPeachTree(mats);
  daoGroup.position.set(daoSpec.x, 0, daoSpec.z);
  scene.add(daoGroup);

  // Soft contact shadow under Cây Đào pot
  const daoAo = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4),
    new THREE.MeshBasicMaterial({ map: mats.aoDiscTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  daoAo.rotation.x = -Math.PI / 2;
  daoAo.position.set(daoSpec.x, 0.012, daoSpec.z);
  scene.add(daoAo);

  // Cô Hạnh (cute chibi!) tending the Peach Blossom tree right beside the planter
  const coHanh = createPersonFigure(
    { robeColor: 0xe65c86, pantsColor: 0xf4ecdf, hat: 'bun', scarfColor: 0xf7d26a, flowerClip: true, scale: 1.04 },
    mats
  );
  coHanh.position.set(daoSpec.x - 0.95, 0, daoSpec.z + 0.15);
  coHanh.rotation.y = 1.05;
  scene.add(coHanh);

  // Invisible click proxy for Cây Đào
  const daoProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 0.9, 3.2, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  daoProxy.position.set(daoSpec.x, 1.6, daoSpec.z);
  daoProxy.userData = { type: 'stall', stallIndex: 8 };
  scene.add(daoProxy);

  /* ---------- Market Stalls, Vendors, Strolling Crowd & Gathering Shoppers ---------- */
  const { stallsGroup, vendors, crowdGroup, crowd, shoppers, stallFrontSpots, hearthPositions, hitBoxes } = buildMarketStallsAndPeople(mats);
  scene.add(stallsGroup, crowdGroup);
  hitBoxes.push(daoProxy);

  /* ---------- Overhead Hội An Silk Lantern Garlands ---------- */
  const swayLanterns: Array<{ obj: THREE.Object3D; phase: number; baseRotZ: number }> = [];
  const wireMat = new THREE.LineBasicMaterial({ color: 0x3b2618 });
  const garlandPairs: Array<[[number, number, number], [number, number, number], number]> = [
    [[-4.2, 3.2, -0.6], [4.0, 3.2, -1.6], 7],
    [[-4.6, 3.1, 1.6], [4.6, 3.1, 1.5], 7],
    [[-3.6, 3.6, -5.8], [3.6, 3.6, -5.8], 6],
    [[-4.6, 3.1, 1.6], [-4.2, 3.2, -0.6], 3],
    [[4.6, 3.1, 1.5], [4.0, 3.2, -1.6], 3],
  ];
  const lVariants: Array<'red' | 'amber' | 'gold' | 'pink'> = ['red', 'gold', 'amber', 'pink'];
  let lCounter = 0;

  garlandPairs.forEach(([a, b, count]) => {
    const midX = (a[0] + b[0]) * 0.5;
    const midZ = (a[2] + b[2]) * 0.5;
    const midY = Math.min(a[1], b[1]) - 0.55;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(...a),
      new THREE.Vector3(midX, midY, midZ),
      new THREE.Vector3(...b)
    );
    const wireGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(20));
    scene.add(new THREE.Line(wireGeo, wireMat));

    for (let i = 1; i < count; i++) {
      const t = i / count;
      const pt = curve.getPoint(t);
      const lant = createLantern(mats, lVariants[lCounter % lVariants.length], 0.68);
      lant.position.set(pt.x, pt.y - 0.24, pt.z);
      scene.add(lant);
      swayLanterns.push({ obj: lant, phase: lCounter * 0.85, baseRotZ: 0 });
      lCounter++;
    }
  });

  // Tall bamboo lantern poles anchoring the front garlands cleanly to the ground
  [
    [-4.6, 1.6],
    [4.6, 1.5],
    [-3.6, -5.8],
    [3.6, -5.8],
  ].forEach(([px, pz]) => {
    const h = pz < -4 ? 3.8 : 3.25;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, h, 8), mats.bambooDark);
    pole.position.set(px, h / 2, pz);
    pole.castShadow = true;
    scene.add(pole);
  });

  /* ---------- 12 Interactive 3D Beveled Lì Xì Envelopes ---------- */
  const daoWorldHooks: Array<[number, number, number]> = daoLocalHooks.map(([lx, ly, lz]) => [
    daoSpec.x + lx,
    ly,
    daoSpec.z + lz,
  ]);
  const lixiSpots = buildLixiSpots(daoWorldHooks);
  const lixiGroups: THREE.Group[] = [];
  const lixiHitBoxes: THREE.Object3D[] = [];
  const envGeo = new THREE.BoxGeometry(0.24, 0.34, 0.022);
  const envMats = [
    mats.lixiBack,
    mats.lixiBack,
    mats.lixiBack,
    mats.lixiBack,
    mats.lixiFront,
    mats.lixiFront,
  ];

  lixiSpots.forEach((spot) => {
    const lg = new THREE.Group();
    lg.position.set(spot.x, spot.y, spot.z);
    lg.rotation.y = spot.ry;

    const env = new THREE.Mesh(envGeo, envMats);
    lg.add(env);

    // hanging cord above & gold tassel below
    if (spot.source !== 'basket') {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.24, 4), mats.gold);
      cord.position.y = 0.27;
      lg.add(cord);
    }
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.1, 6), mats.gold);
    tassel.position.y = -0.22;
    lg.add(tassel);

    // Soft golden glint halo behind envelope so it pops unmistakably
    const glint = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.glowDiscTex,
        color: 0xffd56a,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glint.scale.set(0.75, 0.75, 1);
    lg.add(glint);

    // Slightly larger raycast hit box for effortless clicking
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.56, 0.24),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.userData = { type: 'lixi', index: spot.index, source: spot.source };
    lg.add(hit);
    lixiHitBoxes.push(hit);

    scene.add(lg);
    lixiGroups.push(lg);
  });

  /* ---------- Particles: Bánh Chưng Smoke, Falling Peach Petals, Sky Lanterns & Fireworks ---------- */
  // 1. Rising wood smoke above Bánh Chưng hearth
  const hearth = hearthPositions[0] ?? new THREE.Vector3(-3.8, 0.85, -0.1);
  const smokeCount = 26;
  const smokePos = new Float32Array(smokeCount * 3);
  const smokeSeeds = new Float32Array(smokeCount);
  for (let i = 0; i < smokeCount; i++) {
    smokeSeeds[i] = Math.random();
    smokePos[i * 3] = hearth.x;
    smokePos[i * 3 + 1] = hearth.y + smokeSeeds[i] * 2.2;
    smokePos[i * 3 + 2] = hearth.z;
  }
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  const smokePts = new THREE.Points(
    smokeGeo,
    new THREE.PointsMaterial({
      map: mats.softDotTex,
      color: 0xdad2ca,
      size: 0.55,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  scene.add(smokePts);

  // 2. Falling drifting pink peach petals around Cây Đào
  const petalCount = 42;
  const petalPos = new Float32Array(petalCount * 3);
  const petalPhase = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i++) {
    petalPhase[i] = Math.random() * Math.PI * 2;
    petalPos[i * 3] = daoSpec.x + (Math.random() - 0.5) * 3.8;
    petalPos[i * 3 + 1] = 0.2 + Math.random() * 3.4;
    petalPos[i * 3 + 2] = daoSpec.z + (Math.random() - 0.5) * 3.8;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petalPts = new THREE.Points(
    petalGeo,
    new THREE.PointsMaterial({
      map: mats.softDotTex,
      color: 0xffa6c4,
      size: 0.19,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  scene.add(petalPts);

  // 3. Drifting golden sky lanterns (Đèn Trời)
  const skyLanterns: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; speed: number; phase: number }> = [];
  const slGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.34, 8);
  const slMat = new THREE.MeshBasicMaterial({ color: 0xffbe66 });
  for (let i = 0; i < 8; i++) {
    const sl = new THREE.Mesh(slGeo, slMat);
    const bx = (Math.random() - 0.5) * 32;
    const bz = -18 - Math.random() * 16;
    sl.position.set(bx, 6 + Math.random() * 12, bz);
    scene.add(sl);
    skyLanterns.push({ mesh: sl, baseX: bx, baseZ: bz, speed: 0.35 + Math.random() * 0.25, phase: Math.random() * Math.PI * 2 });
  }

  // 4. Distant New Year Fireworks behind Đình Làng
  let fireworksEnabled = true;
  const fwCount = 3;
  interface FireworkBurst {
    points: THREE.Points;
    vel: Float32Array;
    origin: THREE.Vector3;
    age: number;
    life: number;
    color: THREE.Color;
    delay: number;
  }
  const fwColors = [0xffcf5e, 0xff627a, 0x7ae2ff, 0xffa04a];
  const fwBursts: FireworkBurst[] = [];
  const spPerBurst = 56;

  for (let b = 0; b < fwCount; b++) {
    const pos = new Float32Array(spPerBurst * 3);
    const vel = new Float32Array(spPerBurst * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: mats.softDotTex,
      color: fwColors[b % fwColors.length],
      size: 1.15,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    fwBursts.push({
      points: pts,
      vel,
      origin: new THREE.Vector3((b - 1) * 11.5 + 2.5, 15.2 + (b % 2) * 2.2, -34),
      age: 99,
      life: 2.4,
      color: new THREE.Color(fwColors[b % fwColors.length]),
      delay: b * 1.1,
    });
  }

  function resetFirework(fw: FireworkBurst, idx: number) {
    fw.origin.set((idx - 1) * 10.5 + 3.0 + (Math.random() - 0.5) * 3.0, 14.5 + Math.random() * 2.6, -34 - Math.random() * 6);
    fw.age = 0;
    const pos = fw.points.geometry.attributes.position as THREE.BufferAttribute;
    const col = fwColors[Math.floor(Math.random() * fwColors.length)];
    (fw.points.material as THREE.PointsMaterial).color.setHex(col);
    for (let i = 0; i < spPerBurst; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const spd = 2.6 + Math.random() * 3.8;
      fw.vel[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      fw.vel[i * 3 + 1] = Math.cos(phi) * spd;
      fw.vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
      pos.setXYZ(i, fw.origin.x, fw.origin.y, fw.origin.z);
    }
    pos.needsUpdate = true;
  }

  /* ---------- Camera Transition State ---------- */
  let currentMood: LightingMood = 'night';
  let activePreset = 'overview';
  let isTransitioning = false;
  let paused = false;

  controls.addEventListener('start', () => {
    isTransitioning = false;
  });

  function flyToCoords(pos: [number, number, number], target: [number, number, number], presetId: string) {
    _camTargetPos.set(...pos);
    _camTargetLook.set(...target);
    activePreset = presetId;
    isTransitioning = true;
  }

  function flyToPreset(presetId: string) {
    const p = CAMERA_PRESETS.find((x) => x.id === presetId) ?? CAMERA_PRESETS[0];
    flyToCoords(p.pos, p.target, p.id);
  }

  function flyToStall(index: number) {
    const match = CAMERA_PRESETS.find((p) => p.stallIndex === index);
    if (match) {
      flyToCoords(match.pos, match.target, match.id);
      return;
    }
    const st = STALLS[index];
    if (!st) return;
    const fwdX = Math.sin(st.ry);
    const fwdZ = Math.cos(st.ry);
    flyToCoords([st.x + fwdX * 3.3, 2.05, st.z + fwdZ * 3.3], [st.x, 1.05, st.z], st.kind);
  }

  function setMood(mood: LightingMood) {
    currentMood = mood;
    const m = MOOD_CONFIGS[mood];
    skyUniforms.uTopColor.value.setHex(m.skyTop);
    skyUniforms.uMidColor.value.setHex(m.skyMid);
    skyUniforms.uHorizonColor.value.setHex(m.skyHorizon);
    scene.background = new THREE.Color(m.bgColor);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.setHex(m.fogColor);
      scene.fog.near = m.fogNear;
      scene.fog.far = m.fogFar;
    }
    hemi.color.setHex(m.hemiSky);
    hemi.groundColor.setHex(m.hemiGround);
    hemi.intensity = m.hemiIntensity;
    keyLight.color.setHex(m.keyColor);
    keyLight.intensity = m.keyIntensity;
    keyLight.position.set(...m.keyPos);
    rimLight.color.setHex(m.rimColor);
    rimLight.intensity = m.rimIntensity;
    lanternLights.forEach((pl) => {
      pl.color.setHex(m.lanternColor);
      pl.intensity = m.lanternIntensity;
    });
    renderer.toneMappingExposure = m.exposure;
    scene.environmentIntensity = m.envIntensity;
    stars.visible = m.showStars;
    brightStars.visible = m.showStars;
    moonGroup.visible = m.showMoon;
  }

  /* ---------- Pointer Raycasting (Lì xì + Stalls) ---------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downPos = { x: 0, y: 0, t: 0 };

  const onPointerDown = (e: PointerEvent) => {
    downPos = { x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const onPointerUp = (e: PointerEvent) => {
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (moved > 8 || performance.now() - downPos.t > 500) return;

    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);

    // Check visible Lì xì envelopes first (higher priority)
    const activeLixiHits = lixiHitBoxes.filter((h) => h.parent?.visible);
    const lixiHits = raycaster.intersectObjects(activeLixiHits, false);
    if (lixiHits.length > 0) {
      const ud = lixiHits[0].object.userData as { index: number; source: 'stall-eave' | 'basket' | 'dao-branch' };
      callbacks.onTap?.({ type: 'lixi', index: ud.index, source: ud.source });
      return;
    }

    const stallHits = raycaster.intersectObjects(hitBoxes, false);
    if (stallHits.length > 0) {
      const ud = stallHits[0].object.userData as { stallIndex: number };
      callbacks.onTap?.({ type: 'stall', index: ud.stallIndex });
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    if (isSoftwareGl) return; // keep hover raycasting super snappy on software GL
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const activeLixiHits = lixiHitBoxes.filter((h) => h.parent?.visible);
    const hit = raycaster.intersectObjects(activeLixiHits, false).length > 0;
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  /* ---------- Resize Handling ---------- */
  const onResize = () => {
    const w = container.clientWidth || 1280;
    const h = container.clientHeight || 720;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  /* ---------- Main Render Loop with Software-WebGL afterDraw Pacing ---------- */
  let frameId = 0;
  let disposed = false;
  let lastTime = performance.now();
  let elapsed = 0;

  // Trigger initial firework cleanly on the right side of Đình Làng so the moon shines pure
  resetFirework(fwBursts[0], 2);
  fwBursts[0].age = 0.35;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, 80);
    }
  }

  function stepAnimation(dt: number) {
    elapsed += dt;

    // Gentle hearth ember flicker
    fireLight.intensity = 6.2 + Math.sin(elapsed * 8.5) * 1.3 + Math.sin(elapsed * 14.2) * 0.7;

    // Lantern garland gentle sway in night breeze
    for (let i = 0; i < swayLanterns.length; i++) {
      const sl = swayLanterns[i];
      sl.obj.rotation.z = sl.baseRotZ + Math.sin(elapsed * 1.25 + sl.phase) * 0.055;
    }

    // Lì xì envelopes gentle shimmer & sway
    for (let i = 0; i < lixiGroups.length; i++) {
      const lg = lixiGroups[i];
      if (!lg.visible) continue;
      lg.rotation.z = Math.sin(elapsed * 2.1 + i * 0.9) * 0.08;
    }

    // Subtle twinkling stars shimmer
    if (brightStars.visible) {
      (brightStars.material as THREE.PointsMaterial).opacity = 0.78 + Math.sin(elapsed * 2.4) * 0.16;
    }

    // Named & extra chibi vendors subtle breathing idle
    for (let i = 0; i < vendors.length; i++) {
      const v = vendors[i];
      v.group.scale.y = v.baseScale * (1 + Math.sin(elapsed * 2.0 + v.phase) * 0.015);
    }
    coHanh.scale.y = 1.04 * (1 + Math.sin(elapsed * 1.9 + 2.2) * 0.015);

    // Crowd strolling + shoppers dynamically gathering & browsing randomly at stall counters
    if (crowdGroup.visible) {
      for (let i = 0; i < crowd.length; i++) {
        const c = crowd[i];
        const p = CROWD_PATHS[c.pathIndex];
        const t = elapsed * p.speed + p.phase;
        const nx = p.x + Math.cos(t) * p.radius * p.axisX;
        const nz = p.z + Math.sin(t) * p.radius * p.axisZ;
        const dx = -Math.sin(t) * p.radius * p.axisX;
        const dz = Math.cos(t) * p.radius * p.axisZ;
        c.group.position.set(nx, Math.abs(Math.sin(elapsed * 5.2 + i)) * 0.035, nz);
        c.group.rotation.y = Math.atan2(dx, dz);
      }

      for (let i = 0; i < shoppers.length; i++) {
        const sh = shoppers[i];
        if (sh.state === 'browsing') {
          sh.timer -= dt;
          // Cute lively chat/browse sway while standing right in front of the stall counter
          sh.group.position.y = Math.abs(Math.sin(elapsed * 2.8 + sh.phase)) * 0.018;
          const targetYaw = Math.atan2(sh.lookX - sh.group.position.x, sh.lookZ - sh.group.position.z);
          sh.group.rotation.y = targetYaw + Math.sin(elapsed * 1.4 + sh.phase) * 0.14;
          if (sh.timer <= 0 && stallFrontSpots.length > 0) {
            const nextSpotIdx = Math.floor(Math.random() * stallFrontSpots.length);
            const sp = stallFrontSpots[nextSpotIdx];
            const ang = Math.random() * Math.PI * 2;
            const jr = Math.random() * 0.34;
            sh.spotIndex = nextSpotIdx;
            sh.targetX = sp.x + Math.cos(ang) * jr;
            sh.targetZ = sp.z + Math.sin(ang) * jr;
            sh.lookX = sp.lookX;
            sh.lookZ = sp.lookZ;
            sh.state = 'walking';
          }
        } else {
          const dx = sh.targetX - sh.group.position.x;
          const dz = sh.targetZ - sh.group.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.16) {
            sh.group.position.set(sh.targetX, 0, sh.targetZ);
            sh.state = 'browsing';
            sh.timer = 4.0 + Math.random() * 5.5;
          } else {
            const step = Math.min(dist, sh.speed * dt);
            sh.group.position.x += (dx / dist) * step;
            sh.group.position.z += (dz / dist) * step;
            sh.group.position.y = Math.abs(Math.sin(elapsed * 6.2 + sh.phase)) * 0.04;
            sh.group.rotation.y = Math.atan2(dx, dz);
          }
        }
      }
    }

    // Rising Bánh Chưng hearth smoke
    const spArr = smokeGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < smokeCount; i++) {
      let y = spArr.getY(i) + dt * (0.45 + (i % 5) * 0.08);
      if (y > hearth.y + 2.35) y = hearth.y;
      const dy = y - hearth.y;
      spArr.setXYZ(
        i,
        hearth.x + Math.sin(elapsed * 1.1 + i * 0.7) * (0.04 + dy * 0.14),
        y,
        hearth.z + Math.cos(elapsed * 0.9 + i * 0.6) * (0.04 + dy * 0.12)
      );
    }
    spArr.needsUpdate = true;

    // Falling peach blossom petals
    const ppArr = petalGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < petalCount; i++) {
      let y = ppArr.getY(i) - dt * (0.28 + (i % 3) * 0.08);
      if (y < 0.08) y = 3.2 + (i % 5) * 0.18;
      ppArr.setXYZ(
        i,
        ppArr.getX(i) + Math.sin(elapsed * 0.9 + petalPhase[i]) * dt * 0.22,
        y,
        ppArr.getZ(i) + Math.cos(elapsed * 0.75 + petalPhase[i]) * dt * 0.18
      );
    }
    ppArr.needsUpdate = true;

    // Floating sky lanterns
    const showSkyEffects = currentMood !== 'morning';
    for (let i = 0; i < skyLanterns.length; i++) {
      const s = skyLanterns[i];
      s.mesh.visible = showSkyEffects;
      if (!showSkyEffects) continue;
      s.mesh.position.y += dt * s.speed;
      if (s.mesh.position.y > 24) s.mesh.position.y = 5.5;
      s.mesh.position.x = s.baseX + Math.sin(elapsed * 0.35 + s.phase) * 1.6;
    }

    // Fireworks update
    const fwActive = fireworksEnabled && currentMood !== 'morning';
    for (let b = 0; b < fwBursts.length; b++) {
      const fw = fwBursts[b];
      fw.points.visible = fwActive;
      if (!fwActive) continue;
      if (fw.delay > 0) {
        fw.delay -= dt;
        continue;
      }
      fw.age += dt;
      if (fw.age > fw.life + 1.4) {
        resetFirework(fw, b);
      }
      const mat = fw.points.material as THREE.PointsMaterial;
      if (fw.age < fw.life) {
        const progress = fw.age / fw.life;
        mat.opacity = Math.max(0, 1 - progress * progress);
        const pos = fw.points.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < spPerBurst; i++) {
          const vx = fw.vel[i * 3];
          const vy = fw.vel[i * 3 + 1];
          const vz = fw.vel[i * 3 + 2];
          pos.setXYZ(
            i,
            fw.origin.x + vx * fw.age * 0.92,
            fw.origin.y + vy * fw.age * 0.92 - 1.25 * fw.age * fw.age,
            fw.origin.z + vz * fw.age * 0.92
          );
        }
        pos.needsUpdate = true;
      } else {
        mat.opacity = 0;
      }
    }
  }

  function tick() {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (!paused) {
      stepAnimation(dt);
    }

    if (isTransitioning) {
      const lambda = 4.6;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, lambda, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, lambda, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, lambda, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, lambda, dt);
      const dist = _vecA.copy(camera.position).distanceTo(_camTargetPos);
      if (dist < 0.04) {
        camera.position.copy(_camTargetPos);
        controls.target.copy(_camTargetLook);
        isTransitioning = false;
        callbacks.onPresetArrive?.(activePreset);
      }
    }

    controls.update();
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }
  tick();

  return {
    flyToPreset,
    flyToStall,
    setMood,
    setFireworks: (enabled: boolean) => {
      fireworksEnabled = enabled;
    },
    setCrowdVisible: (visible: boolean) => {
      crowdGroup.visible = visible;
    },
    setLixiHidden: (index: number, hidden: boolean) => {
      if (lixiGroups[index]) lixiGroups[index].visible = !hidden;
    },
    resetAllLixi: () => {
      lixiGroups.forEach((lg) => {
        lg.visible = true;
      });
    },
    setPaused: (p: boolean) => {
      paused = p;
    },
    getState: () => ({
      mood: currentMood,
      fireworks: fireworksEnabled,
      crowdVisible: crowdGroup.visible,
      activePreset,
      cameraPos: [camera.position.x, camera.position.y, camera.position.z],
    }),
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      envTex.dispose();
      mats.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}

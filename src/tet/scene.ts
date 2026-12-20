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
import type { VillageActivityState } from './gameplay';
import { createTetMaterials } from './materials';
import {
  buildArecaPalm,
  buildBambooFence,
  buildBambooGrove,
  buildBanyanTree,
  buildBlossomTree,
  buildCayNeu,
  buildDinhLang,
  buildDistantHouse,
  buildHaystack,
  buildKumquatPot,
  buildLateriteGateArch,
  buildLateriteWallRun,
  buildLotusPond,
  buildPathRibbon,
  buildPeachTree,
  buildRicePaddy,
  buildSanDinhCourtyard,
  buildStoneLantern,
  buildVegetablePatch,
  buildVillageGate,
  buildVillageHouse,
  buildVillageWell,
  createBareBulb,
  createLantern,
  type HouseVariant,
} from './architecture';
import {
  animatePersonWalk,
  animateVendorActivity,
  attachVendorProp,
  buildMarketStallsAndPeople,
  createPersonFigure,
  lerpAngle,
  type StallObstacle,
  type VendorAnim,
} from './stalls';
import { disposeChibiCache } from './chibi';
import { buildVillageLife } from './villageLife';
import { buildInterHouseGreenery } from './villageGreenery';
import { buildVillageDetails } from './villageDetails';
import { createMarketChatBubbles, type NpcInteractionMeta } from './chatBubbles';
import {
  updateOpenHouseActors,
  type AnimatedIndoorActor,
  type OpenHouseSceneKind,
} from './openHouses';

export type SceneTapEvent =
  | { type: 'lixi'; index: number; source: 'stall-eave' | 'basket' | 'dao-branch' }
  | { type: 'stall'; index: number }
  | { type: 'dinh-lang' }
  | { type: 'ao-sen' };

export type CameraMode = 'orbit' | 'walk';

export interface SceneGuideTarget {
  kind: 'stall' | 'lixi' | 'dinh-chest' | 'done';
  stallIndex?: number;
  lixiIndex?: number;
}

export interface WalkInputState {
  forward: number;
  strafe: number;
  turn: number;
  sprint?: boolean;
}

export interface TetSceneHandle {
  flyToPreset: (presetId: string) => void;
  flyToStall: (index: number) => void;
  flyToLixi: (index: number) => void;
  flyToLandmark: (landmark: 'dinh-lang' | 'ao-sen') => void;
  setCameraMode: (mode: CameraMode) => void;
  setWalkInput: (input: Partial<WalkInputState>) => void;
  setGuidedTarget: (target: SceneGuideTarget | null) => void;
  setFireflyGuideEnabled: (enabled: boolean) => void;
  setMood: (mood: LightingMood) => void;
  setFireworks: (enabled: boolean) => void;
  setVillageActivities: (activities: VillageActivityState) => void;
  setCrowdVisible: (visible: boolean) => void;
  setLixiHidden: (index: number, hidden: boolean) => void;
  resetAllLixi: () => void;
  setCompletedQuestStalls: (completedIndices: number[]) => void;
  syncPondLanterns: (count: number) => void;
  triggerCelebrationFireworks: () => void;
  triggerFirecrackerSparks: () => void;
  setPaused: (paused: boolean) => void;
  getState: () => {
    mood: LightingMood;
    fireworks: boolean;
    crowdVisible: boolean;
    activePreset: string;
    cameraMode: CameraMode;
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
  callbacks: {
    onTap?: (ev: SceneTapEvent) => void;
    onPresetArrive?: (presetId: string) => void;
    onCameraModeChange?: (mode: CameraMode) => void;
  }
): TetSceneHandle {
  const isSoftwareGl = detectSoftwareGl();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = MOOD_CONFIGS.dusk.exposure;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!isSoftwareGl) {
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
  }
  renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const initialMood = MOOD_CONFIGS.dusk;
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
  controls.dampingFactor = 0.14;
  controls.screenSpacePanning = false;
  controls.zoomSpeed = 1.65;
  controls.panSpeed = 1.35;
  controls.rotateSpeed = 0.85;
  controls.zoomToCursor = true;
  controls.minDistance = 2.6;
  controls.maxDistance = 76;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  controls.minPolarAngle = 0.22;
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
  stars.visible = initialMood.showStars;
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
  brightStars.visible = initialMood.showStars;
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
  moonGroup.visible = initialMood.showMoon;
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

  // Balanced warm market & village fill PointLights (kept tight for silky 60fps PBR shading!)
  const lanternLights: THREE.PointLight[] = [];
  const lanternLightSpots: Array<[number, number, number, number]> = [
    [-2.8, 3.0, -0.4, 16],
    [2.6, 3.0, -0.6, 16],
    [0.0, 3.6, -9.2, 18],
    [-16.8, 3.6, 1.5, 22],
    [16.8, 3.6, 1.5, 22],
  ];
  lanternLightSpots.forEach(([x, y, z, dist]) => {
    const pl = new THREE.PointLight(initialMood.lanternColor, initialMood.lanternIntensity, dist, 1.65);
    pl.position.set(x, y, z);
    scene.add(pl);
    lanternLights.push(pl);
  });

  // Hearth ember flickering point light
  const fireLight = new THREE.PointLight(0xff7220, 7.5, 6.5, 2.0);
  fireLight.position.set(-3.8, 0.8, -0.1);
  scene.add(fireLight);

  /* ---------- Terrain & Courtyard Paving (360° Expanded Countryside) ---------- */
  // Outer village earth / grass extending to horizon fog in ALL directions
  const outerGround = new THREE.Mesh(new THREE.CircleGeometry(142, 48), mats.grass);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.02;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // Continuous 360° rolling hillside terrain height function (wide flat valley for village & rice fields!)
  const getVillageHeight = (x: number, z: number): number => {
    const distCenter = Math.hypot(x * 0.9, z * 0.9);
    if (distCenter < 34) return 0;
    const ramp = Math.min(1, Math.max(0, (distCenter - 34) / 62));
    // Gentle valley rising smoothly on all sides (slightly higher scenic hills north & far flanks)
    const dirBias = z < -18 ? 1.18 : 0.72;
    const baseRise = ramp * ramp * 7.8 * dirBias;
    const hills =
      (Math.sin(x * 0.065 + 0.4) * 1.45 +
        Math.cos(z * 0.07 - x * 0.035) * 1.25 +
        Math.sin((x + z) * 0.11) * 0.55) *
      ramp;
    return Math.max(0, baseRise + hills);
  };

  // Sculpted continuous hillside ground mesh centered evenly around the entire village (all 360°)
  const hillGeo = new THREE.PlaneGeometry(240, 240, 40, 40);
  hillGeo.rotateX(-Math.PI / 2);
  const hPos = hillGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    const vx = hPos.getX(i);
    const vz = hPos.getZ(i);
    hPos.setY(i, getVillageHeight(vx, vz) - 0.06);
  }
  hillGeo.computeVertexNormals();
  const hillsideMat = new THREE.MeshStandardMaterial({
    color: 0x2b3624,
    roughness: 0.96,
    metalness: 0.0,
  });
  const hillsideMesh = new THREE.Mesh(hillGeo, hillsideMat);
  hillsideMesh.receiveShadow = true;
  scene.add(hillsideMesh);

  // Main paved market plaza (circular Bát Tràng brick market court)
  const courtyard = new THREE.Mesh(new THREE.CircleGeometry(10.5, 40), mats.courtyard);
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.position.set(0, 0.008, 0.4);
  courtyard.receiveShadow = true;
  scene.add(courtyard);

  const borderRing = new THREE.Mesh(new THREE.RingGeometry(10.3, 10.85, 44), mats.stonePlinth);
  borderRing.rotation.x = -Math.PI / 2;
  borderRing.position.set(0, 0.015, 0.4);
  scene.add(borderRing);

  // Connected Village Road Network (Đường làng lát gạch & đường đất uốn lượn)
  const roadPaths: Array<{
    pts: Array<[number, number]>;
    width: number;
    mat: THREE.MeshStandardMaterial;
    uvLen: number;
    yOff?: number;
  }> = [
    // Main North-South brick avenue extending far south (6 o'clock!) past Cổng Làng & south hamlets
    {
      pts: [
        [0, 56],
        [0, 40],
        [0, 28],
        [0, 20.4],
        [0, 16.6],
        [0, 10.2],
      ],
      width: 3.4,
      mat: mats.brickPath,
      uvLen: 2.8,
      yOff: 0.028,
    },
    // Connector brick plaza from market north edge straight to Sân Đình entrance
    {
      pts: [
        [0, -4.6],
        [0, -6.4],
      ],
      width: 4.4,
      mat: mats.brickPath,
      uvLen: 2.6,
      yOff: 0.032,
    },
    // West winding village lane extending far west (9 o'clock!) past Giếng Nước, Cây Đa & paddy fields
    {
      pts: [
        [-2.8, -5.8],
        [-6.6, -5.2],
        [-10.6, -4.8],
        [-15.4, -5.6],
        [-24.0, -7.2],
        [-36.0, -5.4],
        [-48.0, -2.5],
        [-58.0, 1.5],
      ],
      width: 2.6,
      mat: mats.dirtRoad,
      uvLen: 3.6,
      yOff: 0.024,
    },
    // East winding village lane extending far east (3 o'clock!) past Ao Sen, east hamlets & paddy fields
    {
      pts: [
        [2.8, -5.8],
        [7.4, -5.4],
        [12.2, -5.6],
        [16.8, -6.2],
        [25.0, -7.0],
        [37.0, -5.0],
        [49.0, -2.0],
        [58.0, 2.0],
      ],
      width: 2.6,
      mat: mats.dirtRoad,
      uvLen: 3.6,
      yOff: 0.024,
    },
    // South outer village ring road linking far East & far West houses outside Cổng Tam Quan
    {
      pts: [
        [-48.0, 18.0],
        [-34.0, 17.0],
        [-22.0, 15.8],
        [-12.5, 18.2],
        [0, 20.4],
        [12.5, 18.2],
        [22.0, 15.8],
        [34.0, 17.0],
        [48.0, 18.0],
      ],
      width: 2.4,
      mat: mats.dirtRoad,
      uvLen: 3.6,
      yOff: 0.022,
    },
    // Far-south cross-paddy country lane linking SE & SW hamlets (6 o'clock vast fields!)
    {
      pts: [
        [-42.0, 38.0],
        [-24.0, 37.5],
        [0, 38.0],
        [24.0, 37.5],
        [42.0, 38.0],
      ],
      width: 2.3,
      mat: mats.dirtRoad,
      uvLen: 3.8,
      yOff: 0.024,
    },
    // West side spur linking south ring road past west cottages up to Cây Đa lane
    {
      pts: [
        [-17.2, 16.2],
        [-16.2, 7.6],
        [-14.8, 1.2],
        [-15.4, -5.6],
      ],
      width: 2.2,
      mat: mats.dirtRoad,
      uvLen: 3.4,
      yOff: 0.022,
    },
    // East side spur linking south ring road past east cottages up to Ao Sen lane
    {
      pts: [
        [17.2, 16.2],
        [16.6, 8.2],
        [15.8, 1.5],
        [16.8, -6.2],
      ],
      width: 2.2,
      mat: mats.dirtRoad,
      uvLen: 3.4,
      yOff: 0.022,
    },
    // Outer West scenic dike lane connecting SW hamlets, paddies & NW lane
    {
      pts: [
        [-36.0, 38.0],
        [-36.0, 18.0],
        [-36.5, 4.0],
        [-36.0, -5.4],
        [-32.5, -18.5],
      ],
      width: 2.2,
      mat: mats.dirtRoad,
      uvLen: 3.6,
      yOff: 0.024,
    },
    // Outer East scenic dike lane connecting SE hamlets, paddies & NE lane
    {
      pts: [
        [36.0, 38.0],
        [36.0, 18.0],
        [36.5, 4.0],
        [37.0, -5.0],
        [32.5, -18.5],
      ],
      width: 2.2,
      mat: mats.dirtRoad,
      uvLen: 3.6,
      yOff: 0.024,
    },
    // North back-village country lane winding behind Đình Làng into northern hills
    {
      pts: [
        [-32.5, -18.5],
        [-18.0, -20.5],
        [-6.5, -22.0],
        [6.5, -22.0],
        [18.0, -20.5],
        [32.5, -18.5],
      ],
      width: 2.3,
      mat: mats.dirtRoad,
      uvLen: 3.6,
      yOff: 0.024,
    },
    // Winding hillside trail ascending into the far north hamlet terraces
    {
      pts: [
        [0, -22.0],
        [-3.5, -31.0],
        [2.5, -42.0],
        [-2.0, -54.0],
        [1.5, -62.0],
      ],
      width: 2.2,
      mat: mats.dirtRoad,
      uvLen: 3.8,
      yOff: 0.028,
    },
  ];

  // Sample road points for house-clearance check so no house ever blocks a village road!
  const roadSamples: Array<[number, number]> = [];
  roadPaths.forEach((rp) => {
    const ribbon = buildPathRibbon(rp.pts, rp.width, rp.mat, getVillageHeight, rp.yOff ?? 0.026, 30, rp.uvLen);
    scene.add(ribbon);
    const curve = new THREE.CatmullRomCurve3(rp.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const steps = Math.max(12, Math.ceil(curve.getLength() / 2.2));
    for (let s = 0; s <= steps; s++) {
      const p = curve.getPoint(s / steps);
      roadSamples.push([p.x, p.z]);
    }
  });
  const isNearRoad = (x: number, z: number, pad = 3.2): boolean =>
    roadSamples.some(([rx, rz]) => Math.hypot(x - rx, z - rz) < pad);

  // Soft warm golden light pools projected onto the courtyard under lantern clusters
  const poolGeo = new THREE.PlaneGeometry(4.4, 4.4);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMat = new THREE.MeshBasicMaterial({
    map: mats.glowDiscTex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const poolSpots: Array<[number, number]> = [
    [-3.6, -0.4],
    [3.4, -0.8],
    [0.0, -3.2],
    [-2.9, 1.4],
    [0.2, 1.2],
    [0.0, -9.2],
    [-7.5, -6.5],
  ];
  poolSpots.forEach(([px, pz]) => {
    const p = new THREE.Mesh(poolGeo, poolMat);
    p.position.set(px, 0.036, pz);
    scene.add(p);
  });

  // Roadside stone lanterns marking path intersections for gentle evening guidance
  [
    [-2.3, 12.6],
    [2.3, 12.6],
    [-11.8, -4.0],
    [12.4, -4.4],
    [-14.6, 5.2],
    [15.2, 5.2],
  ].forEach(([lx, lz]) => {
    const sl = buildStoneLantern(mats, 0.78);
    sl.position.set(lx, 0, lz);
    scene.add(sl);
  });

  /* ---------- Village Architecture: Sân Đình, Cây Đa, Giếng Nước & Diverse Homes ---------- */
  // 1. Dedicated Sân Đình brick courtyard + Trụ Biểu + Lư Hương + Đèn Đá
  const sanDinh = buildSanDinhCourtyard(mats);
  sanDinh.position.set(0, 0, -10.8);
  scene.add(sanDinh);

  // 1b. Hero Đình Làng Bắc Bộ rising proudly at the north end of Sân Đình
  const dinhLang = buildDinhLang(mats);
  dinhLang.position.set(0, 0.08, -12.8);
  scene.add(dinhLang);

  // 1c. Iconic Cây Nêu Ngày Tết rising gracefully on the right side of Sân Đình
  const cayNeu = buildCayNeu(mats);
  cayNeu.group.position.set(5.9, 0.08, -8.2);
  cayNeu.group.rotation.y = -0.35;
  scene.add(cayNeu.group);

  // 2. Southern entrance gate Cổng Tam Quan
  const gate = buildVillageGate(mats);
  gate.position.set(0, 0, 16.6);
  scene.add(gate);

  // 3. Landmark "Cây Đa, Giếng Nước" ensemble beside Sân Đình west wing
  const banyan = buildBanyanTree(mats);
  banyan.position.set(-10.8, 0, -8.8);
  scene.add(banyan);

  const villageWell = buildVillageWell(mats);
  villageWell.position.set(-7.5, 0, -6.5);
  villageWell.rotation.y = 0.55;
  scene.add(villageWell);

  // 4. Village Lotus Pond (Ao Sen) on the east flank
  const pond = buildLotusPond(mats);
  pond.position.set(11.6, 0, -0.4);
  scene.add(pond);

  // 5. Diverse Near Village Houses — spaced cleanly along the village roads, each with unique architectural style & lot props!
  const nearHouseConfigs: Array<{
    x: number;
    z: number;
    ry: number;
    w: number;
    d: number;
    wh: number;
    variant: HouseVariant;
    seed: number;
    openDoor?: OpenHouseSceneKind;
    fence?: { ox: number; oz: number; len: number; ry: number };
    hay?: { ox: number; oz: number };
  }> = [
    // West side facing the west lane & market (all cleared >= 0.8m off every road!)
    { x: -20.8, z: -0.6, ry: 1.42, w: 5.6, d: 3.5, wh: 2.5, variant: 'nha-hai-tang', seed: 1, openDoor: 'dinner' },
    { x: -21.4, z: 6.4, ry: 1.52, w: 5.2, d: 3.4, wh: 2.35, variant: 'nha-tranh', seed: 2, openDoor: 'tea', fence: { ox: 3.0, oz: 1.8, len: 3.6, ry: 1.52 }, hay: { ox: 2.8, oz: -1.8 } },
    { x: -11.4, z: 12.2, ry: 2.15, w: 5.0, d: 3.2, wh: 2.4, variant: 'nha-gach-tran', seed: 3, openDoor: 'banh-chung', fence: { ox: -0.6, oz: 2.5, len: 4.0, ry: 0 } },
    // East side facing the east lane & pond
    { x: 21.4, z: -0.4, ry: -1.45, w: 5.4, d: 3.4, wh: 2.45, variant: 'nha-chu-l', seed: 4 },
    { x: 21.8, z: 6.6, ry: -1.55, w: 5.2, d: 3.3, wh: 2.35, variant: 'ba-gian-tile', seed: 5, openDoor: 'tea', fence: { ox: 0.0, oz: 2.6, len: 4.4, ry: 0 } },
    { x: 11.4, z: 12.4, ry: -2.18, w: 5.0, d: 3.2, wh: 2.35, variant: 'nha-trinh-tuong', seed: 6, openDoor: 'gathering', hay: { ox: -2.8, oz: 1.8 } },
    // Rear north flank framing Sân Đình behind the side walls (generous gaps!)
    { x: -17.4, z: -13.6, ry: 0.58, w: 5.2, d: 3.4, wh: 2.45, variant: 'ba-gian-tile', seed: 7 },
    { x: 17.6, z: -13.4, ry: -0.62, w: 5.4, d: 3.4, wh: 2.4, variant: 'nha-hai-tang', seed: 8, openDoor: 'dinner' },
    // Outer south cottages across the south ring road
    { x: -10.8, z: 24.4, ry: 2.85, w: 4.9, d: 3.2, wh: 2.3, variant: 'nha-tranh', seed: 9, hay: { ox: 3.1, oz: 0.6 } },
    { x: 10.6, z: 24.2, ry: -2.82, w: 5.1, d: 3.2, wh: 2.4, variant: 'nha-gach-tran', seed: 10 },
    // Flanking cottages outside west/east roads
    { x: -27.8, z: 1.8, ry: 1.48, w: 5.0, d: 3.2, wh: 2.35, variant: 'nha-chu-l', seed: 11 },
    { x: 28.2, z: 1.6, ry: -1.48, w: 4.8, d: 3.2, wh: 2.3, variant: 'nha-tranh', seed: 12 },
    // Expanded South-West, South-East, Far-West, and Far-East homes (full 360° village!)
    { x: -28.0, z: 22.8, ry: 3.05, w: 5.2, d: 3.3, wh: 2.35, variant: 'ba-gian-tile', seed: 13, hay: { ox: -3.2, oz: 0.5 } },
    { x: 28.0, z: 22.8, ry: -3.05, w: 5.2, d: 3.3, wh: 2.4, variant: 'nha-hai-tang', seed: 14 },
    { x: -9.5, z: 43.0, ry: 3.1, w: 5.0, d: 3.2, wh: 2.35, variant: 'nha-chu-l', seed: 15 },
    { x: 9.8, z: 43.0, ry: -3.1, w: 5.0, d: 3.2, wh: 2.35, variant: 'nha-tranh', seed: 16, hay: { ox: 3.2, oz: -0.4 } },
    { x: -42.8, z: 2.4, ry: 1.55, w: 5.2, d: 3.4, wh: 2.4, variant: 'nha-gach-tran', seed: 17 },
    { x: 42.8, z: 2.6, ry: -1.55, w: 5.2, d: 3.4, wh: 2.4, variant: 'ba-gian-tile', seed: 18 },
    { x: -42.8, z: 12.0, ry: 1.48, w: 5.0, d: 3.2, wh: 2.35, variant: 'nha-trinh-tuong', seed: 19 },
    { x: 42.8, z: 12.2, ry: -1.48, w: 5.0, d: 3.2, wh: 2.35, variant: 'nha-tranh', seed: 20 },
    { x: -25.8, z: 43.2, ry: 3.0, w: 5.0, d: 3.2, wh: 2.35, variant: 'nha-gach-tran', seed: 21 },
    { x: 26.2, z: 43.2, ry: -3.0, w: 5.2, d: 3.3, wh: 2.4, variant: 'nha-trinh-tuong', seed: 22 },
  ];

  const nearPlaced: Array<{ x: number; z: number }> = [];
  const indoorActors: AnimatedIndoorActor[] = [];
  nearHouseConfigs.forEach((cfg) => {
    const h = buildVillageHouse(
      mats,
      cfg.w,
      cfg.d,
      cfg.wh,
      cfg.variant,
      cfg.seed,
      cfg.openDoor
        ? {
            openDoor: cfg.openDoor,
            onIndoorActors: (actors) => indoorActors.push(...actors),
          }
        : undefined
    );
    const yGround = getVillageHeight(cfg.x, cfg.z);
    h.position.set(cfg.x, yGround, cfg.z);
    h.rotation.y = cfg.ry;
    scene.add(h);
    nearPlaced.push({ x: cfg.x, z: cfg.z });

    if (cfg.fence) {
      const f = buildBambooFence(cfg.fence.len, mats);
      const fx = cfg.x + cfg.fence.ox;
      const fz = cfg.z + cfg.fence.oz;
      f.position.set(fx, getVillageHeight(fx, fz), fz);
      f.rotation.y = cfg.ry + cfg.fence.ry;
      scene.add(f);
    }
    if (cfg.hay) {
      const hy = buildHaystack(mats, 0.9);
      const hx = cfg.x + cfg.hay.ox;
      const hz = cfg.z + cfg.hay.oz;
      hy.position.set(hx, getVillageHeight(hx, hz), hz);
      scene.add(hy);
    }
  });

  // 5a. Planted courtyard & garden Cây Đào (pink peach) and Cây Mai (golden apricot) framing village houses
  const houseYardBlossoms: Array<[number, number, 'dao' | 'mai', number]> = [
    [-19.5, 0.4, 'dao', 1.16],
    [-23.2, -0.6, 'mai', 1.24],
    [-19.8, 3.2, 'mai', 1.12],
    [-19.0, 9.6, 'dao', 1.1],
    [-15.8, 14.2, 'dao', 1.22],
    [-9.0, 13.4, 'mai', 1.14],
    [19.6, 0.5, 'mai', 1.18],
    [22.8, -5.0, 'dao', 1.22],
    [19.5, 3.0, 'dao', 1.12],
    [20.0, 9.4, 'mai', 1.16],
    [9.2, 13.2, 'dao', 1.15],
    [15.8, 14.4, 'mai', 1.2],
    [-20.4, -11.2, 'mai', 1.24],
    [-14.6, -15.4, 'dao', 1.18],
    [20.6, -11.0, 'dao', 1.24],
    [14.8, -15.2, 'mai', 1.18],
    [-13.8, 22.8, 'dao', 1.15],
    [-7.2, 22.4, 'mai', 1.1],
    [7.2, 22.4, 'dao', 1.12],
    [14.0, 22.8, 'mai', 1.18],
    [-27.2, -1.6, 'dao', 1.2],
    [27.6, -1.8, 'mai', 1.22],
    [-24.8, 22.0, 'mai', 1.18],
    [24.8, 22.0, 'dao', 1.18],
    [-6.8, 40.6, 'dao', 1.14],
    [7.0, 40.6, 'mai', 1.14],
    [-39.8, 2.8, 'mai', 1.2],
    [39.8, 2.8, 'dao', 1.2],
    [-39.8, 15.4, 'dao', 1.16],
    [39.8, 15.4, 'mai', 1.16],
    [-22.6, 40.2, 'mai', 1.16],
    [22.8, 40.2, 'dao', 1.16],
    [-4.6, 14.8, 'dao', 1.06],
    [4.6, 14.8, 'mai', 1.06],
  ];
  houseYardBlossoms.forEach(([bx, bz, kind, sc], bi) => {
    if (isNearRoad(bx, bz, 1.85)) return;
    const bt = buildBlossomTree(mats, kind, {
      potted: false,
      scale: sc,
      seed: bi * 13 + 7,
      density: 'rich',
    });
    bt.position.set(bx, getVillageHeight(bx, bz), bz);
    bt.rotation.y = (bi * 1.37) % (Math.PI * 2);
    scene.add(bt);
  });

  // 5b. Household Đường Lâm laterite gate arches (cổng ngõ đá ong) along village lanes
  [
    { x: -17.6, z: -0.5, ry: 1.42 },
    { x: 18.2, z: -0.3, ry: -1.45 },
    { x: -18.5, z: 6.4, ry: 1.52 },
  ].forEach((ga) => {
    const arch = buildLateriteGateArch(mats);
    arch.position.set(ga.x, getVillageHeight(ga.x, ga.z), ga.z);
    arch.rotation.y = ga.ry;
    scene.add(arch);
  });

  // 5b2. Signature Đường Lâm mossy laterite stone lane walls (tường đá ong phủ rêu)
  // Carefully placed outside roads, stalls, and camera spawn sightline.
  [
    { x: -7.8, z: 16.6, len: 5.2, ry: 0, h: 1.18 },
    { x: 7.8, z: 16.6, len: 5.2, ry: 0, h: 1.18 },
    { x: -14.8, z: 10.6, len: 4.8, ry: 1.52, h: 1.24 },
    { x: 15.0, z: 10.4, len: 4.6, ry: -1.52, h: 1.24 },
    { x: -12.8, z: -11.4, len: 4.2, ry: 0.58, h: 1.32 },
    { x: 12.6, z: -10.8, len: 4.0, ry: -0.58, h: 1.32 },
  ].forEach((wCfg) => {
    const wRun = buildLateriteWallRun(wCfg.len, mats, wCfg.h, 0.34);
    wRun.position.set(wCfg.x, getVillageHeight(wCfg.x, wCfg.z), wCfg.z);
    wRun.rotation.y = wCfg.ry;
    scene.add(wRun);
  });

  // 5c. Kitchen garden vegetable beds (luống rau xanh) tucked beside rural homes
  [
    { x: -24.2, z: 7.4, ry: 1.52 },
    { x: 24.4, z: 6.8, ry: -1.55 },
    { x: -11.4, z: 15.8, ry: 0.45 },
    { x: 11.4, z: 15.8, ry: -0.45 },
  ].forEach((vp) => {
    const patch = buildVegetablePatch(mats, 3.0, 1.9);
    patch.position.set(vp.x, getVillageHeight(vp.x, vp.z), vp.z);
    patch.rotation.y = vp.ry;
    scene.add(patch);
  });

  // 5d. Expansive reflective Northern Vietnamese rice paddy fields (ruộng đồng) wrapping all sides!
  const paddyConfigs: Array<{ x: number; z: number; w: number; d: number; ry: number; seed: number; hay?: boolean }> = [
    // Inner outskirts paddies
    { x: -24.5, z: 10.6, w: 7.8, d: 5.2, ry: 0.08, seed: 1, hay: true },
    { x: 25.0, z: 10.2, w: 7.8, d: 5.2, ry: -0.06, seed: 2, hay: true },
    { x: -6.8, z: 26.8, w: 8.6, d: 5.0, ry: 0.04, seed: 3 },
    { x: 6.8, z: 26.8, w: 8.6, d: 5.0, ry: -0.04, seed: 4 },
    // South vast rice fields (6 o'clock flanking main avenue!)
    { x: -12.2, z: 31.8, w: 11.4, d: 6.8, ry: 0.02, seed: 5, hay: true },
    { x: 12.2, z: 31.8, w: 11.4, d: 6.8, ry: -0.02, seed: 6 },
    { x: -24.8, z: 31.2, w: 10.8, d: 6.8, ry: 0.04, seed: 7 },
    { x: 24.8, z: 31.2, w: 10.8, d: 6.8, ry: -0.04, seed: 8, hay: true },
    { x: -14.0, z: 50.0, w: 12.6, d: 7.4, ry: 0.01, seed: 9 },
    { x: 14.0, z: 50.0, w: 12.6, d: 7.4, ry: -0.01, seed: 10 },
    // West vast rice fields (9 o'clock!)
    { x: -45.5, z: 5.8, w: 11.2, d: 6.8, ry: 0.06, seed: 11, hay: true },
    { x: -46.8, z: 25.0, w: 11.6, d: 7.2, ry: 0.03, seed: 12 },
    { x: -29.8, z: 6.2, w: 8.8, d: 5.6, ry: 0.04, seed: 13 },
    { x: -47.2, z: -12.2, w: 11.0, d: 6.8, ry: -0.04, seed: 14, hay: true },
    // East vast rice fields (3 o'clock!)
    { x: 45.5, z: 5.8, w: 11.2, d: 6.8, ry: -0.06, seed: 15, hay: true },
    { x: 46.8, z: 25.0, w: 11.6, d: 7.2, ry: -0.03, seed: 16 },
    { x: 29.8, z: 6.2, w: 8.8, d: 5.6, ry: -0.04, seed: 17 },
    { x: 47.2, z: -12.2, w: 11.0, d: 6.8, ry: 0.04, seed: 18, hay: true },
    // Outer NW & NE valley basins
    { x: -28.0, z: -14.2, w: 8.2, d: 5.2, ry: 0.08, seed: 19 },
    { x: 28.0, z: -14.2, w: 8.2, d: 5.2, ry: -0.08, seed: 20 },
  ];
  paddyConfigs.forEach((rp) => {
    const paddy = buildRicePaddy(mats, rp.w, rp.d, rp.seed);
    paddy.position.set(rp.x, getVillageHeight(rp.x, rp.z), rp.z);
    paddy.rotation.y = rp.ry;
    scene.add(paddy);
    if (rp.hay) {
      const hy = buildHaystack(mats, 0.92);
      const hx = rp.x + (rp.x < 0 ? rp.w * 0.52 : -rp.w * 0.52);
      const hz = rp.z - rp.d * 0.42;
      hy.position.set(hx, getVillageHeight(hx, hz), hz);
      scene.add(hy);
    }
  });

  // 6. Mid-ground & Distant Rolling Hillside Hamlets — spaced apart with varied styles, walls, roofs & gardens!
  let seed = 20250129;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const distantWallPalette = [
    mats.plasterWall,
    mats.wallWhitewash,
    mats.wallTerracotta,
    mats.wallEarth,
    mats.wallSage,
  ];
  const distantRoofPalette = [
    mats.tileRoof,
    mats.tileRoofMoss,
    mats.tileRoofSlate,
    mats.thatch,
  ];
  const distantStyles: Array<'tile' | 'thatch' | 'gable' | 'loft'> = ['tile', 'thatch', 'gable', 'loft'];

  const winGlowNear = new THREE.MeshBasicMaterial({ color: 0xffdf99 });
  const winGlowMid = new THREE.MeshBasicMaterial({ color: 0xffce73 });
  const winGlowFar = new THREE.MeshBasicMaterial({ color: 0xffbc5a });
  const ridgeFoliageMat = new THREE.MeshStandardMaterial({ color: 0x1e3523, roughness: 0.94 });

  // Spread-out hamlet neighborhoods wrapping ALL 360° around the village (12h, 3h, 6h, 9h + diagonals!)
  const hamlets: Array<{ cx: number; cz: number; count: number; spreadX: number; spreadZ: number }> = [
    // North (12h)
    { cx: -16.5, cz: -27.5, count: 4, spreadX: 9.0, spreadZ: 6.0 },
    { cx: 16.0, cz: -28.0, count: 4, spreadX: 9.0, spreadZ: 6.0 },
    { cx: -2.0, cz: -34.0, count: 4, spreadX: 11.0, spreadZ: 6.5 },
    { cx: -28.0, cz: -36.5, count: 4, spreadX: 10.0, spreadZ: 7.0 },
    { cx: 28.0, cz: -37.0, count: 4, spreadX: 10.0, spreadZ: 7.0 },
    { cx: -14.0, cz: -46.5, count: 4, spreadX: 12.0, spreadZ: 7.5 },
    { cx: 14.5, cz: -47.0, count: 4, spreadX: 12.0, spreadZ: 7.5 },
    { cx: 0.0, cz: -58.5, count: 4, spreadX: 14.0, spreadZ: 6.5 },
    // West (9h) & NW/SW
    { cx: -35.0, cz: -19.5, count: 4, spreadX: 9.5, spreadZ: 7.5 },
    { cx: -52.0, cz: -4.0, count: 5, spreadX: 9.5, spreadZ: 10.0 },
    { cx: -58.0, cz: 14.0, count: 5, spreadX: 9.0, spreadZ: 10.5 },
    { cx: -46.0, cz: 36.0, count: 4, spreadX: 10.0, spreadZ: 8.5 },
    { cx: -60.0, cz: -24.0, count: 4, spreadX: 10.0, spreadZ: 8.5 },
    // East (3h) & NE/SE
    { cx: 35.5, cz: -19.0, count: 4, spreadX: 9.5, spreadZ: 7.5 },
    { cx: 52.0, cz: -4.0, count: 5, spreadX: 9.5, spreadZ: 10.0 },
    { cx: 58.0, cz: 14.0, count: 5, spreadX: 9.0, spreadZ: 10.5 },
    { cx: 46.0, cz: 36.0, count: 4, spreadX: 10.0, spreadZ: 8.5 },
    { cx: 60.0, cz: -24.0, count: 4, spreadX: 10.0, spreadZ: 8.5 },
    // South (6h)
    { cx: -28.0, cz: 50.0, count: 4, spreadX: 11.0, spreadZ: 7.5 },
    { cx: 28.0, cz: 50.0, count: 4, spreadX: 11.0, spreadZ: 7.5 },
    { cx: -12.0, cz: 61.0, count: 4, spreadX: 11.0, spreadZ: 6.5 },
    { cx: 12.0, cz: 61.0, count: 4, spreadX: 11.0, spreadZ: 6.5 },
  ];

  const placedHouses: Array<{ x: number; z: number }> = [...nearPlaced];
  hamlets.forEach((hCluster) => {
    for (let i = 0; i < hCluster.count; i++) {
      let hx = 0;
      let hz = 0;
      let ok = false;
      for (let attempt = 0; attempt < 18; attempt++) {
        const ang = rand() * Math.PI * 2;
        const rad = 0.25 + Math.pow(rand(), 0.75) * 0.75;
        hx = hCluster.cx + Math.cos(ang) * hCluster.spreadX * rad;
        hz = hCluster.cz + Math.sin(ang) * hCluster.spreadZ * rad;
        // Keep completely clear of central market, Sân Đình, Cây Đa & Giếng Nước
        if (Math.hypot(hx * 0.9, hz + 2) < 22.5) continue;
        // Keep completely clear of winding village roads (wide margin for roof overhangs!)
        if (isNearRoad(hx, hz, 4.5)) continue;
        // Enforce generous lot separation (no glued-together roofs!)
        const tooClose = placedHouses.some((p) => Math.hypot(p.x - hx, p.z - hz) < 7.6);
        if (!tooClose) {
          ok = true;
          break;
        }
      }
      if (!ok) continue;
      placedHouses.push({ x: hx, z: hz });

      const dist = Math.hypot(hx, hz);
      const naturalScale = 0.8 + rand() * 0.24;
      const w = (4.2 + rand() * 1.4) * naturalScale;
      const d = (2.7 + rand() * 0.75) * naturalScale;
      const wh = (2.05 + rand() * 0.45) * naturalScale;
      const yGround = getVillageHeight(hx, hz);

      const style = distantStyles[Math.floor(rand() * distantStyles.length)];
      const wallMat = distantWallPalette[Math.floor(rand() * distantWallPalette.length)];
      const roofMat =
        style === 'thatch'
          ? mats.thatch
          : style === 'loft'
          ? rand() > 0.5 ? mats.tileRoofSlate : mats.tileRoof
          : distantRoofPalette[Math.floor(rand() * 3)];
      const gMat = dist < 34 ? winGlowNear : dist < 52 ? winGlowMid : winGlowFar;
      const litWindows = rand() > 0.05;

      const cottage = buildDistantHouse(mats, w, d, wh, gMat, wallMat, { style, roofMat, litWindows });
      cottage.position.set(hx, yGround, hz);
      cottage.rotation.y = Math.atan2(-hx, -hz) + (rand() - 0.5) * 0.85;
      scene.add(cottage);

      // Garden trees & festive Tết đào/mai blossoms separating individual village lots
      if (rand() < 0.86) {
        const side = rand() < 0.5 ? -1 : 1;
        const tx = hx + side * (w * 0.72 + 0.9 + rand() * 1.4);
        const tz = hz + (rand() - 0.5) * 2.8;
        if (!isNearRoad(tx, tz, 2.2)) {
          const ty = getVillageHeight(tx, tz);
          if (dist < 62 && rand() < 0.5) {
            const bt = buildBlossomTree(mats, rand() < 0.52 ? 'dao' : 'mai', {
              potted: false,
              scale: 0.94 + rand() * 0.42,
              seed: placedHouses.length * 19 + i,
              density: 'compact',
            });
            bt.position.set(tx, ty, tz);
            bt.rotation.y = rand() * Math.PI * 2;
            scene.add(bt);
          } else {
            const tree = new THREE.Mesh(
              new THREE.DodecahedronGeometry(0.95 + rand() * 0.65, 1),
              ridgeFoliageMat
            );
            tree.scale.set(1.15, 0.88, 1.05);
            tree.position.set(tx, ty + 0.82, tz);
            scene.add(tree);
          }
        }
      }
    }
  });

  // 7. Areca palms (Cây Cau) & Bamboo groves (Bụi Tre) lining village boundaries & paths (clear of roads!)
  const palmSpots: Array<[number, number, number, number]> = [
    [-9.2, -13.4, 6.2, 0.35],
    [9.4, -13.0, 5.8, -0.35],
    [11.2, -9.8, 5.2, 0.25],
    [-12.6, -2.6, 5.9, 0.4],
    [14.2, 2.6, 5.6, -0.38],
    [-6.6, 12.2, 5.4, 0.22],
    [6.6, 12.4, 5.4, -0.24],
    [-16.4, -18.2, 6.4, 0.3],
    [16.8, -18.4, 6.2, -0.28],
    [-3.2, -18.8, 6.8, 0.25],
    [3.4, -19.2, 6.5, -0.32],
    [-23.5, -7.8, 5.8, 0.38],
    [23.8, -7.4, 6.0, -0.34],
  ];
  palmSpots.forEach(([x, z, h, lean]) => {
    const palm = buildArecaPalm(mats, h, lean);
    palm.position.set(x, getVillageHeight(x, z), z);
    scene.add(palm);
  });

  const bambooSpots: Array<[number, number, number]> = [
    [-13.8, -12.6, 1],
    [13.4, -12.2, 2],
    [-18.8, 1.2, 3],
    [18.6, 2.2, 4],
    [-16.8, 9.6, 5],
    [16.8, 10.2, 6],
    [-5.8, -17.8, 7],
    [5.8, -17.8, 8],
    [-11.2, -23.5, 9],
    [11.4, -23.5, 10],
    [-23.8, -14.8, 11],
    [23.8, -14.4, 12],
    [-24.2, 11.2, 13],
    [24.4, 11.4, 14],
  ];
  bambooSpots.forEach(([x, z, seed]) => {
    const grove = buildBambooGrove(mats, seed);
    grove.position.set(x, getVillageHeight(x, z), z);
    scene.add(grove);
  });

  // 7b. Lush inter-house trees, banana clumps, flowering shrubs, palms & jars across near & far homes
  const interHouseGreenery = buildInterHouseGreenery(mats, {
    placedHouses,
    isNearRoad,
    heightAt: getVillageHeight,
    buildArecaPalm,
    buildBambooGrove,
    buildBlossomTree,
  });
  scene.add(interHouseGreenery);

  // 8. Decorative Kumquat Pots (Chậu Quất Cảnh) framing Đình Làng stairs & market entry
  const quatSpots: Array<[number, number, number, number]> = [
    [-2.5, 0.08, -8.6, 1.08],
    [2.5, 0.08, -8.6, 1.08],
    [-2.1, 0, 4.4, 0.92],
    [2.1, 0, 4.4, 0.92],
    [-5.8, 0, 3.6, 0.85],
    [5.8, 0, 3.4, 0.85],
  ];
  quatSpots.forEach(([x, y, z, sc]) => {
    const qp = buildKumquatPot(mats, sc);
    qp.position.set(x, y, z);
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

  // Cô Hạnh tending the Peach Blossom tree right beside the planter
  const coHanh = createPersonFigure(
    {
      robeColor: 0x8e3a48,
      pantsColor: 0x26242a,
      hat: 'bun',
      scarfColor: 0xd0b484,
      flowerClip: true,
      face: 'wink',
      hairStyle: 'side-part',
      outfitStyle: 'floral-tet',
      scale: 0.98,
    },
    mats
  );
  coHanh.position.set(daoSpec.x - 0.95, 0, daoSpec.z + 0.15);
  coHanh.rotation.y = 1.05;
  attachVendorProp(coHanh, 'dao', mats);
  scene.add(coHanh);
  const coHanhAnim: VendorAnim = {
    group: coHanh,
    phase: 2.2,
    baseX: coHanh.position.x,
    baseY: coHanh.position.y,
    baseZ: coHanh.position.z,
    baseRy: coHanh.rotation.y,
    baseScale: 0.98,
    seated: false,
    kind: 'dao',
    label: daoSpec.label,
  };

  // Invisible click proxy for Cây Đào
  const daoProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 0.9, 3.2, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  daoProxy.position.set(daoSpec.x, 1.6, daoSpec.z);
  daoProxy.userData = { type: 'stall', stallIndex: 8 };
  scene.add(daoProxy);

  /* ---------- Market Stalls, Vendors, Strolling Crowd & Gathering Shoppers ---------- */
  const { stallsGroup, vendors, crowdGroup, crowd, shoppers, stallFrontSpots, obstacles, hearthPositions, hitBoxes } = buildMarketStallsAndPeople(mats);
  scene.add(stallsGroup, crowdGroup);
  hitBoxes.push(daoProxy);

  /* ---------- Interactive Landmarks (Đình Làng & Ao Sen) + Sắm Tết Quest Beacons ---------- */
  const dinhProxy = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 4.4, 4.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  dinhProxy.position.set(0, 2.2, -12.8);
  dinhProxy.userData = { landmark: 'dinh-lang' as const };
  scene.add(dinhProxy);

  const pondProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 3.8, 0.9, 14),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  pondProxy.position.set(11.6, 0.45, -0.4);
  pondProxy.scale.set(1.15, 1, 0.85);
  pondProxy.userData = { landmark: 'ao-sen' as const };
  scene.add(pondProxy);

  const landmarkHitBoxes: THREE.Object3D[] = [dinhProxy, pondProxy];

  // Subtle floating golden lotus beacons hovering above the 5 Sắm Tết stalls
  const questBeaconIndices = [0, 1, 2, 3, 8];
  const questBeacons = new Map<number, { group: THREE.Group; baseY: number; phase: number }>();
  const beaconDiamondGeo = new THREE.OctahedronGeometry(0.14, 0);
  const beaconRingGeo = new THREE.TorusGeometry(0.22, 0.022, 8, 20);
  const beaconGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffd76a,
    emissive: 0xffaa22,
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.4,
  });
  for (let i = 0; i < questBeaconIndices.length; i++) {
    const idx = questBeaconIndices[i];
    const st = STALLS[idx];
    if (!st) continue;
    const bg = new THREE.Group();
    const baseY = idx === 8 ? 3.55 : 2.68;
    bg.position.set(st.x, baseY, st.z);

    const gem = new THREE.Mesh(beaconDiamondGeo, beaconGoldMat);
    gem.scale.set(0.85, 1.35, 0.85);
    bg.add(gem);

    const ring = new THREE.Mesh(beaconRingGeo, beaconGoldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.14;
    bg.add(ring);

    scene.add(bg);
    questBeacons.set(idx, { group: bg, baseY, phase: i * 1.1 });
  }

  // Dynamic Floating Đèn Hoa Đăng lanterns released onto Ao Sen
  interface PondLantern {
    group: THREE.Group;
    angle: number;
    radiusX: number;
    radiusZ: number;
    speed: number;
    phase: number;
  }
  const pondLanternGroup = new THREE.Group();
  pondLanternGroup.position.set(11.6, 0.055, -0.4);
  scene.add(pondLanternGroup);
  const pondLanterns: PondLantern[] = [];
  const lanternBaseGeo = new THREE.CylinderGeometry(0.13, 0.1, 0.04, 8);
  const lanternPetalGeo = new THREE.ConeGeometry(0.14, 0.14, 6, 1, true);
  const lanternFlameGeo = new THREE.ConeGeometry(0.038, 0.09, 6);
  const lanternBaseMat = new THREE.MeshStandardMaterial({
    color: 0xd48e2a,
    roughness: 0.45,
    metalness: 0.2,
  });
  const lanternPetalColors = [0xff7799, 0xffb347, 0xff6b57, 0xffd166];
  const lanternPetalMats = lanternPetalColors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 0.95,
        roughness: 0.45,
        side: THREE.DoubleSide,
      })
  );
  const lanternFlameMat = new THREE.MeshBasicMaterial({ color: 0xfff0b3 });

  function createPondLanternMesh(index: number): THREE.Group {
    const g = new THREE.Group();
    const base = new THREE.Mesh(lanternBaseGeo, lanternBaseMat);
    g.add(base);

    const petalMat = lanternPetalMats[index % lanternPetalMats.length];
    const petals = new THREE.Mesh(lanternPetalGeo, petalMat);
    petals.rotation.x = Math.PI;
    petals.position.y = 0.085;
    g.add(petals);

    const flame = new THREE.Mesh(lanternFlameGeo, lanternFlameMat);
    flame.position.y = 0.08;
    g.add(flame);

    if (index < 6) {
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: mats.glowDiscTex,
          color: lanternPetalColors[index % lanternPetalColors.length],
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.scale.set(0.7, 0.7, 1);
      halo.position.y = 0.1;
      g.add(halo);
    }
    return g;
  }

  function syncPondLanterns(targetCount: number) {
    const clamped = Math.max(0, Math.min(24, Math.floor(targetCount)));
    while (pondLanterns.length < clamped) {
      const idx = pondLanterns.length;
      const g = createPondLanternMesh(idx);
      const angle = idx * 2.39996;
      const radiusX = 0.65 + ((idx * 37) % 100) / 100 * 2.05;
      const radiusZ = 0.5 + ((idx * 53) % 100) / 100 * 1.45;
      g.position.set(Math.cos(angle) * radiusX, 0, Math.sin(angle) * radiusZ);
      pondLanternGroup.add(g);
      pondLanterns.push({
        group: g,
        angle,
        radiusX,
        radiusZ,
        speed: (idx % 2 === 0 ? 1 : -1) * (0.08 + (idx % 4) * 0.025),
        phase: idx * 0.85,
      });
    }
    while (pondLanterns.length > clamped) {
      const removed = pondLanterns.pop();
      if (removed) pondLanternGroup.remove(removed.group);
    }
  }

  // Add village well & Cây Đa trunk as solid obstacles in the market perimeter
  const extraObstacleList: StallObstacle[] = [
    ...obstacles,
    { x: -7.5, z: -6.5, hw: 1.05, hd: 1.05, ry: 0, radius: 1.5 }, // Giếng nước
    { x: -10.8, z: -8.8, hw: 1.4, hd: 1.4, ry: 0, radius: 2.0 }, // Cây đa trunk
  ];

  // Zero-allocation oriented bounding-box push-out keeping NPCs clear of stall counters & trees
  const _push = { x: 0, z: 0 };
  const resolveStallPushOut = (x: number, z: number, pad = 0.16): boolean => {
    _push.x = x;
    _push.z = z;
    let hit = false;
    for (let i = 0; i < extraObstacleList.length; i++) {
      const ob = extraObstacleList[i];
      const dx = _push.x - ob.x;
      const dz = _push.z - ob.z;
      const broad = ob.radius + pad;
      if (dx * dx + dz * dz > broad * broad) continue;

      const cos = Math.cos(-ob.ry);
      const sin = Math.sin(-ob.ry);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      const hx = ob.hw + pad;
      const hz = ob.hd + pad;
      if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
        hit = true;
        const penX = hx - Math.abs(lx);
        const penZ = hz - Math.abs(lz);
        let nlx = lx;
        let nlz = lz;
        if (penX < penZ) {
          nlx = lx >= 0 ? hx : -hx;
        } else {
          nlz = lz >= 0 ? hz : -hz;
        }
        const cosB = Math.cos(ob.ry);
        const sinB = Math.sin(ob.ry);
        _push.x = ob.x + nlx * cosB - nlz * sinB;
        _push.z = ob.z + nlx * sinB + nlz * cosB;
      }
    }
    return hit;
  };

  // Clamp initial shopper spawns cleanly outside obstacles
  shoppers.forEach((sh) => {
    if (resolveStallPushOut(sh.group.position.x, sh.group.position.z, 0.2)) {
      sh.group.position.x = _push.x;
      sh.group.position.z = _push.z;
      sh.targetX = _push.x;
      sh.targetZ = _push.z;
    }
  });

  interface SteerState {
    vx: number;
    vz: number;
    slideSign: 1 | -1;
    blockedTime: number;
    walkTime: number;
  }

  // Smooth predictive lookahead steering + velocity damping (zero frame-to-frame oscillation)
  const steerAndMove = (
    curX: number,
    curZ: number,
    desX: number,
    desZ: number,
    speed: number,
    dt: number,
    st: SteerState
  ): { nx: number; nz: number; ds: number } => {
    const look = 0.55;
    let steerX = desX;
    let steerZ = desZ;

    // Probe straight ahead; if blocked, try persistent slideSide first, then alternate angles
    if (resolveStallPushOut(curX + desX * look, curZ + desZ * look, 0.18)) {
      const hitPx = _push.x - (curX + desX * look);
      const hitPz = _push.z - (curZ + desZ * look);
      const s = st.slideSign;
      const candAngles = [s * 0.72, s * 1.25, -s * 0.72, -s * 1.25, s * 1.75];
      let found = false;
      for (let a = 0; a < candAngles.length; a++) {
        const ang = candAngles[a];
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const tx = desX * ca - desZ * sa;
        const tz = desX * sa + desZ * ca;
        if (!resolveStallPushOut(curX + tx * look, curZ + tz * look, 0.16)) {
          steerX = tx;
          steerZ = tz;
          if (ang * s < 0) st.slideSign = (-s) as 1 | -1;
          found = true;
          break;
        }
      }
      if (!found) {
        // Slide tangentially along obstacle surface normal
        const pm = Math.hypot(hitPx, hitPz) || 1;
        steerX = -hitPz * s / pm;
        steerZ = hitPx * s / pm;
      }
    }

    const tvx = steerX * speed;
    const tvz = steerZ * speed;
    const smooth = Math.min(1, dt * 8.5);
    st.vx += (tvx - st.vx) * smooth;
    st.vz += (tvz - st.vz) * smooth;

    const nextX = curX + st.vx * dt;
    const nextZ = curZ + st.vz * dt;
    resolveStallPushOut(nextX, nextZ, 0.16);
    const nx = _push.x;
    const nz = _push.z;
    const ds = Math.hypot(nx - curX, nz - curZ);
    st.walkTime += dt;
    if (ds < speed * dt * 0.18) {
      st.blockedTime += dt;
      if (st.blockedTime > 0.65) {
        st.slideSign = (-st.slideSign) as 1 | -1;
        st.blockedTime = 0;
      }
    } else {
      st.blockedTime = 0;
    }
    return { nx, nz, ds };
  };

  /* ---------- Market Stalls & Surrounding Village Life (NPCs, Hearths, Sweepers, Cyclists) ---------- */
  const villageLife = buildVillageLife(mats, getVillageHeight);
  scene.add(villageLife.propsGroup, villageLife.peopleGroup);
  villageLife.hearthLights.forEach((hl) => scene.add(hl));

  /* ---------- Rich Authentic Vietnamese Village Micro-Details ---------- */
  const villageDetails = buildVillageDetails(mats, getVillageHeight);
  scene.add(villageDetails.group);

  /* ---------- Subtle Random Vietnamese Speech Bubbles (max 3 active + interactive Walk mode click bubble) ---------- */
  const chatBubbles = createMarketChatBubbles(
    [
      { anchor: coHanh, kind: 'dao', label: daoSpec.label },
      ...vendors.map((v) => ({ anchor: v.group, kind: v.kind, label: v.label })),
    ],
    shoppers.map((sh) => ({
      anchor: sh.group,
      getContext: () => ({ browsing: sh.state === 'browsing', kind: sh.stallKind, label: sh.stallLabel }),
    }))
  );
  scene.add(chatBubbles.group);

  // Tag every NPC root (vendors, shoppers, crowd, villageLife & outerCorners) for Walk mode click interaction
  coHanh.userData.npcInteraction = {
    role: 'vendor',
    stallKind: 'dao',
    stallLabel: daoSpec.label,
  } satisfies NpcInteractionMeta;
  for (let i = 0; i < vendors.length; i++) {
    const v = vendors[i];
    v.group.userData.npcInteraction = {
      role: 'vendor',
      stallKind: v.kind,
      stallLabel: v.label,
    } satisfies NpcInteractionMeta;
  }
  for (let i = 0; i < shoppers.length; i++) {
    shoppers[i].group.userData.npcInteraction = { role: 'shopper' } satisfies NpcInteractionMeta;
  }
  for (let i = 0; i < crowd.length; i++) {
    crowd[i].group.userData.npcInteraction = { role: 'villager' } satisfies NpcInteractionMeta;
  }
  villageLife.peopleGroup.traverse((obj) => {
    if (obj.userData?.limbs && !obj.userData.npcInteraction) {
      const parentName = (obj.parent?.name ?? '').toLowerCase();
      const isElder = parentName.includes('elder') || parentName.includes('taichi');
      const isKid =
        parentName.includes('kid') ||
        (obj.scale && obj.scale.y > 0 && obj.scale.y < 0.84);
      const isCyclist = (obj.parent?.children?.length ?? 0) >= 3 && obj.parent?.rotation && obj.parent !== villageLife.peopleGroup && obj.parent.children.length <= 8 && parentName === '';
      obj.userData.npcInteraction = {
        role: isElder ? 'elder' : isKid ? 'kid' : isCyclist && obj.position.y > 0.35 ? 'cyclist' : 'villager',
      } satisfies NpcInteractionMeta;
    }
  });

  const npcRaycastRoots: THREE.Object3D[] = [
    coHanh,
    ...vendors.map((v) => v.group),
    crowdGroup,
    villageLife.peopleGroup,
    ...indoorActors.map((a) => a.group),
  ];
  const isObjectChainVisible = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  };
  const findNpcHit = (): { anchor: THREE.Object3D; meta: NpcInteractionMeta } | null => {
    const prevFar = raycaster.far;
    raycaster.far = 22;
    const hits = raycaster.intersectObjects(npcRaycastRoots, true);
    raycaster.far = prevFar;
    for (let i = 0; i < hits.length; i++) {
      const hitObj = hits[i].object;
      if (!isObjectChainVisible(hitObj)) continue;
      let cur: THREE.Object3D | null = hitObj;
      while (cur) {
        const meta = cur.userData?.npcInteraction as NpcInteractionMeta | undefined;
        if (meta) {
          return { anchor: cur, meta };
        }
        cur = cur.parent;
      }
    }
    return null;
  };

  /* ---------- Overhead Bare Tungsten Bulb Wires (Authentic Chợ Quê Tết) ---------- */
  const swayLanterns: Array<{ obj: THREE.Object3D; phase: number; baseRotZ: number }> = [];
  const wireMat = new THREE.LineBasicMaterial({ color: 0x241e1a });
  const garlandPairs: Array<[[number, number, number], [number, number, number], number, boolean]> = [
    [[-4.2, 3.25, -0.6], [4.0, 3.25, -1.6], 7, false],
    [[-4.6, 3.15, 1.6], [4.6, 3.15, 1.5], 7, false],
    [[-3.8, 3.55, -5.0], [3.8, 3.55, -5.0], 6, true],
    [[-4.6, 3.15, 1.6], [-4.2, 3.25, -0.6], 3, false],
    [[4.6, 3.15, 1.5], [4.0, 3.25, -1.6], 3, false],
  ];
  let lCounter = 0;

  garlandPairs.forEach(([a, b, count, mixRedLanterns]) => {
    const midX = (a[0] + b[0]) * 0.5;
    const midZ = (a[2] + b[2]) * 0.5;
    const midY = Math.min(a[1], b[1]) - 0.52;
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
      const isAccentLantern = mixRedLanterns && (i === 1 || i === count - 1);
      const fixture = isAccentLantern
        ? createLantern(mats, 'red', 0.62)
        : createBareBulb(mats, 1.25);
      fixture.position.set(pt.x, pt.y - (isAccentLantern ? 0.22 : 0.14), pt.z);
      scene.add(fixture);
      swayLanterns.push({ obj: fixture, phase: lCounter * 0.85, baseRotZ: 0 });
      lCounter++;
    }
  });

  // Tall bamboo lantern poles anchoring the front garlands cleanly to the ground
  [
    [-4.6, 1.6],
    [4.6, 1.5],
    [-3.8, -5.0],
    [3.8, -5.0],
  ].forEach(([px, pz]) => {
    const h = pz < -4 ? 3.7 : 3.25;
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
  const lixiDots: THREE.Sprite[] = [];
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

    // Subtle floating indicator dot above unopened Lì xì envelopes
    const dot = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.glowDiscTex,
        color: 0xffe97a,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    dot.scale.set(0.32, 0.32, 1);
    dot.position.set(0, spot.source === 'stall-eave' ? 0.28 : 0.36, spot.source === 'stall-eave' ? 0.24 : 0);
    lg.add(dot);
    lixiDots.push(dot);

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

  /* ---------- Firefly Path Guide (Đom đóm dẫn đường tới mục tiêu kế tiếp) ---------- */
  let fireflyGuideEnabled = true;
  let guidedTargetWorld: THREE.Vector3 | null = new THREE.Vector3(STALLS[0].x, 1.35, STALLS[0].z);
  const fireflyCount = 26;
  const fireflyPos = new Float32Array(fireflyCount * 3);
  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
  const fireflyPts = new THREE.Points(
    fireflyGeo,
    new THREE.PointsMaterial({
      map: mats.softDotTex,
      color: 0xeaff78,
      size: 0.38,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(fireflyPts);

  const guideHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.glowDiscTex,
      color: 0xd8ff74,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  guideHalo.scale.set(1.1, 1.1, 1);
  scene.add(guideHalo);

  function resolveGuidedTargetPos(target: SceneGuideTarget | null): THREE.Vector3 | null {
    if (!target || target.kind === 'done') return null;
    if (target.kind === 'stall' && typeof target.stallIndex === 'number') {
      const st = STALLS[target.stallIndex];
      if (!st) return null;
      return new THREE.Vector3(st.x, target.stallIndex === 8 ? 2.15 : 1.45, st.z);
    }
    if (target.kind === 'dinh-chest') {
      return new THREE.Vector3(0, 1.85, -11.4);
    }
    if (target.kind === 'lixi' && typeof target.lixiIndex === 'number') {
      const sp = lixiSpots[target.lixiIndex];
      if (!sp) return null;
      return new THREE.Vector3(sp.x, sp.y + 0.12, sp.z);
    }
    return null;
  }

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

  // 4. Distant New Year Fireworks behind Đình Làng (ONLY active 19h Đêm 30 -> 04h Mùng 1)
  let fireworksEnabled = true;
  let fireworksWindowOpen = false;
  let celebrationTimer = 0;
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
  const spPerBurst = 64;

  for (let b = 0; b < fwCount; b++) {
    const pos = new Float32Array(spPerBurst * 3);
    const vel = new Float32Array(spPerBurst * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: mats.softDotTex,
      color: fwColors[b % fwColors.length],
      size: 1.65,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.visible = false;
    scene.add(pts);
    fwBursts.push({
      points: pts,
      vel,
      origin: new THREE.Vector3((b - 1) * 8.5, 11.8 + (b % 2) * 1.4, -30),
      age: 99,
      life: 2.5,
      color: new THREE.Color(fwColors[b % fwColors.length]),
      delay: b * 0.6,
    });
  }

  function resetFirework(fw: FireworkBurst, idx: number) {
    fw.origin.set((idx - 1) * 8.5 + (Math.random() - 0.5) * 2.4, 11.4 + (idx % 2) * 1.3 + Math.random() * 1.1, -30 - Math.random() * 4);
    fw.age = 0;
    const pos = fw.points.geometry.attributes.position as THREE.BufferAttribute;
    const col = fwColors[Math.floor(Math.random() * fwColors.length)];
    (fw.points.material as THREE.PointsMaterial).color.setHex(col);
    for (let i = 0; i < spPerBurst; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const spd = 2.4 + Math.random() * 3.4;
      fw.vel[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      fw.vel[i * 3 + 1] = Math.cos(phi) * spd;
      fw.vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
      pos.setXYZ(i, fw.origin.x, fw.origin.y, fw.origin.z);
    }
    pos.needsUpdate = true;
  }

  function triggerCelebrationFireworks() {
    if (!fireworksWindowOpen) return;
    celebrationTimer = 4.6;
    for (let b = 0; b < fwBursts.length; b++) {
      resetFirework(fwBursts[b], b);
      fwBursts[b].delay = b * 0.28;
    }
  }

  let marketVendorsActive = true;
  let indoorFamilyActive = true;

  function applyCrowdDensity(crowdRatio: number, shopperRatio: number) {
    const activeCrowd = Math.round(crowd.length * Math.max(0, Math.min(1, crowdRatio)));
    for (let i = 0; i < crowd.length; i++) {
      crowd[i].group.visible = i < activeCrowd;
    }
    const activeShoppers = Math.round(shoppers.length * Math.max(0, Math.min(1, shopperRatio)));
    for (let i = 0; i < shoppers.length; i++) {
      shoppers[i].group.visible = i < activeShoppers;
    }
  }

  function setVillageActivities(activities: VillageActivityState) {
    const wasOpen = fireworksWindowOpen;
    fireworksWindowOpen = activities.fireworksAllowed;
    marketVendorsActive = activities.showMarketVendors;
    indoorFamilyActive = activities.showIndoorFamily;
    for (let i = 0; i < vendors.length; i++) {
      vendors[i].group.visible = marketVendorsActive;
    }
    coHanhAnim.group.visible = marketVendorsActive;
    for (let i = 0; i < indoorActors.length; i++) {
      indoorActors[i].group.visible = indoorFamilyActive;
    }
    villageLife.setActivities(activities);
    applyCrowdDensity(activities.marketCrowdRatio, activities.marketShopperRatio);
    if (!fireworksWindowOpen) {
      celebrationTimer = 0;
      for (let b = 0; b < fwBursts.length; b++) {
        fwBursts[b].points.visible = false;
      }
    } else if (!wasOpen && fireworksEnabled) {
      for (let b = 0; b < fwBursts.length; b++) {
        resetFirework(fwBursts[b], b);
        fwBursts[b].delay = b * 0.25;
      }
      fwBursts[0].age = 0.55;
      fwBursts[0].delay = 0;
      fwBursts[1].age = 0.25;
    }
  }

  // 4b. Ground-level red firecracker sparks (Đốt pháo) at Đình Làng & Cổng Làng
  let firecrackerTimer = 0;
  const fcOrigins: Array<[number, number, number]> = [
    [-1.6, 1.35, -10.8],
    [1.6, 1.35, -10.8],
    [-1.4, 1.45, 14.5],
    [1.4, 1.45, 14.5],
  ];
  const fcCount = 48;
  const fcPos = new Float32Array(fcCount * 3);
  const fcGeo = new THREE.BufferGeometry();
  fcGeo.setAttribute('position', new THREE.BufferAttribute(fcPos, 3));
  const fcPts = new THREE.Points(
    fcGeo,
    new THREE.PointsMaterial({
      map: mats.softDotTex,
      color: 0xff6b38,
      size: 0.42,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  fcPts.visible = false;
  scene.add(fcPts);

  function triggerFirecrackerSparks() {
    firecrackerTimer = 3.2;
    fcPts.visible = true;
  }

  /* ---------- Camera Transition & Eye-Level Village Walk State ---------- */
  let currentMood: LightingMood = 'dusk';
  let activePreset = 'overview';
  let cameraMode: CameraMode = 'orbit';
  let isTransitioning = false;
  let paused = false;

  // Eye-level walk state
  let walkX = 0.45;
  let walkZ = 11.2;
  let walkYaw = 0;
  let walkPitch = -0.02;
  let walkBobPhase = 0;
  const walkKeys = new Set<string>();
  const manualWalk: WalkInputState = { forward: 0, strafe: 0, turn: 0, sprint: false };
  let walkDragging = false;
  let walkLastPtr = { x: 0, y: 0 };

  function clampWalkCoords(x: number, z: number): [number, number] {
    resolveStallPushOut(x, z, 0.42);
    let nx = _push.x;
    let nz = _push.z;
    // Keep out of Ao Sen water ellipse at (11.6, -0.4)
    const pondDx = (nx - 11.6) / 3.95;
    const pondDz = (nz + 0.4) / 2.85;
    const pondDist = Math.hypot(pondDx, pondDz);
    if (pondDist < 1.0 && pondDist > 0.001) {
      nx = 11.6 + (pondDx / pondDist) * 3.95;
      nz = -0.4 + (pondDz / pondDist) * 2.85;
    }
    const r = Math.hypot(nx, nz);
    if (r > 38) {
      nx = (nx / r) * 38;
      nz = (nz / r) * 38;
    }
    return [nx, nz];
  }

  function setCameraMode(mode: CameraMode) {
    if (cameraMode === mode) return;
    cameraMode = mode;
    if (mode === 'walk') {
      isTransitioning = false;
      controls.enabled = false;
      camera.fov = 54;
      camera.updateProjectionMatrix();

      // If camera is already close to street level, drop right there; else start at southern market entrance
      const camDist = Math.hypot(camera.position.x, camera.position.z);
      if (camera.position.y < 5.5 && camDist < 30) {
        const [cx, cz] = clampWalkCoords(camera.position.x, camera.position.z);
        walkX = cx;
        walkZ = cz;
        const dx = controls.target.x - cx;
        const dz = controls.target.z - cz;
        walkYaw = Math.hypot(dx, dz) > 0.2 ? Math.atan2(-dx, -dz) : 0;
        walkPitch = -0.02;
      } else {
        walkX = 0.45;
        walkZ = 11.2;
        walkYaw = 0;
        walkPitch = -0.02;
      }
      renderer.domElement.style.cursor = 'grab';
    } else {
      controls.enabled = true;
      camera.fov = 46;
      camera.updateProjectionMatrix();
      const fwdX = -Math.sin(walkYaw);
      const fwdZ = -Math.cos(walkYaw);
      controls.target.set(walkX + fwdX * 5.2, getVillageHeight(walkX, walkZ) + 1.15, walkZ + fwdZ * 5.2);
      camera.position.set(walkX - fwdX * 2.4, Math.max(getVillageHeight(walkX, walkZ) + 3.4, 3.6), walkZ - fwdZ * 2.4);
      controls.update();
    }
    callbacks.onCameraModeChange?.(mode);
  }

  function ensureOrbitMode() {
    if (cameraMode === 'walk') {
      setCameraMode('orbit');
    }
  }

  controls.addEventListener('start', () => {
    isTransitioning = false;
  });

  function flyToCoords(pos: [number, number, number], target: [number, number, number], presetId: string) {
    ensureOrbitMode();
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

  function flyToLixi(index: number) {
    const sp = lixiSpots[index];
    if (!sp) return;
    const norm = Math.hypot(sp.x, sp.z) || 1;
    const ox = (sp.x / norm) * 1.9 + 0.85;
    const oz = (sp.z / norm) * 1.9 + 1.45;
    flyToCoords([sp.x + ox, Math.max(1.85, sp.y + 0.7), sp.z + oz], [sp.x, sp.y, sp.z], `lixi-${index}`);
  }

  function flyToLandmark(landmark: 'dinh-lang' | 'ao-sen') {
    if (landmark === 'dinh-lang') {
      flyToPreset('dinh-lang');
    } else {
      flyToCoords([6.3, 3.1, 4.4], [11.6, 0.35, -0.4], 'ao-sen');
    }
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
    if (!isSoftwareGl) {
      renderer.shadowMap.needsUpdate = true;
    }
  }

  /* ---------- Keyboard & Pointer Raycasting (Walk WASD + Lì xì + Stalls + Landmarks) ---------- */
  const onWalkKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    walkKeys.add(e.code);
  };
  const onWalkKeyUp = (e: KeyboardEvent) => {
    walkKeys.delete(e.code);
  };
  const onWalkBlur = () => walkKeys.clear();
  window.addEventListener('keydown', onWalkKeyDown);
  window.addEventListener('keyup', onWalkKeyUp);
  window.addEventListener('blur', onWalkBlur);

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downPos = { x: 0, y: 0, t: 0 };

  const onPointerDown = (e: PointerEvent) => {
    downPos = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (cameraMode === 'walk') {
      walkDragging = true;
      walkLastPtr = { x: e.clientX, y: e.clientY };
      renderer.domElement.style.cursor = 'grabbing';
    }
  };
  const onPointerUp = (e: PointerEvent) => {
    if (cameraMode === 'walk') {
      walkDragging = false;
      renderer.domElement.style.cursor = 'grab';
    }
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (moved > 8 || performance.now() - downPos.t > 500) return;

    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);

    // Check visible Lì xì envelopes first (higher priority)
    const activeLixiHits = collectVisibleLixi();
    const lixiHits = raycaster.intersectObjects(activeLixiHits, false);
    if (lixiHits.length > 0) {
      const ud = lixiHits[0].object.userData as { index: number; source: 'stall-eave' | 'basket' | 'dao-branch' };
      callbacks.onTap?.({ type: 'lixi', index: ud.index, source: ud.source });
      return;
    }

    // In Walk mode ("dạo phố"), clicking any NPC pops a speech bubble right above them
    // (sales invite for stall vendors, friendly Tết greeting for villagers/shoppers/kids/elders)
    if (cameraMode === 'walk') {
      const npcHit = findNpcHit();
      if (npcHit) {
        chatBubbles.showInteractiveBubble(npcHit.anchor, npcHit.meta);
        return;
      }
    }

    const stallHits = raycaster.intersectObjects(hitBoxes, false);
    if (stallHits.length > 0) {
      const ud = stallHits[0].object.userData as { stallIndex: number };
      callbacks.onTap?.({ type: 'stall', index: ud.stallIndex });
      return;
    }

    const landmarkHits = raycaster.intersectObjects(landmarkHitBoxes, false);
    if (landmarkHits.length > 0) {
      const ud = landmarkHits[0].object.userData as { landmark: 'dinh-lang' | 'ao-sen' };
      callbacks.onTap?.({ type: ud.landmark });
    }
  };
  let lastHoverRaycast = 0;
  let lastHoverHit = false;
  const _visibleLixiBuffer: THREE.Object3D[] = [];
  const collectVisibleLixi = (): THREE.Object3D[] => {
    _visibleLixiBuffer.length = 0;
    for (let i = 0; i < lixiHitBoxes.length; i++) {
      const h = lixiHitBoxes[i];
      if (h.parent?.visible) _visibleLixiBuffer.push(h);
    }
    return _visibleLixiBuffer;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (cameraMode === 'walk' && walkDragging) {
      const dx = e.clientX - walkLastPtr.x;
      const dy = e.clientY - walkLastPtr.y;
      walkLastPtr = { x: e.clientX, y: e.clientY };
      walkYaw -= dx * 0.0044;
      walkPitch = Math.max(-0.56, Math.min(0.62, walkPitch - dy * 0.0036));
      return;
    }
    // Never waste CPU raycasting while dragging/orbiting/panning or on software GL
    if (isSoftwareGl || e.buttons !== 0) return;
    const now = performance.now();
    if (now - lastHoverRaycast < 65) return;
    lastHoverRaycast = now;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hit =
      raycaster.intersectObjects(collectVisibleLixi(), false).length > 0 ||
      (cameraMode === 'walk' && findNpcHit() !== null) ||
      raycaster.intersectObjects(landmarkHitBoxes, false).length > 0;
    if (hit !== lastHoverHit) {
      lastHoverHit = hit;
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    }
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  /* ---------- Resize & Fullscreen Handling ---------- */
  const onResize = () => {
    const w = container.clientWidth || 1280;
    const h = container.clientHeight || 720;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);
  document.addEventListener('fullscreenchange', onResize);
  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
  resizeObserver?.observe(container);

  /* ---------- Main Render Loop with Software-WebGL afterDraw Pacing ---------- */
  let frameId = 0;
  let disposed = false;
  let lastTime = performance.now();
  let elapsed = 0;
  let shadowTick = 0;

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

    // Shared spatial wind gust sweeping across the village night breeze
    const windBase = Math.sin(elapsed * 0.72) * 0.04 + Math.sin(elapsed * 1.45) * 0.018;

    // Lantern garland & Cây Nêu Tết banner gentle sway driven by passing wind gusts
    for (let i = 0; i < swayLanterns.length; i++) {
      const sl = swayLanterns[i];
      const localGust = Math.sin(elapsed * 0.72 + sl.obj.position.x * 0.22) * 0.032;
      sl.obj.rotation.z = sl.baseRotZ + localGust + Math.sin(elapsed * 1.5 + sl.phase) * 0.045;
      sl.obj.rotation.x = Math.cos(elapsed * 1.15 + sl.phase) * 0.025;
    }
    cayNeu.banner.rotation.z = windBase * 1.8 + Math.sin(elapsed * 1.15) * 0.065;
    cayNeu.banner.rotation.x = Math.cos(elapsed * 0.85) * 0.04;

    // Lì xì envelopes gentle shimmer & unopened indicator dot pulse
    for (let i = 0; i < lixiGroups.length; i++) {
      const lg = lixiGroups[i];
      if (!lg.visible) continue;
      lg.rotation.z = windBase * 1.4 + Math.sin(elapsed * 2.1 + i * 0.9) * 0.065;
      const dot = lixiDots[i];
      if (dot) {
        const s = 0.28 + Math.sin(elapsed * 3.8 + i * 0.8) * 0.07;
        dot.scale.set(s, s, 1);
      }
    }

    // Firefly path guide animation streaming toward guided target
    const showGuide = fireflyGuideEnabled && guidedTargetWorld !== null;
    fireflyPts.visible = showGuide;
    guideHalo.visible = showGuide;
    if (showGuide && guidedTargetWorld) {
      const originX = cameraMode === 'walk' ? walkX - Math.sin(walkYaw) * 1.6 : controls.target.x * 0.35;
      const originZ = cameraMode === 'walk' ? walkZ - Math.cos(walkYaw) * 1.6 : controls.target.z * 0.35 + 2.5;
      const originY = cameraMode === 'walk' ? getVillageHeight(originX, originZ) + 1.25 : 1.05;

      const fArr = fireflyGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fireflyCount; i++) {
        const t = (elapsed * 0.34 + i / fireflyCount) % 1;
        const arch = Math.sin(t * Math.PI) * 1.25;
        const swirl = Math.sin(elapsed * 2.8 + i * 1.15) * 0.32 * Math.sin(t * Math.PI);
        const fx = THREE.MathUtils.lerp(originX, guidedTargetWorld.x, t) + swirl;
        const fy = THREE.MathUtils.lerp(originY, guidedTargetWorld.y, t) + arch * 0.72 + Math.cos(elapsed * 3.4 + i) * 0.14;
        const fz = THREE.MathUtils.lerp(originZ, guidedTargetWorld.z, t) + Math.cos(elapsed * 2.4 + i * 0.9) * 0.26 * Math.sin(t * Math.PI);
        fArr.setXYZ(i, fx, fy, fz);
      }
      fArr.needsUpdate = true;

      const haloScale = 0.9 + Math.sin(elapsed * 3.6) * 0.22;
      guideHalo.scale.set(haloScale, haloScale, 1);
      guideHalo.position.set(guidedTargetWorld.x, guidedTargetWorld.y + 0.18, guidedTargetWorld.z);
    }

    // Quest beacons hovering & spinning gracefully over active Sắm Tết stalls
    questBeacons.forEach((b) => {
      if (!b.group.visible) return;
      b.group.position.y = b.baseY + Math.sin(elapsed * 2.2 + b.phase) * 0.08;
      b.group.rotation.y = elapsed * 1.35 + b.phase;
    });

    // Floating Đèn Hoa Đăng lanterns drifting smoothly across Ao Sen water
    for (let i = 0; i < pondLanterns.length; i++) {
      const pl = pondLanterns[i];
      pl.angle += dt * pl.speed;
      pl.group.position.x = Math.cos(pl.angle) * pl.radiusX;
      pl.group.position.z = Math.sin(pl.angle) * pl.radiusZ;
      pl.group.position.y = Math.sin(elapsed * 2.1 + pl.phase) * 0.015;
      pl.group.rotation.y = elapsed * 0.4 + pl.phase;
    }

    // Subtle twinkling stars shimmer
    if (brightStars.visible) {
      (brightStars.material as THREE.PointsMaterial).opacity = 0.78 + Math.sin(elapsed * 2.4) * 0.16;
    }

    // Helper: find nearest browsing shopper yaw within greeting range so vendors actively face customers
    const _vwp = _vecA;
    const findNearbyShopperYaw = (v: VendorAnim): number | null => {
      if (!crowdGroup.visible) return null;
      v.group.getWorldPosition(_vwp);
      let bestDist = 3.1 * 3.1;
      let bestYaw: number | null = null;
      for (let j = 0; j < shoppers.length; j++) {
        const sh = shoppers[j];
        if (!sh.group.visible) continue;
        if (sh.state !== 'browsing') continue;
        const dx = sh.group.position.x - _vwp.x;
        const dz = sh.group.position.z - _vwp.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDist) {
          bestDist = d2;
          bestYaw = Math.atan2(dx, dz);
        }
      }
      if (bestYaw === null) return null;
      // Convert world yaw back to parent-local yaw if vendor is inside a rotated stall group
      const parent = v.group.parent;
      return parent ? bestYaw - parent.rotation.y : bestYaw;
    };

    // Named & extra chibi vendors performing stall-specific activities & greeting nearby shoppers
    if (marketVendorsActive) {
      for (let i = 0; i < vendors.length; i++) {
        animateVendorActivity(vendors[i], elapsed, findNearbyShopperYaw(vendors[i]));
      }
      animateVendorActivity(coHanhAnim, elapsed, findNearbyShopperYaw(coHanhAnim));
    }

    // Living village NPCs across all surrounding houses, courtyards, roads, well, pond & hearths
    villageLife.update(elapsed, dt);
    villageDetails.update(elapsed, dt);
    if (indoorFamilyActive) {
      updateOpenHouseActors(indoorActors, elapsed);
    }

    // Subtle floating speech bubbles for random vendors & shoppers (muted at late night when market sleeps)
    chatBubbles.update(elapsed, dt, crowdGroup.visible && marketVendorsActive);

    // Crowd strolling randomly across open market plaza & south avenue + shoppers visiting stalls
    if (crowdGroup.visible) {
      for (let i = 0; i < crowd.length; i++) {
        const c = crowd[i];
        if (!c.group.visible) continue;
        const p = CROWD_PATHS[c.pathIndex];
        let roam = c.group.userData.roam as
          | { tx: number; tz: number; wait: number; speed: number; steer: SteerState }
          | undefined;
        if (!roam) {
          const initAng = p.phase;
          const initX = p.x + Math.cos(initAng) * p.radius * p.axisX;
          const initZ = p.z + Math.sin(initAng) * p.radius * p.axisZ;
          resolveStallPushOut(initX, initZ, 0.2);
          c.curX = _push.x;
          c.curZ = _push.z;
          roam = {
            tx: _push.x,
            tz: _push.z,
            wait: (i % 5) * 0.4,
            speed: 0.78 + (i % 5) * 0.11,
            steer: { vx: 0, vz: 0, slideSign: i % 2 === 0 ? 1 : -1, blockedTime: 0, walkTime: 0 },
          };
          c.group.userData.roam = roam;
        }

        if (roam.wait > 0) {
          roam.wait -= dt;
          roam.steer.vx = 0;
          roam.steer.vz = 0;
          c.group.position.set(c.curX, Math.abs(Math.sin(elapsed * 2.4 + i)) * 0.012, c.curZ);
          c.group.rotation.y = c.curYaw;
          animatePersonWalk(c.group, elapsed * 2.0 + i, 0.05);
          if (roam.wait <= 0) {
            let pickedX = 0;
            let pickedZ = 1.6;
            for (let attempt = 0; attempt < 14; attempt++) {
              const zone = Math.random();
              let candX = 0;
              let candZ = 0;
              if (zone < 0.55) {
                const a = Math.random() * Math.PI * 2;
                const r = 0.6 + Math.random() * 5.2;
                candX = Math.cos(a) * r;
                candZ = 0.8 + Math.sin(a) * r;
              } else if (zone < 0.84) {
                candX = (Math.random() - 0.5) * 4.4;
                candZ = 5.2 + Math.random() * 8.5;
              } else {
                candX = (Math.random() < 0.5 ? -1 : 1) * (4.2 + Math.random() * 5.5);
                candZ = -4.0 + Math.random() * 8.0;
              }
              if (!resolveStallPushOut(candX, candZ, 0.28)) {
                pickedX = candX;
                pickedZ = candZ;
                break;
              }
            }
            roam.tx = pickedX;
            roam.tz = pickedZ;
            roam.steer.walkTime = 0;
            roam.steer.blockedTime = 0;
          }
          continue;
        }

        const rdx = roam.tx - c.curX;
        const rdz = roam.tz - c.curZ;
        const rDist = Math.hypot(rdx, rdz);
        if (rDist < 0.35 || roam.steer.walkTime > 8.5) {
          roam.wait = 1.4 + Math.random() * 2.6;
          roam.steer.walkTime = 0;
          continue;
        }

        let dirX = rdx / rDist;
        let dirZ = rdz / rDist;
        // Mild capped separation from other strollers so crowds avoid each other smoothly without bouncing
        let sepX = 0;
        let sepZ = 0;
        for (let j = 0; j < crowd.length; j++) {
          if (i === j) continue;
          const o = crowd[j];
          if (!o.group.visible) continue;
          const sdx = c.curX - o.curX;
          const sdz = c.curZ - o.curZ;
          const d2 = sdx * sdx + sdz * sdz;
          if (d2 > 0.0001 && d2 < 0.68 * 0.68) {
            const d = Math.sqrt(d2);
            const w = (0.68 - d) / 0.68;
            sepX += (sdx / d) * w;
            sepZ += (sdz / d) * w;
          }
        }
        const sepMag = Math.hypot(sepX, sepZ);
        if (sepMag > 0.6) {
          sepX = (sepX / sepMag) * 0.6;
          sepZ = (sepZ / sepMag) * 0.6;
        }
        dirX += sepX;
        dirZ += sepZ;
        const dMag = Math.hypot(dirX, dirZ) || 1;
        dirX /= dMag;
        dirZ /= dMag;

        const { nx, nz, ds } = steerAndMove(c.curX, c.curZ, dirX, dirZ, roam.speed, dt, roam.steer);
        const moveX = nx - c.curX;
        const moveZ = nz - c.curZ;
        c.curX = nx;
        c.curZ = nz;
        c.walkPhase += Math.max(dt * 5.8, Math.min(0.45, ds * 5.0));

        const desiredYaw = ds > 0.003 ? Math.atan2(moveX, moveZ) : Math.atan2(roam.steer.vx, roam.steer.vz);
        c.curYaw = lerpAngle(c.curYaw, desiredYaw, Math.min(1, dt * 6.5));
        c.group.position.set(c.curX, Math.abs(Math.sin(c.walkPhase)) * 0.036, c.curZ);
        c.group.rotation.y = c.curYaw;
        animatePersonWalk(c.group, c.walkPhase, 0.94);
      }

      for (let i = 0; i < shoppers.length; i++) {
        const sh = shoppers[i];
        if (!sh.group.visible) continue;
        let steer = sh.group.userData.steer as SteerState | undefined;
        if (!steer) {
          steer = { vx: 0, vz: 0, slideSign: i % 2 === 0 ? 1 : -1, blockedTime: 0, walkTime: 0 };
          sh.group.userData.steer = steer;
        }

        if (sh.state === 'browsing') {
          sh.timer -= dt;
          steer.vx = 0;
          steer.vz = 0;
          // Gentle, deadzoned lateral spacing so browsing shoppers stand rock-steady without micro-jitter
          let sepX = 0;
          let sepZ = 0;
          const curX = sh.group.position.x;
          const curZ = sh.group.position.z;
          for (let j = 0; j < shoppers.length; j++) {
            if (i === j) continue;
            const o = shoppers[j];
            if (!o.group.visible) continue;
            const sdx = curX - o.group.position.x;
            const sdz = curZ - o.group.position.z;
            const d2 = sdx * sdx + sdz * sdz;
            if (d2 > 0.0001 && d2 < 0.46 * 0.46) {
              const d = Math.sqrt(d2);
              const w = (0.46 - d) / 0.46;
              sepX += (sdx / d) * w;
              sepZ += (sdz / d) * w;
            }
          }
          if (Math.hypot(sepX, sepZ) > 0.08) {
            resolveStallPushOut(curX + sepX * dt * 0.38, curZ + sepZ * dt * 0.38, 0.16);
            sh.group.position.x = _push.x;
            sh.group.position.z = _push.z;
          }
          sh.group.position.y = Math.abs(Math.sin(elapsed * 2.4 + sh.phase)) * 0.012;
          const targetYaw = Math.atan2(sh.lookX - sh.group.position.x, sh.lookZ - sh.group.position.z);
          sh.curYaw = lerpAngle(sh.curYaw, targetYaw + Math.sin(elapsed * 1.2 + sh.phase) * 0.12, Math.min(1, dt * 4.5));
          sh.group.rotation.y = sh.curYaw;
          animatePersonWalk(sh.group, elapsed * 2.0 + sh.phase, 0.06);

          if (sh.timer <= 0 && stallFrontSpots.length > 0) {
            // Pick the least-crowded stall spot among 6 random candidates
            let bestSpotIdx = Math.floor(Math.random() * stallFrontSpots.length);
            let bestCrowdScore = Infinity;
            for (let k = 0; k < 6; k++) {
              const candIdx = Math.floor(Math.random() * stallFrontSpots.length);
              if (candIdx === sh.spotIndex) continue;
              const cand = stallFrontSpots[candIdx];
              let score = 0;
              for (let m = 0; m < shoppers.length; m++) {
                if (m === i) continue;
                const om = shoppers[m];
                if (!om.group.visible) continue;
                if (om.spotIndex === candIdx) score += 2.0;
                const dist2 = (om.targetX - cand.x) ** 2 + (om.targetZ - cand.z) ** 2;
                if (dist2 < 1.0) score += 1.0;
              }
              if (score < bestCrowdScore) {
                bestCrowdScore = score;
                bestSpotIdx = candIdx;
              }
            }
            const sp = stallFrontSpots[bestSpotIdx];
            const ang = Math.random() * Math.PI * 2;
            const jr = 0.06 + Math.random() * 0.14;
            resolveStallPushOut(sp.x + Math.cos(ang) * jr, sp.z + Math.sin(ang) * jr, 0.22);
            sh.spotIndex = bestSpotIdx;
            sh.targetX = _push.x;
            sh.targetZ = _push.z;
            sh.lookX = sp.lookX;
            sh.lookZ = sp.lookZ;
            sh.stallKind = sp.kind;
            sh.stallLabel = sp.label;
            steer.walkTime = 0;
            steer.blockedTime = 0;
            sh.state = 'walking';
          }
        } else {
          const dx = sh.targetX - sh.group.position.x;
          const dz = sh.targetZ - sh.group.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.28 || steer.walkTime > 9.0) {
            sh.state = 'browsing';
            sh.timer = 4.5 + Math.random() * 5.5;
            steer.vx = 0;
            steer.vz = 0;
            steer.walkTime = 0;
          } else {
            let dirX = dx / dist;
            let dirZ = dz / dist;
            let sepX = 0;
            let sepZ = 0;
            const curX = sh.group.position.x;
            const curZ = sh.group.position.z;
            for (let j = 0; j < shoppers.length; j++) {
              if (i === j) continue;
              const o = shoppers[j];
              if (!o.group.visible) continue;
              const sdx = curX - o.group.position.x;
              const sdz = curZ - o.group.position.z;
              const d2 = sdx * sdx + sdz * sdz;
              if (d2 > 0.0001 && d2 < 0.68 * 0.68) {
                const d = Math.sqrt(d2);
                const w = (0.68 - d) / 0.68;
                sepX += (sdx / d) * w;
                sepZ += (sdz / d) * w;
              }
            }
            for (let j = 0; j < crowd.length; j++) {
              const o = crowd[j];
              if (!o.group.visible) continue;
              const sdx = curX - o.curX;
              const sdz = curZ - o.curZ;
              const d2 = sdx * sdx + sdz * sdz;
              if (d2 > 0.0001 && d2 < 0.68 * 0.68) {
                const d = Math.sqrt(d2);
                const w = (0.68 - d) / 0.68;
                sepX += (sdx / d) * w;
                sepZ += (sdz / d) * w;
              }
            }
            const sepMag = Math.hypot(sepX, sepZ);
            if (sepMag > 0.65) {
              sepX = (sepX / sepMag) * 0.65;
              sepZ = (sepZ / sepMag) * 0.65;
            }
            dirX += sepX;
            dirZ += sepZ;
            const mag = Math.hypot(dirX, dirZ) || 1;
            dirX /= mag;
            dirZ /= mag;

            const { nx, nz, ds } = steerAndMove(curX, curZ, dirX, dirZ, sh.speed, dt, steer);
            sh.group.position.x = nx;
            sh.group.position.z = nz;
            sh.walkPhase += Math.max(dt * 6.2, Math.min(0.45, ds * 5.0));
            sh.group.position.y = Math.abs(Math.sin(sh.walkPhase)) * 0.036;
            const moveYaw = ds > 0.003 ? Math.atan2(nx - curX, nz - curZ) : Math.atan2(steer.vx, steer.vz);
            sh.curYaw = lerpAngle(sh.curYaw, moveYaw, Math.min(1, dt * 7.5));
            sh.group.rotation.y = sh.curYaw;
            animatePersonWalk(sh.group, sh.walkPhase, 0.98);
          }
        }
      }
    }

    // Rising Bánh Chưng hearth smoke drifting with night breeze
    const spArr = smokeGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < smokeCount; i++) {
      let y = spArr.getY(i) + dt * (0.45 + (i % 5) * 0.08);
      if (y > hearth.y + 2.35) y = hearth.y;
      const dy = y - hearth.y;
      spArr.setXYZ(
        i,
        hearth.x + dy * (0.14 + windBase * 3.2) + Math.sin(elapsed * 1.1 + i * 0.7) * (0.04 + dy * 0.1),
        y,
        hearth.z + Math.cos(elapsed * 0.9 + i * 0.6) * (0.04 + dy * 0.1)
      );
    }
    spArr.needsUpdate = true;

    // Falling peach blossom petals carried dynamically by wind gusts
    const ppArr = petalGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < petalCount; i++) {
      let y = ppArr.getY(i) - dt * (0.28 + (i % 3) * 0.08);
      if (y < 0.08) y = 3.2 + (i % 5) * 0.18;
      ppArr.setXYZ(
        i,
        ppArr.getX(i) + (windBase * 2.8 + Math.sin(elapsed * 0.9 + petalPhase[i]) * 0.22) * dt,
        y,
        ppArr.getZ(i) + Math.cos(elapsed * 0.75 + petalPhase[i]) * dt * 0.18
      );
    }
    ppArr.needsUpdate = true;

    // Floating sky lanterns & fireworks (shown on Đêm 30 night mood)
    const showSkyEffects = currentMood === 'night';
    for (let i = 0; i < skyLanterns.length; i++) {
      const s = skyLanterns[i];
      s.mesh.visible = showSkyEffects;
      if (!showSkyEffects) continue;
      s.mesh.position.y += dt * s.speed;
      if (s.mesh.position.y > 24) s.mesh.position.y = 5.5;
      s.mesh.position.x = s.baseX + Math.sin(elapsed * 0.35 + s.phase) * 1.6;
    }

    // Fireworks update (strictly gated to 19:00 Đêm 30 Tết -> 04:00 Mùng 1 window)
    if (celebrationTimer > 0) celebrationTimer = Math.max(0, celebrationTimer - dt);
    const fwActive = fireworksWindowOpen && (fireworksEnabled || celebrationTimer > 0);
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

    // Ground-level firecracker crackle sparks when user clicks Đốt pháo
    if (firecrackerTimer > 0) {
      firecrackerTimer = Math.max(0, firecrackerTimer - dt);
      fcPts.visible = firecrackerTimer > 0;
      if (firecrackerTimer > 0) {
        const fcMat = fcPts.material as THREE.PointsMaterial;
        fcMat.opacity = Math.min(1, firecrackerTimer * 0.75) * (0.55 + Math.abs(Math.sin(elapsed * 32)) * 0.45);
        const pos = fcGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < fcCount; i++) {
          const orig = fcOrigins[i % fcOrigins.length];
          const burstPhase = (elapsed * 9.5 + i * 0.47) % 1;
          const ang = i * 2.39996 + Math.floor(elapsed * 12 + i) * 0.4;
          const rad = 0.1 + burstPhase * 0.85;
          pos.setXYZ(
            i,
            orig[0] + Math.cos(ang) * rad,
            orig[1] + (0.25 - burstPhase * 1.15) + Math.sin(i * 1.7) * 0.2,
            orig[2] + Math.sin(ang) * rad
          );
        }
        pos.needsUpdate = true;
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

    if (cameraMode === 'walk') {
      const fwdKey = (walkKeys.has('KeyW') || walkKeys.has('ArrowUp') ? 1 : 0) - (walkKeys.has('KeyS') || walkKeys.has('ArrowDown') ? 1 : 0);
      const strafeKey = (walkKeys.has('KeyD') ? 1 : 0) - (walkKeys.has('KeyA') ? 1 : 0);
      const turnKey = (walkKeys.has('ArrowLeft') ? 1 : 0) - (walkKeys.has('ArrowRight') ? 1 : 0);

      const fwdInput = Math.max(-1, Math.min(1, fwdKey + manualWalk.forward));
      const strafeInput = Math.max(-1, Math.min(1, strafeKey + manualWalk.strafe));
      const turnInput = Math.max(-1, Math.min(1, turnKey + manualWalk.turn));

      if (Math.abs(turnInput) > 0.01) {
        walkYaw += turnInput * dt * 1.85;
      }

      const fwdX = -Math.sin(walkYaw);
      const fwdZ = -Math.cos(walkYaw);
      const rightX = Math.cos(walkYaw);
      const rightZ = -Math.sin(walkYaw);
      const moveX = fwdX * fwdInput + rightX * strafeInput;
      const moveZ = fwdZ * fwdInput + rightZ * strafeInput;
      const moveLen = Math.hypot(moveX, moveZ);

      if (moveLen > 0.01) {
        const speed = (walkKeys.has('ShiftLeft') || walkKeys.has('ShiftRight') || manualWalk.sprint ? 5.6 : 3.7) * dt;
        const stepX = walkX + (moveX / moveLen) * speed;
        const stepZ = walkZ + (moveZ / moveLen) * speed;
        const [clampedX, clampedZ] = clampWalkCoords(stepX, stepZ);
        walkX = clampedX;
        walkZ = clampedZ;
        walkBobPhase += dt * 10.5;
      } else {
        walkBobPhase += dt * 1.2;
      }

      const eyeY = getVillageHeight(walkX, walkZ) + 1.54 + (moveLen > 0.01 ? Math.sin(walkBobPhase) * 0.028 : Math.sin(walkBobPhase) * 0.004);
      camera.position.set(walkX, eyeY, walkZ);
      const lookDist = 6.0;
      const cosPitch = Math.cos(walkPitch);
      camera.lookAt(
        walkX + fwdX * cosPitch * lookDist,
        eyeY + Math.sin(walkPitch) * lookDist,
        walkZ + fwdZ * cosPitch * lookDist
      );
    } else {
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

      // Effortless camera-relative keyboard panning (WASD / Arrow keys) in orbit mode
      const panFwd =
        (walkKeys.has('KeyW') || walkKeys.has('ArrowUp') ? 1 : 0) -
        (walkKeys.has('KeyS') || walkKeys.has('ArrowDown') ? 1 : 0);
      const panRight =
        (walkKeys.has('KeyD') || walkKeys.has('ArrowRight') ? 1 : 0) -
        (walkKeys.has('KeyA') || walkKeys.has('ArrowLeft') ? 1 : 0);
      if (panFwd !== 0 || panRight !== 0) {
        isTransitioning = false;
        const camDist = camera.position.distanceTo(controls.target);
        const speedMult = walkKeys.has('ShiftLeft') || walkKeys.has('ShiftRight') ? 1.8 : 1.0;
        const panStep = Math.max(4.5, camDist * 0.65) * speedMult * dt;
        const fx = controls.target.x - camera.position.x;
        const fz = controls.target.z - camera.position.z;
        const fLen = Math.hypot(fx, fz) || 1;
        const nfx = fx / fLen;
        const nfz = fz / fLen;
        const nrx = -nfz;
        const nrz = nfx;
        const mvX = nfx * panFwd + nrx * panRight;
        const mvZ = nfz * panFwd + nrz * panRight;
        const mvLen = Math.hypot(mvX, mvZ) || 1;
        const dx = (mvX / mvLen) * panStep;
        const dz = (mvZ / mvLen) * panStep;
        camera.position.x += dx;
        camera.position.z += dz;
        controls.target.x += dx;
        controls.target.z += dz;
      }

      controls.update();
      // Clamp OrbitControls target inside village bounds & prevent camera dipping below rolling terrain
      const targetDist = Math.hypot(controls.target.x, controls.target.z);
      if (targetDist > 52) {
        const k = 52 / targetDist;
        const nx = controls.target.x * k;
        const nz = controls.target.z * k;
        camera.position.x += nx - controls.target.x;
        camera.position.z += nz - controls.target.z;
        controls.target.x = nx;
        controls.target.z = nz;
      }
      const minCamY = getVillageHeight(camera.position.x, camera.position.z) + 0.58;
      if (camera.position.y < minCamY) camera.position.y = minCamY;
    }
    if (!isSoftwareGl && ++shadowTick % 6 === 0) {
      renderer.shadowMap.needsUpdate = true;
    }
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
    flyToLixi,
    flyToLandmark,
    setCameraMode,
    setWalkInput: (input: Partial<WalkInputState>) => {
      if (typeof input.forward === 'number') manualWalk.forward = input.forward;
      if (typeof input.strafe === 'number') manualWalk.strafe = input.strafe;
      if (typeof input.turn === 'number') manualWalk.turn = input.turn;
      if (typeof input.sprint === 'boolean') manualWalk.sprint = input.sprint;
    },
    setGuidedTarget: (target: SceneGuideTarget | null) => {
      guidedTargetWorld = resolveGuidedTargetPos(target);
    },
    setFireflyGuideEnabled: (enabled: boolean) => {
      fireflyGuideEnabled = enabled;
    },
    setMood,
    setFireworks: (enabled: boolean) => {
      fireworksEnabled = enabled;
    },
    setVillageActivities,
    setCrowdVisible: (visible: boolean) => {
      crowdGroup.visible = visible;
      villageLife.setPeopleVisible(visible);
    },
    setLixiHidden: (index: number, hidden: boolean) => {
      if (lixiGroups[index]) lixiGroups[index].visible = !hidden;
    },
    resetAllLixi: () => {
      lixiGroups.forEach((lg) => {
        lg.visible = true;
      });
    },
    setCompletedQuestStalls: (completedIndices: number[]) => {
      questBeacons.forEach((b, idx) => {
        b.group.visible = !completedIndices.includes(idx);
      });
    },
    syncPondLanterns,
    triggerCelebrationFireworks,
    triggerFirecrackerSparks,
    setPaused: (p: boolean) => {
      paused = p;
    },
    getState: () => ({
      mood: currentMood,
      fireworks: fireworksEnabled,
      crowdVisible: crowdGroup.visible,
      activePreset,
      cameraMode,
      cameraPos: [camera.position.x, camera.position.y, camera.position.z],
    }),
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onWalkKeyDown);
      window.removeEventListener('keyup', onWalkKeyUp);
      window.removeEventListener('blur', onWalkBlur);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onResize);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      chatBubbles.dispose();
      villageLife.dispose();
      villageDetails.dispose();
      envTex.dispose();
      disposeChibiCache(mats);
      mats.dispose();
      const disposedGeos = new Set<THREE.BufferGeometry>();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
          if (obj.geometry && !disposedGeos.has(obj.geometry)) {
            disposedGeos.add(obj.geometry);
            obj.geometry.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}

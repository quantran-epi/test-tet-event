/**
 * Pure domain logic & layout contract matching `quantran-epi/learn-and-earn`.
 * Decoupled from Three.js/DOM so it can be unit-tested cleanly with node:test.
 */

export type StallKind =
  | 'banh-chung'
  | 'gio-cha'
  | 'cau-doi'
  | 'banh-keo'
  | 'ga-thit'
  | 'rau-cu'
  | 'do-ma'
  | 'bat-dia'
  | 'dao';

export interface StallSpec {
  index: number;
  x: number;
  z: number;
  ry: number;
  kind: StallKind;
  roof: -1 | 0 | 1 | 2;
  w: number;
  d: number;
  who: number;
  label: string;
  vendorName: string;
  subtitle: string;
}

export interface NpcSpec {
  index: number;
  id: string;
  name: string;
  stall: string;
  story: string;
}

export type LightingMood = 'night' | 'dusk' | 'morning';

export interface MoodConfig {
  id: LightingMood;
  label: string;
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  bgColor: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  rimColor: number;
  rimIntensity: number;
  lanternIntensity: number;
  lanternColor: number;
  exposure: number;
  showStars: boolean;
  showMoon: boolean;
  envIntensity: number;
}

export interface CameraPreset {
  id: string;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
  stallIndex?: number;
}

export interface LixiOffer {
  icon: string;
  name: string;
}

export interface LixiTableRow {
  w: number;
  kind: 'empty' | 'xp' | 'gift';
  amount?: number;
  offer?: string;
}

export interface LixiSpot {
  index: number;
  source: 'stall-eave' | 'basket' | 'dao-branch';
  stallIndex: number;
  x: number;
  y: number;
  z: number;
  ry: number;
}

/**
 * Exact 6 named NPCs from `js/tet-data.js` (order matters for `who` index).
 */
export const TET_NPCS: NpcSpec[] = [
  {
    index: 0,
    id: 'ba-tu',
    name: 'Bà Tư',
    stall: 'Gánh bánh',
    story: 'Bánh chưng vuông vì Lang Liêu muốn tượng trưng cho đất. Gói trong lá dong, buộc lạt hai chiều.',
  },
  {
    index: 1,
    id: 'cu-do',
    name: 'Cụ Đồ',
    stall: 'Hàng câu đối',
    story: 'Ba chữ hay viết dịp Tết: Phúc (phúc lành), Lộc (lộc trời cho), Thọ (sống lâu).',
  },
  {
    index: 2,
    id: 'co-hanh',
    name: 'Cô Hạnh',
    stall: 'Hàng đào',
    story: 'Miền Bắc chơi đào vì đào nở đúng Tết; miền Nam chơi mai vì mai chịu nóng tốt hơn.',
  },
  {
    index: 3,
    id: 'chu-bay',
    name: 'Chú Bảy',
    stall: 'Hàng thịt',
    story: 'Nem phải gói chặt tay, buộc lỏng thì khi rán bung hết. Giò thì chặt nhuyễn rồi gói chặt hơn nữa.',
  },
  {
    index: 4,
    id: 'anh-tam',
    name: 'Anh Tám',
    stall: 'Hàng gà',
    story: 'Gà cúng chọn gà trống thiến, mào đỏ tươi. Thịt đông nổi là vì trời lạnh làm mỡ đặc lại.',
  },
  {
    index: 5,
    id: 'be-na',
    name: 'Bé Na',
    stall: 'Gánh rau',
    story: 'Cả nhà ngồi bóc hành đêm 29, nước mắt chảy vì cay mà vẫn cười.',
  },
];

/**
 * Exact 9 stalls from `js/tet-market.js` STALLS array — drop-in compatible coordinates & indices.
 */
export const STALLS: StallSpec[] = [
  { index: 0, x: -4.5, z: -1.0, ry: 1.12, kind: 'banh-chung', roof: 0, w: 2.6, d: 2.0, who: 0, label: 'BÁNH CHƯNG', vendorName: 'Bà Tư', subtitle: 'Nồi bánh chưng đỏ lửa đêm 30' },
  { index: 1, x: -2.5, z: -3.1, ry: 0.52, kind: 'gio-cha', roof: 1, w: 2.4, d: 1.9, who: 3, label: 'GIÒ CHẢ', vendorName: 'Chú Bảy', subtitle: 'Giò lụa, nem rán gói lá chuối' },
  { index: 2, x: -0.2, z: -3.7, ry: 0.0, kind: 'cau-doi', roof: 2, w: 2.8, d: 2.0, who: 1, label: 'CÂU ĐỐI', vendorName: 'Cụ Đồ', subtitle: 'Thư pháp mực tàu giấy đỏ Phúc Lộc Thọ' },
  { index: 3, x: 2.1, z: -3.4, ry: -0.42, kind: 'banh-keo', roof: 0, w: 2.3, d: 1.8, who: 4, label: 'MỨT TẾT', vendorName: 'Anh Tám', subtitle: 'Hộp mứt sen, mứt gừng, hạt dưa đỏ' },
  { index: 4, x: 4.3, z: -2.2, ry: -0.82, kind: 'ga-thit', roof: 1, w: 2.4, d: 2.0, who: 4, label: 'GÀ LUỘC', vendorName: 'Anh Tám', subtitle: 'Gà trống thiến ngậm hoa hồng, thịt đông' },
  { index: 5, x: -5.1, z: 1.9, ry: 1.52, kind: 'rau-cu', roof: 0, w: 2.2, d: 1.7, who: 5, label: 'RAU CỦ', vendorName: 'Bé Na', subtitle: 'Dưa hành, củ kiệu, lá dong gói bánh' },
  { index: 6, x: 5.0, z: 1.8, ry: -1.5, kind: 'do-ma', roof: 1, w: 2.2, d: 1.7, who: 2, label: 'ĐỒ MÃ', vendorName: 'Cô Hạnh', subtitle: 'Hương vòng, nến đỏ, vàng mã ngày Tết' },
  { index: 7, x: 3.0, z: 1.0, ry: -1.12, kind: 'bat-dia', roof: 0, w: 2.1, d: 1.6, who: 3, label: 'BÁT ĐĨA', vendorName: 'Chú Bảy', subtitle: 'Gốm men lam Bát Tràng, ấm trà xuân' },
  { index: 8, x: -2.9, z: 1.4, ry: 1.0, kind: 'dao', roof: -1, w: 0, d: 0, who: 2, label: 'HOA ĐÀO', vendorName: 'Cô Hạnh', subtitle: 'Cây đào Nhật Tân nở rộ đón Giao thừa' },
];

export const TET_LIXI_COUNT = 12;

export const TET_LIXI_OFFERS: Record<string, LixiOffer> = {
  'cash-5k': { icon: '🪙', name: 'Tiền mặt 20.000đ' },
  'cash-10k': { icon: '💰', name: 'Tiền mặt 30.000đ' },
  'cash-20k': { icon: '💵', name: 'Tiền mặt 50.000đ' },
  'cash-50k': { icon: '💎', name: 'Tiền mặt 100.000đ' },
};

export const TET_LIXI_TABLE: LixiTableRow[] = [
  { w: 2000, kind: 'empty' },
  { w: 2600, kind: 'xp', amount: 3 },
  { w: 1000, kind: 'xp', amount: 5 },
  { w: 400, kind: 'xp', amount: 8 },
  { w: 180, kind: 'xp', amount: 10 },
  { w: 90, kind: 'xp', amount: 15 },
  { w: 35, kind: 'xp', amount: 20 },
  { w: 14, kind: 'xp', amount: 25 },
  { w: 6, kind: 'xp', amount: 35 },
  { w: 2, kind: 'xp', amount: 50 },
  { w: 1, kind: 'xp', amount: 75 },
  { w: 60, kind: 'gift', offer: 'cash-5k' },
  { w: 30, kind: 'gift', offer: 'cash-10k' },
  { w: 12, kind: 'gift', offer: 'cash-20k' },
  { w: 4, kind: 'gift', offer: 'cash-50k' },
];

export const TET_LIXI_WEIGHT = TET_LIXI_TABLE.reduce((n, o) => n + o.w, 0);

function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function tetLixiRoll(seed: string): LixiTableRow {
  let roll = hash32(String(seed)) % TET_LIXI_WEIGHT;
  for (const row of TET_LIXI_TABLE) {
    roll -= row.w;
    if (roll < 0) return row;
  }
  return TET_LIXI_TABLE[0];
}

export function tetLixiIndexOk(n: number): boolean {
  return Number.isInteger(n) && n >= 0 && n < TET_LIXI_COUNT;
}

export function localToWorld(
  originX: number,
  originZ: number,
  ry: number,
  lx: number,
  lz: number
): [number, number] {
  const cos = Math.cos(ry);
  const sin = Math.sin(ry);
  return [originX + lx * cos + lz * sin, originZ - lx * sin + lz * cos];
}

/**
 * Note: Three.js Object3D rotation.y follows:
 * wx = ox + lx * cos(ry) + lz * sin(ry)
 * wz = oz - lx * sin(ry) + lz * cos(ry)
 */
export function stallToWorld(
  stall: StallSpec,
  lx: number,
  ly: number,
  lz: number
): [number, number, number] {
  const [wx, wz] = localToWorld(stall.x, stall.z, stall.ry, lx, lz);
  return [wx, ly, wz];
}

/**
 * Computes whether a world-space point (x, z) penetrates any stall footprint + clearance margin.
 */
export function isPointInsideStall(
  x: number,
  z: number,
  margin = 0.25
): StallSpec | null {
  for (const st of STALLS) {
    if (st.w <= 0 || st.d <= 0) {
      // Peach tree planter radius ~0.85m
      const dist = Math.hypot(x - st.x, z - st.z);
      if (dist < 0.72 + margin) return st;
      continue;
    }
    const dx = x - st.x;
    const dz = z - st.z;
    const cos = Math.cos(-st.ry);
    const sin = Math.sin(-st.ry);
    const lx = dx * cos + dz * sin;
    const lz = -dx * sin + dz * cos;
    if (Math.abs(lx) < st.w / 2 + margin && Math.abs(lz) < st.d / 2 + margin) {
      return st;
    }
  }
  return null;
}

/**
 * Computes deterministic 12 Lì xì positions matching the original repo contract:
 * 6 hanging beneath stall eaves, 3 tucked inside bamboo baskets, 3 dangling from Cây Đào branches.
 */
export function buildLixiSpots(
  daoHooks?: Array<[number, number, number]>
): LixiSpot[] {
  const spots: LixiSpot[] = [];

  // 6 on front-left eaves of stalls [0, 1, 3, 4, 5, 7]
  const eaveStalls = [0, 1, 3, 4, 5, 7];
  eaveStalls.forEach((si) => {
    const s = STALLS[si];
    const [wx, wy, wz] = stallToWorld(s, -(s.w / 2 - 0.14), 1.88, s.d / 2 + 0.08);
    spots.push({
      index: spots.length,
      source: 'stall-eave',
      stallIndex: si,
      x: wx,
      y: wy,
      z: wz,
      ry: s.ry + 0.12,
    });
  });

  // 3 perched visibly in baskets on stalls [0, 1, 5]
  const basketStalls = [0, 1, 5];
  basketStalls.forEach((si, idx) => {
    const s = STALLS[si];
    const bz = (idx % 2 === 0 ? 1 : -1) * (s.d / 2 - 0.42);
    const [wx, wy, wz] = stallToWorld(s, -(s.w / 2 - 0.28), 0.96, bz);
    spots.push({
      index: spots.length,
      source: 'basket',
      stallIndex: si,
      x: wx,
      y: wy,
      z: wz,
      ry: s.ry + 0.5,
    });
  });

  // 3 dangling from outer tips of the Cây Đào hero tree (stall index 8)
  const dao = STALLS[8];
  const fallbackHooks: Array<[number, number, number]> = [
    [dao.x + 0.95, 2.25, dao.z + 0.72],
    [dao.x - 0.82, 2.08, dao.z + 0.78],
    [dao.x + 0.42, 2.55, dao.z - 0.65],
  ];
  const hooks = daoHooks && daoHooks.length >= 3 ? daoHooks.slice(0, 3) : fallbackHooks;
  hooks.forEach(([hx, hy, hz]) => {
    const dx = hx - dao.x;
    const dz = hz - dao.z;
    const ry = Math.atan2(0.2 - hx, 9.8 - hz);
    const push = Math.hypot(dx, dz) > 0.05 ? 0.14 : 0;
    const len = Math.hypot(dx, dz) || 1;
    spots.push({
      index: spots.length,
      source: 'dao-branch',
      stallIndex: 8,
      x: hx + (dx / len) * push,
      y: Math.max(1.4, hy - 0.12),
      z: hz + (dz / len) * push,
      ry,
    });
  });

  return spots;
}

export const MOOD_CONFIGS: Record<LightingMood, MoodConfig> = {
  night: {
    id: 'night',
    label: 'Đêm 30',
    skyTop: 0x0b1220,
    skyMid: 0x162033,
    skyHorizon: 0x2c2b35,
    fogColor: 0x151822,
    fogNear: 28,
    fogFar: 146,
    bgColor: 0x111520,
    hemiSky: 0x5d76a6,
    hemiGround: 0x3b2c1d,
    hemiIntensity: 0.56,
    keyColor: 0xa6c2e8,
    keyIntensity: 0.86,
    keyPos: [-12, 16, 11],
    rimColor: 0xffb86a,
    rimIntensity: 0.78,
    lanternIntensity: 28,
    lanternColor: 0xffa648,
    exposure: 1.08,
    showStars: true,
    showMoon: true,
    envIntensity: 0.34,
  },
  dusk: {
    id: 'dusk',
    label: 'Chiều 30',
    skyTop: 0x5c6670,
    skyMid: 0x8f8e88,
    skyHorizon: 0xd0c2b0,
    fogColor: 0xa89f94,
    fogNear: 28,
    fogFar: 138,
    bgColor: 0x9b9389,
    hemiSky: 0xcfd6dc,
    hemiGround: 0x5c4c39,
    hemiIntensity: 0.88,
    keyColor: 0xffe0b8,
    keyIntensity: 1.25,
    keyPos: [-15, 11.5, -4],
    rimColor: 0xb8cad8,
    rimIntensity: 0.52,
    lanternIntensity: 25,
    lanternColor: 0xffb154,
    exposure: 1.06,
    showStars: false,
    showMoon: false,
    envIntensity: 0.58,
  },
  morning: {
    id: 'morning',
    label: 'Sáng',
    skyTop: 0x7da0bd,
    skyMid: 0xb5c9d8,
    skyHorizon: 0xe6e0d6,
    fogColor: 0xd8d3c9,
    fogNear: 36,
    fogFar: 162,
    bgColor: 0xc6cfd6,
    hemiSky: 0xe2edf4,
    hemiGround: 0x84725a,
    hemiIntensity: 1.02,
    keyColor: 0xfff0d4,
    keyIntensity: 2.05,
    keyPos: [12, 16, 10],
    rimColor: 0xc4d8eb,
    rimIntensity: 0.5,
    lanternIntensity: 5.5,
    lanternColor: 0xffb058,
    exposure: 1.02,
    showStars: false,
    showMoon: false,
    envIntensity: 0.82,
  },
};

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Toàn cảnh',
    pos: [0.8, 6.2, 13.8],
    target: [-0.4, 2.35, -6.4],
  },
  {
    id: 'dao',
    label: 'Cây Đào',
    pos: [0.3, 2.3, 4.7],
    target: [-2.9, 1.9, 1.4],
    stallIndex: 8,
  },
  {
    id: 'cau-doi',
    label: 'Cụ Đồ',
    pos: [-0.1, 2.0, -0.5],
    target: [-0.2, 1.15, -3.7],
    stallIndex: 2,
  },
  {
    id: 'banh-chung',
    label: 'Bánh Chưng',
    pos: [-1.1, 2.15, 0.8],
    target: [-4.5, 1.05, -1.0],
    stallIndex: 0,
  },
  {
    id: 'dinh-lang',
    label: 'Đình Làng',
    pos: [3.8, 4.5, 1.2],
    target: [0, 2.8, -11.6],
  },
  {
    id: 'cay-da-gieng',
    label: 'Cây Đa · Giếng',
    pos: [-2.2, 3.8, -1.8],
    target: [-9.2, 1.8, -7.8],
  },
  {
    id: 'bat-dia',
    label: 'Gốm',
    pos: [0.3, 2.0, 3.2],
    target: [3.0, 1.05, 1.0],
    stallIndex: 7,
  },
  {
    id: 'village',
    label: 'Làng quê',
    pos: [12.5, 16.5, 25.0],
    target: [0, 2.8, -19.0],
  },
];

/**
 * Deterministic safe crowd stroll loops that stay clear of every stall footprint.
 */
export const CROWD_PATHS: Array<{ x: number; z: number; radius: number; speed: number; phase: number; axisX: number; axisZ: number }> = [
  { x: 0.0, z: 2.2, radius: 1.05, speed: 0.42, phase: 0.2, axisX: 1.2, axisZ: 0.85 },
  { x: -0.9, z: 0.1, radius: 0.72, speed: 0.36, phase: 1.4, axisX: 1.1, axisZ: 0.9 },
  { x: 1.0, z: -0.4, radius: 0.68, speed: 0.4, phase: 2.7, axisX: 1.0, axisZ: 1.0 },
  { x: -0.6, z: 4.5, radius: 1.15, speed: 0.38, phase: 3.8, axisX: 1.3, axisZ: 0.7 },
  { x: 1.4, z: 4.1, radius: 0.95, speed: 0.45, phase: 5.1, axisX: 1.2, axisZ: 0.8 },
  { x: -2.2, z: 5.2, radius: 0.85, speed: 0.34, phase: 0.9, axisX: 1.1, axisZ: 0.7 },
  { x: 2.9, z: 5.0, radius: 0.85, speed: 0.41, phase: 2.2, axisX: 1.0, axisZ: 0.8 },
  { x: 0.2, z: 6.8, radius: 1.4, speed: 0.31, phase: 4.3, axisX: 1.5, axisZ: 0.5 },
  { x: -0.2, z: -1.4, radius: 0.55, speed: 0.33, phase: 1.1, axisX: 1.25, axisZ: 0.65 },
  { x: 0.4, z: 1.1, radius: 0.58, speed: 0.37, phase: 2.4, axisX: 1.05, axisZ: 0.85 },
  { x: -1.4, z: 3.4, radius: 0.62, speed: 0.44, phase: 3.1, axisX: 1.1, axisZ: 0.8 },
  { x: 1.7, z: 2.8, radius: 0.6, speed: 0.39, phase: 4.9, axisX: 0.95, axisZ: 0.9 },
  { x: -4.2, z: 4.8, radius: 0.9, speed: 0.35, phase: 0.6, axisX: 1.2, axisZ: 0.75 },
  { x: 4.6, z: 4.6, radius: 0.9, speed: 0.37, phase: 1.8, axisX: 1.15, axisZ: 0.8 },
  { x: -1.1, z: 7.9, radius: 0.9, speed: 0.32, phase: 2.9, axisX: 1.0, axisZ: 0.65 },
  { x: 1.1, z: 8.9, radius: 0.9, speed: 0.34, phase: 5.5, axisX: 0.95, axisZ: 0.6 },
  { x: -0.5, z: 10.4, radius: 0.65, speed: 0.3, phase: 1.6, axisX: 0.95, axisZ: 0.6 },
  { x: 0.8, z: 11.1, radius: 0.65, speed: 0.33, phase: 3.5, axisX: 0.95, axisZ: 0.6 },
  { x: -1.4, z: 6.1, radius: 0.75, speed: 0.36, phase: 4.1, axisX: 0.85, axisZ: 0.7 },
  { x: 1.6, z: 6.2, radius: 0.75, speed: 0.38, phase: 0.4, axisX: 0.85, axisZ: 0.7 },
];

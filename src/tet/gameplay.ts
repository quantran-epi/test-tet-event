/**
 * Pure Learn-and-Earn Tết Event Gameplay State & Rules.
 * Decoupled from React/Three.js so it can be shared directly with `quantran-epi/learn-and-earn`
 * and unit-tested deterministically via `node:test`.
 */

import { TET_LIXI_COUNT, TET_LIXI_OFFERS, tetLixiRoll, type LightingMood } from './layout';

export interface TetQuizQuestion {
  prompt: string;
  options: [string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface TetStallQuest {
  stallIndex: number;
  id: string;
  itemName: string;
  itemIcon: string;
  npcName: string;
  rewardXp: number;
  rewardTurns: number;
  quiz: TetQuizQuestion;
}

export interface TetFortuneSlip {
  id: string;
  calligraphy: string;
  title: string;
  blessing: string;
  rewardXp: number;
  xpMultiplier: number;
}

export interface AoSenLanternRecord {
  id: number;
  wish: string;
  createdAt: number;
}

export type TetDayId =
  | '27-tet'
  | '28-tet'
  | '29-tet'
  | '30-tet'
  | 'mung-1'
  | 'mung-2'
  | 'mung-3'
  | 'mung-4';

export interface TetCalendarDay {
  dayIndex: number; // 0..7
  id: TetDayId;
  shortLabel: string;
  title: string;
  subtitle: string;
  taskSummary: string;
  suggestedMood: LightingMood;
  rewardXp: number;
  rewardTurns: number;
  rewardVnd: number;
  focusAction:
    | { kind: 'stall'; stallIndex: number }
    | { kind: 'dinh-lang' }
    | { kind: 'ao-sen' }
    | { kind: 'lixi' }
    | { kind: 'lesson' };
}

export interface TetGameplayState {
  xp: number;
  cashVnd: number;
  lixiTurns: number;
  lessonsCompleted: number;
  openedLixiIndices: number[];
  completedQuestStalls: number[];
  xpBoostMultiplier: number;
  fortuneSlip: TetFortuneSlip | null;
  lanterns: AoSenLanternRecord[];
  grandChestClaimed: boolean;
  /** 0..7 representing 27 Tết .. Mùng 4, derived automatically from the real Vietnam date */
  currentDayIndex: number;
  /** Current Vietnam hour (0..23) derived automatically from real time */
  simulatedHour: number;
  /** Claimed daily milestone rewards (catch-up supported: any past/current unlocked day can be claimed once ready) */
  claimedDayIds: TetDayId[];
}

export type TetEventPhase = 'before' | 'active' | 'after';

export interface RealTetDayDate {
  dayIndex: number;
  dateLabel: string;     // DD/MM
  fullDateLabel: string; // DD/MM/YYYY
}

export interface RealTetSchedule {
  year: number;
  zodiacName: string;
  phase: TetEventPhase;
  todayLabel: string;    // DD/MM/YYYY
  hour: number;          // 0..23 (Asia/Ho_Chi_Minh)
  minute: number;        // 0..59 (Asia/Ho_Chi_Minh)
  currentDayIndex: number; // 0..7 when active; -1 when before; 7 when after
  daysUntilStart: number;  // days until 27 Tết (0 if active/after)
  isEventActive: boolean;
  dayDates: RealTetDayDate[];
}

interface TetYearEntry {
  year: number;
  zodiacName: string;
  /** Gregorian date of Mùng 1 Tết Nguyên Đán in Vietnam (UTC+7) */
  mung1Year: number;
  mung1Month: number; // 1..12
  mung1Day: number;   // 1..31
}

const VIETNAM_TET_DATES: TetYearEntry[] = [
  { year: 2025, zodiacName: 'Ất Tỵ', mung1Year: 2025, mung1Month: 1, mung1Day: 29 },
  { year: 2026, zodiacName: 'Bính Ngọ', mung1Year: 2026, mung1Month: 2, mung1Day: 17 },
  { year: 2027, zodiacName: 'Đinh Mùi', mung1Year: 2027, mung1Month: 2, mung1Day: 6 },
  { year: 2028, zodiacName: 'Mậu Thân', mung1Year: 2028, mung1Month: 1, mung1Day: 26 },
  { year: 2029, zodiacName: 'Kỷ Dậu', mung1Year: 2029, mung1Month: 2, mung1Day: 13 },
  { year: 2030, zodiacName: 'Canh Tuất', mung1Year: 2030, mung1Month: 2, mung1Day: 2 },
];

const MS_PER_DAY = 86_400_000;

function toEpochDay(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

function formatFromEpochDay(epochDay: number): { dateLabel: string; fullDateLabel: string } {
  const dt = new Date(epochDay * MS_PER_DAY);
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = dt.getUTCFullYear();
  return { dateLabel: `${dd}/${mm}`, fullDateLabel: `${dd}/${mm}/${yyyy}` };
}

function getVietnamNowParts(now: Date): { year: number; month: number; day: number; hour: number; minute: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now);
    const read = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((p) => p.type === type)?.value ?? '0');
    const year = read('year');
    const month = read('month');
    const day = read('day');
    const hour = read('hour') % 24;
    const minute = read('minute') % 60;
    if (year >= 2000 && month >= 1 && day >= 1) {
      return { year, month, day, hour, minute };
    }
  } catch {
    // Fallback below uses fixed UTC+7 offset for Vietnam
  }
  const vn = new Date(now.getTime() + 7 * 3_600_000);
  return {
    year: vn.getUTCFullYear(),
    month: vn.getUTCMonth() + 1,
    day: vn.getUTCDate(),
    hour: vn.getUTCHours(),
    minute: vn.getUTCMinutes(),
  };
}

/**
 * Automatically maps the real current time (Asia/Ho_Chi_Minh) onto the 8-day Tết schedule
 * (Mùng 1 - 4 days = 27 Tết slot .. Mùng 1 + 3 days = Mùng 4 slot).
 */
export function resolveRealTetSchedule(now: Date = new Date()): RealTetSchedule {
  const vn = getVietnamNowParts(now);
  const todayEpoch = toEpochDay(vn.year, vn.month, vn.day);
  const todayLabel = `${String(vn.day).padStart(2, '0')}/${String(vn.month).padStart(2, '0')}/${vn.year}`;

  // Pick the first Tết season whose Mùng 4 (Mùng 1 + 3) has not passed yet
  let target = VIETNAM_TET_DATES[VIETNAM_TET_DATES.length - 1];
  for (const entry of VIETNAM_TET_DATES) {
    const mung4Epoch = toEpochDay(entry.mung1Year, entry.mung1Month, entry.mung1Day) + 3;
    if (mung4Epoch >= todayEpoch) {
      target = entry;
      break;
    }
  }

  const mung1Epoch = toEpochDay(target.mung1Year, target.mung1Month, target.mung1Day);
  const startEpoch = mung1Epoch - 4; // dayIndex 0 (27 Tết slot)
  const endEpoch = mung1Epoch + 3;   // dayIndex 7 (Mùng 4 slot)

  const dayDates: RealTetDayDate[] = Array.from({ length: 8 }, (_, idx) => {
    const formatted = formatFromEpochDay(startEpoch + idx);
    return {
      dayIndex: idx,
      dateLabel: formatted.dateLabel,
      fullDateLabel: formatted.fullDateLabel,
    };
  });

  if (todayEpoch < startEpoch) {
    return {
      year: target.year,
      zodiacName: target.zodiacName,
      phase: 'before',
      todayLabel,
      hour: vn.hour,
      minute: vn.minute,
      currentDayIndex: -1,
      daysUntilStart: startEpoch - todayEpoch,
      isEventActive: false,
      dayDates,
    };
  }

  if (todayEpoch > endEpoch) {
    return {
      year: target.year,
      zodiacName: target.zodiacName,
      phase: 'after',
      todayLabel,
      hour: vn.hour,
      minute: vn.minute,
      currentDayIndex: 7,
      daysUntilStart: 0,
      isEventActive: false,
      dayDates,
    };
  }

  return {
    year: target.year,
    zodiacName: target.zodiacName,
    phase: 'active',
    todayLabel,
    hour: vn.hour,
    minute: vn.minute,
    currentDayIndex: todayEpoch - startEpoch,
    daysUntilStart: 0,
    isEventActive: true,
    dayDates,
  };
}

export const INITIAL_LIXI_TURNS = 3;
export const LESSON_REWARD_XP = 25;
export const LESSON_REWARD_TURNS = 2;
export const LANTERN_COST_XP = 15;
export const GRAND_CHEST_REWARD_XP = 120;
export const GRAND_CHEST_BONUS_VND = 50000;

export const TET_CALENDAR_DAYS: TetCalendarDay[] = [
  {
    dayIndex: 0,
    id: '27-tet',
    shortLabel: '27 Tết',
    title: '27 Tết · Dạo Chợ Chọn Đào',
    subtitle: 'Mở màn tuần lễ Tết, đi chợ sớm ngắm hoa và khởi động nhịp học.',
    taskSummary: 'Sắm Cành Đào Nhật Tân (Cô Hạnh) & học tối thiểu 1 bài.',
    suggestedMood: 'morning',
    rewardXp: 40,
    rewardTurns: 2,
    rewardVnd: 0,
    focusAction: { kind: 'stall', stallIndex: 8 },
  },
  {
    dayIndex: 1,
    id: '28-tet',
    shortLabel: '28 Tết',
    title: '28 Tết · Nồi Bánh Chưng Bếp Lửa',
    subtitle: 'Chuẩn bị mâm cỗ truyền thống bên bếp lửa hồng góc chợ.',
    taskSummary: 'Sắm Bánh Chưng (Bà Tư) và Giò Lụa (Chú Bảy).',
    suggestedMood: 'dusk',
    rewardXp: 50,
    rewardTurns: 2,
    rewardVnd: 0,
    focusAction: { kind: 'stall', stallIndex: 0 },
  },
  {
    dayIndex: 2,
    id: '29-tet',
    shortLabel: '29 Tết',
    title: '29 Tết · Câu Đối & Khay Mứt Xuân',
    subtitle: 'Trang hoàng nhà cửa đón Tết, chuẩn bị mứt gừng và chữ đẹp.',
    taskSummary: 'Sắm Câu Đối Đỏ (Cụ Đồ) và Hộp Mứt Tết (Anh Tám).',
    suggestedMood: 'dusk',
    rewardXp: 55,
    rewardTurns: 2,
    rewardVnd: 0,
    focusAction: { kind: 'stall', stallIndex: 2 },
  },
  {
    dayIndex: 3,
    id: '30-tet',
    shortLabel: '30 Tết',
    title: 'Đêm 30 · Nhận Rương Lộc Giao Thừa',
    subtitle: 'Đêm Giao Thừa không cần làm bài — vào thẳng Đình Làng nhận rương thưởng Tết!',
    taskSummary: 'Mở Rương Lộc Giao Thừa tại Đình Làng (không cần làm bài hay đủ 5 món).',
    suggestedMood: 'night',
    rewardXp: 80,
    rewardTurns: 3,
    rewardVnd: 20000,
    focusAction: { kind: 'dinh-lang' },
  },
  {
    dayIndex: 4,
    id: 'mung-1',
    shortLabel: 'Mùng 1',
    title: 'Mùng 1 · Du Xuân Hái Lộc Lì Xì',
    subtitle: 'Đầu năm đi chơi nhẹ nhàng, không bắt buộc làm bài — dùng lượt sẵn để hái lì xì!',
    taskSummary: 'Mở tối thiểu 2 bao lì xì bất kỳ quanh chợ (không cần làm bài).',
    suggestedMood: 'morning',
    rewardXp: 50,
    rewardTurns: 2,
    rewardVnd: 20000,
    focusAction: { kind: 'lixi' },
  },
  {
    dayIndex: 5,
    id: 'mung-2',
    shortLabel: 'Mùng 2',
    title: 'Mùng 2 · Khai Bút Xin Chữ Đình Làng',
    subtitle: 'Mùng 2 khai bút đầu xuân, xin chữ Thư Pháp (福/祿/智/安) kích hoạt bùa x2 XP.',
    taskSummary: 'Xin Chữ Đầu Xuân tại Đình Làng để bật bùa x2 XP.',
    suggestedMood: 'morning',
    rewardXp: 60,
    rewardTurns: 2,
    rewardVnd: 0,
    focusAction: { kind: 'dinh-lang' },
  },
  {
    dayIndex: 6,
    id: 'mung-3',
    shortLabel: 'Mùng 3',
    title: 'Mùng 3 · Thả Đèn Hoa Đăng Ao Sen',
    subtitle: 'Mùng 3 Tết Thầy, gửi lời chúc học tập tốt lên mặt hồ Ao Sen.',
    taskSummary: 'Thả tối thiểu 1 Đèn Hoa Đăng tại Ao Sen.',
    suggestedMood: 'dusk',
    rewardXp: 60,
    rewardTurns: 2,
    rewardVnd: 0,
    focusAction: { kind: 'ao-sen' },
  },
  {
    dayIndex: 7,
    id: 'mung-4',
    shortLabel: 'Mùng 4',
    title: 'Mùng 4 · Hóa Vàng Tổng Kết Xuân',
    subtitle: 'Cơ chế Grace: chỉ cần đạt ≥ 5/8 mốc ngày & 2 bài học là nhận Đại Lộc!',
    taskSummary: 'Hoàn thành ≥ 2 bài học & nhận ≥ 5 mốc ngày Tết trước đó.',
    suggestedMood: 'dusk',
    rewardXp: 150,
    rewardTurns: 3,
    rewardVnd: 50000,
    focusAction: { kind: 'lesson' },
  },
];

export const TET_STALL_QUESTS: TetStallQuest[] = [
  {
    stallIndex: 0,
    id: 'banh-chung',
    itemName: 'Cặp Bánh Chưng xanh',
    itemIcon: '🟩',
    npcName: 'Bà Tư',
    rewardXp: 30,
    rewardTurns: 1,
    quiz: {
      prompt: 'Theo truyền thuyết Lang Liêu, Bánh Chưng hình vuông tượng trưng cho điều gì?',
      options: ['Đất (Âm, nuôi dưỡng vạn vật)', 'Mặt Trời rực rỡ ban mai', 'Biển khơi bốn phương'],
      correctIndex: 0,
      explanation: 'Bánh Chưng vuông tượng trưng cho Đất, còn Bánh Giầy tròn tượng trưng cho Trời.',
    },
  },
  {
    stallIndex: 1,
    id: 'gio-cha',
    itemName: 'Đòn Giò Lụa Tết',
    itemIcon: '🎍',
    npcName: 'Chú Bảy',
    rewardXp: 25,
    rewardTurns: 1,
    quiz: {
      prompt: 'Để giò lụa thơm ngon đúng vị truyền thống Bắc Bộ, người ta gói giò bằng lá gì?',
      options: ['Lá sen tươi', 'Lá chuối tươi buộc lạt giang', 'Lá bàng khô'],
      correctIndex: 1,
      explanation: 'Lá chuối tươi giúp giò giữ trọn hương thơm dịu và sắc trắng hồng tự nhiên.',
    },
  },
  {
    stallIndex: 2,
    id: 'cau-doi',
    itemName: 'Đôi Câu Đối Đỏ',
    itemIcon: '🧧',
    npcName: 'Cụ Đồ',
    rewardXp: 35,
    rewardTurns: 2,
    quiz: {
      prompt: 'Bộ ba chữ Hán Nôm hay xin nhất dịp Tết ở sạp Cụ Đồ là gì?',
      options: ['Phúc · Lộc · Thọ', 'Xuân · Hạ · Thu', 'Sơn · Thủy · Phong'],
      correctIndex: 0,
      explanation: 'Phúc (phúc lành), Lộc (tài lộc), Thọ (trường thọ) là ba ước nguyện đầu xuân.',
    },
  },
  {
    stallIndex: 3,
    id: 'banh-keo',
    itemName: 'Hộp Mứt & Hạt Dưa',
    itemIcon: '🍬',
    npcName: 'Anh Tám',
    rewardXp: 25,
    rewardTurns: 1,
    quiz: {
      prompt: 'Trong khay mứt Tết cổ truyền, mứt gừng vàng cay ấm mang ý nghĩa gì cho năm mới?',
      options: ['Cuộc sống ấm áp, gắn kết sum vầy', 'Làn gió mát giữa mùa hè', 'Lời nhắc nhở đi ngủ sớm'],
      correctIndex: 0,
      explanation: 'Vị cay ấm của mứt gừng tượng trưng cho sự ấm no, tình thân gắn bó đầu xuân.',
    },
  },
  {
    stallIndex: 8,
    id: 'dao',
    itemName: 'Cành Đào Nhật Tân',
    itemIcon: '🌸',
    npcName: 'Cô Hạnh',
    rewardXp: 35,
    rewardTurns: 2,
    quiz: {
      prompt: 'Hoa Đào ngày Tết trong văn hóa miền Bắc không chỉ làm đẹp nhà mà còn tượng trưng cho điều gì?',
      options: ['Sinh khí mới, xua điều xấu đón may mắn', 'Mùa gặt lúa chiêm tháng Năm', 'Khởi đầu mùa mưa ngâu'],
      correctIndex: 0,
      explanation: 'Sắc đào hồng thắm mang tinh hoa ngũ hành, xua tà khí và gieo mầm an khang.',
    },
  },
];

export const TET_FORTUNE_SLIPS: TetFortuneSlip[] = [
  {
    id: 'phuc',
    calligraphy: '福',
    title: 'Quẻ Đại Cát · Chữ Phúc',
    blessing: 'Học hành tấn tới, tâm an trí sáng, mọi bài thi đều hanh thông.',
    rewardXp: 40,
    xpMultiplier: 2,
  },
  {
    id: 'loc',
    calligraphy: '祿',
    title: 'Quẻ Tài Lộc · Chữ Lộc',
    blessing: 'Kiến thức sinh lộc, chăm chỉ tích lũy sẽ gặt hái phần thưởng lớn.',
    rewardXp: 45,
    xpMultiplier: 2,
  },
  {
    id: 'tri',
    calligraphy: '智',
    title: 'Quẻ Minh Trí · Chữ Trí',
    blessing: 'Đọc một hiểu mười, mở khóa kỹ năng mới nhanh gấp bội.',
    rewardXp: 50,
    xpMultiplier: 2,
  },
  {
    id: 'an',
    calligraphy: '安',
    title: 'Quẻ Bình An · Chữ An',
    blessing: 'Vững nhịp học mỗi ngày, giữ vững chuỗi ngày tích điểm suốt mùa xuân.',
    rewardXp: 35,
    xpMultiplier: 2,
  },
];

export const DEFAULT_LANTERN_WISHES: string[] = [
  'Năm mới học giỏi, đạt mục tiêu mỗi ngày!',
  'Gia đình bình an, vạn sự như ý!',
  'Tích thật nhiều kiến thức và lộc xuân!',
  'Chúc mọi người một đêm Giao thừa ấm áp!',
];

export function createInitialGameplayState(now?: Date): TetGameplayState {
  const schedule = now ? resolveRealTetSchedule(now) : null;
  return {
    xp: 30,
    cashVnd: 0,
    lixiTurns: INITIAL_LIXI_TURNS,
    lessonsCompleted: 0,
    openedLixiIndices: [],
    completedQuestStalls: [],
    xpBoostMultiplier: 1,
    fortuneSlip: null,
    lanterns: [],
    grandChestClaimed: false,
    currentDayIndex: schedule ? schedule.currentDayIndex : 0,
    simulatedHour: schedule ? schedule.hour : 16,
    claimedDayIds: [],
  };
}

export function getQuestByStallIndex(stallIndex: number): TetStallQuest | null {
  return TET_STALL_QUESTS.find((q) => q.stallIndex === stallIndex) ?? null;
}

export function parseCashGiftVnd(offerKey?: string): number {
  switch (offerKey) {
    case 'cash-5k':
      return 20000;
    case 'cash-10k':
      return 30000;
    case 'cash-20k':
      return 50000;
    case 'cash-50k':
      return 100000;
    default:
      return 0;
  }
}

export function applyLessonCompletion(state: TetGameplayState): {
  next: TetGameplayState;
  gainedXp: number;
  gainedTurns: number;
} {
  const gainedXp = LESSON_REWARD_XP * state.xpBoostMultiplier;
  const gainedTurns = LESSON_REWARD_TURNS;
  return {
    next: {
      ...state,
      xp: state.xp + gainedXp,
      lixiTurns: state.lixiTurns + gainedTurns,
      lessonsCompleted: state.lessonsCompleted + 1,
    },
    gainedXp,
    gainedTurns,
  };
}

export function applyOpenLixi(
  state: TetGameplayState,
  index: number,
  seedPrefix = 'preview-2026|tet'
): {
  ok: boolean;
  reason?: 'already-opened' | 'no-turns' | 'invalid-index';
  next: TetGameplayState;
  title: string;
  detail: string;
  gainedXp: number;
  gainedVnd: number;
} {
  if (!Number.isInteger(index) || index < 0 || index >= TET_LIXI_COUNT) {
    return {
      ok: false,
      reason: 'invalid-index',
      next: state,
      title: 'Bao lì xì không hợp lệ',
      detail: '',
      gainedXp: 0,
      gainedVnd: 0,
    };
  }
  if (state.openedLixiIndices.includes(index)) {
    return {
      ok: false,
      reason: 'already-opened',
      next: state,
      title: 'Bao lì xì đã được mở',
      detail: 'Hãy tìm bao lì xì đỏ khác trong chợ.',
      gainedXp: 0,
      gainedVnd: 0,
    };
  }
  if (state.lixiTurns <= 0) {
    return {
      ok: false,
      reason: 'no-turns',
      next: state,
      title: 'Hết lượt hái lộc!',
      detail: 'Hãy hoàn thành 1 bài học hoặc trả lời câu đố ở các sạp để nhận thêm lượt mở lì xì.',
      gainedXp: 0,
      gainedVnd: 0,
    };
  }

  const roll = tetLixiRoll(`${seedPrefix}|${index}`);
  let title = 'Chúc mừng năm mới';
  let detail = `Bao lì xì số ${index + 1} · Lời chúc An Khang Thịnh Vượng`;
  let gainedXp = 5;
  let gainedVnd = 0;

  if (roll.kind === 'xp' && roll.amount) {
    gainedXp = roll.amount * state.xpBoostMultiplier;
    title = `+${gainedXp} XP`;
    detail =
      state.xpBoostMultiplier > 1
        ? `Bao lì xì số ${index + 1} · Đã nhân đôi lộc Đình Làng (x${state.xpBoostMultiplier})!`
        : `Bao lì xì số ${index + 1} · Đồng bộ tỷ lệ tet-lixi`;
  } else if (roll.kind === 'gift' && roll.offer && TET_LIXI_OFFERS[roll.offer]) {
    const offer = TET_LIXI_OFFERS[roll.offer];
    gainedVnd = parseCashGiftVnd(roll.offer);
    gainedXp = 10 * state.xpBoostMultiplier;
    title = `${offer.name} (+${gainedXp} XP)`;
    detail = `Quà hiếm từ bao lì xì số ${index + 1}!`;
  }

  return {
    ok: true,
    next: {
      ...state,
      xp: state.xp + gainedXp,
      cashVnd: state.cashVnd + gainedVnd,
      lixiTurns: state.lixiTurns - 1,
      openedLixiIndices: [...state.openedLixiIndices, index],
    },
    title,
    detail,
    gainedXp,
    gainedVnd,
  };
}

export function applyAnswerStallQuiz(
  state: TetGameplayState,
  stallIndex: number,
  chosenOptionIndex: number
): {
  correct: boolean;
  alreadyDone: boolean;
  next: TetGameplayState;
  gainedXp: number;
  gainedTurns: number;
  explanation: string;
} {
  const quest = getQuestByStallIndex(stallIndex);
  if (!quest) {
    return {
      correct: false,
      alreadyDone: false,
      next: state,
      gainedXp: 0,
      gainedTurns: 0,
      explanation: 'Gian hàng này không có nhiệm vụ sắm Tết.',
    };
  }
  if (state.completedQuestStalls.includes(stallIndex)) {
    return {
      correct: true,
      alreadyDone: true,
      next: state,
      gainedXp: 0,
      gainedTurns: 0,
      explanation: quest.quiz.explanation,
    };
  }
  if (chosenOptionIndex !== quest.quiz.correctIndex) {
    return {
      correct: false,
      alreadyDone: false,
      next: state,
      gainedXp: 0,
      gainedTurns: 0,
      explanation: 'Chưa đúng rồi, bạn thử chọn lại nhé!',
    };
  }

  const gainedXp = quest.rewardXp * state.xpBoostMultiplier;
  const gainedTurns = quest.rewardTurns;
  return {
    correct: true,
    alreadyDone: false,
    next: {
      ...state,
      xp: state.xp + gainedXp,
      lixiTurns: state.lixiTurns + gainedTurns,
      completedQuestStalls: [...state.completedQuestStalls, stallIndex],
    },
    gainedXp,
    gainedTurns,
    explanation: quest.quiz.explanation,
  };
}

export function applyDrawDinhFortune(
  state: TetGameplayState,
  slipIndex?: number
): {
  alreadyDrawn: boolean;
  slip: TetFortuneSlip;
  next: TetGameplayState;
} {
  if (state.fortuneSlip) {
    return {
      alreadyDrawn: true,
      slip: state.fortuneSlip,
      next: state,
    };
  }
  const idx =
    typeof slipIndex === 'number'
      ? Math.abs(slipIndex) % TET_FORTUNE_SLIPS.length
      : (state.lessonsCompleted + state.xp + state.completedQuestStalls.length) % TET_FORTUNE_SLIPS.length;
  const slip = TET_FORTUNE_SLIPS[idx];
  return {
    alreadyDrawn: false,
    slip,
    next: {
      ...state,
      xp: state.xp + slip.rewardXp,
      xpBoostMultiplier: Math.max(state.xpBoostMultiplier, slip.xpMultiplier),
      fortuneSlip: slip,
    },
  };
}

export function applyReleaseLantern(
  state: TetGameplayState,
  wishText: string
): {
  ok: boolean;
  reason?: 'not-enough-xp';
  next: TetGameplayState;
  record?: AoSenLanternRecord;
} {
  if (state.xp < LANTERN_COST_XP) {
    return { ok: false, reason: 'not-enough-xp', next: state };
  }
  const trimmed = wishText.trim() || DEFAULT_LANTERN_WISHES[state.lanterns.length % DEFAULT_LANTERN_WISHES.length];
  const record: AoSenLanternRecord = {
    id: state.lanterns.length + 1,
    wish: trimmed,
    createdAt: Date.now(),
  };
  return {
    ok: true,
    next: {
      ...state,
      xp: state.xp - LANTERN_COST_XP,
      lanterns: [...state.lanterns, record],
    },
    record,
  };
}

export function applyClaimGrandChest(state: TetGameplayState): {
  ok: boolean;
  reason?: 'incomplete-quests' | 'already-claimed';
  next: TetGameplayState;
  gainedXp: number;
  gainedVnd: number;
} {
  if (state.grandChestClaimed) {
    return { ok: false, reason: 'already-claimed', next: state, gainedXp: 0, gainedVnd: 0 };
  }
  const unlockedByNewYearsEve = state.currentDayIndex >= 3;
  if (state.completedQuestStalls.length < TET_STALL_QUESTS.length && !unlockedByNewYearsEve) {
    return { ok: false, reason: 'incomplete-quests', next: state, gainedXp: 0, gainedVnd: 0 };
  }
  const gainedXp = GRAND_CHEST_REWARD_XP * state.xpBoostMultiplier;
  const gainedVnd = GRAND_CHEST_BONUS_VND;
  return {
    ok: true,
    next: {
      ...state,
      xp: state.xp + gainedXp,
      cashVnd: state.cashVnd + gainedVnd,
      lixiTurns: state.lixiTurns + 3,
      grandChestClaimed: true,
    },
    gainedXp,
    gainedVnd,
  };
}

export interface GuidedTarget {
  kind: 'stall' | 'dinh-chest' | 'lixi' | 'done';
  label: string;
  hint: string;
  stallIndex?: number;
  lixiIndex?: number;
}

export function getNextGuidedTarget(state: TetGameplayState): GuidedTarget {
  if (!state.grandChestClaimed && state.currentDayIndex >= 3) {
    return {
      kind: 'dinh-chest',
      label: 'Đình Làng · Rương Giao Thừa',
      hint: 'Đêm 30 không cần làm bài — tới Đình Làng mở Rương Lộc Tết ngay!',
    };
  }

  const nextQuest = TET_STALL_QUESTS.find((q) => !state.completedQuestStalls.includes(q.stallIndex));
  if (nextQuest && state.currentDayIndex < 4) {
    return {
      kind: 'stall',
      label: `Sắm ${nextQuest.itemName}`,
      hint: `Gặp ${nextQuest.npcName} để trả lời câu đố (+${nextQuest.rewardXp * state.xpBoostMultiplier} XP)`,
      stallIndex: nextQuest.stallIndex,
    };
  }

  if (!state.grandChestClaimed && !nextQuest) {
    return {
      kind: 'dinh-chest',
      label: 'Đình Làng · Rương Giao Thừa',
      hint: 'Đã đủ 5/5 món Sắm Tết! Tới Đình Làng mở Rương Lộc.',
    };
  }

  let nextLixiIndex = -1;
  for (let i = 0; i < TET_LIXI_COUNT; i++) {
    if (!state.openedLixiIndices.includes(i)) {
      nextLixiIndex = i;
      break;
    }
  }
  if (nextLixiIndex >= 0 && state.lixiTurns > 0) {
    return {
      kind: 'lixi',
      label: `Bao lì xì đỏ #${nextLixiIndex + 1}`,
      hint: `Đom đóm đang dẫn tới bao lì xì chưa mở (bạn còn ${state.lixiTurns} lượt).`,
      lixiIndex: nextLixiIndex,
    };
  }

  return {
    kind: 'done',
    label: nextLixiIndex >= 0 ? 'Học 1 bài nhận lượt lì xì' : 'Ao Sen · Thả Hoa Đăng',
    hint:
      nextLixiIndex >= 0
        ? `Còn ${TET_LIXI_COUNT - state.openedLixiIndices.length} bao lì xì — học 1 bài để nhận thêm lượt mở!`
        : 'Bạn đã khám phá trọn vẹn Chợ Tết! Hãy thả đèn Hoa Đăng tại Ao Sen.',
  };
}

export function isCalendarDayCompleted(state: TetGameplayState, dayId: TetDayId): boolean {
  switch (dayId) {
    case '27-tet':
      return state.completedQuestStalls.includes(8) && state.lessonsCompleted >= 1;
    case '28-tet':
      return state.completedQuestStalls.includes(0) && state.completedQuestStalls.includes(1);
    case '29-tet':
      return state.completedQuestStalls.includes(2) && state.completedQuestStalls.includes(3);
    case '30-tet':
      return state.grandChestClaimed;
    case 'mung-1':
      return state.openedLixiIndices.length >= 2;
    case 'mung-2':
      return state.fortuneSlip !== null;
    case 'mung-3':
      return state.lanterns.length >= 1;
    case 'mung-4': {
      const priorClaimed = state.claimedDayIds.filter((id) => id !== 'mung-4').length;
      return state.lessonsCompleted >= 2 && priorClaimed >= 5;
    }
    default:
      return false;
  }
}

export interface CalendarDayStatus {
  day: TetCalendarDay;
  unlocked: boolean;
  completed: boolean;
  claimed: boolean;
  isCatchUp: boolean;
}

export function getCalendarDayStatus(
  state: TetGameplayState,
  dayIndex: number,
  unlockAllPreview = false
): CalendarDayStatus | null {
  const day = TET_CALENDAR_DAYS[dayIndex];
  if (!day) return null;
  const unlocked = unlockAllPreview || (state.currentDayIndex >= 0 && day.dayIndex <= state.currentDayIndex);
  const completed = isCalendarDayCompleted(state, day.id);
  const claimed = state.claimedDayIds.includes(day.id);
  const isCatchUp = unlocked && !claimed && day.dayIndex < state.currentDayIndex;
  return { day, unlocked, completed, claimed, isCatchUp };
}

export function getDefaultHourForDay(dayId: TetDayId): number {
  switch (dayId) {
    case '27-tet':
      return 16;
    case '28-tet':
      return 16;
    case '29-tet':
      return 17;
    case '30-tet':
      return 21;
    case 'mung-1':
      return 9;
    case 'mung-2':
      return 9;
    case 'mung-3':
      return 18;
    case 'mung-4':
      return 17;
  }
}

export function normalizeSimulatedHour(hour: number): number {
  if (!Number.isFinite(hour)) return 16;
  const h = Math.floor(hour) % 24;
  return h < 0 ? h + 24 : h;
}

/**
 * Fireworks ONLY appear from 19:00 on Đêm 30 Tết through 03:59 on Mùng 1 Tết (until 04:00 AM).
 */
export function isFireworksActiveWindow(dayId: TetDayId, hour: number): boolean {
  const h = normalizeSimulatedHour(hour);
  if (dayId === '30-tet') {
    return h >= 19 && h <= 23;
  }
  if (dayId === 'mung-1') {
    return h >= 0 && h < 4;
  }
  return false;
}

export function getSuggestedMoodForDayAndHour(dayId: TetDayId, hour: number): LightingMood {
  const h = normalizeSimulatedHour(hour);
  // Vietnam winter/spring dusk is ~16:00-17:59; night 18:00-05:59; daytime 06:00-15:59
  if (h >= 18 || h < 6) return 'night';
  if (h >= 16 && h < 18) return 'dusk';
  if (dayId === '30-tet' && h >= 18) return 'night';
  return 'morning';
}

export type TimeOfDayPeriod =
  | 'dawn'
  | 'morning'
  | 'midday'
  | 'afternoon'
  | 'evening'
  | 'late-night';

export interface VillageActivityState {
  dayId: TetDayId;
  hour: number;
  timePeriod: TimeOfDayPeriod;
  timePeriodLabel: string;
  crowdLevelLabel: string;
  wrappingBanhChung: boolean;
  boilingBanhChung: boolean;
  giaoThuaOffering: boolean;
  watchingFireworks: boolean;
  fireworksAllowed: boolean;
  /** Fraction of plaza strolling crowd active (0..1) */
  marketCrowdRatio: number;
  /** Fraction of stall shoppers browsing (0..1) */
  marketShopperRatio: number;
  /** Fraction of village road walkers & cyclists active (0..1) */
  villageRoadRatio: number;
  /** Authentic activity toggles by Tết day & time of day */
  showMarketVendors: boolean;
  showIndoorFamily: boolean;
  showSweepers: boolean;
  showTeaElders: boolean;
  showPlayingKids: boolean;
  showFieldWorkers: boolean;
  activityLabels: string[];
}

function getTimeOfDayPeriod(hour: number): { period: TimeOfDayPeriod; label: string } {
  if (hour >= 5 && hour < 8) return { period: 'dawn', label: 'Sáng sớm' };
  if (hour >= 8 && hour < 11) return { period: 'morning', label: 'Buổi sáng' };
  if (hour >= 11 && hour < 14) return { period: 'midday', label: 'Buổi trưa' };
  if (hour >= 14 && hour < 18) return { period: 'afternoon', label: 'Buổi chiều' };
  if (hour >= 18 && hour < 22) return { period: 'evening', label: 'Buổi tối' };
  return { period: 'late-night', label: 'Đêm khuya' };
}

function getCrowdDensity(
  dayId: TetDayId,
  hour: number
): { crowd: number; shopper: number; road: number } {
  const { period } = getTimeOfDayPeriod(hour);

  // Riêng Đêm 30 (30 Tết 19:00-23:59 & Mùng 1 00:00-01:59): nhộn nhịp nhất dịp Tết!
  if ((dayId === '30-tet' && hour >= 19) || (dayId === 'mung-1' && hour < 2)) {
    return { crowd: 1.0, shopper: 0.78, road: 1.0 };
  }

  // 27-29 Tết: sáng sớm đi làm đồng, trưa về ăn cơm, chiều đông đúc nhất, đêm từ 22h chợ đóng cửa
  if (dayId === '27-tet' || dayId === '28-tet' || dayId === '29-tet') {
    switch (period) {
      case 'dawn':
        return { crowd: 0.28, shopper: 0.22, road: 0.6 };
      case 'morning':
        return { crowd: 0.68, shopper: 0.65, road: 0.8 };
      case 'midday':
        return { crowd: 0.18, shopper: 0.15, road: 0.2 };
      case 'afternoon':
        return { crowd: 1.0, shopper: 1.0, road: 0.96 };
      case 'evening':
        return { crowd: 0.48, shopper: 0.42, road: 0.45 };
      case 'late-night':
        return { crowd: 0.0, shopper: 0.0, road: 0.08 };
    }
  }

  // 30 Tết (ban ngày -> 18h ăn cơm tất niên -> 19h+ xử lý ở trên: nhộn nhịp nhất)
  if (dayId === '30-tet') {
    if (hour >= 18) return { crowd: 0.42, shopper: 0.3, road: 0.45 };
    switch (period) {
      case 'dawn':
        return { crowd: 0.34, shopper: 0.3, road: 0.65 };
      case 'morning':
        return { crowd: 0.76, shopper: 0.74, road: 0.88 };
      case 'midday':
        return { crowd: 0.22, shopper: 0.18, road: 0.24 };
      case 'afternoon':
        return { crowd: 0.95, shopper: 0.92, road: 0.94 };
      default:
        return { crowd: 0.0, shopper: 0.0, road: 0.08 };
    }
  }

  // Mùng 1 (00-01h đã xử lý ở trên là Đêm 30 đón Giao Thừa; từ 02h ngủ nghỉ)
  if (dayId === 'mung-1') {
    switch (period) {
      case 'dawn':
        return { crowd: 0.16, shopper: 0.1, road: 0.28 };
      case 'morning':
        return { crowd: 0.46, shopper: 0.28, road: 0.72 };
      case 'midday':
        return { crowd: 0.14, shopper: 0.1, road: 0.18 };
      case 'afternoon':
        return { crowd: 0.72, shopper: 0.45, road: 0.88 };
      case 'evening':
        return { crowd: 0.36, shopper: 0.22, road: 0.4 };
      case 'late-night':
        return { crowd: 0.0, shopper: 0.0, road: 0.08 };
    }
  }

  // Mùng 2-4: sáng sớm vắng, trưa quây quần ăn cơm, chiều du xuân đông nhất, đêm 22h+ yên tĩnh
  switch (period) {
    case 'dawn':
      return { crowd: 0.22, shopper: 0.16, road: 0.48 };
    case 'morning':
      return { crowd: 0.56, shopper: 0.48, road: 0.78 };
    case 'midday':
      return { crowd: 0.16, shopper: 0.12, road: 0.2 };
    case 'afternoon':
      return { crowd: 0.86, shopper: 0.72, road: 0.92 };
    case 'evening':
      return { crowd: 0.42, shopper: 0.3, road: 0.42 };
    case 'late-night':
      return { crowd: 0.0, shopper: 0.0, road: 0.08 };
  }
}

export function getActiveVillageActivities(dayId: TetDayId, hour: number): VillageActivityState {
  const h = normalizeSimulatedHour(hour);
  const { period, label: timePeriodLabel } = getTimeOfDayPeriod(h);
  const density = getCrowdDensity(dayId, h);

  const isGiaoThuaPeak = (dayId === '30-tet' && h >= 19) || (dayId === 'mung-1' && h < 2);
  const isNormalNight = period === 'late-night' && !isGiaoThuaPeak;

  const wrappingBanhChung = (dayId === '28-tet' || dayId === '29-tet') && h >= 6 && h < 22;
  const boilingBanhChung = dayId === '28-tet' || dayId === '29-tet' || (dayId === '30-tet' && h < 18);
  const giaoThuaOffering = (dayId === '30-tet' && h >= 17) || (dayId === 'mung-1' && h < 5);
  const fireworksAllowed = isFireworksActiveWindow(dayId, h);
  const watchingFireworks = fireworksAllowed;

  // Stall vendors go home to sleep during normal late nights (22:00-04:59) when market is empty
  const showMarketVendors = density.crowd > 0 || density.shopper > 0 || isGiaoThuaPeak;
  // Families gather visibly inside open houses while awake (especially lunch, dinner, Giao Thừa), sleep 22h-05h
  const showIndoorFamily = !isNormalNight;
  // Vietnamese tradition: never sweep yards on Mùng 1; daytime only, pausing at lunch/night
  const showSweepers =
    dayId !== 'mung-1' &&
    ((dayId === '30-tet' && h >= 6 && h < 15 && !(h >= 11 && h < 13)) ||
      (dayId !== '30-tet' && h >= 6 && h < 17 && !(h >= 11 && h < 13)));
  // Elders drink tea outside during awake daytime/evening (and stay up for Giao Thừa), rest from 22h
  const showTeaElders = (h >= 7 && h < 22) || isGiaoThuaPeak;
  // Children play outside except midday lunch/nap (11-13h) and night (22h+), staying up for Giao Thừa
  const showPlayingKids = (h >= 7 && h < 11) || (h >= 14 && h < 22) || isGiaoThuaPeak;
  // Farmers go to the fields early morning (5-10h) and afternoon (14-17h); rest at midday lunch & Mùng 1
  const showFieldWorkers =
    dayId !== 'mung-1' && ((h >= 5 && h < 11) || (h >= 14 && h < 18));

  const crowdLevelLabel = isGiaoThuaPeak
    ? 'Đêm 30 nhộn nhịp nhất'
    : density.crowd === 0
      ? 'Chợ nghỉ đêm'
      : density.crowd >= 0.85
        ? 'Chợ chiều đông đúc'
        : density.crowd >= 0.55
          ? 'Chợ nhộn nhịp'
          : density.crowd >= 0.25
            ? 'Chợ ít người'
            : 'Chợ rất vắng';

  const activityLabels: string[] = [];
  if (isGiaoThuaPeak) {
    activityLabels.push('Đón Giao Thừa', 'Tụ tập xem pháo hoa');
  } else if (isNormalNight) {
    activityLabels.push('Đêm khuya cả làng ngủ nghỉ');
  } else if (period === 'dawn') {
    activityLabels.push(dayId === 'mung-1' ? 'Sáng sớm yên bình ngày Tết' : 'Đa phần ra đồng làm sớm');
  } else if (period === 'midday') {
    activityLabels.push('Cả nhà về ăn cơm trưa');
  } else if (period === 'afternoon') {
    activityLabels.push('Phiên chợ chiều đông nhất ngày');
  }

  if (!isNormalNight && !isGiaoThuaPeak) {
    if (wrappingBanhChung) activityLabels.push('Gói bánh chưng');
    if (boilingBanhChung) activityLabels.push('Luộc bánh chưng');
    if (giaoThuaOffering) activityLabels.push('Cúng Giao Thừa');
    if (dayId === '30-tet' && h === 18) activityLabels.push('Ăn cơm tất niên');
    if (showSweepers && dayId === '27-tet' && period === 'morning') activityLabels.push('Quét dọn sân nhà');
    if (activityLabels.length === 0) {
      if (dayId === 'mung-1' || dayId === 'mung-2' || dayId === 'mung-3' || dayId === 'mung-4') {
        activityLabels.push('Du xuân, chúc Tết họ hàng');
      } else {
        activityLabels.push('Dạo chợ, sắm sửa đón Tết');
      }
    }
  }

  return {
    dayId,
    hour: h,
    timePeriod: period,
    timePeriodLabel,
    crowdLevelLabel,
    wrappingBanhChung,
    boilingBanhChung,
    giaoThuaOffering,
    watchingFireworks,
    fireworksAllowed,
    marketCrowdRatio: density.crowd,
    marketShopperRatio: density.shopper,
    villageRoadRatio: density.road,
    showMarketVendors,
    showIndoorFamily,
    showSweepers,
    showTeaElders,
    showPlayingKids,
    showFieldWorkers,
    activityLabels,
  };
}

export function applySelectSimulatedDay(state: TetGameplayState, dayIndex: number): TetGameplayState {
  const clamped = Math.max(0, Math.min(TET_CALENDAR_DAYS.length - 1, Math.floor(dayIndex)));
  const day = TET_CALENDAR_DAYS[clamped] ?? TET_CALENDAR_DAYS[0];
  return {
    ...state,
    currentDayIndex: clamped,
    simulatedHour: getDefaultHourForDay(day.id),
  };
}

export function applySelectSimulatedHour(state: TetGameplayState, hour: number): TetGameplayState {
  return {
    ...state,
    simulatedHour: normalizeSimulatedHour(hour),
  };
}

export function applyClaimCalendarDay(
  state: TetGameplayState,
  dayId: TetDayId,
  unlockAllPreview = false
): {
  ok: boolean;
  reason?: 'not-found' | 'locked' | 'incomplete' | 'already-claimed';
  next: TetGameplayState;
  gainedXp: number;
  gainedTurns: number;
  gainedVnd: number;
} {
  const day = TET_CALENDAR_DAYS.find((d) => d.id === dayId);
  if (!day) {
    return { ok: false, reason: 'not-found', next: state, gainedXp: 0, gainedTurns: 0, gainedVnd: 0 };
  }
  if (!unlockAllPreview && (state.currentDayIndex < 0 || day.dayIndex > state.currentDayIndex)) {
    return { ok: false, reason: 'locked', next: state, gainedXp: 0, gainedTurns: 0, gainedVnd: 0 };
  }
  if (state.claimedDayIds.includes(dayId)) {
    return { ok: false, reason: 'already-claimed', next: state, gainedXp: 0, gainedTurns: 0, gainedVnd: 0 };
  }
  if (!isCalendarDayCompleted(state, dayId)) {
    return { ok: false, reason: 'incomplete', next: state, gainedXp: 0, gainedTurns: 0, gainedVnd: 0 };
  }

  const gainedXp = day.rewardXp * state.xpBoostMultiplier;
  const gainedTurns = day.rewardTurns;
  const gainedVnd = day.rewardVnd;
  return {
    ok: true,
    next: {
      ...state,
      xp: state.xp + gainedXp,
      cashVnd: state.cashVnd + gainedVnd,
      lixiTurns: state.lixiTurns + gainedTurns,
      claimedDayIds: [...state.claimedDayIds, dayId],
    },
    gainedXp,
    gainedTurns,
    gainedVnd,
  };
}



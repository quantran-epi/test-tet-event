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
  /** 0..7 representing 27 Tết .. Mùng 4. Allows catch-up across all unlocked days <= currentDayIndex */
  currentDayIndex: number;
  /** Simulated local hour of day (0..23) controlling fireworks window & time-of-day NPC activities */
  simulatedHour: number;
  /** Claimed daily milestone rewards (catch-up supported: any past/current unlocked day can be claimed once ready) */
  claimedDayIds: TetDayId[];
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

export function createInitialGameplayState(): TetGameplayState {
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
    currentDayIndex: 0,
    simulatedHour: 16,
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
  const unlocked = unlockAllPreview || day.dayIndex <= state.currentDayIndex;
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
  if (h >= 19 || h < 5) return 'night';
  if (h >= 16 && h < 19) return 'dusk';
  if (dayId === '30-tet' && h >= 18) return 'night';
  return 'morning';
}

export interface VillageActivityState {
  dayId: TetDayId;
  hour: number;
  wrappingBanhChung: boolean;
  boilingBanhChung: boolean;
  giaoThuaOffering: boolean;
  watchingFireworks: boolean;
  fireworksAllowed: boolean;
  activityLabels: string[];
}

export function getActiveVillageActivities(dayId: TetDayId, hour: number): VillageActivityState {
  const h = normalizeSimulatedHour(hour);
  const wrappingBanhChung = dayId === '28-tet' || dayId === '29-tet';
  const boilingBanhChung = dayId === '28-tet' || dayId === '29-tet' || (dayId === '30-tet' && h < 18);
  const giaoThuaOffering = (dayId === '30-tet' && h >= 17) || (dayId === 'mung-1' && h < 5);
  const fireworksAllowed = isFireworksActiveWindow(dayId, h);
  const watchingFireworks = fireworksAllowed;

  const activityLabels: string[] = [];
  if (wrappingBanhChung) activityLabels.push('Gói bánh chưng sân nhà');
  if (boilingBanhChung) activityLabels.push('Nổi lửa luộc bánh chưng');
  if (giaoThuaOffering) activityLabels.push('Thắp hương cúng Giao Thừa');
  if (watchingFireworks) activityLabels.push('Tụ tập xem pháo hoa');
  if (activityLabels.length === 0) {
    activityLabels.push(dayId === '27-tet' ? 'Dọn sân, sắm hoa đón Tết' : 'Du xuân, thăm hỏi đầu năm');
  }

  return {
    dayId,
    hour: h,
    wrappingBanhChung,
    boilingBanhChung,
    giaoThuaOffering,
    watchingFireworks,
    fireworksAllowed,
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
  if (!unlockAllPreview && day.dayIndex > state.currentDayIndex) {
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



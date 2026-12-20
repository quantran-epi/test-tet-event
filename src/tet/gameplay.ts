/**
 * Pure Learn-and-Earn Tết Event Gameplay State & Rules.
 * Decoupled from React/Three.js so it can be shared directly with `quantran-epi/learn-and-earn`
 * and unit-tested deterministically via `node:test`.
 */

import { TET_LIXI_COUNT, TET_LIXI_OFFERS, tetLixiRoll } from './layout';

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
}

export const INITIAL_LIXI_TURNS = 3;
export const LESSON_REWARD_XP = 25;
export const LESSON_REWARD_TURNS = 2;
export const LANTERN_COST_XP = 15;
export const GRAND_CHEST_REWARD_XP = 120;
export const GRAND_CHEST_BONUS_VND = 50000;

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
  if (state.completedQuestStalls.length < TET_STALL_QUESTS.length) {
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
  const nextQuest = TET_STALL_QUESTS.find((q) => !state.completedQuestStalls.includes(q.stallIndex));
  if (nextQuest) {
    return {
      kind: 'stall',
      label: `Sắm ${nextQuest.itemName}`,
      hint: `Gặp ${nextQuest.npcName} để trả lời câu đố (+${nextQuest.rewardXp * state.xpBoostMultiplier} XP)`,
      stallIndex: nextQuest.stallIndex,
    };
  }

  if (!state.grandChestClaimed) {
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


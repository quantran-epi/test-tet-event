import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Compass,
  Eye,
  Flame,
  Footprints,
  Lock,
  Navigation,
  RotateCcw,
  ScrollText,
  Trophy,
  X,
} from 'lucide-react';
import { TET_LIXI_COUNT } from '../tet/layout';
import {
  DEFAULT_LANTERN_WISHES,
  LANTERN_COST_XP,
  LESSON_REWARD_TURNS,
  LESSON_REWARD_XP,
  TET_CALENDAR_DAYS,
  TET_STALL_QUESTS,
  getActiveVillageActivities,
  getCalendarDayStatus,
  type GuidedTarget,
  type RealTetSchedule,
  type TetCalendarDay,
  type TetDayId,
  type TetGameplayState,
  type TetStallQuest,
} from '../tet/gameplay';
import type { WalkInputState } from '../tet/scene';

export function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

interface MiniQuestCornerCardProps {
  state: TetGameplayState;
  guidedTarget: GuidedTarget;
  onNavigateToTarget: (target: GuidedTarget) => void;
  onOpenQuestDrawer: () => void;
}

export function MiniQuestCornerCard({
  state,
  guidedTarget,
  onNavigateToTarget,
  onOpenQuestDrawer,
}: MiniQuestCornerCardProps) {
  const [minimized, setMinimized] = useState(false);
  const openedLixi = state.openedLixiIndices.length;
  const needsLesson = state.lixiTurns <= 0 && openedLixi < TET_LIXI_COUNT;

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => setMinimized(false)}
        data-testid="mini-quest-corner"
        className="fixed left-5 top-[72px] z-10 inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs font-medium text-[#f5efe3] backdrop-blur-md transition-colors hover:border-[#e6b85c]/50 hover:text-white"
        style={{ backgroundColor: 'rgba(18, 13, 27, 0.72)' }}
        aria-label="Hiện gợi ý bước tiếp theo"
      >
        <Navigation className="h-3 w-3 text-[#e6b85c]" />
        <span className="whitespace-nowrap">Gợi ý</span>
      </button>
    );
  }

  return (
    <section
      className="fixed left-5 top-[72px] z-10 flex w-[min(308px,86vw)] items-center justify-between gap-2.5 rounded-lg border border-white/12 px-3 py-2 text-xs text-[#f5efe3] backdrop-blur-md shadow-lg"
      style={{ backgroundColor: 'rgba(18, 13, 27, 0.78)' }}
      aria-label="Gợi ý bước tiếp theo"
      data-testid="mini-quest-corner"
    >
      <button
        type="button"
        onClick={() => (needsLesson ? onOpenQuestDrawer() : onNavigateToTarget(guidedTarget))}
        className="min-w-0 flex-1 text-left transition-colors hover:text-white"
      >
        <p className="text-[11px] font-medium text-[#dfd2be]">
          {needsLesson ? 'Hết lượt lì xì' : 'Bước tiếp theo'}
        </p>
        <p className="truncate text-xs font-semibold text-[#faf2e3]">
          {needsLesson ? `Học 1 bài (+${LESSON_REWARD_TURNS} lượt)` : guidedTarget.label}
        </p>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => (needsLesson ? onOpenQuestDrawer() : onNavigateToTarget(guidedTarget))}
          data-testid="btn-guide-go"
          className="inline-flex items-center gap-1 rounded-md bg-[#e6b85c] px-2.5 py-1.5 text-[11px] font-semibold text-[#1a1206] whitespace-nowrap transition-colors hover:bg-[#f2ca77]"
        >
          <Navigation className="h-3 w-3" />
          {needsLesson ? 'Học bài' : 'Đi tới'}
        </button>
        <button
          type="button"
          onClick={() => setMinimized(true)}
          aria-label="Ẩn gợi ý"
          className="rounded-md p-1 text-[#b8ae9c] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}

interface WalkModeOverlayProps {
  onWalkInput: (input: Partial<WalkInputState>) => void;
  onExitWalk: () => void;
}

export function WalkModeOverlay({ onWalkInput, onExitWalk }: WalkModeOverlayProps) {
  const holdProps = (patch: Partial<WalkInputState>, reset: Partial<WalkInputState>) => ({
    onPointerDown: () => onWalkInput(patch),
    onPointerUp: () => onWalkInput(reset),
    onPointerLeave: () => onWalkInput(reset),
    onPointerCancel: () => onWalkInput(reset),
  });

  return (
    <div
      className="fixed bottom-28 left-5 z-20 flex flex-col gap-2 rounded-xl border border-white/14 p-3 text-xs text-[#f5efe3] backdrop-blur-md shadow-2xl"
      style={{ backgroundColor: 'rgba(18, 13, 27, 0.88)' }}
      data-testid="walk-mode-overlay"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 font-semibold text-[#ffe294]">
          <Footprints className="h-3.5 w-3.5" />
          <span className="whitespace-nowrap">Dạo bộ tầm mắt</span>
        </div>
        <button
          type="button"
          onClick={onExitWalk}
          data-testid="btn-exit-walk"
          className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/8 px-2 py-1 text-[11px] font-medium text-[#f4ede1] whitespace-nowrap hover:bg-white/15"
        >
          <Eye className="h-3 w-3" />
          Xoay 360°
        </button>
      </div>
      <p className="max-w-[235px] text-[11px] leading-snug text-[#cfc4b2]">
        <span className="font-semibold text-white">WASD</span> / mũi tên để đi, kéo chuột nhìn quanh, nhấn người dân để trò chuyện.
      </p>

      {/* Interactive on-screen directional pad for mouse & touch */}
      <div className="grid grid-cols-3 gap-1.5 self-center pt-0.5 select-none">
        <div />
        <button
          type="button"
          aria-label="Đi thẳng"
          data-testid="walk-btn-forward"
          {...holdProps({ forward: 1 }, { forward: 0 })}
          className="flex h-8 w-10 items-center justify-center rounded-md border border-white/15 bg-[#251d36] text-[#ffe294] active:bg-[#e6b85c] active:text-[#1a1206]"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Xoay trái"
          data-testid="walk-btn-left"
          {...holdProps({ turn: 1 }, { turn: 0 })}
          className="flex h-8 w-10 items-center justify-center rounded-md border border-white/15 bg-[#251d36] text-[#f4ede1] active:bg-[#e6b85c] active:text-[#1a1206]"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Đi lùi"
          data-testid="walk-btn-back"
          {...holdProps({ forward: -1 }, { forward: 0 })}
          className="flex h-8 w-10 items-center justify-center rounded-md border border-white/15 bg-[#251d36] text-[#f4ede1] active:bg-[#e6b85c] active:text-[#1a1206]"
        >
          <ArrowDown className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Xoay phải"
          data-testid="walk-btn-right"
          {...holdProps({ turn: -1 }, { turn: 0 })}
          className="flex h-8 w-10 items-center justify-center rounded-md border border-white/15 bg-[#251d36] text-[#f4ede1] active:bg-[#e6b85c] active:text-[#1a1206]"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

interface TetHudBarProps {
  state: TetGameplayState;
  questOpen: boolean;
  drawerTab: 'calendar' | 'quests';
  onOpenCalendar: () => void;
  onToggleQuest: () => void;
}

export function TetHudBar({
  state,
  questOpen,
  drawerTab,
  onOpenCalendar,
  onToggleQuest,
}: TetHudBarProps) {
  const completedCount = state.completedQuestStalls.length;
  const allQuestsDone = completedCount >= TET_STALL_QUESTS.length;
  const calendarHighlighted = questOpen && drawerTab === 'calendar';
  const questsHighlighted = questOpen && drawerTab === 'quests';

  return (
    <div
      className="fixed right-5 top-4 z-20 flex items-center gap-3 rounded-xl border border-white/12 px-3 py-1.5 text-xs text-[#f5efe3] backdrop-blur-md shadow-xl"
      style={{ backgroundColor: 'rgba(18, 13, 27, 0.82)' }}
      data-testid="tet-hud-bar"
    >
      {/* Quiet unboxed metrics */}
      <div className="hidden items-center gap-2.5 sm:flex whitespace-nowrap shrink-0">
        <span className="font-mono-num font-semibold text-[#ffe396]" title="Điểm kinh nghiệm Tết" data-testid="hud-xp">
          {state.xp} XP{state.xpBoostMultiplier > 1 ? ` · x${state.xpBoostMultiplier}` : ''}
        </span>
        <span className="text-white/20" aria-hidden="true">·</span>
        <span className="font-mono-num font-semibold text-[#c9f2b4]" title="Tiền thưởng lì xì" data-testid="hud-vnd">
          {formatVnd(state.cashVnd)}
        </span>
        <span className="text-white/20" aria-hidden="true">·</span>
        <span className="font-mono-num font-semibold text-[#ffc2b8]" title="Lượt mở bao lì xì còn lại" data-testid="hud-turns">
          {state.lixiTurns} lượt
        </span>
      </div>

      <span className="hidden h-4 w-px bg-white/15 sm:inline-block" aria-hidden="true" />

      {/* Just 2 crisp navigation buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenCalendar}
          aria-expanded={calendarHighlighted}
          data-testid="hud-btn-calendar"
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            calendarHighlighted
              ? 'bg-[#e6b85c] text-[#1a1206] font-semibold'
              : 'text-[#e9decb] hover:bg-white/10 hover:text-white'
          }`}
        >
          <CalendarDays className="h-3.5 w-3.5" />
          <span className="font-mono-num">
            Lịch ({state.claimedDayIds.length}/{TET_CALENDAR_DAYS.length})
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleQuest}
          aria-expanded={questsHighlighted}
          data-testid="hud-btn-quests"
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            questsHighlighted
              ? 'bg-[#e6b85c] text-[#1a1206]'
              : allQuestsDone && !state.grandChestClaimed
                ? 'bg-[#8f2420] text-[#ffe8a6] hover:bg-[#a62a26]'
                : calendarHighlighted
                  ? 'text-[#e9decb] hover:bg-white/10 hover:text-white'
                  : 'bg-[#e6b85c] text-[#1a1206] hover:bg-[#f2ca77]'
          }`}
        >
          <Trophy className="h-3.5 w-3.5" />
          <span className="font-mono-num">
            Nhiệm vụ {completedCount}/{TET_STALL_QUESTS.length}
          </span>
        </button>
      </div>
    </div>
  );
}

interface TetQuestDrawerProps {
  open: boolean;
  drawerTab: 'calendar' | 'quests';
  onChangeDrawerTab: (tab: 'calendar' | 'quests') => void;
  state: TetGameplayState;
  schedule: RealTetSchedule;
  fireflyGuideOn: boolean;
  onToggleFireflyGuide: () => void;
  onClose: () => void;
  onClaimDay: (dayId: TetDayId) => void;
  onFocusDayAction: (day: TetCalendarDay) => void;
  onCompleteLesson: () => void;
  onSelectStallQuest: (quest: TetStallQuest) => void;
  onOpenDinh: () => void;
  onOpenAoSen: () => void;
  onResetProgress: () => void;
}

export function TetQuestDrawer({
  open,
  drawerTab,
  onChangeDrawerTab,
  state,
  schedule,
  fireflyGuideOn,
  onToggleFireflyGuide,
  onClose,
  onClaimDay,
  onFocusDayAction,
  onCompleteLesson,
  onSelectStallQuest,
  onOpenDinh,
  onOpenAoSen,
  onResetProgress,
}: TetQuestDrawerProps) {
  if (!open) return null;

  const completedCount = state.completedQuestStalls.length;
  const totalQuests = TET_STALL_QUESTS.length;
  const pct = Math.round((completedCount / totalQuests) * 100);
  const allQuestsDone = completedCount >= totalQuests;
  const activeDay = schedule.isEventActive
    ? (TET_CALENDAR_DAYS[schedule.currentDayIndex] ?? TET_CALENDAR_DAYS[0])
    : null;
  const activities = getActiveVillageActivities(activeDay?.id ?? '27-tet', schedule.hour);
  const lixiRemaining = Math.max(0, TET_LIXI_COUNT - state.openedLixiIndices.length);
  const timeStr = `${String(schedule.hour).padStart(2, '0')}:${String(schedule.minute).padStart(2, '0')}`;

  return (
    <aside
      className="tet-scroll fixed right-5 top-16 z-30 flex max-h-[calc(100vh-192px)] w-[min(388px,92vw)] flex-col overflow-hidden rounded-xl border border-white/15 text-[#f5efe3] backdrop-blur-md shadow-2xl"
      style={{ backgroundColor: 'rgba(18, 13, 27, 0.94)' }}
      aria-label="Bảng sự kiện Tết"
      data-testid="quest-drawer"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
        <div>
          <h2 className="font-display text-lg font-semibold leading-tight text-[#faf2e3]">
            Sự kiện Tết {schedule.year}
          </h2>
          <p className="text-[11px] text-[#c7bca9] font-mono-num">
            {activeDay
              ? `${activeDay.shortLabel} · ${timeStr}`
              : `${schedule.todayLabel} · ${timeStr}`}{' '}
            · Lì xì còn {lixiRemaining}/{TET_LIXI_COUNT}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng bảng nhiệm vụ"
          className="rounded-lg p-1.5 text-[#b9ae9c] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 2 Clean Segmented Tabs */}
      <div className="flex items-center gap-1 border-b border-white/10 bg-black/25 px-4 py-2 text-xs">
        <button
          type="button"
          onClick={() => onChangeDrawerTab('quests')}
          data-testid="drawer-tab-quests"
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap transition-colors ${
            drawerTab === 'quests'
              ? 'bg-[#e6b85c] text-[#1a1206]'
              : 'text-[#cfc4b2] hover:bg-white/8 hover:text-white'
          }`}
        >
          <Trophy className="h-3.5 w-3.5" />
          Sắm Tết ({completedCount}/{totalQuests})
        </button>
        <button
          type="button"
          onClick={() => onChangeDrawerTab('calendar')}
          data-testid="drawer-tab-calendar"
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap transition-colors ${
            drawerTab === 'calendar'
              ? 'bg-[#e6b85c] text-[#1a1206]'
              : 'text-[#cfc4b2] hover:bg-white/8 hover:text-white'
          }`}
        >
          <CalendarDays className="h-3.5 w-3.5" />
          Lịch 8 ngày
        </button>
      </div>

      <div className="tet-scroll flex-1 space-y-2.5 overflow-y-auto px-4 py-2.5 text-xs">
        {drawerTab === 'quests' ? (
          <>
            {/* Simple 3-step explanation */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 text-[11px] text-[#ded3c1]">
              <span><strong className="text-[#ffe396]">1.</strong> Học bài</span>
              <span className="text-white/25" aria-hidden="true">→</span>
              <span><strong className="text-[#ffe396]">2.</strong> Sắm 5 món</span>
              <span className="text-white/25" aria-hidden="true">→</span>
              <span><strong className="text-[#ffe396]">3.</strong> Hái lì xì & mở rương</span>
            </div>

            {/* Action 1: Lesson Bridge */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#bde4b2]">Nhận lượt mở lì xì</span>
                <span className="font-mono-num text-[11px] text-[#b4a999]">Đã học {state.lessonsCompleted} bài</span>
              </div>
              <button
                type="button"
                onClick={onCompleteLesson}
                data-testid="btn-simulate-lesson"
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#69a45f] px-3 py-1.5 text-xs font-semibold text-[#0d190c] transition-colors hover:bg-[#7ab870]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Giả lập học 1 bài (+{LESSON_REWARD_XP * state.xpBoostMultiplier} XP · +{LESSON_REWARD_TURNS} lượt)
              </button>
            </div>

            {/* Action 2: 5 Stall Checklist */}
            <section className="space-y-1.5 border-t border-white/10 pt-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#faf2e3]">5 món Sắm Tết</h3>
                <span className="font-mono-num text-[11px] text-[#e6b85c]">{pct}%</span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#e6b85c] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="divide-y divide-white/8">
                {TET_STALL_QUESTS.map((q) => {
                  const done = state.completedQuestStalls.includes(q.stallIndex);
                  return (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-2.5 py-1.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="shrink-0 text-base" aria-hidden="true">
                          {q.itemIcon}
                        </span>
                        <div className="min-w-0">
                          <p className={`truncate font-medium ${done ? 'text-[#bde4b2]' : 'text-[#faf2e3]'}`}>
                            {q.itemName}
                          </p>
                          <p className="text-[11px] text-[#b4a999] font-mono-num">
                            {q.npcName} · +{q.rewardXp * state.xpBoostMultiplier} XP
                          </p>
                        </div>
                      </div>
                      {done ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#9ad97e]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Xong
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectStallQuest(q)}
                          data-testid={`quest-go-${q.id}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#ffe090] transition-colors hover:bg-[#e6b85c] hover:text-[#1a1206]"
                        >
                          <Compass className="h-3 w-3" />
                          Tới sạp
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Action 3: Landmarks & Firefly toggle */}
            <section className="space-y-2 border-t border-white/10 pt-3.5">
              <h3 className="font-semibold text-[#faf2e3]">Hoạt động trong làng</h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenDinh}
                  data-testid="hud-btn-dinh"
                  className="flex flex-col items-start rounded-lg border border-white/12 bg-white/5 p-2.5 text-left transition-colors hover:border-[#e6b85c]/60 hover:bg-white/8"
                >
                  <span className="inline-flex items-center gap-1 font-semibold text-[#ffe090]">
                    <ScrollText className="h-3.5 w-3.5" />
                    Đình Làng
                  </span>
                  <span className="mt-0.5 text-[11px] text-[#c7bca9]">
                    {allQuestsDone && !state.grandChestClaimed
                      ? 'Mở Rương Giao Thừa'
                      : state.fortuneSlip
                        ? `Quẻ ${state.fortuneSlip.calligraphy} (x2 XP)`
                        : 'Xin chữ & Mở rương'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAoSen}
                  data-testid="hud-btn-aosen"
                  className="flex flex-col items-start rounded-lg border border-white/12 bg-white/5 p-2.5 text-left transition-colors hover:border-[#ff99aa]/60 hover:bg-white/8"
                >
                  <span className="inline-flex items-center gap-1 font-semibold text-[#ffb3c0]">
                    <Flame className="h-3.5 w-3.5" />
                    Hoa Đăng ({state.lanterns.length})
                  </span>
                  <span className="mt-0.5 text-[11px] text-[#c7bca9]">
                    Thả đèn ({LANTERN_COST_XP} XP)
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleFireflyGuide}
                aria-pressed={fireflyGuideOn}
                data-testid="btn-toggle-fireflies"
                className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-[11px] text-[#ded3c1] transition-colors hover:bg-white/10"
              >
                <span>Đom đóm dẫn đường</span>
                <span className={`font-semibold ${fireflyGuideOn ? 'text-[#d8ff74]' : 'text-[#a89e8e]'}`}>
                  {fireflyGuideOn ? 'Đang bật' : 'Đã tắt'}
                </span>
              </button>
            </section>
          </>
        ) : (
          <>
            {/* Automatic Real-Time Schedule Status */}
            <section
              className="space-y-1 border-b border-white/10 pb-2.5"
              data-testid="calendar-auto-status"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#ffe396]">
                  {schedule.phase === 'active' && activeDay
                    ? `Hôm nay: ${activeDay.shortLabel} (${schedule.todayLabel})`
                    : schedule.phase === 'before'
                      ? `Tết ${schedule.zodiacName} ${schedule.year} · Còn ${schedule.daysUntilStart} ngày`
                      : `Sự kiện Tết ${schedule.year} đã khép lại`}
                </p>
                <span className="font-mono-num text-[11px] text-[#c7bca9]">
                  {timeStr} VN
                </span>
              </div>
              <p className="text-[11px] leading-snug text-[#c7bca9]">
                <span className="font-medium text-[#efe4cf]">{activities.timePeriodLabel}</span>
                {' · '}
                <span>{activities.crowdLevelLabel}</span>
                {' · '}
                <span>
                  {activities.activityLabels.join(' · ')}
                  {activities.fireworksAllowed ? ' · Pháo hoa đang bắn' : ''}
                </span>
              </p>
              {schedule.phase === 'before' && (
                <p className="text-[10px] leading-snug text-[#a99e8d]">
                  Lịch tự động mở từ {schedule.dayDates[0]?.fullDateLabel} đến {schedule.dayDates[7]?.fullDateLabel}.
                </p>
              )}
            </section>

            {/* Clean 8-Day Real-Date List */}
            <section className="divide-y divide-white/8">
              {TET_CALENDAR_DAYS.map((day) => {
                const status = getCalendarDayStatus(
                  { ...state, currentDayIndex: schedule.currentDayIndex },
                  day.dayIndex
                );
                if (!status) return null;
                const realDate = schedule.dayDates[day.dayIndex];
                const isToday = schedule.isEventActive && day.dayIndex === schedule.currentDayIndex;

                return (
                  <article
                    key={day.id}
                    data-testid={`calendar-day-${day.id}`}
                    className={`py-2 ${!status.unlocked ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#faf2e3]">
                          {day.title}
                          {status.unlocked && realDate && (
                            <span className="ml-1.5 font-mono-num text-[11px] font-normal text-[#b4a999]">
                              ({realDate.dateLabel})
                            </span>
                          )}
                          {isToday && (
                            <span className="ml-1.5 text-[11px] font-normal text-[#ffe396]">
                              · Hôm nay
                            </span>
                          )}
                          {status.isCatchUp && (
                            <span
                              data-testid={`catchup-badge-${day.id}`}
                              className="ml-1.5 text-[11px] font-normal text-[#ffd08f]"
                            >
                              · Làm bù
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#c7bca9]">{day.taskSummary}</p>
                        <p className="mt-1 font-mono-num text-[11px] text-[#e6b85c]">
                          +{day.rewardXp * state.xpBoostMultiplier} XP · +{day.rewardTurns} lượt
                          {day.rewardVnd > 0 ? ` · +${formatVnd(day.rewardVnd)}` : ''}
                        </p>
                      </div>

                      <div className="shrink-0 pt-0.5">
                        {status.claimed ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9ad97e]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Xong
                          </span>
                        ) : !status.unlocked ? (
                          <span
                            className="inline-flex items-center gap-1 font-mono-num text-[10px] text-[#9b9080]"
                            title={`Tự động mở ngày ${realDate?.fullDateLabel ?? day.shortLabel}`}
                          >
                            <Lock className="h-3 w-3" />
                            {realDate?.dateLabel ?? ''}
                          </span>
                        ) : status.completed ? (
                          <button
                            type="button"
                            onClick={() => onClaimDay(day.id)}
                            data-testid={`claim-day-${day.id}`}
                            className="inline-flex items-center gap-1 rounded-md bg-[#e6b85c] px-2.5 py-1 text-[11px] font-semibold text-[#1a1206] hover:bg-[#f2ca77]"
                          >
                            Nhận
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onFocusDayAction(day)}
                            data-testid={`focus-day-${day.id}`}
                            className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#ffe090] hover:bg-[#e6b85c] hover:text-[#1a1206]"
                          >
                            Đi
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          </>
        )}
      </div>

      {/* Footer reset */}
      <div className="flex items-center justify-between border-t border-white/10 bg-black/25 px-4 py-2 text-[11px]">
        <span className="font-mono-num text-[#9b9080]">
          Mốc ngày {state.claimedDayIds.length}/{TET_CALENDAR_DAYS.length}
        </span>
        <button
          type="button"
          onClick={onResetProgress}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[#c7bca9] transition-colors hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          Đặt lại
        </button>
      </div>
    </aside>
  );
}

interface StallQuizModalProps {
  quest: TetStallQuest | null;
  completed: boolean;
  xpBoostMultiplier: number;
  onAnswer: (stallIndex: number, optionIndex: number) => {
    correct: boolean;
    alreadyDone: boolean;
    gainedXp: number;
    gainedTurns: number;
    explanation: string;
  };
  onClose: () => void;
}

export function StallQuizModal({
  quest,
  completed,
  xpBoostMultiplier,
  onAnswer,
  onClose,
}: StallQuizModalProps) {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [chosenIdx, setChosenIdx] = useState<number | null>(null);

  if (!quest) return null;

  const handleChoose = (idx: number) => {
    setChosenIdx(idx);
    const res = onAnswer(quest.stallIndex, idx);
    if (res.correct) {
      const bonusNote = res.alreadyDone
        ? ''
        : ` (+${res.gainedXp} XP, +${res.gainedTurns} lượt lì xì)`;
      setFeedback({ ok: true, text: `${res.explanation}${bonusNote}` });
    } else {
      setFeedback({ ok: false, text: res.explanation });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 5, 12, 0.78)' }}
      role="dialog"
      aria-modal="true"
      data-testid="stall-quiz-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#e6b85c]/35 bg-[#191326] p-5 text-[#f6efe2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2a1f3d] text-xl">
              {quest.itemIcon}
            </span>
            <div>
              <p className="text-[11px] font-medium text-[#e6b85c]">
                Nhiệm vụ Sắm Tết · {quest.npcName}
              </p>
              <h3 className="font-display text-lg font-semibold text-[#faf2e3]">{quest.itemName}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng câu hỏi"
            className="rounded-lg p-1.5 text-[#b9ae9c] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#eee4d3]">{quest.quiz.prompt}</p>

        <div className="mt-3.5 space-y-2">
          {quest.quiz.options.map((opt, idx) => {
            const isCorrectOpt = (completed || feedback?.ok) && idx === quest.quiz.correctIndex;
            const isWrongOpt = feedback && !feedback.ok && chosenIdx === idx;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleChoose(idx)}
                data-testid={`quiz-option-${idx}`}
                className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                  isCorrectOpt
                    ? 'border-[#8ad078] bg-[#1e331f] text-[#d6f5cc]'
                    : isWrongOpt
                      ? 'border-[#e87970] bg-[#36191a] text-[#ffd4d0]'
                      : 'border-white/12 bg-[#231b35] text-[#ebe1d0] hover:border-[#e6b85c]/55 hover:bg-[#2c2242]'
                }`}
              >
                <span>{opt}</span>
                {isCorrectOpt && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#9ad97e]" />}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`mt-3.5 rounded-lg border px-3 py-2.5 text-xs leading-relaxed ${
              feedback.ok
                ? 'border-[#8ad078]/40 bg-[#182919] text-[#d6f5cc]'
                : 'border-[#e87970]/40 bg-[#2e1819] text-[#ffd5d1]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between text-[11px] text-[#b8ae9c]">
          <span>
            Phần thưởng: +{quest.rewardXp * xpBoostMultiplier} XP · +{quest.rewardTurns} lượt lì xì
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#e6b85c] px-3.5 py-1.5 text-xs font-semibold text-[#1a1206] hover:bg-[#f1c772]"
          >
            {completed || feedback?.ok ? 'Hoàn tất' : 'Đóng'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface DinhLangModalProps {
  open: boolean;
  state: TetGameplayState;
  onDrawFortune: () => void;
  onClaimGrandChest: () => void;
  onClose: () => void;
}

export function DinhLangModal({
  open,
  state,
  onDrawFortune,
  onClaimGrandChest,
  onClose,
}: DinhLangModalProps) {
  if (!open) return null;

  const completedCount = state.completedQuestStalls.length;
  const totalQuests = TET_STALL_QUESTS.length;
  const isNewYearsEveOrLater = state.currentDayIndex >= 3;
  const readyForChest = (completedCount >= totalQuests || isNewYearsEveOrLater) && !state.grandChestClaimed;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 5, 12, 0.78)' }}
      role="dialog"
      aria-modal="true"
      data-testid="dinh-lang-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#e6b85c]/40 bg-[#1a1222] p-5 text-[#f6efe2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-[#e6b85c]">Đình Làng Bắc Bộ</p>
            <h3 className="font-display text-xl font-semibold text-[#faf2e3]">
              Xin Chữ & Rương Lộc Giao Thừa
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ Đình Làng"
            className="rounded-lg p-1.5 text-[#b9ae9c] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Fortune Slip Section */}
        <div className="mt-4 rounded-xl border border-[#e6b85c]/25 bg-[#251829] p-4">
          {state.fortuneSlip ? (
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-14 shrink-0 items-center justify-center rounded-lg border border-[#f5c451]/60 bg-[#7a1917] font-display text-3xl font-bold text-[#ffe294]">
                {state.fortuneSlip.calligraphy}
              </div>
              <div>
                <p className="text-xs font-semibold text-[#ffe090]">{state.fortuneSlip.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#e8ded0]">
                  {state.fortuneSlip.blessing}
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-[#9ad97e]">
                  Đang kích hoạt bùa x2 XP cho mọi bài học & lì xì!
                </p>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-xs font-semibold text-[#ffe090]">Gieo quẻ & Xin chữ đầu xuân</p>
              <p className="mt-1 text-xs leading-relaxed text-[#d7ccb8]">
                Rút một chữ Thư Pháp cổ truyền tại Sân Đình để nhận thưởng XP ngay và kích hoạt{' '}
                <span className="font-semibold text-[#ffe396]">nhân đôi XP (x2)</span> cùng pháo hoa chúc mừng.
              </p>
              <button
                type="button"
                onClick={onDrawFortune}
                data-testid="btn-draw-fortune"
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#e6b85c] px-4 py-2 text-xs font-semibold text-[#1a1206] transition-colors hover:bg-[#f0c774]"
              >
                <ScrollText className="h-4 w-4" />
                Xin chữ đầu năm (+XP · x2 XP)
              </button>
            </div>
          )}
        </div>

        {/* Grand Giao Thừa Chest */}
        <div className="mt-3.5 rounded-xl border border-white/12 bg-[#14101d] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#f3dfb7]">Rương Lộc Giao Thừa</span>
            <span className="font-mono-num text-[11px] text-[#e6b85c]">
              {isNewYearsEveOrLater ? 'Đã mở cổng Đêm 30' : `${completedCount}/${totalQuests} món Sắm Tết`}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#c7bca9]">
            {isNewYearsEveOrLater
              ? 'Đã sang Đêm 30 Tết — vào nhận ngay Rương Lộc không cần làm bài: nhận '
              : 'Sắm đủ 5 món Tết để mở sớm (hoặc đợi Đêm 30 nhận luôn không cần làm bài): '}
            <span className="font-mono-num text-[#ffe396]">+{120 * state.xpBoostMultiplier} XP</span>,{' '}
            <span className="font-mono-num text-[#c9f2b4]">+50.000đ</span> và{' '}
            <span className="font-mono-num text-[#ffc2b8]">+3 lượt lì xì</span>.
          </p>

          {state.grandChestClaimed ? (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#8ad078]/35 bg-[#182919] px-3 py-2 text-xs font-medium text-[#c9f2b4]">
              <CheckCircle2 className="h-4 w-4" />
              Đã mở Rương Lộc Giao Thừa thành công!
            </div>
          ) : (
            <button
              type="button"
              disabled={!readyForChest}
              onClick={onClaimGrandChest}
              data-testid="btn-claim-grand-chest"
              className={`mt-3 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                readyForChest
                  ? 'bg-[#8d201d] text-[#ffe8a6] hover:bg-[#a62623]'
                  : 'cursor-not-allowed bg-white/8 text-[#8f8577]'
              }`}
            >
              <Trophy className="h-4 w-4" />
              {readyForChest
                ? 'Mở Rương Lộc Giao Thừa ngay'
                : `Cần thêm ${totalQuests - completedCount} món Sắm Tết (hoặc đợi Đêm 30)`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface AoSenLanternModalProps {
  open: boolean;
  state: TetGameplayState;
  onReleaseLantern: (wish: string) => boolean;
  onClose: () => void;
}

export function AoSenLanternModal({
  open,
  state,
  onReleaseLantern,
  onClose,
}: AoSenLanternModalProps) {
  const [wish, setWish] = useState(DEFAULT_LANTERN_WISHES[0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const canAfford = state.xp >= LANTERN_COST_XP;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onReleaseLantern(wish);
    if (!ok) {
      setErrorMsg(`Cần tối thiểu ${LANTERN_COST_XP} XP để thả một đèn hoa đăng.`);
    } else {
      setErrorMsg(null);
      setWish(DEFAULT_LANTERN_WISHES[(state.lanterns.length + 1) % DEFAULT_LANTERN_WISHES.length]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 5, 12, 0.78)' }}
      role="dialog"
      aria-modal="true"
      data-testid="ao-sen-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#ff99aa]/35 bg-[#1a1324] p-5 text-[#f6efe2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-[#ff99aa]">Ao Sen Làng Quê</p>
            <h3 className="font-display text-xl font-semibold text-[#faf2e3]">
              Thả Đèn Hoa Đăng Đầu Xuân
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ Ao Sen"
            className="rounded-lg p-1.5 text-[#b9ae9c] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#cfc4b2]">
          Đổi <span className="font-mono-num font-semibold text-[#ffe396]">{LANTERN_COST_XP} XP</span> để
          thả một bông đèn hoa đăng phát sáng trôi nhẹ trên mặt Ao Sen và lưu lại lời chúc năm mới.
        </p>

        <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
          <div>
            <label htmlFor="lantern-wish-input" className="block text-[11px] font-medium text-[#e6b85c]">
              Lời chúc đầu xuân của bạn
            </label>
            <input
              id="lantern-wish-input"
              type="text"
              maxLength={80}
              value={wish}
              onChange={(e) => setWish(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#120d1b] px-3 py-2 text-xs text-white placeholder-[#7e7469] focus:border-[#ff99aa] focus:outline-none"
              placeholder="Viết điều ước năm mới..."
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DEFAULT_LANTERN_WISHES.slice(0, 3).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setWish(preset)}
                className="rounded-md border border-white/12 bg-white/5 px-2 py-1 text-[11px] text-[#ded3c1] hover:border-[#ff99aa]/45 hover:text-white"
              >
                {preset}
              </button>
            ))}
          </div>

          {errorMsg && <p className="text-xs text-[#ff8b82]">{errorMsg}</p>}

          <button
            type="submit"
            disabled={!canAfford}
            data-testid="btn-release-lantern"
            className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              canAfford
                ? 'bg-[#d9607a] text-white hover:bg-[#ea708a]'
                : 'cursor-not-allowed bg-white/10 text-[#8f8577]'
            }`}
          >
            <Flame className="h-4 w-4" />
            Thả Hoa Đăng lên Ao Sen (-{LANTERN_COST_XP} XP)
          </button>
        </form>

        {state.lanterns.length > 0 && (
          <div className="mt-4 border-t border-white/10 pt-3">
            <p className="text-[11px] font-medium text-[#ffb3c0]">
              Đèn đã thả trên hồ ({state.lanterns.length})
            </p>
            <ul className="tet-scroll mt-2 max-h-28 space-y-1.5 overflow-y-auto pr-1 text-xs text-[#e3d9c8]">
              {[...state.lanterns].reverse().map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-2 rounded-md bg-white/5 px-2.5 py-1.5"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff99aa]" />
                  <span className="truncate">
                    #{item.id}: {item.wish}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}


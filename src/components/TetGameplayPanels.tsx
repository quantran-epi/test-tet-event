import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Coins,
  Compass,
  Eye,
  Flame,
  Footprints,
  Gift,
  Lock,
  Navigation,
  RotateCcw,
  ScrollText,
  Sparkles,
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
  fireflyGuideOn: boolean;
  onToggleFireflyGuide: () => void;
  onNavigateToTarget: (target: GuidedTarget) => void;
  onOpenQuestDrawer: () => void;
}

export function MiniQuestCornerCard({
  state,
  guidedTarget,
  fireflyGuideOn,
  onToggleFireflyGuide,
  onNavigateToTarget,
  onOpenQuestDrawer,
}: MiniQuestCornerCardProps) {
  const [minimized, setMinimized] = useState(false);
  const completedQuests = state.completedQuestStalls.length;
  const totalQuests = TET_STALL_QUESTS.length;
  const openedLixi = state.openedLixiIndices.length;
  const needsLesson = state.lixiTurns <= 0 && openedLixi < TET_LIXI_COUNT;
  const activeDay = TET_CALENDAR_DAYS[state.currentDayIndex] ?? TET_CALENDAR_DAYS[0];

  return (
    <section
      className="fixed left-5 top-[72px] z-10 w-[min(324px,88vw)] rounded-xl border border-[#e6b85c]/26 p-3 text-xs text-[#f5efe3] shadow-xl"
      style={{ backgroundColor: 'rgba(18, 13, 27, 0.90)' }}
      aria-label="Bảng mục tiêu Tết mini"
      data-testid="mini-quest-corner"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-[#ffe294]">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#d8ff74]" />
          <span className="font-mono-num truncate">
            {activeDay.shortLabel} · Sắm {completedQuests}/{totalQuests} · Lì xì {openedLixi}/{TET_LIXI_COUNT}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMinimized((v) => !v)}
          className="rounded px-1.5 py-0.5 text-[11px] text-[#c2b7a5] transition-colors hover:bg-white/10 hover:text-white"
        >
          {minimized ? 'Mở rộng' : 'Thu gọn'}
        </button>
      </div>

      {!minimized && (
        <div className="mt-2 space-y-2">
          <div className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px]">
            {needsLesson ? (
              <button
                type="button"
                onClick={onOpenQuestDrawer}
                className="flex w-full items-center justify-between text-left font-medium text-[#ffc4bc] hover:text-white"
              >
                <span>Còn 1 bài học để nhận +{LESSON_REWARD_TURNS} lượt mở</span>
                <span className="font-semibold text-[#ffe396]">Học ngay →</span>
              </button>
            ) : (
              <span className="text-[#d6cbb8]">
                Đang có <span className="font-mono-num font-semibold text-[#ffc2b8]">{state.lixiTurns} lượt</span> mở lì xì · Học 1 bài = +{LESSON_REWARD_TURNS} lượt
              </span>
            )}
          </div>

          <div className="rounded-lg border border-[#d8ff74]/22 bg-[#161c1a] px-2.5 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${fireflyGuideOn ? 'bg-[#d8ff74]' : 'bg-[#7d766b]'}`}
                  aria-hidden="true"
                />
                <span className="truncate font-semibold text-[#eef7d8]">{guidedTarget.label}</span>
              </div>
              <button
                type="button"
                onClick={onToggleFireflyGuide}
                aria-pressed={fireflyGuideOn}
                data-testid="btn-toggle-fireflies"
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                  fireflyGuideOn
                    ? 'bg-[#d8ff74]/18 text-[#e4ff98]'
                    : 'bg-white/8 text-[#a89e8e] hover:text-white'
                }`}
              >
                Đom đóm {fireflyGuideOn ? 'Bật' : 'Tắt'}
              </button>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[#c8d1bc]">{guidedTarget.hint}</p>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateToTarget(guidedTarget)}
                data-testid="btn-guide-go"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#e6b85c] px-2.5 py-1.5 text-[11px] font-semibold text-[#1a1206] transition-colors hover:bg-[#f2ca77]"
              >
                <Navigation className="h-3 w-3" />
                Bay tới điểm tiếp theo
              </button>
              <button
                type="button"
                onClick={onOpenQuestDrawer}
                className="rounded-md border border-white/14 px-2.5 py-1.5 text-[11px] font-medium text-[#e7dcc9] transition-colors hover:bg-white/10"
              >
                Chi tiết
              </button>
            </div>
          </div>
        </div>
      )}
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
      className="fixed bottom-28 left-5 z-20 flex flex-col gap-2 rounded-xl border border-[#e6b85c]/32 p-3 text-xs text-[#f5efe3] shadow-2xl"
      style={{ backgroundColor: 'rgba(18, 13, 27, 0.92)' }}
      data-testid="walk-mode-overlay"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 font-semibold text-[#ffe294]">
          <Footprints className="h-3.5 w-3.5" />
          <span>Đang dạo bộ tầm mắt</span>
        </div>
        <button
          type="button"
          onClick={onExitWalk}
          data-testid="btn-exit-walk"
          className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/8 px-2 py-1 text-[11px] font-medium text-[#f4ede1] hover:bg-white/15"
        >
          <Eye className="h-3 w-3" />
          Xoay 360°
        </button>
      </div>
      <p className="max-w-[230px] text-[11px] leading-snug text-[#cfc4b2]">
        Dùng <span className="font-semibold text-white">W A S D</span> / phím mũi tên để đi bộ, kéo chuột để nhìn quanh.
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
  onOpenDinh: () => void;
  onOpenAoSen: () => void;
}

export function TetHudBar({
  state,
  questOpen,
  drawerTab,
  onOpenCalendar,
  onToggleQuest,
  onOpenDinh,
  onOpenAoSen,
}: TetHudBarProps) {
  const completedCount = state.completedQuestStalls.length;
  const allQuestsDone = completedCount >= TET_STALL_QUESTS.length;
  const activeDay = TET_CALENDAR_DAYS[state.currentDayIndex] ?? TET_CALENDAR_DAYS[0];
  const calendarHighlighted = questOpen && drawerTab === 'calendar';
  const questsHighlighted = questOpen && drawerTab === 'quests';

  return (
    <div
      className="fixed right-4 top-4 z-20 flex flex-wrap items-center justify-end gap-2"
      data-testid="tet-hud-bar"
    >
      {/* Metrics bar */}
      <div
        className="flex items-center gap-3 rounded-xl border border-[#e6b85c]/28 px-3.5 py-2 text-xs text-[#f5efe3] shadow-xl"
        style={{ backgroundColor: 'rgba(18, 13, 27, 0.94)' }}
      >
        <div className="flex items-center gap-1.5" title="Điểm kinh nghiệm Tết">
          <Sparkles className="h-3.5 w-3.5 text-[#f5c451]" />
          <span className="font-mono-num font-semibold text-[#ffe396]" data-testid="hud-xp">
            {state.xp} XP
          </span>
          {state.xpBoostMultiplier > 1 && (
            <span className="rounded bg-[#7b1e1b] px-1.5 py-0.5 text-[10px] font-semibold text-[#ffd876]">
              x{state.xpBoostMultiplier}
            </span>
          )}
        </div>

        <span className="h-3.5 w-px bg-white/12" aria-hidden="true" />

        <div className="flex items-center gap-1.5" title="Tiền thưởng lì xì">
          <Coins className="h-3.5 w-3.5 text-[#9ad97e]" />
          <span className="font-mono-num font-semibold text-[#c9f2b4]" data-testid="hud-vnd">
            {formatVnd(state.cashVnd)}
          </span>
        </div>

        <span className="h-3.5 w-px bg-white/12" aria-hidden="true" />

        <div className="flex items-center gap-1.5" title="Lượt mở bao lì xì còn lại">
          <Gift className="h-3.5 w-3.5 text-[#ff877a]" />
          <span className="font-mono-num font-semibold text-[#ffc2b8]" data-testid="hud-turns">
            {state.lixiTurns} lượt
          </span>
        </div>
      </div>

      {/* Quick Calendar & Landmark triggers */}
      <button
        type="button"
        onClick={onOpenCalendar}
        aria-expanded={calendarHighlighted}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-xl transition-colors ${
          calendarHighlighted
            ? 'border-[#f5c451] bg-[#e6b85c] text-[#1a1206]'
            : 'border-[#e6b85c]/35 text-[#ffe396] hover:border-[#f5c451]'
        }`}
        style={calendarHighlighted ? undefined : { backgroundColor: 'rgba(18, 13, 27, 0.94)' }}
        data-testid="hud-btn-calendar"
      >
        <CalendarDays className="h-3.5 w-3.5" />
        <span className="font-mono-num">
          {activeDay.shortLabel} ({state.claimedDayIds.length}/{TET_CALENDAR_DAYS.length})
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenDinh}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#e6b85c]/28 px-3 py-2 text-xs font-medium text-[#f4e5c5] shadow-xl transition-colors hover:border-[#e6b85c]/60 hover:text-white"
        style={{ backgroundColor: 'rgba(18, 13, 27, 0.94)' }}
        data-testid="hud-btn-dinh"
      >
        <ScrollText className="h-3.5 w-3.5 text-[#f5c451]" />
        <span className="hidden md:inline">Đình Làng</span>
      </button>

      <button
        type="button"
        onClick={onOpenAoSen}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#e6b85c]/28 px-3 py-2 text-xs font-medium text-[#f4e5c5] shadow-xl transition-colors hover:border-[#e6b85c]/60 hover:text-white"
        style={{ backgroundColor: 'rgba(18, 13, 27, 0.94)' }}
        data-testid="hud-btn-aosen"
      >
        <Flame className="h-3.5 w-3.5 text-[#ff99aa]" />
        <span className="hidden lg:inline">Hoa Đăng ({state.lanterns.length})</span>
      </button>

      {/* Main Quest Drawer Toggle */}
      <button
        type="button"
        onClick={onToggleQuest}
        aria-expanded={questsHighlighted}
        data-testid="hud-btn-quests"
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-xl transition-colors ${
          questsHighlighted
            ? 'border-[#f5c451] bg-[#e6b85c] text-[#1a1206]'
            : allQuestsDone && !state.grandChestClaimed
              ? 'border-[#f5c451] bg-[#781b19] text-[#ffe8a6] hover:bg-[#8e221f]'
              : 'border-[#e6b85c]/45 text-[#ffe396] hover:border-[#f5c451]'
        }`}
        style={questsHighlighted || (allQuestsDone && !state.grandChestClaimed) ? undefined : { backgroundColor: 'rgba(26, 18, 36, 0.95)' }}
      >
        <Trophy className="h-3.5 w-3.5" />
        <span>
          Sắm Tết {completedCount}/{TET_STALL_QUESTS.length}
        </span>
      </button>
    </div>
  );
}

interface TetQuestDrawerProps {
  open: boolean;
  drawerTab: 'calendar' | 'quests';
  onChangeDrawerTab: (tab: 'calendar' | 'quests') => void;
  state: TetGameplayState;
  onClose: () => void;
  onSelectDay: (dayIndex: number) => void;
  onSelectHour: (hour: number) => void;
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
  onClose,
  onSelectDay,
  onSelectHour,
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
  const activeDay = TET_CALENDAR_DAYS[state.currentDayIndex] ?? TET_CALENDAR_DAYS[0];
  const activities = getActiveVillageActivities(activeDay.id, state.simulatedHour);
  const SIM_HOURS = [1, 4, 9, 16, 19, 22] as const;

  return (
    <aside
      className="tet-scroll fixed right-4 top-16 z-30 flex max-h-[calc(100vh-148px)] w-[min(410px,92vw)] flex-col overflow-hidden rounded-xl border border-[#e6b85c]/30 text-[#f5efe3] shadow-2xl"
      style={{ backgroundColor: 'rgba(18, 13, 27, 0.96)' }}
      aria-label="Bảng nhiệm vụ sự kiện Tết"
      data-testid="quest-drawer"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <p className="text-[11px] font-medium text-[#e6b85c]">
            Tuần lễ Tết · {activeDay.shortLabel} ({state.claimedDayIds.length}/{TET_CALENDAR_DAYS.length} mốc)
          </p>
          <h2 className="font-display text-lg font-semibold text-[#faf2e3]">
            Hành Trình 27 Tết – Mùng 4
          </h2>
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

      {/* Drawer Tabs */}
      <div className="flex items-center gap-1.5 border-b border-white/10 bg-[#130e1d] px-4 py-2 text-xs">
        <button
          type="button"
          onClick={() => onChangeDrawerTab('calendar')}
          data-testid="drawer-tab-calendar"
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition-colors ${
            drawerTab === 'calendar'
              ? 'bg-[#e6b85c] text-[#1a1206]'
              : 'text-[#cfc4b2] hover:bg-white/8 hover:text-white'
          }`}
        >
          <CalendarDays className="h-3.5 w-3.5" />
          Lịch 27 Tết – Mùng 4
        </button>
        <button
          type="button"
          onClick={() => onChangeDrawerTab('quests')}
          data-testid="drawer-tab-quests"
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition-colors ${
            drawerTab === 'quests'
              ? 'bg-[#e6b85c] text-[#1a1206]'
              : 'text-[#cfc4b2] hover:bg-white/8 hover:text-white'
          }`}
        >
          <Trophy className="h-3.5 w-3.5" />
          Sắm Tết & Học bài
        </button>
      </div>

      <div className="tet-scroll flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {drawerTab === 'calendar' ? (
          <>
            {/* Interactive Day Simulator */}
            <section className="rounded-xl border border-[#e6b85c]/25 bg-[#1b1429] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#ffe090]">Giả lập ngày thực tế</span>
                <span className="text-[11px] text-[#b9ae9c]">Tự đổi ánh sáng chợ</span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {TET_CALENDAR_DAYS.map((day) => {
                  const isActive = day.dayIndex === state.currentDayIndex;
                  const isClaimed = state.claimedDayIds.includes(day.id);
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => onSelectDay(day.dayIndex)}
                      data-testid={`sim-day-${day.id}`}
                      className={`relative rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        isActive
                          ? 'border-[#f5c451] bg-[#e6b85c] font-semibold text-[#1a1206]'
                          : isClaimed
                            ? 'border-[#8ad078]/35 bg-[#172419] text-[#bde8b0] hover:border-[#8ad078]/70'
                            : 'border-white/12 bg-[#231b35] text-[#dfd4c2] hover:border-[#e6b85c]/50'
                      }`}
                    >
                      {day.shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* Simulated Hour Row */}
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                <span className="text-[11px] font-medium text-[#d7ccb8]">Giờ trong ngày</span>
                <span className="font-mono-num text-[11px] font-semibold text-[#ffe090]">
                  {String(activities.hour).padStart(2, '0')}:00
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-6 gap-1">
                {SIM_HOURS.map((h) => {
                  const active = activities.hour === h;
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => onSelectHour(h)}
                      data-testid={`sim-hour-${h}`}
                      className={`font-mono-num rounded border px-1 py-1 text-[10px] font-medium transition-colors ${
                        active
                          ? 'border-[#f5c451] bg-[#e6b85c] font-semibold text-[#1a1206]'
                          : 'border-white/10 bg-[#231b35] text-[#cfc4b2] hover:border-[#e6b85c]/50'
                      }`}
                    >
                      {String(h).padStart(2, '0')}h
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 rounded-lg bg-[#120d1b] px-2.5 py-2 text-[11px] leading-snug">
                <p className="text-[#e6dccb]">
                  <span className="font-semibold text-[#ffe090]">Hoạt động làng:</span>{' '}
                  {activities.activityLabels.join(' · ')}
                </p>
                <p className={`mt-1 font-medium ${activities.fireworksAllowed ? 'text-[#9ad97e]' : 'text-[#b4a999]'}`}>
                  {activities.fireworksAllowed
                    ? 'Pháo hoa Đêm 30 đang bắn (mở 19:00 Đêm 30 – 04:00 sáng Mùng 1).'
                    : 'Chưa có pháo hoa (chỉ bắn từ 19:00 Đêm 30 đến 04:00 sáng Mùng 1).'}
                </p>
              </div>
            </section>

            {/* Grace & Catch-up Policy Banner */}
            <div className="rounded-xl border border-[#72a968]/30 bg-[#141f18] px-3 py-2.5 text-[11px] leading-relaxed text-[#c6dec1]">
              <span className="font-semibold text-[#e1f5db]">Nhịp chơi ngày Tết:</span> Đêm 30 vào nhận thẳng Rương Tết, Mùng 1 hái lì xì không cần làm bài, Mùng 2 xin chữ Đình Làng. Bận hôm nào vẫn làm bù được sau, đạt tối thiểu <span className="font-semibold text-[#ffe396]">5/8 mốc ngày</span> + 2 bài học là mở Đại Lộc Mùng 4!
            </div>

            {/* 8-Day Cards */}
            <section className="space-y-2.5">
              {TET_CALENDAR_DAYS.map((day) => {
                const status = getCalendarDayStatus(state, day.dayIndex);
                if (!status) return null;
                const isToday = day.dayIndex === state.currentDayIndex;
                const moodLabel =
                  day.suggestedMood === 'night'
                    ? 'Đêm 30'
                    : day.suggestedMood === 'dusk'
                      ? 'Hoàng hôn'
                      : 'Sáng xuân';

                return (
                  <article
                    key={day.id}
                    data-testid={`calendar-day-${day.id}`}
                    className={`rounded-xl border p-3 transition-colors ${
                      status.claimed
                        ? 'border-[#81b973]/30 bg-[#162119]/85'
                        : isToday
                          ? 'border-[#f5c451]/65 bg-[#251b36]'
                          : !status.unlocked
                            ? 'border-white/8 bg-[#151020]/70 opacity-75'
                            : 'border-white/14 bg-[#1f1830]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-semibold text-[#faf2e3]">{day.title}</h3>
                          {isToday && (
                            <span className="rounded bg-[#e6b85c]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#ffe396]">
                              Hôm nay
                            </span>
                          )}
                          {status.isCatchUp && (
                            <span
                              data-testid={`catchup-badge-${day.id}`}
                              className="rounded bg-[#d48b35]/22 px-1.5 py-0.5 text-[10px] font-semibold text-[#ffd08f]"
                            >
                              Làm bù được
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[#d4cab7]">{day.taskSummary}</p>
                      </div>
                      <span className="shrink-0 rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-[#c7bca9]">
                        {moodLabel}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="font-mono-num text-[11px] text-[#f5d27b]">
                        +{day.rewardXp * state.xpBoostMultiplier} XP · +{day.rewardTurns} lượt
                        {day.rewardVnd > 0 ? ` · +${formatVnd(day.rewardVnd)}` : ''}
                      </span>

                      {status.claimed ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9ad97e]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Đã nhận
                        </span>
                      ) : !status.unlocked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#9b9080]">
                          <Lock className="h-3 w-3" />
                          Mở vào {day.shortLabel}
                        </span>
                      ) : status.completed ? (
                        <button
                          type="button"
                          onClick={() => onClaimDay(day.id)}
                          data-testid={`claim-day-${day.id}`}
                          className="inline-flex items-center gap-1 rounded-md bg-[#e6b85c] px-2.5 py-1 text-[11px] font-semibold text-[#1a1206] transition-colors hover:bg-[#f2ca77]"
                        >
                          <Sparkles className="h-3 w-3" />
                          Nhận thưởng
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onFocusDayAction(day)}
                          data-testid={`focus-day-${day.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#e6b85c]/45 bg-[#e6b85c]/14 px-2.5 py-1 text-[11px] font-semibold text-[#ffe090] transition-colors hover:bg-[#e6b85c] hover:text-[#1a1206]"
                        >
                          <Compass className="h-3 w-3" />
                          Thực hiện
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          </>
        ) : (
          <>
            {/* 1. Learn -> Earn -> Play Bridge */}
            <section className="rounded-xl border border-[#72a968]/30 bg-[#152019] p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-[#bde4b2]">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Học bài nhận lượt Hái Lộc</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#bdd0ba]">
                    Mỗi bài học hoàn thành trong <span className="font-medium text-white">learn-and-earn</span> cộng{' '}
                    <span className="font-mono-num text-[#ffe396]">+{LESSON_REWARD_XP * state.xpBoostMultiplier} XP</span> và{' '}
                    <span className="font-mono-num text-[#ffc2b8]">+{LESSON_REWARD_TURNS} lượt lì xì</span>.
                  </p>
                </div>
                <span className="font-mono-num shrink-0 rounded-md bg-white/8 px-2 py-0.5 text-[11px] text-[#cfe3c8]">
                  {state.lessonsCompleted} bài
                </span>
              </div>
              <button
                type="button"
                onClick={onCompleteLesson}
                data-testid="btn-simulate-lesson"
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#69a45f] px-3 py-2 text-xs font-semibold text-[#0d190c] transition-colors hover:bg-[#7ab870]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Hoàn thành 1 bài học (+{LESSON_REWARD_XP * state.xpBoostMultiplier} XP · +{LESSON_REWARD_TURNS} lượt)
              </button>
            </section>

            {/* 2. Sắm Tết 5 Quests */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#f3dfb7]">Sắm 5 món Tết cùng Bà Con</h3>
                <span className="font-mono-num text-[11px] text-[#e6b85c]">
                  {completedCount}/{totalQuests} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#e6b85c] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="space-y-2">
                {TET_STALL_QUESTS.map((q) => {
                  const done = state.completedQuestStalls.includes(q.stallIndex);
                  return (
                    <div
                      key={q.id}
                      className={`flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2 transition-colors ${
                        done
                          ? 'border-[#81b973]/30 bg-[#172119]/75'
                          : 'border-white/10 bg-[#211a30]/80 hover:border-[#e6b85c]/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-base shrink-0" aria-hidden="true">
                          {q.itemIcon}
                        </span>
                        <div className="min-w-0">
                          <p className={`truncate font-medium ${done ? 'text-[#c2e5b7]' : 'text-[#faf2e3]'}`}>
                            {q.itemName}
                          </p>
                          <p className="text-[11px] text-[#b4a999]">
                            {q.npcName} · +{q.rewardXp * state.xpBoostMultiplier} XP · +{q.rewardTurns} lượt
                          </p>
                        </div>
                      </div>
                      {done ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#9ad97e]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Đã sắm
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectStallQuest(q)}
                          data-testid={`quest-go-${q.id}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#e6b85c]/18 px-2.5 py-1.5 text-[11px] font-semibold text-[#ffe090] transition-colors hover:bg-[#e6b85c] hover:text-[#1a1206]"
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

            {/* 3. Landmarks: Đình Làng & Ao Sen */}
            <section className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenDinh}
                className="flex flex-col items-start rounded-xl border border-[#e6b85c]/25 bg-[#241b35] p-3 text-left transition-colors hover:border-[#e6b85c]/60"
              >
                <span className="text-[11px] font-semibold text-[#ffe090]">
                  {state.fortuneSlip ? `Quẻ ${state.fortuneSlip.calligraphy} (x2 XP)` : 'Đình Làng · Xin Chữ'}
                </span>
                <span className="mt-1 text-[11px] text-[#c7bca9]">
                  {allQuestsDone && !state.grandChestClaimed
                    ? 'Đủ 5/5 món! Mở Rương Giao Thừa'
                    : state.fortuneSlip
                      ? state.fortuneSlip.title
                      : 'Nhận lộc x2 XP & pháo hoa'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenAoSen}
                className="flex flex-col items-start rounded-xl border border-[#ff99aa]/25 bg-[#26192c] p-3 text-left transition-colors hover:border-[#ff99aa]/60"
              >
                <span className="text-[11px] font-semibold text-[#ffb3c0]">
                  Ao Sen · Hoa Đăng ({state.lanterns.length})
                </span>
                <span className="mt-1 text-[11px] text-[#c7bca9]">
                  Đổi {LANTERN_COST_XP} XP thả đèn ước nguyện trên hồ
                </span>
              </button>
            </section>
          </>
        )}
      </div>

      {/* Footer reset */}
      <div className="flex items-center justify-between border-t border-white/10 bg-[#120d1b] px-4 py-2.5">
        <span className="text-[11px] text-[#9b9080]">
          Lì xì đã mở: {state.openedLixiIndices.length}/{TET_LIXI_COUNT} · Mốc ngày: {state.claimedDayIds.length}/{TET_CALENDAR_DAYS.length}
        </span>
        <button
          type="button"
          onClick={onResetProgress}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[#c7bca9] transition-colors hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          Đặt lại thử nghiệm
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


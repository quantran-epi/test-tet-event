import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Minimize2, Sparkles, X } from 'lucide-react';
import {
  STALLS,
  TET_LIXI_COUNT,
  TET_NPCS,
  type LightingMood,
} from './tet/layout';
import {
  TET_CALENDAR_DAYS,
  applyAnswerStallQuiz,
  applyClaimCalendarDay,
  applyClaimGrandChest,
  applyDrawDinhFortune,
  applyLessonCompletion,
  applyOpenLixi,
  applyReleaseLantern,
  createInitialGameplayState,
  getActiveVillageActivities,
  getNextGuidedTarget,
  getQuestByStallIndex,
  getSuggestedMoodForDayAndHour,
  resolveRealTetSchedule,
  type GuidedTarget,
  type RealTetSchedule,
  type TetCalendarDay,
  type TetDayId,
  type TetGameplayState,
  type TetStallQuest,
} from './tet/gameplay';
import {
  mountTetMarketScene,
  type CameraMode,
  type SceneTapEvent,
  type TetSceneHandle,
  type WalkInputState,
} from './tet/scene';
import { TET_TRACKS, createTetAudioEngine, type TetAudioEngine, type TetTrackId } from './tet/audio';
import { BottomDock } from './components/BottomDock';
import { HandoffModal } from './components/HandoffModal';
import {
  AoSenLanternModal,
  DinhLangModal,
  MiniQuestCornerCard,
  StallQuizModal,
  TetHudBar,
  TetQuestDrawer,
  WalkModeOverlay,
  formatVnd,
} from './components/TetGameplayPanels';

const STORAGE_KEY = 'tet-event-gameplay-v1';

interface LixiToast {
  index: number;
  title: string;
  detail: string;
  tone?: 'gold' | 'warn';
}

function loadSavedGameplayState(schedule: RealTetSchedule): TetGameplayState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...createInitialGameplayState(),
        currentDayIndex: schedule.currentDayIndex,
        simulatedHour: schedule.hour,
      };
    }
    const parsed = JSON.parse(raw) as Partial<TetGameplayState>;
    const base = createInitialGameplayState();
    const validDayIds = new Set<string>(TET_CALENDAR_DAYS.map((d) => d.id));
    return {
      ...base,
      ...parsed,
      openedLixiIndices: Array.isArray(parsed.openedLixiIndices) ? parsed.openedLixiIndices : [],
      completedQuestStalls: Array.isArray(parsed.completedQuestStalls) ? parsed.completedQuestStalls : [],
      lanterns: Array.isArray(parsed.lanterns) ? parsed.lanterns : [],
      // Always sync calendar day & hour from the real Vietnam clock (never stale localStorage)
      currentDayIndex: schedule.currentDayIndex,
      simulatedHour: schedule.hour,
      claimedDayIds: Array.isArray(parsed.claimedDayIds)
        ? (parsed.claimedDayIds.filter((id): id is TetDayId => typeof id === 'string' && validDayIds.has(id)))
        : [],
    };
  } catch {
    return {
      ...createInitialGameplayState(),
      currentDayIndex: schedule.currentDayIndex,
      simulatedHour: schedule.hour,
    };
  }
}

export default function App() {
  const mainRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TetSceneHandle | null>(null);
  const audioRef = useRef<TetAudioEngine | null>(null);

  const [mood, setMood] = useState<LightingMood>(() => {
    const live = resolveRealTetSchedule();
    const dayId = live.isEventActive ? (TET_CALENDAR_DAYS[live.currentDayIndex]?.id ?? '27-tet') : '27-tet';
    return getSuggestedMoodForDayAndHour(dayId, live.hour);
  });
  const [activePreset, setActivePreset] = useState('overview');
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const [fireflyGuideOn, setFireflyGuideOn] = useState(true);
  const [fireworks, setFireworks] = useState(true);
  const [crowdVisible, setCrowdVisible] = useState(true);
  const [musicOn, setMusicOn] = useState(false);
  const [musicTrack, setMusicTrack] = useState<TetTrackId>('don-xuan');
  const [firecrackerActive, setFirecrackerActive] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [cinemaFullscreen, setCinemaFullscreen] = useState(false);
  const [handoffOpen, setHandoffOpen] = useState(false);

  const [schedule, setSchedule] = useState<RealTetSchedule>(() => resolveRealTetSchedule());
  const [gameplay, setGameplay] = useState<TetGameplayState>(() => loadSavedGameplayState(resolveRealTetSchedule()));
  const [questOpen, setQuestOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'calendar' | 'quests'>('quests');
  const [quizStallIndex, setQuizStallIndex] = useState<number | null>(null);
  const [dinhOpen, setDinhOpen] = useState(false);
  const [aoSenOpen, setAoSenOpen] = useState(false);

  const [selectedStallIndex, setSelectedStallIndex] = useState<number | null>(null);
  const [lixiToast, setLixiToast] = useState<LixiToast | null>(null);

  const isFullscreen = nativeFullscreen || cinemaFullscreen;
  const onTapRef = useRef<(ev: SceneTapEvent) => void>(() => {});
  const toastTimerRef = useRef<number | null>(null);
  const firecrackerTimerRef = useRef<number | null>(null);
  const gameplayRef = useRef(gameplay);
  gameplayRef.current = gameplay;
  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;
  const manualMoodOverrideRef = useRef(false);
  const moodRef = useRef(mood);
  moodRef.current = mood;

  const guidedTarget = getNextGuidedTarget(gameplay);
  const currentDay = schedule.isEventActive
    ? (TET_CALENDAR_DAYS[schedule.currentDayIndex] ?? TET_CALENDAR_DAYS[0])
    : null;
  const villageActivities = getActiveVillageActivities(currentDay?.id ?? '27-tet', schedule.hour);

  const showToast = useCallback((toast: LixiToast) => {
    setLixiToast(toast);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setLixiToast(null), 4200);
  }, []);

  useEffect(() => {
    const syncRealClock = () => {
      const nextSchedule = resolveRealTetSchedule();
      setSchedule(nextSchedule);
      if (!manualMoodOverrideRef.current) {
        const nextDayId = nextSchedule.isEventActive
          ? (TET_CALENDAR_DAYS[nextSchedule.currentDayIndex]?.id ?? '27-tet')
          : '27-tet';
        const nextMood = getSuggestedMoodForDayAndHour(nextDayId, nextSchedule.hour);
        if (nextMood !== moodRef.current) {
          setMood(nextMood);
          sceneRef.current?.setMood(nextMood);
        }
      }
      setGameplay((prev) =>
        prev.currentDayIndex === nextSchedule.currentDayIndex && prev.simulatedHour === nextSchedule.hour
          ? prev
          : {
              ...prev,
              currentDayIndex: nextSchedule.currentDayIndex,
              simulatedHour: nextSchedule.hour,
            }
      );
    };
    const timer = window.setInterval(syncRealClock, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncRealClock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(gameplay));
    } catch {
      // Ignore storage quota / privacy errors
    }
    const dayObj = schedule.isEventActive
      ? (TET_CALENDAR_DAYS[schedule.currentDayIndex] ?? TET_CALENDAR_DAYS[0])
      : null;
    const acts = getActiveVillageActivities(dayObj?.id ?? '27-tet', schedule.hour);
    sceneRef.current?.setCompletedQuestStalls(gameplay.completedQuestStalls);
    sceneRef.current?.syncPondLanterns(gameplay.lanterns.length);
    sceneRef.current?.setVillageActivities(acts);
    audioRef.current?.setAmbientFirecrackers(acts.fireworksAllowed);
    sceneRef.current?.setGuidedTarget({
      kind: guidedTarget.kind,
      stallIndex: guidedTarget.stallIndex,
      lixiIndex: guidedTarget.lixiIndex,
    });
  }, [gameplay, schedule, guidedTarget.kind, guidedTarget.stallIndex, guidedTarget.lixiIndex]);

  useEffect(() => {
    sceneRef.current?.setFireflyGuideEnabled(fireflyGuideOn);
  }, [fireflyGuideOn]);

  onTapRef.current = (ev: SceneTapEvent) => {
    if (ev.type === 'lixi') {
      const res = applyOpenLixi(gameplayRef.current, ev.index);
      if (res.ok) {
        setGameplay(res.next);
        sceneRef.current?.setLixiHidden(ev.index, true);
        showToast({ index: ev.index, title: res.title, detail: res.detail, tone: 'gold' });
      } else {
        showToast({
          index: ev.index,
          title: res.title,
          detail: res.detail,
          tone: 'warn',
        });
      }
      return;
    }

    if (ev.type === 'stall') {
      setSelectedStallIndex(ev.index);
      if (cameraModeRef.current !== 'walk') {
        sceneRef.current?.flyToStall(ev.index);
      }
      return;
    }

    if (ev.type === 'dinh-lang') {
      setSelectedStallIndex(null);
      setDinhOpen(true);
      if (cameraModeRef.current !== 'walk') {
        sceneRef.current?.flyToLandmark('dinh-lang');
      }
      return;
    }

    if (ev.type === 'ao-sen') {
      setSelectedStallIndex(null);
      setAoSenOpen(true);
      if (cameraModeRef.current !== 'walk') {
        sceneRef.current?.flyToLandmark('ao-sen');
      }
    }
  };

  const handleToggleFullscreen = useCallback(() => {
    if (document.fullscreenElement || cinemaFullscreen) {
      setCinemaFullscreen(false);
      setDockCollapsed(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
      return;
    }
    const target = mainRef.current ?? document.documentElement;
    if (typeof target.requestFullscreen === 'function') {
      try {
        const res = target.requestFullscreen();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            setCinemaFullscreen(true);
            setDockCollapsed(true);
          });
        }
      } catch {
        setCinemaFullscreen(true);
        setDockCollapsed(true);
      }
    } else {
      setCinemaFullscreen(true);
      setDockCollapsed(true);
    }
  }, [cinemaFullscreen]);

  const toggleFullscreenRef = useRef(handleToggleFullscreen);
  toggleFullscreenRef.current = handleToggleFullscreen;

  const handleToggleWalkMode = useCallback(() => {
    const next: CameraMode = cameraModeRef.current === 'walk' ? 'orbit' : 'walk';
    setCameraMode(next);
    sceneRef.current?.setCameraMode(next);
  }, []);

  const toggleWalkRef = useRef(handleToggleWalkMode);
  toggleWalkRef.current = handleToggleWalkMode;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const handle = mountTetMarketScene(el, {
      onTap: (ev) => onTapRef.current(ev),
      onPresetArrive: (id) => setActivePreset(id),
      onCameraModeChange: (mode) => setCameraMode(mode),
    });
    sceneRef.current = handle;

    // Hydrate saved progress, real Vietnam time activities & initial firefly target onto the 3D scene immediately
    const initial = gameplayRef.current;
    const live = resolveRealTetSchedule();
    const initDayId = live.isEventActive
      ? (TET_CALENDAR_DAYS[live.currentDayIndex]?.id ?? '27-tet')
      : '27-tet';
    const initActs = getActiveVillageActivities(initDayId, live.hour);
    handle.setVillageActivities(initActs);
    const initMood = getSuggestedMoodForDayAndHour(initDayId, live.hour);
    setMood(initMood);
    handle.setMood(initMood);
    initial.openedLixiIndices.forEach((idx) => handle.setLixiHidden(idx, true));
    handle.setCompletedQuestStalls(initial.completedQuestStalls);
    handle.syncPondLanterns(initial.lanterns.length);
    const initialTarget = getNextGuidedTarget(initial);
    handle.setGuidedTarget({
      kind: initialTarget.kind,
      stallIndex: initialTarget.stallIndex,
      lixiIndex: initialTarget.lixiIndex,
    });
    handle.setFireflyGuideEnabled(true);

    const audio = createTetAudioEngine();
    audioRef.current = audio;

    const onFullscreenChange = () => {
      setNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);

    // Keyboard shortcuts: H Cinema dock, F Fullscreen, M Tết music, V Walk mode, Esc close/exit
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreenRef.current();
      } else if (e.key === 'v' || e.key === 'V') {
        toggleWalkRef.current();
      } else if (e.key === 'm' || e.key === 'M') {
        if (audio.isPlaying()) {
          audio.stop();
          setMusicOn(false);
        } else {
          void audio.start().then(() => setMusicOn(true));
        }
      } else if (e.key === 'Escape') {
        setHandoffOpen(false);
        setQuizStallIndex(null);
        setDinhOpen(false);
        setAoSenOpen(false);
        setQuestOpen(false);
        setSelectedStallIndex(null);
        if (cameraModeRef.current === 'walk') {
          setCameraMode('orbit');
          sceneRef.current?.setCameraMode('orbit');
        }
        setCinemaFullscreen((was) => {
          if (was) setDockCollapsed(false);
          return false;
        });
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (firecrackerTimerRef.current) window.clearTimeout(firecrackerTimerRef.current);
      audio.dispose();
      audioRef.current = null;
      handle.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleSelectPreset = (id: string) => {
    setActivePreset(id);
    const preset = STALLS.find((s) => s.kind === id);
    if (preset) {
      setSelectedStallIndex(preset.index);
    } else if (id === 'overview' || id === 'dinh-lang') {
      setSelectedStallIndex(null);
    }
    sceneRef.current?.flyToPreset(id);
  };

  const handleSelectMood = (m: LightingMood) => {
    manualMoodOverrideRef.current = true;
    setMood(m);
    sceneRef.current?.setMood(m);
  };

  const handleToggleFireworks = () => {
    setFireworks((prev) => {
      const next = !prev;
      sceneRef.current?.setFireworks(next);
      return next;
    });
  };

  const handleToggleCrowd = () => {
    setCrowdVisible((prev) => {
      const next = !prev;
      sceneRef.current?.setCrowdVisible(next);
      return next;
    });
  };

  const handleToggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicOn) {
      audio.stop();
      setMusicOn(false);
    } else {
      audio.setTrack(musicTrack);
      void audio.start().then(() => setMusicOn(true));
    }
  };

  const handleCycleMusicTrack = () => {
    const idx = TET_TRACKS.findIndex((t) => t.id === musicTrack);
    const next = TET_TRACKS[(idx + 1) % TET_TRACKS.length].id;
    setMusicTrack(next);
    audioRef.current?.setTrack(next);
  };

  const handleIgniteFirecrackers = () => {
    void audioRef.current?.triggerFirecrackers('full');
    sceneRef.current?.triggerFirecrackerSparks();
    setFirecrackerActive(true);
    if (firecrackerTimerRef.current) window.clearTimeout(firecrackerTimerRef.current);
    firecrackerTimerRef.current = window.setTimeout(() => setFirecrackerActive(false), 3200);
    showToast({
      index: -8,
      title: 'Đốt tràng pháo Tết nổ đì đùng!',
      detail: 'Tống cựu nghinh tân · Đón lộc an khang vào nhà.',
      tone: 'gold',
    });
  };

  const handleResetLixi = () => {
    setGameplay((prev) => ({ ...prev, openedLixiIndices: [] }));
    setLixiToast(null);
    sceneRef.current?.resetAllLixi();
  };

  const handleCompleteLesson = () => {
    const res = applyLessonCompletion(gameplayRef.current);
    setGameplay(res.next);
    showToast({
      index: -1,
      title: `+${res.gainedXp} XP · +${res.gainedTurns} lượt lì xì`,
      detail: 'Đã ghi nhận hoàn thành 1 bài học từ learn-and-earn!',
      tone: 'gold',
    });
  };

  const handleSelectStallQuest = (quest: TetStallQuest) => {
    setQuestOpen(false);
    setSelectedStallIndex(quest.stallIndex);
    setQuizStallIndex(quest.stallIndex);
    sceneRef.current?.flyToStall(quest.stallIndex);
  };

  const handleAnswerQuiz = (stallIndex: number, optionIndex: number) => {
    const res = applyAnswerStallQuiz(gameplayRef.current, stallIndex, optionIndex);
    if (res.correct && !res.alreadyDone) {
      setGameplay(res.next);
    }
    return res;
  };

  const handleOpenDinh = () => {
    setQuestOpen(false);
    setSelectedStallIndex(null);
    setDinhOpen(true);
    sceneRef.current?.flyToLandmark('dinh-lang');
  };

  const handleDrawFortune = () => {
    const res = applyDrawDinhFortune(gameplayRef.current);
    if (!res.alreadyDrawn) {
      setGameplay(res.next);
      sceneRef.current?.triggerCelebrationFireworks();
      showToast({
        index: -2,
        title: `${res.slip.title} (+${res.slip.rewardXp} XP)`,
        detail: 'Kích hoạt bùa x2 XP cùng pháo hoa mừng xuân tại Đình Làng!',
        tone: 'gold',
      });
    }
  };

  const handleClaimGrandChest = () => {
    const res = applyClaimGrandChest(gameplayRef.current);
    if (res.ok) {
      setGameplay(res.next);
      sceneRef.current?.triggerCelebrationFireworks();
      sceneRef.current?.triggerFirecrackerSparks();
      if (musicOn) void audioRef.current?.triggerFirecrackers('short');
      showToast({
        index: -3,
        title: `Rương Lộc Giao Thừa (+${res.gainedXp} XP · +${formatVnd(res.gainedVnd)})`,
        detail: 'Nhận thêm 3 lượt hái lộc lì xì đầu năm!',
        tone: 'gold',
      });
    }
  };

  const handleOpenAoSen = () => {
    setQuestOpen(false);
    setSelectedStallIndex(null);
    setAoSenOpen(true);
    sceneRef.current?.flyToLandmark('ao-sen');
  };

  const handleReleaseLantern = (wishText: string): boolean => {
    const res = applyReleaseLantern(gameplayRef.current, wishText);
    if (!res.ok || !res.record) return false;
    setGameplay(res.next);
    sceneRef.current?.syncPondLanterns(res.next.lanterns.length);
    showToast({
      index: -4,
      title: `Đã thả Hoa Đăng #${res.record.id}`,
      detail: res.record.wish,
      tone: 'gold',
    });
    return true;
  };

  const handleNavigateToTarget = (target: GuidedTarget) => {
    setFireflyGuideOn(true);
    if (target.kind === 'stall' && typeof target.stallIndex === 'number') {
      setSelectedStallIndex(target.stallIndex);
      sceneRef.current?.flyToStall(target.stallIndex);
      return;
    }
    if (target.kind === 'dinh-chest') {
      handleOpenDinh();
      return;
    }
    if (target.kind === 'lixi' && typeof target.lixiIndex === 'number') {
      setSelectedStallIndex(null);
      sceneRef.current?.flyToLixi(target.lixiIndex);
      return;
    }
    if (gameplay.lixiTurns <= 0 && gameplay.openedLixiIndices.length < TET_LIXI_COUNT) {
      setQuestOpen(true);
    } else {
      handleOpenAoSen();
    }
  };

  const handleWalkInput = (input: Partial<WalkInputState>) => {
    sceneRef.current?.setWalkInput(input);
  };

  const handleResetGameplay = () => {
    const live = resolveRealTetSchedule();
    setSchedule(live);
    const fresh: TetGameplayState = {
      ...createInitialGameplayState(),
      currentDayIndex: live.currentDayIndex,
      simulatedHour: live.hour,
    };
    setGameplay(fresh);
    setLixiToast(null);
    sceneRef.current?.resetAllLixi();
    sceneRef.current?.setCompletedQuestStalls([]);
    sceneRef.current?.syncPondLanterns(0);
    const dayId = live.isEventActive ? (TET_CALENDAR_DAYS[live.currentDayIndex]?.id ?? '27-tet') : '27-tet';
    const liveMood = getSuggestedMoodForDayAndHour(dayId, live.hour);
    manualMoodOverrideRef.current = false;
    setMood(liveMood);
    sceneRef.current?.setMood(liveMood);
  };

  const handleOpenCalendar = () => {
    if (questOpen && drawerTab === 'calendar') {
      setQuestOpen(false);
      return;
    }
    setDrawerTab('calendar');
    setQuestOpen(true);
  };

  const handleToggleQuestDrawer = () => {
    if (questOpen && drawerTab === 'quests') {
      setQuestOpen(false);
      return;
    }
    setDrawerTab('quests');
    setQuestOpen(true);
  };

  const handleClaimCalendarDay = (dayId: TetDayId) => {
    const res = applyClaimCalendarDay(gameplayRef.current, dayId);
    if (!res.ok) return;
    setGameplay(res.next);
    if (dayId === '30-tet' || dayId === 'mung-4') {
      sceneRef.current?.triggerCelebrationFireworks();
    }
    const day = TET_CALENDAR_DAYS.find((d) => d.id === dayId);
    showToast({
      index: -6,
      title: `Nhận mốc ${day?.shortLabel ?? dayId}: +${res.gainedXp} XP · +${res.gainedTurns} lượt`,
      detail:
        res.gainedVnd > 0
          ? `Kèm thưởng tiền lì xì +${formatVnd(res.gainedVnd)}!`
          : 'Tiến độ chuỗi Tết 27 – Mùng 4 đã được ghi nhận.',
      tone: 'gold',
    });
  };

  const handleFocusDayAction = (day: TetCalendarDay) => {
    const action = day.focusAction;
    if (action.kind === 'stall') {
      setQuestOpen(false);
      setSelectedStallIndex(action.stallIndex);
      setQuizStallIndex(action.stallIndex);
      if (cameraModeRef.current !== 'walk') {
        sceneRef.current?.flyToStall(action.stallIndex);
      }
      return;
    }
    if (action.kind === 'dinh-lang') {
      handleOpenDinh();
      return;
    }
    if (action.kind === 'ao-sen') {
      handleOpenAoSen();
      return;
    }
    if (action.kind === 'lixi') {
      let nextLixi = -1;
      for (let i = 0; i < TET_LIXI_COUNT; i++) {
        if (!gameplayRef.current.openedLixiIndices.includes(i)) {
          nextLixi = i;
          break;
        }
      }
      if (nextLixi >= 0) {
        setQuestOpen(false);
        setSelectedStallIndex(null);
        sceneRef.current?.flyToLixi(nextLixi);
      } else {
        setDrawerTab('quests');
      }
      return;
    }
    if (action.kind === 'lesson') {
      setDrawerTab('quests');
    }
  };

  const selectedStall = selectedStallIndex !== null ? STALLS[selectedStallIndex] : null;
  const selectedNpc = selectedStall ? TET_NPCS[selectedStall.who] : null;
  const selectedStallQuest = selectedStall ? getQuestByStallIndex(selectedStall.index) : null;
  const selectedQuestCompleted =
    selectedStallQuest !== null && gameplay.completedQuestStalls.includes(selectedStallQuest.stallIndex);
  const activeQuizQuest = quizStallIndex !== null ? getQuestByStallIndex(quizStallIndex) : null;
  const lixiRemaining = Math.max(0, TET_LIXI_COUNT - gameplay.openedLixiIndices.length);

  const timeLabel = `${String(schedule.hour).padStart(2, '0')}:${String(schedule.minute).padStart(2, '0')}`;

  return (
    <main
      ref={mainRef}
      className="relative h-screen w-screen overflow-hidden bg-[#0e0a19]"
      data-mood={mood}
      data-day={currentDay ? currentDay.id : schedule.phase}
      data-hour={schedule.hour}
      data-fireworks-allowed={villageActivities.fireworksAllowed ? 'true' : 'false'}
      data-preset={activePreset}
      data-camera-mode={cameraMode}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      data-lixi-remaining={lixiRemaining}
      data-xp={gameplay.xp}
      data-quests-completed={gameplay.completedQuestStalls.length}
    >
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="fixed inset-0 h-full w-full"
        data-testid="tet-canvas-mount"
      />

      {/* Minimal Top-Left Title — Hidden in cinema fullscreen to keep the entire 3D canvas unobstructed */}
      {!cinemaFullscreen && (
        <header className="pointer-events-none fixed left-5 top-4 z-10 max-w-sm">
          <h1
            className="font-display text-2xl font-semibold tracking-tight text-[#fbf3e4] sm:text-[26px]"
            style={{ textShadow: '0 2px 14px rgba(0,0,0,0.65)' }}
          >
            Chợ Quê Đêm 30
          </h1>
          <p className="mt-0.5 text-xs text-[#dfd2be]" style={{ textShadow: '0 1px 10px rgba(0,0,0,0.8)' }}>
            {currentDay
              ? `${currentDay.shortLabel} (${timeLabel})`
              : schedule.phase === 'before'
                ? `Tết ${schedule.year} còn ${schedule.daysUntilStart} ngày`
                : `Tết ${schedule.year} · ${schedule.todayLabel}`}{' '}
            · Lì xì còn{' '}
            <span className="font-mono-num text-[#f5d27b]">
              {lixiRemaining}/{TET_LIXI_COUNT}
            </span>
          </p>
        </header>
      )}

      {/* Sleek Single-Line Next-Step Guide */}
      {!cinemaFullscreen && (
        <MiniQuestCornerCard
          state={gameplay}
          guidedTarget={guidedTarget}
          onNavigateToTarget={handleNavigateToTarget}
          onOpenQuestDrawer={handleToggleQuestDrawer}
        />
      )}

      {/* Eye-level Village Walk Overlay & D-Pad */}
      {!cinemaFullscreen && cameraMode === 'walk' && (
        <WalkModeOverlay
          onWalkInput={handleWalkInput}
          onExitWalk={handleToggleWalkMode}
        />
      )}

      {/* Unified Compact Top-Right Gameplay HUD */}
      {!cinemaFullscreen && (
        <TetHudBar
          state={gameplay}
          questOpen={questOpen}
          drawerTab={drawerTab}
          onOpenCalendar={handleOpenCalendar}
          onToggleQuest={handleToggleQuestDrawer}
        />
      )}

      {/* Toggleable Event Drawer: Sắm Tết (3-step flow) & Lịch 8 ngày */}
      {!cinemaFullscreen && (
        <TetQuestDrawer
          open={questOpen}
          drawerTab={drawerTab}
          onChangeDrawerTab={setDrawerTab}
          state={gameplay}
          schedule={schedule}
          fireflyGuideOn={fireflyGuideOn}
          onToggleFireflyGuide={() => setFireflyGuideOn((v) => !v)}
          onClose={() => setQuestOpen(false)}
          onClaimDay={handleClaimCalendarDay}
          onFocusDayAction={handleFocusDayAction}
          onCompleteLesson={handleCompleteLesson}
          onSelectStallQuest={handleSelectStallQuest}
          onOpenDinh={handleOpenDinh}
          onOpenAoSen={handleOpenAoSen}
          onResetProgress={handleResetGameplay}
        />
      )}

      {/* Floating Exit Fullscreen button shown whenever UI dock is hidden during fullscreen */}
      {isFullscreen && dockCollapsed && (
        <button
          type="button"
          onClick={handleToggleFullscreen}
          aria-label="Thoát toàn màn hình"
          className="fixed right-4 top-4 z-30 inline-flex items-center gap-1.5 rounded-lg border border-[#e6b85c]/35 px-3 py-1.5 text-xs font-medium text-[#f5d380] shadow-xl transition-colors hover:text-white"
          style={{ backgroundColor: 'rgba(18, 13, 27, 0.88)' }}
        >
          <Minimize2 className="h-3.5 w-3.5" />
          Thoát toàn màn hình
        </button>
      )}

      {/* Event & Lì Xì Notification Toast */}
      {lixiToast && (
        <div
          className={`fixed left-1/2 top-16 z-30 w-[min(380px,90vw)] -translate-x-1/2 rounded-xl border px-4 py-3 text-center shadow-2xl ${
            lixiToast.tone === 'warn' ? 'border-[#ff968a]/55' : 'border-[#f2c863]/50'
          }`}
          style={{
            backgroundColor: lixiToast.tone === 'warn' ? 'rgba(66, 22, 26, 0.96)' : 'rgba(118, 22, 18, 0.95)',
          }}
          role="status"
          data-testid="tet-toast"
        >
          <p className="font-display text-lg font-semibold text-[#ffe494]">{lixiToast.title}</p>
          <p className="mt-0.5 text-xs text-[#f6dfd5]">{lixiToast.detail}</p>
        </div>
      )}

      {/* Unified Collapsible Bottom Dock */}
      <BottomDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((v) => !v)}
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
        cameraMode={cameraMode}
        onToggleWalkMode={handleToggleWalkMode}
        mood={mood}
        onSelectMood={handleSelectMood}
        fireworks={fireworks}
        fireworksAllowed={villageActivities.fireworksAllowed}
        onToggleFireworks={handleToggleFireworks}
        crowdVisible={crowdVisible}
        onToggleCrowd={handleToggleCrowd}
        musicOn={musicOn}
        musicTrack={musicTrack}
        onToggleMusic={handleToggleMusic}
        onCycleMusicTrack={handleCycleMusicTrack}
        firecrackerActive={firecrackerActive}
        onIgniteFirecrackers={handleIgniteFirecrackers}
        lixiRemaining={lixiRemaining}
        lixiTotal={TET_LIXI_COUNT}
        onResetLixi={handleResetLixi}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenHandoff={() => setHandoffOpen(true)}
        storyBanner={
          selectedStall ? (
            <div
              className="pointer-events-auto mb-2 flex w-[min(580px,94vw)] items-start justify-between gap-4 rounded-xl border border-[#e6b85c]/25 px-4 py-2.5 text-left shadow-xl"
              style={{ backgroundColor: 'rgba(18, 13, 27, 0.92)' }}
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-[#e6b85c]">
                  {selectedStall.label} · {selectedNpc ? selectedNpc.name : selectedStall.vendorName}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#e9e1d2]">
                  {selectedNpc ? selectedNpc.story : selectedStall.subtitle}
                </p>
                {selectedStallQuest && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {selectedQuestCompleted ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#8ad078]/35 bg-[#1b2c1d] px-2.5 py-1 text-[11px] font-medium text-[#b9eba9]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đã sắm {selectedStallQuest.itemName}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setQuizStallIndex(selectedStall.index)}
                        data-testid="banner-start-quiz"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#e6b85c] px-3 py-1 text-[11px] font-semibold text-[#1a1206] transition-colors hover:bg-[#f1c772]"
                      >
                        <Sparkles className="h-3 w-3" />
                        Sắm {selectedStallQuest.itemName} (+{selectedStallQuest.rewardXp * gameplay.xpBoostMultiplier} XP)
                      </button>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedStallIndex(null)}
                aria-label="Đóng thông tin gian hàng"
                className="shrink-0 rounded p-1 text-[#b8ae9c] transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Interactive Modals */}
      <StallQuizModal
        key={activeQuizQuest ? activeQuizQuest.id : 'none'}
        quest={activeQuizQuest}
        completed={activeQuizQuest ? gameplay.completedQuestStalls.includes(activeQuizQuest.stallIndex) : false}
        xpBoostMultiplier={gameplay.xpBoostMultiplier}
        onAnswer={handleAnswerQuiz}
        onClose={() => setQuizStallIndex(null)}
      />

      <DinhLangModal
        open={dinhOpen}
        state={gameplay}
        onDrawFortune={handleDrawFortune}
        onClaimGrandChest={handleClaimGrandChest}
        onClose={() => setDinhOpen(false)}
      />

      <AoSenLanternModal
        open={aoSenOpen}
        state={gameplay}
        onReleaseLantern={handleReleaseLantern}
        onClose={() => setAoSenOpen(false)}
      />

      {/* Developer Handoff Modal */}
      <HandoffModal open={handoffOpen} onClose={() => setHandoffOpen(false)} />
    </main>
  );
}



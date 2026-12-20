import { useCallback, useEffect, useRef, useState } from 'react';
import { Minimize2, X } from 'lucide-react';
import {
  STALLS,
  TET_LIXI_COUNT,
  TET_LIXI_OFFERS,
  TET_NPCS,
  tetLixiRoll,
  type LightingMood,
} from './tet/layout';
import { mountTetMarketScene, type SceneTapEvent, type TetSceneHandle } from './tet/scene';
import { TET_TRACKS, createTetAudioEngine, type TetAudioEngine, type TetTrackId } from './tet/audio';
import { BottomDock } from './components/BottomDock';
import { HandoffModal } from './components/HandoffModal';

interface LixiToast {
  index: number;
  title: string;
  detail: string;
}

export default function App() {
  const mainRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TetSceneHandle | null>(null);
  const audioRef = useRef<TetAudioEngine | null>(null);

  const [mood, setMood] = useState<LightingMood>('dusk');
  const [activePreset, setActivePreset] = useState('overview');
  const [fireworks, setFireworks] = useState(true);
  const [crowdVisible, setCrowdVisible] = useState(true);
  const [musicOn, setMusicOn] = useState(false);
  const [musicTrack, setMusicTrack] = useState<TetTrackId>('dem-xuan');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [cinemaFullscreen, setCinemaFullscreen] = useState(false);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [collectedLixi, setCollectedLixi] = useState<number[]>([]);
  const [selectedStallIndex, setSelectedStallIndex] = useState<number | null>(null);
  const [lixiToast, setLixiToast] = useState<LixiToast | null>(null);

  const isFullscreen = nativeFullscreen || cinemaFullscreen;
  const onTapRef = useRef<(ev: SceneTapEvent) => void>(() => {});
  const toastTimerRef = useRef<number | null>(null);

  onTapRef.current = (ev: SceneTapEvent) => {
    if (ev.type === 'lixi') {
      const roll = tetLixiRoll(`preview-2026|tet|${ev.index}`);
      let title = 'Chúc mừng năm mới';
      let detail = 'Bao lì xì may mắn — mở lại để chúc xuân an khang.';
      if (roll.kind === 'xp') {
        title = `+${roll.amount} điểm thưởng`;
        detail = `Bao lì xì số ${ev.index + 1} · tỷ lệ quay đồng bộ js/tet-lixi.js`;
      } else if (roll.kind === 'gift' && roll.offer && TET_LIXI_OFFERS[roll.offer]) {
        const offer = TET_LIXI_OFFERS[roll.offer];
        title = offer.name;
        detail = `Quà hiếm từ bao lì xì số ${ev.index + 1}`;
      }
      setCollectedLixi((prev) => (prev.includes(ev.index) ? prev : [...prev, ev.index]));
      sceneRef.current?.setLixiHidden(ev.index, true);
      setLixiToast({ index: ev.index, title, detail });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setLixiToast(null), 4200);
      return;
    }

    if (ev.type === 'stall') {
      setSelectedStallIndex(ev.index);
      sceneRef.current?.flyToStall(ev.index);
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

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const handle = mountTetMarketScene(el, {
      onTap: (ev) => onTapRef.current(ev),
      onPresetArrive: (id) => setActivePreset(id),
    });
    sceneRef.current = handle;

    const audio = createTetAudioEngine();
    audioRef.current = audio;

    const onFullscreenChange = () => {
      setNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);

    // Keyboard shortcuts: H Cinema dock, F Fullscreen, M Tết music, Esc close/exit
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreenRef.current();
      } else if (e.key === 'm' || e.key === 'M') {
        if (audio.isPlaying()) {
          audio.stop();
          setMusicOn(false);
        } else {
          void audio.start().then(() => setMusicOn(true));
        }
      } else if (e.key === 'Escape') {
        setHandoffOpen(false);
        setSelectedStallIndex(null);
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

  const handleResetLixi = () => {
    setCollectedLixi([]);
    setLixiToast(null);
    sceneRef.current?.resetAllLixi();
  };

  const selectedStall = selectedStallIndex !== null ? STALLS[selectedStallIndex] : null;
  const selectedNpc = selectedStall ? TET_NPCS[selectedStall.who] : null;
  const lixiRemaining = TET_LIXI_COUNT - collectedLixi.length;

  return (
    <main
      ref={mainRef}
      className="relative h-screen w-screen overflow-hidden bg-[#0e0a19]"
      data-mood={mood}
      data-preset={activePreset}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      data-lixi-remaining={lixiRemaining}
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
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#fbf3e4] sm:text-[26px]" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.65)' }}>
            Chợ Quê Đêm 30
          </h1>
          <p className="mt-0.5 text-xs text-[#dfd2be]" style={{ textShadow: '0 1px 10px rgba(0,0,0,0.8)' }}>
            learn-and-earn · Bản thiết kế 3D mới · Lì xì{' '}
            <span className="font-mono-num text-[#f5d27b]">{lixiRemaining}/{TET_LIXI_COUNT}</span>
          </p>
        </header>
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

      {/* Lì Xì Opened Notification Toast */}
      {lixiToast && (
        <div
          className="fixed left-1/2 top-5 z-30 w-[min(360px,90vw)] -translate-x-1/2 rounded-xl border border-[#f2c863]/45 px-4 py-3 text-center shadow-2xl"
          style={{ backgroundColor: 'rgba(118, 22, 18, 0.95)' }}
          role="status"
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
        mood={mood}
        onSelectMood={handleSelectMood}
        fireworks={fireworks}
        onToggleFireworks={handleToggleFireworks}
        crowdVisible={crowdVisible}
        onToggleCrowd={handleToggleCrowd}
        musicOn={musicOn}
        musicTrack={musicTrack}
        onToggleMusic={handleToggleMusic}
        onCycleMusicTrack={handleCycleMusicTrack}
        lixiRemaining={lixiRemaining}
        lixiTotal={TET_LIXI_COUNT}
        onResetLixi={handleResetLixi}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenHandoff={() => setHandoffOpen(true)}
        storyBanner={
          selectedStall ? (
            <div
              className="pointer-events-auto mb-2 flex w-[min(560px,94vw)] items-start justify-between gap-4 rounded-xl border border-[#e6b85c]/25 px-4 py-2.5 text-left shadow-xl"
              style={{ backgroundColor: 'rgba(18, 13, 27, 0.92)' }}
            >
              <div>
                <p className="text-[11px] font-medium text-[#e6b85c]">
                  {selectedStall.label} · {selectedNpc ? selectedNpc.name : selectedStall.vendorName}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#e9e1d2]">
                  {selectedNpc ? selectedNpc.story : selectedStall.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStallIndex(null)}
                aria-label="Đóng thông tin gian hàng"
                className="rounded p-1 text-[#b8ae9c] transition-colors hover:bg-white/10 hover:text-white shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Developer Handoff Modal */}
      <HandoffModal open={handoffOpen} onClose={() => setHandoffOpen(false)} />
    </main>
  );
}

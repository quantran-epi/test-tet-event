import type { ReactNode } from 'react';
import { ChevronDown, ChevronUp, Code2, Flame, Footprints, Maximize2, Minimize2, Music, RotateCcw, Sparkles, Users, Volume2, VolumeX } from 'lucide-react';
import { CAMERA_PRESETS, MOOD_CONFIGS, type LightingMood } from '../tet/layout';
import { TET_TRACKS, type TetTrackId } from '../tet/audio';
import type { CameraMode } from '../tet/scene';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activePreset: string;
  onSelectPreset: (id: string) => void;
  cameraMode: CameraMode;
  onToggleWalkMode: () => void;
  mood: LightingMood;
  onSelectMood: (m: LightingMood) => void;
  fireworks: boolean;
  fireworksAllowed: boolean;
  onToggleFireworks: () => void;
  crowdVisible: boolean;
  onToggleCrowd: () => void;
  musicOn: boolean;
  musicTrack: TetTrackId;
  onToggleMusic: () => void;
  onCycleMusicTrack: () => void;
  firecrackerActive: boolean;
  onIgniteFirecrackers: () => void;
  lixiRemaining: number;
  lixiTotal: number;
  onResetLixi: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenHandoff: () => void;
  storyBanner?: ReactNode;
}

const MOOD_LIST: LightingMood[] = ['night', 'dusk', 'morning'];

export function BottomDock({
  collapsed,
  onToggleCollapse,
  activePreset,
  onSelectPreset,
  cameraMode,
  onToggleWalkMode,
  mood,
  onSelectMood,
  fireworks,
  fireworksAllowed,
  onToggleFireworks,
  crowdVisible,
  onToggleCrowd,
  musicOn,
  musicTrack,
  onToggleMusic,
  onCycleMusicTrack,
  firecrackerActive,
  onIgniteFirecrackers,
  lixiRemaining,
  lixiTotal,
  onResetLixi,
  isFullscreen,
  onToggleFullscreen,
  onOpenHandoff,
  storyBanner,
}: BottomDockProps) {
  const currentTrackLabel = TET_TRACKS.find((t) => t.id === musicTrack)?.label ?? 'Đón Xuân';
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex w-[min(1380px,98vw)] -translate-x-1/2 flex-col items-center">
      {!collapsed && storyBanner}

      {/* Collapse / Expand toggle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Hiện thanh điều khiển' : 'Ẩn thanh điều khiển'}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#e6b85c]/25 bg-[#120d1b]/92 px-3.5 py-1 text-[11px] font-medium text-[#d8ccb8] transition-colors hover:text-[#f8e7be] whitespace-nowrap"
      >
        {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        {collapsed ? 'Hiện điều khiển' : 'Ẩn thanh'}
      </button>

      {/* Main Dock Panel (solid/translucent rgba, zero backdrop-filter over WebGL) */}
      <div
        className={`pointer-events-auto w-full rounded-xl border border-[#e6b85c]/24 px-3 py-2 shadow-2xl transition-all duration-200 ${
          collapsed ? 'pointer-events-none translate-y-28 opacity-0 h-0 overflow-hidden py-0 border-0' : 'translate-y-0 opacity-100'
        }`}
        style={{ backgroundColor: 'rgba(18, 13, 27, 0.92)' }}
      >
        <div className="flex flex-col gap-1.5 2xl:flex-row 2xl:items-center 2xl:justify-between">
          {/* Camera Presets */}
          <div className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto pb-0.5 2xl:justify-start 2xl:pb-0" role="tablist" aria-label="Góc nhìn camera">
            {CAMERA_PRESETS.map((p) => {
              const active = activePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectPreset(p.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#e6b85c] text-[#1a1206]'
                      : 'text-[#cfc4b2] hover:bg-white/8 hover:text-[#faf4e8]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="h-px w-full bg-white/10 2xl:h-5 2xl:w-px 2xl:shrink-0 2xl:bg-white/12" aria-hidden="true" />

          {/* Mood, Toggles & Developer Handoff */}
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 2xl:flex-nowrap 2xl:justify-end">
            <div className="flex items-center rounded-md border border-white/10 bg-[#0d0914] p-0.5" role="group" aria-label="Ánh sáng">
              {MOOD_LIST.map((m) => {
                const active = mood === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onSelectMood(m)}
                    className={`rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'bg-[#3d2b47] text-[#f8d784]' : 'text-[#afa492] hover:text-[#f4ede1]'
                    }`}
                  >
                    {MOOD_CONFIGS[m].label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!fireworksAllowed}
                onClick={onToggleFireworks}
                aria-pressed={fireworksAllowed && fireworks}
                aria-label="Bật hoặc tắt pháo hoa"
                data-testid="dock-btn-fireworks"
                title={
                  fireworksAllowed
                    ? 'Bật/tắt pháo hoa Đêm 30'
                    : 'Pháo hoa chỉ bắn từ 19:00 Đêm 30 Tết đến 04:00 sáng Mùng 1'
                }
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  !fireworksAllowed
                    ? 'cursor-not-allowed border-white/8 text-[#6f665a] opacity-70'
                    : fireworks
                      ? 'border-[#e6b85c]/45 bg-[#e6b85c]/14 text-[#f5d380]'
                      : 'border-white/12 text-[#a89c8a] hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{fireworksAllowed ? 'Pháo hoa' : 'Pháo hoa · Đ30'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleWalkMode}
                aria-pressed={cameraMode === 'walk'}
                aria-label="Bật hoặc tắt chế độ dạo bộ ngang tầm mắt"
                title="Dạo bộ làng quê (V)"
                data-testid="dock-btn-walk"
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  cameraMode === 'walk'
                    ? 'border-[#d8ff74]/55 bg-[#d8ff74]/18 text-[#e8ff9e]'
                    : 'border-white/12 text-[#a89c8a] hover:text-white'
                }`}
              >
                <Footprints className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Dạo bộ</span>
              </button>

              <button
                type="button"
                onClick={onToggleCrowd}
                aria-pressed={crowdVisible}
                aria-label="Hiện hoặc ẩn khách đi chợ"
                title="Khách chợ"
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  crowdVisible
                    ? 'border-[#e6b85c]/45 bg-[#e6b85c]/14 text-[#f5d380]'
                    : 'border-white/12 text-[#a89c8a] hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Khách</span>
              </button>

              <div className="inline-flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onToggleMusic}
                  aria-pressed={musicOn}
                  aria-label="Bật hoặc tắt nhạc Tết"
                  title={musicOn ? 'Tắt nhạc Tết (M)' : 'Bật nhạc Tết (M)'}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    musicOn
                      ? 'border-[#e6b85c]/45 bg-[#e6b85c]/14 text-[#f5d380]'
                      : 'border-white/12 text-[#a89c8a] hover:text-white'
                  }`}
                >
                  {musicOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">Nhạc Tết</span>
                </button>
                {musicOn && (
                  <button
                    type="button"
                    onClick={onCycleMusicTrack}
                    data-testid="dock-btn-track"
                    aria-label="Đổi bài nhạc Tết"
                    title="Đổi bài nhạc Tết (Đón Xuân / Trống Cơm / Đêm Giao Thừa)"
                    className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-[#0d0914] px-2 py-1.5 text-[11px] font-medium text-[#e6d5b2] transition-colors hover:border-[#e6b85c]/40 hover:text-[#fff1c7] whitespace-nowrap shrink-0"
                  >
                    <Music className="h-3 w-3" />
                    <span className="hidden lg:inline">{currentTrackLabel}</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onIgniteFirecrackers}
                aria-pressed={firecrackerActive}
                data-testid="dock-btn-firecrackers"
                aria-label="Đốt dây pháo Tết"
                title="Đốt pháo Tết nổ đì đùng!"
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  firecrackerActive
                    ? 'border-[#ff7359]/60 bg-[#9b271e] text-[#ffe5a3]'
                    : 'border-white/12 text-[#f0c0a8] hover:border-[#ff7359]/45 hover:text-[#ffe5a3]'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Đốt pháo</span>
              </button>

              {lixiRemaining < lixiTotal && (
                <button
                  type="button"
                  onClick={onResetLixi}
                  aria-label="Đặt lại 12 bao lì xì"
                  title="Đặt lại lì xì"
                  className="inline-flex items-center rounded-md border border-white/12 p-1.5 text-[#cfc4b2] transition-colors hover:bg-white/10 hover:text-white shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-pressed={isFullscreen}
                aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Mở toàn màn hình'}
                title={isFullscreen ? 'Thu nhỏ (F / Esc)' : 'Toàn màn hình (F)'}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isFullscreen
                    ? 'border-[#e6b85c]/45 bg-[#e6b85c]/14 text-[#f5d380]'
                    : 'border-white/12 text-[#a89c8a] hover:text-white'
                }`}
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                <span className="hidden 2xl:inline">{isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenHandoff}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#c9382c] px-3 py-1.5 text-xs font-semibold text-[#fdf6e8] transition-colors hover:bg-[#dc4437] whitespace-nowrap shrink-0"
              >
                <Code2 className="h-3.5 w-3.5" />
                Gửi dev
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

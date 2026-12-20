import { useState } from 'react';
import { Check, Copy, Download, Gamepad2, Layers, X } from 'lucide-react';
import {
  BACKEND_INTEGRATION_GUIDE,
  GAMEPLAY_MECHANICS_SPEC,
  REPO_CONTRACT_LINES,
  UPGRADE_COMPARISON,
  buildMarkdownHandoffSpec,
} from '../tet/handoff';

interface HandoffModalProps {
  open: boolean;
  onClose: () => void;
}

export function HandoffModal({ open, onClose }: HandoffModalProps) {
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<'gameplay' | 'architecture'>('gameplay');

  if (!open) return null;

  const specText = buildMarkdownHandoffSpec();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(specText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownload = () => {
    const blob = new Blob([specText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tet-market-3d-handoff.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 5, 12, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="handoff-title"
      data-testid="handoff-modal"
      onClick={onClose}
    >
      <div
        className="tet-scroll flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#e6b85c]/25 bg-[#161121] text-[#f4ede1] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <p className="text-xs text-[#e6b85c]">Gửi dev tích hợp vào repo</p>
            <h2 id="handoff-title" className="font-display mt-1 text-2xl font-semibold tracking-tight text-[#faf4e8]">
              Bản đặc tả 3D & Cơ chế Gameplay Tết
            </h2>
            <p className="mt-1 text-xs text-[#b9ae9c]">
              quantran-epi/learn-and-earn · Learn → Earn → Play · giữ nguyên 9 gian & 12 lì xì
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="rounded-lg border border-white/12 p-2 text-[#c9beab] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-2 border-b border-white/10 bg-[#120e1b] px-6 py-2.5">
          <button
            type="button"
            onClick={() => setTab('gameplay')}
            data-testid="handoff-tab-gameplay"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'gameplay'
                ? 'bg-[#e6b85c] text-[#1a1308]'
                : 'text-[#cfc4b2] hover:bg-white/8 hover:text-white'
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            Chi tiết Gameplay & Tích hợp
          </button>
          <button
            type="button"
            onClick={() => setTab('architecture')}
            data-testid="handoff-tab-architecture"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'architecture'
                ? 'bg-[#e6b85c] text-[#1a1308]'
                : 'text-[#cfc4b2] hover:bg-white/8 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Đặc tả 3D & Hợp đồng
          </button>
        </div>

        <div className="tet-scroll flex-1 space-y-6 overflow-y-auto px-6 py-5 text-sm leading-relaxed">
          {tab === 'gameplay' ? (
            <>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#f4e4bf]">
                  6 Cơ chế Gameplay (Learn → Earn → Play · Lịch 27 Tết – Mùng 4)
                </h3>
                <div className="space-y-3">
                  {GAMEPLAY_MECHANICS_SPEC.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-white/10 bg-[#1c152b] p-4 text-xs"
                    >
                      <h4 className="font-semibold text-[#ffe090]">{item.title}</h4>
                      <p className="mt-1 text-[#b8ae9c]">
                        <span className="font-medium text-[#e7dcc9]">Kích hoạt: </span>
                        {item.trigger}
                      </p>
                      <ul className="mt-2 space-y-1 text-[#dfd5c5]">
                        {item.mechanics.map((m) => (
                          <li key={m} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#e6b85c]" />
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-[#a9d999]">
                        <span className="font-medium">Thưởng / Cân bằng: </span>
                        {item.rewardsAndSink}
                      </p>
                      <div className="font-mono-num mt-2 rounded bg-[#0e0a16] px-2.5 py-1.5 text-[11px] text-[#f0cf82]">
                        {item.codeHook}
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="text-sm font-semibold text-[#f4e4bf]">
                  Lưu ý triển khai Server / DB trong learn-and-earn
                </h3>
                <ul className="mt-2.5 space-y-2 rounded-xl border border-white/10 bg-[#120e1b] p-4 text-xs text-[#d6ccba]">
                  {BACKEND_INTEGRATION_GUIDE.map((step) => (
                    <li key={step} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ul>
              </section>
            </>
          ) : (
            <>
              <section>
                <h3 className="text-sm font-semibold text-[#f4e4bf]">
                  Hợp đồng tương thích giữ nguyên
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#d1c7b6]">
                  {REPO_CONTRACT_LINES.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#e6b85c]" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h3 className="text-sm font-semibold text-[#f4e4bf]">
                  So sánh nâng cấp so với bản hiện tại
                </h3>
                <div className="mt-3 divide-y divide-white/8 border-t border-b border-white/8">
                  {UPGRADE_COMPARISON.map((item) => (
                    <div key={item.area} className="grid gap-3 py-3 md:grid-cols-[160px_1fr_1fr]">
                      <div className="text-xs font-semibold text-[#e6b85c]">{item.area}</div>
                      <div className="text-xs text-[#aba092]">
                        <span className="font-medium text-[#d4a3a0]">Bản cũ: </span>
                        {item.before}
                      </div>
                      <div className="text-xs text-[#e8e0d0]">
                        <span className="font-medium text-[#b8d9a8]">Bản mới: </span>
                        {item.after}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="text-sm font-semibold text-[#f4e4bf]">Cấu trúc mã nguồn đề xuất</h3>
                <div className="font-mono-num mt-2.5 space-y-1.5 rounded-lg border border-white/10 bg-[#0d0a15] p-3.5 text-xs text-[#d5cbb8]">
                  <div>src/tet/gameplay.ts — Pure rules & state: Learn → Earn → Play, Quests, Xin Chữ, Hoa Đăng</div>
                  <div>src/tet/gameplay.test.ts — Unit tests node:test xác minh logic thưởng & chống gian lận</div>
                  <div>src/tet/layout.ts — STALLS (9), TET_NPCS (6), 12 điểm Lì xì, preset camera</div>
                  <div>src/tet/materials.ts — Procedural PBR CanvasTexture + normal maps</div>
                  <div>src/tet/architecture.ts — Đình Làng, Cổng Tam Quan, Cây Đào, Cây Đa, Ao Sen</div>
                  <div>src/tet/stalls.ts — 8 gian hàng mái cong, hàng hoá, nhân vật & đám đông</div>
                  <div>src/tet/scene.ts — Renderer ACESFilmic, RoomEnvironment, pháo hoa, raycasting</div>
                </div>
              </section>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 bg-[#120e1b] px-6 py-4">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#f4ede1] transition-colors hover:bg-white/10 whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#a9d694]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Đã sao chép' : 'Sao chép đặc tả (.md)'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-lg bg-[#e6b85c] px-4 py-2 text-xs font-semibold text-[#1a1308] transition-colors hover:bg-[#f0c774] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Tải file .md cho dev
          </button>
        </div>
      </div>
    </div>
  );
}


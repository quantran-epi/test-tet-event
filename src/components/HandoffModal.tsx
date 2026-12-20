import { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { REPO_CONTRACT_LINES, UPGRADE_COMPARISON, buildMarkdownHandoffSpec } from '../tet/handoff';

interface HandoffModalProps {
  open: boolean;
  onClose: () => void;
}

export function HandoffModal({ open, onClose }: HandoffModalProps) {
  const [copied, setCopied] = useState(false);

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
      onClick={onClose}
    >
      <div
        className="tet-scroll flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#e6b85c]/25 bg-[#161121] text-[#f4ede1] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <p className="text-xs text-[#e6b85c]">Gửi dev tích hợp vào repo</p>
            <h2 id="handoff-title" className="font-display mt-1 text-2xl font-semibold tracking-tight text-[#faf4e8]">
              Bản đặc tả nâng cấp 3D Event Tết
            </h2>
            <p className="mt-1 text-xs text-[#b9ae9c]">
              quantran-epi/learn-and-earn · js/tet-market.js · giữ nguyên 9 gian & 12 lì xì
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

        <div className="tet-scroll flex-1 space-y-6 overflow-y-auto px-6 py-5 text-sm leading-relaxed">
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
              <div>src/tet/layout.ts — STALLS (9), TET_NPCS (6), 12 điểm Lì xì, preset camera</div>
              <div>src/tet/materials.ts — Procedural PBR CanvasTexture + normal maps</div>
              <div>src/tet/architecture.ts — Đình Làng, Cổng Tam Quan, Cây Đào, Cây Đa, Ao Sen</div>
              <div>src/tet/stalls.ts — 8 gian hàng mái cong, hàng hoá, nhân vật & đám đông</div>
              <div>src/tet/scene.ts — Renderer ACESFilmic, RoomEnvironment, pháo hoa, raycasting</div>
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 bg-[#120e1b] px-6 py-4">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#f4ede1] transition-colors hover:bg-white/10 whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#a9d694]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Đã sao chép' : 'Sao chép đặc tả'}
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

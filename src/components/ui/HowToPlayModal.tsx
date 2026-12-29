import {
  BookOpen,
  Crosshair,
  MessageSquare,
  Radio,
  ShieldCheck,
  Skull,
  Sparkles,
  Vote,
  X,
} from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={() => {
        audioEngine.playUiToggle(false);
        onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/65 backdrop-blur-sm font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md sm:max-w-xl max-h-[86dvh] flex flex-col rounded-2xl sm:rounded-3xl border border-white/12 bg-neutral-950/88 backdrop-blur-2xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white leading-tight">
                Cara Main &amp; Daftar Role
              </h2>
              <p className="text-[10px] sm:text-[11px] text-neutral-400">
                THE ALIBI: PROTOCOL ZERO (3–12 Pemain)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playUiToggle(false);
              onClose();
            }}
            aria-label="Tutup tutorial"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.06] text-neutral-300 hover:bg-white/[0.14] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto terminal-scroll text-xs sm:text-sm">
          {/* Section 1: Roles */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-bold tracking-[0.16em] text-amber-300 uppercase">
              Peran (Roles)
            </h3>

            <div className="space-y-2">
              {/* CREW */}
              <div className="p-3 rounded-xl bg-emerald-500/[0.07] border border-emerald-400/25 flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-emerald-200">CREW</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                      Kata Asli
                    </span>
                  </div>
                  <p className="text-neutral-300 text-xs leading-relaxed">
                    Dapat <strong className="text-white">Kata Rahasia Asli</strong>. Beri petunjuk
                    yang tidak terlalu jelas supaya Saboteur tidak menebak, lalu vote semua Saboteur
                    untuk menang.
                  </p>
                </div>
              </div>

              {/* SABOTEUR */}
              <div className="p-3 rounded-xl bg-red-500/[0.08] border border-red-400/30 flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-red-500/20 text-red-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Skull className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-red-200">SABOTEUR (IMPOSTOR)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-300">
                      Kata Mirip
                    </span>
                  </div>
                  <p className="text-neutral-300 text-xs leading-relaxed">
                    Dapat <strong className="text-white">Kata Rahasia Palsu</strong> yang mirip.
                    Menyamarlah dengan mulus, pakai skill{' '}
                    <strong className="text-red-200">1x Signal Jam</strong> (Putaran 2), dan buru
                    Crew saat <strong className="text-red-200">Midnight Kill</strong>. Menang jika
                    jumlah Saboteur &ge; Crew.
                  </p>
                </div>
              </div>

              {/* JOKER */}
              <div className="p-3 rounded-xl bg-fuchsia-500/[0.08] border border-fuchsia-400/25 flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-fuchsia-500/20 text-fuchsia-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-fuchsia-200">JOKER</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-300">
                      Opsional (4+ Pemain)
                    </span>
                  </div>
                  <p className="text-neutral-300 text-xs leading-relaxed">
                    Dapat Kata Asli, tapi menang <strong className="text-white">instan</strong> jika
                    berhasil memancing pemain lain agar mem-vote dirinya keluar!
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Game Flow */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-bold tracking-[0.16em] text-amber-300 uppercase">
              Alur Permainan
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                <div className="flex items-center gap-1.5 text-amber-200 font-semibold text-xs">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>1. 2 Putaran Alibi</span>
                </div>
                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  Jawab pertanyaan pancingan secara bergiliran. Dilarang menyebut kata rahasia secara
                  langsung!
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                <div className="flex items-center gap-1.5 text-red-300 font-semibold text-xs">
                  <Radio className="w-3.5 h-3.5" />
                  <span>2. Signal Jam (Putaran 2)</span>
                </div>
                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  Saboteur bisa membungkam 1 giliran pemain (termasuk diri sendiri untuk menyamar jadi
                  korban).
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                <div className="flex items-center gap-1.5 text-amber-200 font-semibold text-xs">
                  <Vote className="w-3.5 h-3.5" />
                  <span>3. Hidden Vote (30s)</span>
                </div>
                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  Voting terbuka otomatis setelah Putaran 2. Pilihan rahasia sampai semua vote atau
                  waktu habis. Jika seri, tidak ada yang keluar.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                <div className="flex items-center gap-1.5 text-red-300 font-semibold text-xs">
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>4. Midnight Kill</span>
                </div>
                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  Jika salah tuduh atau seri, lampu padam 15 detik. Saboteur menekan tombol{' '}
                  <strong className="text-white">KILL</strong> untuk mengeliminasi 1 Crew!
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Anti-Contek & Auto-Balance */}
          <div className="space-y-2">
            <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/[0.08] border border-amber-400/25 text-[11px] text-amber-100 leading-relaxed">
              <strong className="text-amber-300">Tips Anti-Contek:</strong> Selama in-game, Role &amp;
              Kata Rahasia disembunyikan otomatis. <strong>Sentuh &amp; tahan</strong> kartu di pojok
              kiri atas kapan saja untuk mengintipnya!
            </div>

            <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] text-neutral-300 flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-amber-200">Auto-Balance:</span>
              <span>3–6 pemain: 1 Impostor · 7–9: 2 Impostor · 10–12: 3 Impostor</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 sm:px-6 border-t border-white/10 flex justify-end shrink-0">
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiConfirm();
              onClose();
            }}
            className="px-5 py-2 rounded-full text-xs font-semibold tracking-wider uppercase bg-white text-neutral-950 hover:bg-neutral-200 transition-colors cursor-pointer"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}

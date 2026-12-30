import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  Ghost,
  Hand,
  Pause,
  Play,
  Radio,
  ShieldCheck,
  SkipForward,
  Skull,
  Sparkles,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';

export type TutorialRole = 'CREW' | 'IMPOSTOR' | 'JOKER';

export interface TutorialPreviewState {
  role: TutorialRole;
  slideIndex: number;
}

interface TutorialSlide {
  id: string;
  title: string;
  caption: string;
  chip?: string;
}

interface RoleTutorialTrack {
  role: TutorialRole;
  title: string;
  tagline: string;
  sampleWord: string;
  accentText: string;
  accentBorder: string;
  accentBg: string;
  barColor: string;
  slides: TutorialSlide[];
}

// Comfortable slow reading pace (10 seconds per step)
const SLIDE_DURATION_MS = 10000;

const ROLE_TRACKS: Record<TutorialRole, RoleTutorialTrack> = {
  CREW: {
    role: 'CREW',
    title: 'CREW',
    tagline: 'Cari siapa Impostornya',
    sampleWord: 'KOPI',
    accentText: 'text-emerald-300',
    accentBorder: 'border-emerald-400/50',
    accentBg: 'bg-emerald-500/18',
    barColor: 'bg-emerald-400',
    slides: [
      {
        id: 'crew-1',
        title: 'Intip Kata Rahasiamu',
        caption: 'Tahan kartu kiri atas untuk melihat kata kamu (KOPI).',
      },
      {
        id: 'crew-2',
        title: 'Jawab & Cari yang Aneh',
        caption: 'Jangan sebut kata KOPI. Cari jawaban yang nggak nyambung!',
        chip: 'Raka: "biar melek pagi"  ·  Dito: "pake lemon seger" (SUS!)',
      },
      {
        id: 'crew-3',
        title: 'Vote Impostor Keluar',
        caption: 'Selesai 2 putaran, voting otomatis dibuka. Tangkap semua Impostor!',
      },
      {
        id: 'crew-4',
        title: 'Gugur? Jadi Ghost!',
        caption: 'Kalau tereliminasi, kamu jadi Ghost tak terlihat di kursimu & tetap bisa memantau.',
      },
    ],
  },
  IMPOSTOR: {
    role: 'IMPOSTOR',
    title: 'IMPOSTOR',
    tagline: 'Menyamar & eliminasi Crew',
    sampleWord: 'TEH',
    accentText: 'text-red-300',
    accentBorder: 'border-red-400/50',
    accentBg: 'bg-red-500/18',
    barColor: 'bg-red-500',
    slides: [
      {
        id: 'imp-1',
        title: 'Katamu Sedikit Beda',
        caption: 'Crew dapat KOPI, kamu dapat TEH. Ikuti alur chat mereka!',
        chip: 'Crew: KOPI  vs  Kamu: TEH',
      },
      {
        id: 'imp-2',
        title: 'Pakai Skill JAM & GLITCH',
        caption: 'Di Putaran 2, pakai tombol JAM untuk skip giliran (bisa Self-Skip!).',
      },
      {
        id: 'imp-3',
        title: 'Midnight Kill',
        caption: 'Saat lampu padam merah, klik KILL di kanan bawah untuk eliminasi 1 Crew.',
      },
      {
        id: 'imp-4',
        title: 'Bertahan Sampai 1 vs 1',
        caption: 'Menang otomatis saat jumlah Impostor sama dengan Crew!',
      },
    ],
  },
  JOKER: {
    role: 'JOKER',
    title: 'JOKER',
    tagline: 'Pancing semua vote ke kamu',
    sampleWord: 'KOPI',
    accentText: 'text-fuchsia-300',
    accentBorder: 'border-fuchsia-400/50',
    accentBg: 'bg-fuchsia-500/18',
    barColor: 'bg-fuchsia-400',
    slides: [
      {
        id: 'joker-1',
        title: 'Peran Pengecoh',
        caption: 'Katamu sama dengan Crew (KOPI), tapi buat mereka curiga padamu!',
      },
      {
        id: 'joker-2',
        title: 'Jawab Sedikit Mencurigakan',
        caption: 'Kasih jawaban agak melenceng biar semua mengira kamu Impostor.',
        chip: 'Kamu: "enak dimakan pake kuah pedes hehe"',
      },
      {
        id: 'joker-3',
        title: 'Jangan Kena Midnight Kill',
        caption: 'Kamu cuma menang kalau keluar lewat VOTING, bukan dibunuh malam.',
      },
      {
        id: 'joker-4',
        title: 'Di-Vote Keluar = Menang!',
        caption: 'Begitu suara terbanyak memilihmu, kamu langsung menang instan!',
      },
    ],
  },
};

const ROLE_ORDER: TutorialRole[] = ['CREW', 'IMPOSTOR', 'JOKER'];

function RoleIcon({ role, className }: { role: TutorialRole; className?: string }) {
  if (role === 'IMPOSTOR') return <Skull className={className} />;
  if (role === 'JOKER') return <Sparkles className={className} />;
  return <ShieldCheck className={className} />;
}

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
  onPreviewChange?: (preview: TutorialPreviewState | null) => void;
}

export function HowToPlayModal({
  open,
  onClose,
  onPreviewChange,
}: HowToPlayModalProps) {
  const [selectedRole, setSelectedRole] = useState<TutorialRole | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (open) {
      setSelectedRole(null);
      setSlideIndex(0);
      setIsPlaying(true);
      setProgress(0);
    } else {
      onPreviewChange?.(null);
    }
  }, [onPreviewChange, open]);

  useEffect(() => {
    if (!open || !selectedRole) {
      onPreviewChange?.(null);
      return;
    }
    onPreviewChange?.({ role: selectedRole, slideIndex });
  }, [onPreviewChange, open, selectedRole, slideIndex]);

  useEffect(() => {
    if (!open || !selectedRole || !isPlaying) return;

    const track = ROLE_TRACKS[selectedRole];
    const startMs = performance.now() - (progress / 100) * SLIDE_DURATION_MS;

    const interval = window.setInterval(() => {
      const elapsed = performance.now() - startMs;
      const pct = Math.min(100, (elapsed / SLIDE_DURATION_MS) * 100);
      setProgress(pct);

      if (elapsed >= SLIDE_DURATION_MS) {
        if (slideIndex < track.slides.length - 1) {
          audioEngine.playUiClick();
          setSlideIndex((prev) => prev + 1);
          setProgress(0);
        } else {
          setIsPlaying(false);
          setProgress(100);
        }
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [isPlaying, open, progress, selectedRole, slideIndex]);

  if (!open) return null;

  const handleSkipClose = () => {
    audioEngine.playUiToggle(false);
    onPreviewChange?.(null);
    onClose();
  };

  const handleSelectRole = (role: TutorialRole) => {
    audioEngine.playUiConfirm();
    setSelectedRole(role);
    setSlideIndex(0);
    setProgress(0);
    setIsPlaying(true);
  };

  const track = selectedRole ? ROLE_TRACKS[selectedRole] : null;
  const activeSlide = track ? track.slides[slideIndex] : null;

  const handlePrevSlide = () => {
    if (!track) return;
    audioEngine.playUiClick();
    setSlideIndex((prev) => Math.max(0, prev - 1));
    setProgress(0);
    setIsPlaying(true);
  };

  const handleNextSlide = () => {
    if (!track) return;
    audioEngine.playUiClick();
    if (slideIndex < track.slides.length - 1) {
      setSlideIndex((prev) => prev + 1);
      setProgress(0);
      setIsPlaying(true);
    } else {
      handleSkipClose();
    }
  };

  /* ================= VIEW 1: ULTRA-CLEAN 3-ROLE CHOICE ================= */
  if (!track || !activeSlide) {
    return (
      <div
        onClick={handleSkipClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm font-sans"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm sm:max-w-lg rounded-3xl border border-white/12 bg-neutral-950/88 backdrop-blur-2xl shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
            <h2 className="text-base font-bold text-white">Cara Main · Pilih Role</h2>
            <button
              type="button"
              onClick={handleSkipClose}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-white/[0.08] border border-white/12 text-neutral-200 hover:bg-white/[0.16] hover:text-white transition-colors cursor-pointer"
            >
              <span>Skip</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {ROLE_ORDER.map((roleKey) => {
              const r = ROLE_TRACKS[roleKey];
              return (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => handleSelectRole(r.role)}
                  className={`group text-left sm:text-center rounded-2xl border ${r.accentBorder} ${r.accentBg} p-3.5 flex sm:flex-col items-center gap-3 sm:gap-2 hover:scale-[1.02] transition-all cursor-pointer`}
                >
                  <div
                    className={`w-10 h-10 rounded-full border ${r.accentBorder} bg-neutral-950/65 flex items-center justify-center shrink-0 ${r.accentText}`}
                  >
                    <RoleIcon role={r.role} className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className={`text-sm font-extrabold ${r.accentText}`}>{r.title}</div>
                    <p className="text-[11px] text-neutral-300 mt-0.5">{r.tagline}</p>
                  </div>

                  <Play className="w-4 h-4 text-white/75 group-hover:text-white shrink-0 sm:hidden" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* ================= VIEW 2: MINIMAL LIVE 3D THIRD-PERSON WALKTHROUGH ================= */
  const showDemoDossier = slideIndex === 0 || slideIndex === 1;
  const showDemoImpostorSkills = selectedRole === 'IMPOSTOR' && slideIndex === 1;
  const showDemoKillButton = selectedRole === 'IMPOSTOR' && slideIndex === 2;
  const showDemoGhostPill = selectedRole === 'CREW' && slideIndex === 3;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 font-sans">
      {/* Subtle edge gradients for readability without obscuring the 3D Penthouse */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-24 bg-gradient-to-b from-black/70 to-transparent" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/80 to-transparent" />

      {/* TOP BAR: Progress + Role Pills + Skip */}
      <div className="pointer-events-auto fixed top-3 inset-x-3 sm:top-4 sm:inset-x-6 max-w-xl mx-auto space-y-2">
        <div className="flex items-center gap-1.5">
          {track.slides.map((s, idx) => {
            const widthPct = idx < slideIndex ? 100 : idx === slideIndex ? progress : 0;
            return (
              <button
                key={s.id}
                type="button"
                aria-label={`Langkah ${idx + 1}`}
                onClick={() => {
                  audioEngine.playUiClick();
                  setSlideIndex(idx);
                  setProgress(0);
                  setIsPlaying(true);
                }}
                className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden cursor-pointer"
              >
                <div
                  className={`h-full ${track.barColor} transition-[width] duration-75 ease-linear`}
                  style={{ width: `${widthPct}%` }}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-neutral-950/60 backdrop-blur-xl border border-white/12 rounded-full p-1">
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setSelectedRole(null);
              }}
              aria-label="Pilih role lain"
              className="w-7 h-7 rounded-full flex items-center justify-center bg-white/[0.08] text-neutral-200 hover:bg-white/[0.16] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>

            {ROLE_ORDER.map((rKey) => {
              const r = ROLE_TRACKS[rKey];
              const active = rKey === selectedRole;
              return (
                <button
                  key={rKey}
                  type="button"
                  onClick={() => handleSelectRole(rKey)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border transition-all cursor-pointer ${
                    active
                      ? `${r.accentBorder} ${r.accentBg} ${r.accentText}`
                      : 'border-transparent text-neutral-300 hover:text-white'
                  }`}
                >
                  {r.title}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleSkipClose}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-neutral-950/70 backdrop-blur-xl border border-white/15 text-white hover:bg-white hover:text-neutral-950 transition-colors cursor-pointer"
          >
            <span>Skip</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* SLIM TOP-LEFT DEMO DOSSIER */}
      {showDemoDossier && (
        <div className="pointer-events-none fixed top-20 left-3 sm:top-24 sm:left-6 animate-[cinematic-fade-up_0.3s_ease-out]">
          <div
            className={`rounded-2xl bg-neutral-950/70 backdrop-blur-2xl border ${track.accentBorder} px-3.5 py-2.5 shadow-xl space-y-1`}
          >
            <div className="flex items-center gap-2">
              <Eye className="w-3 h-3 text-amber-300" />
              <span className={`text-[9px] font-bold uppercase ${track.accentText}`}>
                {track.title}
              </span>
            </div>
            <div className="text-xl font-extrabold text-white leading-none">
              {track.sampleWord}
            </div>
            <div className="inline-flex items-center gap-1 text-[9px] text-amber-200/85">
              <Hand className="w-2.5 h-2.5" /> Tahan untuk intip
            </div>
          </div>
        </div>
      )}

      {/* SLIM GHOST BADGE (Crew Step 4) */}
      {showDemoGhostPill && (
        <div className="pointer-events-none fixed top-20 left-3 sm:top-24 sm:left-6 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-950/75 border border-sky-400/45 text-xs font-semibold text-sky-200 backdrop-blur-xl shadow-lg">
          <Ghost className="w-3.5 h-3.5 text-sky-300 animate-bounce" />
          <span>Ghost · Spectator</span>
        </div>
      )}

      {/* FLOATING IMPOSTOR SKILL DEMO (Bottom-Right) */}
      {showDemoImpostorSkills && (
        <div className="pointer-events-none fixed bottom-36 right-4 sm:bottom-36 sm:right-6 flex items-center gap-2.5 animate-[cinematic-fade-up_0.3s_ease-out]">
          <div className="w-11 h-11 rounded-full bg-red-600/30 border border-red-400/60 flex items-center justify-center text-red-200 backdrop-blur-xl">
            <Zap className="w-4 h-4" />
          </div>
          <div className="w-13 h-13 p-3 rounded-full bg-amber-500/30 border border-amber-400/70 flex items-center justify-center text-amber-200 backdrop-blur-xl animate-pulse">
            <Radio className="w-5 h-5" />
          </div>
        </div>
      )}

      {showDemoKillButton && (
        <div className="pointer-events-none fixed bottom-36 right-5 sm:bottom-36 sm:right-7 animate-[cinematic-fade-up_0.3s_ease-out]">
          <div className="relative">
            <span className="absolute -inset-2 rounded-full bg-red-600/35 animate-ping" />
            <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-red-600 to-rose-700 border border-red-300/70 flex flex-col items-center justify-center text-white shadow-[0_0_28px_rgba(220,38,38,0.75)]">
              <Crosshair className="w-5 h-5" />
              <span className="text-[8px] font-extrabold tracking-widest">KILL</span>
            </div>
          </div>
        </div>
      )}

      {/* ULTRA-SLIM BOTTOM SUBTITLE & CONTROLS */}
      <div className="pointer-events-auto fixed bottom-3 inset-x-3 sm:bottom-5 max-w-md mx-auto">
        <div className="rounded-2xl bg-neutral-950/75 backdrop-blur-2xl border border-white/12 px-4 py-3 shadow-2xl space-y-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
              {activeSlide.title}
            </h3>
            <p className="text-xs text-neutral-300 leading-snug mt-0.5">
              {activeSlide.caption}
            </p>
            {activeSlide.chip && (
              <div className="mt-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] text-[11px] text-amber-200/95">
                {activeSlide.chip}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={slideIndex === 0}
                onClick={handlePrevSlide}
                aria-label="Sebelumnya"
                className="w-7 h-7 rounded-full flex items-center justify-center bg-white/[0.08] text-neutral-200 hover:bg-white/[0.16] disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  if (!isPlaying && progress >= 100 && slideIndex === track.slides.length - 1) {
                    setSlideIndex(0);
                    setProgress(0);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-7 h-7 rounded-full flex items-center justify-center bg-white/[0.12] text-white hover:bg-white/[0.22] cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={handleNextSlide}
                aria-label="Berikutnya"
                className="w-7 h-7 rounded-full flex items-center justify-center bg-white/[0.08] text-neutral-200 hover:bg-white/[0.16] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleNextSlide}
              className="px-4 py-1 rounded-full text-xs font-semibold bg-white text-neutral-950 hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              {slideIndex === track.slides.length - 1 ? 'Mulai Main' : 'Lanjut'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

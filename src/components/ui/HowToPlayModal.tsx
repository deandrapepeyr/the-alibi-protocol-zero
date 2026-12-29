import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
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
}

interface RoleTutorialTrack {
  role: TutorialRole;
  title: string;
  tagline: string;
  sampleWord: string;
  sampleQuestion: string;
  accentText: string;
  accentBorder: string;
  accentBg: string;
  barColor: string;
  slides: TutorialSlide[];
}

const SLIDE_DURATION_MS = 6000;

const ROLE_TRACKS: Record<TutorialRole, RoleTutorialTrack> = {
  CREW: {
    role: 'CREW',
    title: 'CREW',
    tagline: 'Pegang kata asli (KOPI) — temukan Impostor!',
    sampleWord: 'KOPI',
    sampleQuestion: 'Paling pas diminum jam berapa?',
    accentText: 'text-emerald-300',
    accentBorder: 'border-emerald-400/50',
    accentBg: 'bg-emerald-500/18',
    barColor: 'bg-emerald-400',
    slides: [
      {
        id: 'crew-1',
        title: '1. Intip Kata Rahasiamu (KOPI)',
        caption:
          'Kartu kiri atas otomatis disembunyikan biar anti-contek. Sentuh & tahan kartu Dossier untuk melihat role & kata rahasiamu.',
      },
      {
        id: 'crew-2',
        title: '2. Jawab Bergiliran & Cari yang Aneh',
        caption:
          'Jawab pertanyaan selama 2 putaran (45 detik/giliran) tanpa menyebut kata KOPI. Perhatikan siapa yang jawabannya melenceng!',
      },
      {
        id: 'crew-3',
        title: '3. Hidden Vote → Tangkap Impostor',
        caption:
          'Selesai Putaran 2, voting kebuka otomatis. Pilihan rahasia sampai semua vote. Eliminasi semua Impostor untuk menang!',
      },
      {
        id: 'crew-4',
        title: '4. Midnight Kill & Mode Ghost',
        caption:
          'Jika salah vote, lampu padam & Impostor bunuh 1 Crew. Kalau kamu gugur, kamu jadi Ghost & bisa jalan-jalan bebas keliling ruangan!',
      },
    ],
  },
  IMPOSTOR: {
    role: 'IMPOSTOR',
    title: 'IMPOSTOR',
    tagline: 'Pegang kata mirip (TEH) — menyamar & buru Crew!',
    sampleWord: 'TEH',
    sampleQuestion: 'Paling pas diminum jam berapa?',
    accentText: 'text-red-300',
    accentBorder: 'border-red-400/50',
    accentBg: 'bg-red-500/18',
    barColor: 'bg-red-500',
    slides: [
      {
        id: 'imp-1',
        title: '1. Katamu Berbeda (TEH vs KOPI)',
        caption:
          'Crew dapat KOPI, kamu dapat TEH. Baca jawaban pemain lain dulu lalu samarkan alibimu supaya nggak ketahuan beda kata!',
      },
      {
        id: 'imp-2',
        title: '2. Skill Putaran 2: Signal Jam & Glitch',
        caption:
          'Gunakan tombol bulat JAM di kanan bawah untuk skip giliran 1 pemain (bisa SELF-SKIP buat akting jadi korban!) atau GLITCH layar.',
      },
      {
        id: 'imp-3',
        title: '3. Midnight Kill Saat Lampu Padam',
        caption:
          'Saat Crew salah vote atau seri, ruangan jadi merah gelap 15 detik. Klik tombol merah KILL di kanan bawah lalu eliminasi 1 Crew!',
      },
      {
        id: 'imp-4',
        title: '4. Bertahan Sampai Tersisa 1 vs 1',
        caption:
          'Identitasmu tetap rahasia di Cycle berikutnya dengan kata baru. Menang otomatis saat jumlah Impostor ≥ Crew (misal 1 vs 1)!',
      },
    ],
  },
  JOKER: {
    role: 'JOKER',
    title: 'JOKER',
    tagline: 'Pegang kata sama (KOPI) — pancing vote ke kamu!',
    sampleWord: 'KOPI',
    sampleQuestion: 'Paling pas diminum jam berapa?',
    accentText: 'text-fuchsia-300',
    accentBorder: 'border-fuchsia-400/50',
    accentBg: 'bg-fuchsia-500/18',
    barColor: 'bg-fuchsia-400',
    slides: [
      {
        id: 'joker-1',
        title: '1. Peran Pengecoh Rahasia (4+ Pemain)',
        caption:
          'Kamu dapat kata KOPI (sama dengan Crew), tapi misimu terbalik: buat semua orang curiga dan mengira kamu Impostor!',
      },
      {
        id: 'joker-2',
        title: '2. Beri Jawaban yang Bikin Curiga',
        caption:
          'Jawab dengan kalimat yang agak aneh atau ragu-ragu supaya semua pemain langsung mengarahkan tuduhan ke kamu.',
      },
      {
        id: 'joker-3',
        title: '3. Hindari Midnight Kill',
        caption:
          'Hati-hati! Kamu HANYA menang jika keluar lewat VOTING. Kalau dibunuh Impostor saat lampu padam, kamu ikut gugur.',
      },
      {
        id: 'joker-4',
        title: '4. Menang Instan Saat Di-Vote Keluar',
        caption:
          'Begitu kamu mendapat suara terbanyak di sesi Voting, permainan langsung berakhir dan kamu dinobatkan sebagai pemenang tunggal!',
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

/** Compact live-example strip shown inside the bottom HUD bar without blocking the 3D Penthouse */
function SlideMiniDemo({ slideId }: { slideId: string }) {
  switch (slideId) {
    case 'crew-2':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-left">
          <div className="rounded-xl bg-white/[0.06] border border-white/10 px-2.5 py-1.5">
            <span className="text-[10px] font-bold text-emerald-300">Raka (KOPI)</span>
            <p className="text-[11px] text-neutral-200 leading-snug">
              &ldquo;pagi pas ngantuk biar langsung melek&rdquo;
            </p>
          </div>
          <div className="rounded-xl bg-red-500/15 border border-red-400/45 px-2.5 py-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-red-300">Dito (TEH?)</span>
              <span className="px-1.5 py-0.5 rounded bg-red-500/30 text-[8px] font-bold text-red-200 animate-pulse">
                SUS!
              </span>
            </div>
            <p className="text-[11px] text-white leading-snug">
              &ldquo;sore2 pake es sama irisan lemon seger&rdquo;
            </p>
          </div>
        </div>
      );

    case 'crew-3':
      return (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.05] border border-white/10 px-3 py-2">
          <div className="flex items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/20 border border-red-400/45 text-red-200 font-bold">
              Dito · 3 Suara
            </span>
            <span className="inline-flex items-center gap-0.5 text-emerald-300 text-[10px]">
              <Check className="w-3 h-3" /> Impostor Tertangkap
            </span>
          </div>
          <span className="text-[10px] font-extrabold tracking-wider text-emerald-300 uppercase shrink-0">
            CREW WINS
          </span>
        </div>
      );

    case 'crew-4':
      return (
        <div className="flex items-center gap-2.5 rounded-xl bg-sky-500/12 border border-sky-400/35 px-3 py-2">
          <Ghost className="w-4 h-4 text-sky-300 animate-bounce shrink-0" />
          <span className="text-[11px] text-sky-100">
            <strong className="text-sky-300">GHOST · FREE ROAM:</strong> Tereliminasi? Bebas jalan
            keliling ruangan &amp; nonton pemain lain!
          </span>
        </div>
      );

    case 'imp-1':
      return (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.05] border border-white/10 px-3 py-2 text-[11px]">
          <span className="text-emerald-300">
            Crew: <strong className="text-white">KOPI</strong>
          </span>
          <span className="text-neutral-500">vs</span>
          <span className="text-red-300">
            Kamu (Impostor): <strong className="text-white">TEH</strong>
          </span>
        </div>
      );

    case 'imp-2':
      return (
        <div className="rounded-xl bg-red-950/65 border border-red-500/35 px-3 py-1.5 text-[10px] text-red-200 font-mono">
          [SIGNAL JAMMED] Koneksi Raka terputus — giliran dilewati.
        </div>
      );

    case 'imp-3':
      return (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-red-950/75 border border-red-500/45 px-3 py-2">
          <span className="text-[10px] font-bold tracking-wider uppercase text-red-200 animate-pulse">
            POWER FAILURE · 15s BLACKOUT
          </span>
          <span className="text-[10px] text-neutral-200">Klik tombol KILL di kanan bawah →</span>
        </div>
      );

    case 'imp-4':
      return (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-red-500/15 border border-red-400/40 px-3 py-2">
          <span className="text-[11px] text-neutral-200">
            Tersisa <strong className="text-red-300">1 Impostor</strong> vs{' '}
            <strong className="text-emerald-300">1 Crew</strong>
          </span>
          <span className="text-[10px] font-extrabold tracking-wider text-red-300 uppercase">
            IMPOSTOR WINS
          </span>
        </div>
      );

    case 'joker-2':
      return (
        <div className="rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/45 px-3 py-1.5 text-left">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-fuchsia-300">Kamu (Joker · KOPI)</span>
            <span className="text-[9px] text-amber-200">👀 Semua langsung curiga!</span>
          </div>
          <p className="text-[11px] text-white leading-snug">
            &ldquo;enak sih apalagi kalo dimakan pake kuah pedes banget hehe&rdquo;
          </p>
        </div>
      );

    case 'joker-3':
      return (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.05] border border-white/10 px-3 py-2 text-[10px]">
          <span className="text-red-300">❌ Dibunuh Malam = Gugur</span>
          <span className="text-fuchsia-300 font-bold">✅ Di-Vote Keluar = Menang!</span>
        </div>
      );

    case 'joker-4':
      return (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/50 px-3 py-2">
          <span className="text-[11px] text-fuchsia-100 font-semibold">
            Kamu ter-vote keluar (3 suara)
          </span>
          <span className="text-[10px] font-extrabold tracking-wider text-fuchsia-200 uppercase">
            JOKER WINS!
          </span>
        </div>
      );

    default:
      return null;
  }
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

  // Reset cleanly when opened/closed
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

  // Sync live 3D Third-Person camera state to BunkerScene whenever role/slide changes
  useEffect(() => {
    if (!open || !selectedRole) {
      onPreviewChange?.(null);
      return;
    }
    onPreviewChange?.({ role: selectedRole, slideIndex });
  }, [onPreviewChange, open, selectedRole, slideIndex]);

  // Auto-advance timer like a real video walkthrough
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
    }, 50);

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

  /* ================= VIEW 1: 3-ROLE CHOICE CARD ================= */
  if (!track || !activeSlide) {
    return (
      <div
        onClick={handleSkipClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/72 backdrop-blur-sm font-sans"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md sm:max-w-xl max-h-[86dvh] flex flex-col rounded-3xl border border-white/12 bg-neutral-950/88 backdrop-blur-2xl shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
            <div>
              <span className="block text-[10px] font-semibold tracking-[0.22em] text-amber-300/85 uppercase">
                TUTORIAL 3D INTERAKTIF
              </span>
              <h2 className="text-base sm:text-lg font-bold text-white leading-tight mt-0.5">
                Pilih Role untuk Lihat Cara Mainnya
              </h2>
            </div>

            <button
              type="button"
              onClick={handleSkipClose}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/[0.08] border border-white/12 text-neutral-200 hover:bg-white/[0.16] hover:text-white transition-colors cursor-pointer"
            >
              <span>Skip</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 sm:p-6 space-y-3 overflow-y-auto terminal-scroll">
            <p className="text-xs text-neutral-400 leading-relaxed">
              Pilih salah satu role di bawah — kamera 3D akan masuk ke ruang Penthouse (sudut
              pandang 3rd-person) untuk memperagakan cara mainnya dengan contoh kata sederhana (
              <strong className="text-neutral-200">KOPI vs TEH</strong>):
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {ROLE_ORDER.map((roleKey) => {
                const r = ROLE_TRACKS[roleKey];
                return (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => handleSelectRole(r.role)}
                    className={`group text-left sm:text-center rounded-2xl border ${r.accentBorder} ${r.accentBg} p-3.5 sm:p-4 flex sm:flex-col items-center gap-3 sm:gap-2.5 hover:scale-[1.02] transition-all cursor-pointer`}
                  >
                    <div
                      className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border ${r.accentBorder} bg-neutral-950/65 flex items-center justify-center shrink-0 ${r.accentText}`}
                    >
                      <RoleIcon role={r.role} className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className={`text-sm font-extrabold tracking-wide ${r.accentText}`}>
                        {r.title}
                      </div>
                      <p className="text-[11px] text-neutral-300 leading-snug mt-0.5">
                        {r.tagline}
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-950/75 border border-white/15 text-[10px] font-semibold text-white shrink-0 group-hover:bg-white group-hover:text-neutral-950 transition-colors">
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>Mulai</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-between gap-2 shrink-0">
            <span className="text-[11px] text-neutral-400">Bisa di-skip kapan saja</span>
            <button
              type="button"
              onClick={handleSkipClose}
              className="px-4 py-1.5 rounded-full text-xs font-semibold bg-white text-neutral-950 hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Langsung Main
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ================= VIEW 2: LIVE 3D THIRD-PERSON GAMEPLAY WALKTHROUGH ================= */
  const showDemoDossier = slideIndex === 0 || slideIndex === 1;
  const showDemoImpostorSkills = selectedRole === 'IMPOSTOR' && slideIndex === 1;
  const showDemoKillButton = selectedRole === 'IMPOSTOR' && slideIndex === 2;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 font-sans">
      {/* Subtle top & bottom gradient scrims so HUD stays readable while keeping 3D Penthouse 100% visible */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 via-black/30 to-transparent" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

      {/* TOP BAR: Story Progress Bars + Back + Quick Role Switcher + SKIP */}
      <div className="pointer-events-auto fixed top-3 inset-x-3 sm:top-4 sm:inset-x-6 max-w-2xl mx-auto space-y-2">
        {/* 4-segment Video Progress Bar */}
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

        {/* Role Switcher & Skip Pill Bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 bg-neutral-950/60 backdrop-blur-xl border border-white/12 rounded-full p-1">
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setSelectedRole(null);
              }}
              title="Pilih Role Lain"
              className="w-7 h-7 rounded-full flex items-center justify-center bg-white/[0.08] text-neutral-200 hover:bg-white/[0.16] transition-colors cursor-pointer"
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

      {/* FLOATING IN-GAME DEMO DOSSIER (Top-Left, exact real position!) */}
      {showDemoDossier && (
        <div className="pointer-events-none fixed top-20 left-3 sm:top-24 sm:left-6 max-w-[215px] sm:max-w-[250px] animate-[cinematic-fade-up_0.35s_ease-out]">
          <div
            className={`rounded-2xl bg-neutral-950/75 backdrop-blur-2xl border ${track.accentBorder} px-3.5 py-2.5 shadow-2xl space-y-1.5`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold tracking-wider text-amber-300 uppercase">
                <Eye className="w-3 h-3" /> KATA RAHASIA
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-full border text-[8px] font-bold uppercase ${track.accentBorder} ${track.accentBg} ${track.accentText}`}
              >
                {track.title}
              </span>
            </div>
            <div className="text-xl sm:text-2xl font-extrabold tracking-wide text-white leading-none">
              {track.sampleWord}
            </div>
            <p className="text-[10px] sm:text-[11px] text-neutral-300 pt-1 border-t border-white/10">
              {track.sampleQuestion}
            </p>
            <div className="inline-flex items-center gap-1 text-[9px] text-amber-200/90">
              <Hand className="w-2.5 h-2.5" /> Tahan kartu saat main untuk mengintip
            </div>
          </div>
        </div>
      )}

      {/* FLOATING IN-GAME DEMO SKILL DOCK (Bottom-Right, exact real position!) */}
      {showDemoImpostorSkills && (
        <div className="pointer-events-none fixed bottom-44 right-4 sm:bottom-44 sm:right-6 flex items-center gap-3 animate-[cinematic-fade-up_0.35s_ease-out]">
          <div className="flex flex-col items-center gap-1">
            <div className="w-12 h-12 rounded-full bg-red-600/30 border border-red-400/60 flex items-center justify-center text-red-200 backdrop-blur-xl shadow-lg">
              <Zap className="w-5 h-5" />
            </div>
            <span className="text-[9px] font-bold text-red-200 uppercase">GLITCH</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-14 h-14 rounded-full bg-amber-500/30 border border-amber-400/70 flex items-center justify-center text-amber-200 backdrop-blur-xl shadow-[0_0_24px_rgba(245,185,81,0.4)] animate-pulse">
              <Radio className="w-6 h-6" />
            </div>
            <span className="text-[9px] font-bold text-amber-200 uppercase">1x JAM</span>
          </div>
        </div>
      )}

      {showDemoKillButton && (
        <div className="pointer-events-none fixed bottom-44 right-5 sm:bottom-44 sm:right-7 flex flex-col items-center gap-1 animate-[cinematic-fade-up_0.35s_ease-out]">
          <div className="relative">
            <span className="absolute -inset-2 rounded-full bg-red-600/35 animate-ping" />
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-red-600 to-rose-700 border border-red-300/70 flex flex-col items-center justify-center text-white shadow-[0_0_32px_rgba(220,38,38,0.75)]">
              <Crosshair className="w-6 h-6" />
              <span className="text-[9px] font-extrabold tracking-widest">KILL</span>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT BOTTOM CINEMA NARRATION & CONTROLS (Keeps 70%+ of 3D Penthouse visible!) */}
      <div className="pointer-events-auto fixed bottom-3 inset-x-3 sm:bottom-5 max-w-lg mx-auto">
        <div className="rounded-2xl bg-neutral-950/78 backdrop-blur-2xl border border-white/12 p-3.5 sm:p-4 shadow-2xl space-y-2.5">
          <SlideMiniDemo slideId={activeSlide.id} />

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[10px] font-bold tracking-[0.16em] uppercase ${track.accentText}`}
              >
                {track.title} · 3D WALKTHROUGH ({slideIndex + 1}/{track.slides.length})
              </span>
              <span className="text-[10px] text-neutral-400">
                {isPlaying ? '▶ Auto' : '⏸ Jeda'}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
              {activeSlide.title}
            </h3>
            <p className="text-xs text-neutral-300 leading-relaxed">{activeSlide.caption}</p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={slideIndex === 0}
                onClick={handlePrevSlide}
                aria-label="Sebelumnya"
                className="w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.08] border border-white/12 text-neutral-200 hover:bg-white/[0.16] disabled:opacity-30 transition-colors cursor-pointer"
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
                className="w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.12] border border-white/15 text-white hover:bg-white/[0.22] transition-colors cursor-pointer"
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
                className="w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.08] border border-white/12 text-neutral-200 hover:bg-white/[0.16] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {slideIndex === track.slides.length - 1 && (
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setSelectedRole(null);
                  }}
                  className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/[0.08] border border-white/12 text-neutral-200 hover:bg-white/[0.16] transition-colors cursor-pointer"
                >
                  Role Lain
                </button>
              )}

              <button
                type="button"
                onClick={handleNextSlide}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-white text-neutral-950 hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                {slideIndex === track.slides.length - 1 ? 'Mulai Main' : 'Lanjut'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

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

type TutorialRole = 'CREW' | 'IMPOSTOR' | 'JOKER';

interface TutorialSlide {
  id: string;
  title: string;
  caption: string;
}

interface RoleTutorialTrack {
  role: TutorialRole;
  title: string;
  tagline: string;
  accentText: string;
  accentBorder: string;
  accentBg: string;
  barColor: string;
  glowBg: string;
  slides: TutorialSlide[];
}

const SLIDE_DURATION_MS = 5500;

const ROLE_TRACKS: Record<TutorialRole, RoleTutorialTrack> = {
  CREW: {
    role: 'CREW',
    title: 'CREW',
    tagline: 'Temukan Impostor lewat alibi & hidden vote',
    accentText: 'text-emerald-300',
    accentBorder: 'border-emerald-400/45',
    accentBg: 'bg-emerald-500/15',
    barColor: 'bg-emerald-400',
    glowBg: 'from-emerald-500/20 via-transparent to-transparent',
    slides: [
      {
        id: 'crew-1',
        title: 'Intip Scene / Kata Rahasiamu',
        caption:
          'Role & rahasia otomatis terkunci biar anti-contek. Sentuh & tahan kartu Dossier di kiri atas untuk melihatnya.',
      },
      {
        id: 'crew-2',
        title: 'Jawab Pertanyaan & Cari Kejanggalan',
        caption:
          'Jawab bergiliran (2 putaran, 45 detik/giliran). Jangan terlalu terang-terangan, dan perhatikan jawaban yang aneh!',
      },
      {
        id: 'crew-3',
        title: 'Hidden Vote Otomatis',
        caption:
          'Setelah Putaran 2, voting terbuka otomatis. Pilihan dirahasiakan sampai semua mengunci suara. Eliminasi semua Impostor untuk menang!',
      },
      {
        id: 'crew-4',
        title: 'Waspada Midnight Kill & Mode Ghost',
        caption:
          'Jika vote salah atau seri, lampu padam & Impostor berburu. Jika tereliminasi, kamu jadi Ghost dan bisa jalan-jalan keliling ruangan!',
      },
    ],
  },
  IMPOSTOR: {
    role: 'IMPOSTOR',
    title: 'IMPOSTOR',
    tagline: 'Menyamar, gunakan Signal Jam & eliminasi Crew',
    accentText: 'text-red-300',
    accentBorder: 'border-red-400/45',
    accentBg: 'bg-red-500/15',
    barColor: 'bg-red-500',
    glowBg: 'from-red-500/25 via-transparent to-transparent',
    slides: [
      {
        id: 'imp-1',
        title: 'Rahasia Kamu Sedikit Berbeda',
        caption:
          'Lokasi/temamu mirip dengan Crew, tapi kejadian/katanya berbeda. Baca alibi pemain lain agar jawabanmu tetap nyambung!',
      },
      {
        id: 'imp-2',
        title: 'Skill Khusus: Signal Jam & Glitch',
        caption:
          'Di Putaran 2, tekan tombol bulat JAM untuk membungkam 1 giliran pemain (bisa SELF-SKIP buat akting jadi korban) + tombol GLITCH untuk mengacaukan layar.',
      },
      {
        id: 'imp-3',
        title: 'Midnight Kill di Kegelapan',
        caption:
          'Saat Crew salah vote atau seri, lampu padam 15 detik. Tekan tombol merah KILL di kanan bawah lalu pilih 1 Crew untuk dieliminasi!',
      },
      {
        id: 'imp-4',
        title: 'Bertahan Sampai Akhir untuk Menang',
        caption:
          'Identitasmu tetap rahasia di Cycle berikutnya dengan kata baru. Menang otomatis saat jumlah Impostor ≥ Crew (misal tersisa 1 vs 1)!',
      },
    ],
  },
  JOKER: {
    role: 'JOKER',
    title: 'JOKER',
    tagline: 'Pengecoh misterius — pancing mereka mem-vote kamu!',
    accentText: 'text-fuchsia-300',
    accentBorder: 'border-fuchsia-400/45',
    accentBg: 'bg-fuchsia-500/15',
    barColor: 'bg-fuchsia-400',
    glowBg: 'from-fuchsia-500/25 via-transparent to-transparent',
    slides: [
      {
        id: 'joker-1',
        title: 'Peran Pengecoh (4+ Pemain)',
        caption:
          'Kamu mendapat Scene/Kata yang SAMA dengan Crew, tapi misimu terbalik: buat semua orang mengira kamu adalah Impostor!',
      },
      {
        id: 'joker-2',
        title: 'Bikin Alibi yang Bikin Curiga',
        caption:
          'Berikan jawaban yang agak melenceng, ragu-ragu, atau memancing debat supaya pemain lain ramai-ramai menuduhmu.',
      },
      {
        id: 'joker-3',
        title: 'Jangan Sampai Kena Midnight Kill',
        caption:
          'Hati-hati! Kamu HANYA menang jika keluar lewat VOTING. Kalau dibunuh Impostor saat lampu padam, kamu ikut gugur.',
      },
      {
        id: 'joker-4',
        title: 'Menang Instan Saat Di-Vote Keluar',
        caption:
          'Begitu kamu mendapat suara terbanyak di sesi Voting, game langsung berakhir dan kamu dinobatkan sebagai pemenang tunggal!',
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

/** Animated visual mini-scenes ("video storyboard") for each tutorial slide */
function AnimatedSlideStage({ slideId }: { slideId: string }) {
  switch (slideId) {
    /* -------------------- CREW SCENES -------------------- */
    case 'crew-1':
      return (
        <div className="flex flex-col items-center justify-center gap-3 w-full max-w-[260px]">
          <div className="w-full rounded-2xl border border-emerald-400/50 bg-neutral-900/90 p-3.5 shadow-[0_0_28px_rgba(16,185,129,0.22)] animate-[cinematic-fade-up_0.4s_ease-out]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold tracking-widest text-amber-300 uppercase">
                <Eye className="w-3 h-3" /> SCENE RAHASIA
              </span>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                CREW
              </span>
            </div>
            <div className="text-xs sm:text-sm font-bold text-white leading-snug">
              Lift Gedung Tua — Lampu tiba-tiba mati total (jam 2 pagi)
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-medium text-amber-200 animate-bounce">
            <Hand className="w-3 h-3" /> Sentuh &amp; Tahan untuk Mengintip
          </div>
        </div>
      );

    case 'crew-2':
      return (
        <div className="w-full max-w-[275px] space-y-2 text-left">
          <div className="rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2 animate-[cinematic-fade-up_0.35s_ease-out]">
            <span className="text-[10px] font-bold text-emerald-300">Raka (Crew)</span>
            <p className="text-[11px] text-neutral-200 mt-0.5">
              &ldquo;langsung nyalain senter HP sih gelap bgt soalnya&rdquo;
            </p>
          </div>
          <div className="rounded-xl bg-red-500/12 border border-red-400/40 px-3 py-2 animate-[cinematic-fade-up_0.75s_ease-out]">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-red-300">Dito (???)</span>
              <span className="px-1.5 py-0.5 rounded bg-red-500/30 text-[8px] font-bold text-red-200 animate-pulse">
                SUS!
              </span>
            </div>
            <p className="text-[11px] text-neutral-100 mt-0.5">
              &ldquo;tutup kuping dulu suara alarmnya kenceng bgt!&rdquo;
            </p>
          </div>
        </div>
      );

    case 'crew-3':
      return (
        <div className="w-full max-w-[265px] space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            {[
              { name: 'Raka', votes: 0, locked: true, suspect: false },
              { name: 'Dito', votes: 3, locked: true, suspect: true },
              { name: 'Nadia', votes: 1, locked: true, suspect: false },
              { name: 'Kamu', votes: 0, locked: true, suspect: false },
            ].map((p) => (
              <div
                key={p.name}
                className={`rounded-xl border px-2.5 py-2 flex items-center justify-between ${
                  p.suspect
                    ? 'border-red-400/70 bg-red-500/20 shadow-[0_0_18px_rgba(239,68,68,0.28)]'
                    : 'border-white/10 bg-white/[0.05]'
                }`}
              >
                <div>
                  <div className="text-[11px] font-semibold text-white">{p.name}</div>
                  <div className="inline-flex items-center gap-0.5 text-[9px] text-emerald-300">
                    <Check className="w-2.5 h-2.5" /> Locked
                  </div>
                </div>
                <span
                  className={`text-sm font-extrabold tabular-nums ${
                    p.suspect ? 'text-red-300 animate-pulse' : 'text-neutral-500'
                  }`}
                >
                  {p.votes}
                </span>
              </div>
            ))}
          </div>
          <div className="text-center text-[10px] font-bold tracking-widest uppercase text-emerald-300">
            Impostor Terbongkar → Crew Wins!
          </div>
        </div>
      );

    case 'crew-4':
      return (
        <div className="flex flex-col items-center gap-3 w-full max-w-[260px]">
          <div className="w-14 h-14 rounded-full bg-sky-400/15 border border-sky-300/45 flex items-center justify-center text-sky-300 shadow-[0_0_28px_rgba(56,189,248,0.35)] animate-bounce">
            <Ghost className="w-7 h-7" />
          </div>
          <div className="text-center space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/35 text-[10px] font-bold tracking-widest text-sky-200 uppercase">
              GHOST · FREE ROAM
            </span>
            <p className="text-[11px] text-neutral-300">
              Tereliminasi? Kamu jadi hantu transparan &amp; bisa keliling Penthouse bareng sesama Ghost!
            </p>
          </div>
        </div>
      );

    /* -------------------- IMPOSTOR SCENES -------------------- */
    case 'imp-1':
      return (
        <div className="w-full max-w-[275px] space-y-2">
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/[0.08] px-3 py-2 text-left opacity-70">
            <span className="text-[9px] font-bold tracking-wider uppercase text-emerald-300">
              Scene Crew (Rahasia)
            </span>
            <div className="text-[11px] font-medium text-neutral-200">
              Lift Gedung Tua — Lampu mati total
            </div>
          </div>
          <div className="rounded-xl border border-red-400/60 bg-red-500/15 px-3 py-2 text-left shadow-[0_0_22px_rgba(239,68,68,0.25)] animate-[cinematic-fade-up_0.45s_ease-out]">
            <span className="text-[9px] font-bold tracking-wider uppercase text-red-300">
              Scene Kamu (Impostor)
            </span>
            <div className="text-xs font-bold text-white">
              Lift Gedung Tua — Alarm kebakaran bunyi
            </div>
          </div>
        </div>
      );

    case 'imp-2':
      return (
        <div className="flex flex-col items-center gap-3 w-full max-w-[270px]">
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-center gap-1">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow-[0_0_20px_rgba(245,185,81,0.3)] animate-pulse">
                <Radio className="w-5 h-5" />
              </div>
              <span className="text-[9px] font-bold text-amber-200 uppercase">1x JAM</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="w-12 h-12 rounded-full bg-red-500/20 border border-red-400/50 flex items-center justify-center text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
                <Zap className="w-5 h-5" />
              </div>
              <span className="text-[9px] font-bold text-red-200 uppercase">GLITCH</span>
            </div>
          </div>
          <div className="rounded-xl bg-red-950/70 border border-red-500/35 px-3 py-1.5 text-[10px] text-red-200 font-mono">
            [SIGNAL JAMMED] Giliran pemain dilewati!
          </div>
        </div>
      );

    case 'imp-3':
      return (
        <div className="flex flex-col items-center gap-3 w-full max-w-[260px]">
          <div className="relative">
            <span className="absolute -inset-2 rounded-full bg-red-600/30 animate-ping" />
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-red-600 to-rose-700 border border-red-300/60 flex flex-col items-center justify-center text-white shadow-[0_0_32px_rgba(220,38,38,0.65)]">
              <Crosshair className="w-6 h-6" />
              <span className="text-[9px] font-extrabold tracking-widest mt-0.5">KILL</span>
            </div>
          </div>
          <div className="px-3 py-1 rounded-full bg-red-950/80 border border-red-500/40 text-[10px] font-semibold tracking-wider text-red-200 uppercase">
            POWER FAILURE · 15s BLACKOUT
          </div>
        </div>
      );

    case 'imp-4':
      return (
        <div className="flex flex-col items-center gap-3 w-full max-w-[265px]">
          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 rounded-xl bg-red-500/20 border border-red-400/50 text-center">
              <div className="text-lg font-extrabold text-red-300">1</div>
              <div className="text-[9px] font-semibold text-red-200 uppercase">Impostor</div>
            </div>
            <span className="text-xs font-bold text-neutral-400">VS</span>
            <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-center">
              <div className="text-lg font-extrabold text-emerald-300">1</div>
              <div className="text-[9px] font-semibold text-emerald-200 uppercase">Crew</div>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-red-600/25 border border-red-400/45 text-[10px] font-bold tracking-widest text-red-200 uppercase animate-pulse">
            IMPOSTOR WINS!
          </span>
        </div>
      );

    /* -------------------- JOKER SCENES -------------------- */
    case 'joker-1':
      return (
        <div className="w-full max-w-[265px] rounded-2xl border border-fuchsia-400/55 bg-neutral-900/90 p-3.5 shadow-[0_0_28px_rgba(217,70,239,0.28)] animate-[cinematic-fade-up_0.4s_ease-out]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[9px] font-semibold tracking-widest text-neutral-400 uppercase">
              KATA SAMA DENGAN CREW
            </span>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-fuchsia-500/25 border border-fuchsia-400/50 text-fuchsia-200">
              JOKER
            </span>
          </div>
          <div className="text-sm font-bold text-white">Kopi Susu</div>
          <p className="mt-2 pt-1.5 border-t border-white/10 text-[10px] text-fuchsia-300 font-medium">
            Misi: Pancing mereka agar mem-vote kamu keluar!
          </p>
        </div>
      );

    case 'joker-2':
      return (
        <div className="w-full max-w-[275px] space-y-2 text-left">
          <div className="rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/45 px-3 py-2 animate-[cinematic-fade-up_0.35s_ease-out]">
            <span className="text-[10px] font-bold text-fuchsia-300">Kamu (Joker)</span>
            <p className="text-[11px] text-white mt-0.5">
              &ldquo;hmm enak sih apalagi kalo dimakan pake kuah pedes banget hehe&rdquo;
            </p>
          </div>
          <div className="flex items-center justify-end gap-1.5 animate-[cinematic-fade-up_0.75s_ease-out]">
            <span className="px-2.5 py-1 rounded-full bg-white/10 text-[10px] text-amber-200">
              👀 Crew: &ldquo;Fix dia Impostornya!&rdquo;
            </span>
          </div>
        </div>
      );

    case 'joker-3':
      return (
        <div className="w-full max-w-[270px] grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-red-500/35 bg-red-950/40 p-2.5 text-center space-y-1 opacity-75">
            <Skull className="w-5 h-5 text-red-400 mx-auto" />
            <div className="text-[10px] font-bold text-red-200">Midnight Kill</div>
            <div className="text-[9px] text-red-300/85">❌ Ikut Gugur</div>
          </div>
          <div className="rounded-xl border border-fuchsia-400/60 bg-fuchsia-500/18 p-2.5 text-center space-y-1 shadow-[0_0_20px_rgba(217,70,239,0.25)]">
            <Sparkles className="w-5 h-5 text-fuchsia-300 mx-auto animate-pulse" />
            <div className="text-[10px] font-bold text-fuchsia-100">Di-Vote Keluar</div>
            <div className="text-[9px] text-fuchsia-200 font-semibold">✅ Menang Instan!</div>
          </div>
        </div>
      );

    case 'joker-4':
    default:
      return (
        <div className="flex flex-col items-center gap-2.5 w-full max-w-[265px]">
          <div className="w-14 h-14 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/60 flex items-center justify-center text-fuchsia-300 shadow-[0_0_32px_rgba(217,70,239,0.45)] animate-pulse">
            <Sparkles className="w-7 h-7" />
          </div>
          <div className="text-center space-y-1">
            <div className="text-xs sm:text-sm font-extrabold tracking-wide text-fuchsia-200 uppercase">
              JOKER WINS — SYSTEM DECEIVED
            </div>
            <p className="text-[11px] text-neutral-300">
              Semua tertipu! Kamu langsung memenangkan ronde ini.
            </p>
          </div>
        </div>
      );
  }
}

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  const [selectedRole, setSelectedRole] = useState<TutorialRole | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  // Reset to Role Selector whenever modal re-opens
  useEffect(() => {
    if (open) {
      setSelectedRole(null);
      setSlideIndex(0);
      setIsPlaying(true);
      setProgress(0);
    }
  }, [open]);

  // Smooth video-style auto-advance timer when watching a role tutorial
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

  return (
    <div
      onClick={handleSkipClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/78 backdrop-blur-md font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md sm:max-w-xl max-h-[88dvh] flex flex-col rounded-3xl border border-white/12 bg-neutral-950/90 backdrop-blur-2xl shadow-2xl overflow-hidden"
      >
        {/* ================= VIEW 1: 3-ROLE CHOICE SCREEN ================= */}
        {!track || !activeSlide ? (
          <>
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
              <div>
                <span className="block text-[10px] font-semibold tracking-[0.22em] text-amber-300/85 uppercase">
                  VIDEO TUTORIAL
                </span>
                <h2 className="text-base sm:text-lg font-bold text-white leading-tight mt-0.5">
                  Pilih Role untuk Dipelajari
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
                Ketuk salah satu dari 3 peran di bawah untuk menonton panduan animasi singkat cara
                mainnya (bisa di-skip kapan saja):
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {ROLE_ORDER.map((roleKey) => {
                  const r = ROLE_TRACKS[roleKey];
                  return (
                    <button
                      key={r.role}
                      type="button"
                      onClick={() => handleSelectRole(r.role)}
                      className={`group relative text-left sm:text-center rounded-2xl border ${r.accentBorder} ${r.accentBg} p-3.5 sm:p-4 flex sm:flex-col items-center gap-3 sm:gap-2.5 hover:scale-[1.02] transition-all cursor-pointer overflow-hidden`}
                    >
                      <div
                        className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border ${r.accentBorder} bg-neutral-950/60 flex items-center justify-center shrink-0 ${r.accentText}`}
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

                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-950/70 border border-white/15 text-[10px] font-semibold text-white shrink-0 group-hover:bg-white group-hover:text-neutral-950 transition-colors">
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>Tonton</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] text-neutral-400">
                3–12 Pemain · Anti-Contek Dossier
              </span>
              <button
                type="button"
                onClick={handleSkipClose}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-white text-neutral-950 hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                Langsung Main
              </button>
            </div>
          </>
        ) : (
          /* ================= VIEW 2: VIDEO-STYLE ANIMATED STORYBOARD PLAYER ================= */
          <>
            {/* Segmented Story Progress Bars */}
            <div className="px-4 pt-3.5 pb-1 flex items-center gap-1.5 shrink-0">
              {track.slides.map((s, idx) => {
                const widthPct =
                  idx < slideIndex ? 100 : idx === slideIndex ? progress : 0;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Adegan ${idx + 1}`}
                    onClick={() => {
                      audioEngine.playUiClick();
                      setSlideIndex(idx);
                      setProgress(0);
                      setIsPlaying(true);
                    }}
                    className="h-1 flex-1 rounded-full bg-white/15 overflow-hidden cursor-pointer"
                  >
                    <div
                      className={`h-full ${track.barColor} transition-[width] duration-75 ease-linear`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Player Header: Back + Role Quick Switcher + Skip */}
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setSelectedRole(null);
                  }}
                  title="Kembali ke pilihan 3 Role"
                  className="w-7 h-7 rounded-full flex items-center justify-center bg-white/[0.06] text-neutral-300 hover:bg-white/[0.14] hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-center gap-1 overflow-x-auto">
                  {ROLE_ORDER.map((rKey) => {
                    const r = ROLE_TRACKS[rKey];
                    const active = rKey === selectedRole;
                    return (
                      <button
                        key={rKey}
                        type="button"
                        onClick={() => handleSelectRole(rKey)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border transition-all shrink-0 cursor-pointer ${
                          active
                            ? `${r.accentBorder} ${r.accentBg} ${r.accentText}`
                            : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:text-white'
                        }`}
                      >
                        {r.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSkipClose}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/[0.08] border border-white/12 text-neutral-200 hover:bg-white/[0.16] hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                <span>Skip</span>
                <SkipForward className="w-3 h-3" />
              </button>
            </div>

            {/* Animated "Video" Stage */}
            <div
              className={`relative min-h-[195px] sm:min-h-[225px] px-5 py-6 flex items-center justify-center bg-gradient-to-b ${track.glowBg} border-b border-white/[0.08] overflow-hidden`}
            >
              <AnimatedSlideStage key={activeSlide.id} slideId={activeSlide.id} />
            </div>

            {/* Narration Caption */}
            <div className="px-5 py-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-bold tracking-[0.18em] uppercase ${track.accentText}`}
                >
                  {track.title} · ADEGAN {slideIndex + 1}/{track.slides.length}
                </span>
                <span className="text-[10px] text-neutral-500">
                  {isPlaying ? 'Auto-play aktif' : 'Dijeda'}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                {activeSlide.title}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {activeSlide.caption}
              </p>
            </div>

            {/* Video Transport Controls */}
            <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={slideIndex === 0}
                  onClick={handlePrevSlide}
                  aria-label="Adegan sebelumnya"
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.07] border border-white/10 text-neutral-200 hover:bg-white/[0.15] disabled:opacity-30 transition-colors cursor-pointer"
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
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.1] border border-white/15 text-white hover:bg-white/[0.2] transition-colors cursor-pointer"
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
                  aria-label="Adegan berikutnya"
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.07] border border-white/10 text-neutral-200 hover:bg-white/[0.15] transition-colors cursor-pointer"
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
                    className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/[0.07] border border-white/12 text-neutral-200 hover:bg-white/[0.15] transition-colors cursor-pointer"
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
          </>
        )}
      </div>
    </div>
  );
}

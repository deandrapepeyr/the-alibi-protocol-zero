import { useEffect, useState } from 'react';
import { ShieldCheck, Skull, Sparkles } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SubjectId } from '../../types/game';

interface RoleRevealOverlayProps {
  visible: boolean;
  localRole: PlayerRole;
  secretWord: string;
  isSceneMode?: boolean;
  fellowSaboteurs: SubjectId[];
  getDisplayName: (id: SubjectId) => string;
  onDismiss: () => void;
}

interface RoleCardSpec {
  role: PlayerRole;
  title: string;
  tag: string;
  accentBorder: string;
  accentBg: string;
  accentGlow: string;
  textColor: string;
  iconBg: string;
}

const ROLE_CARDS: RoleCardSpec[] = [
  {
    role: 'CREW',
    title: 'CREW',
    tag: 'Kata Asli',
    accentBorder: 'border-emerald-400/80',
    accentBg: 'bg-emerald-500/20',
    accentGlow: 'shadow-[0_0_32px_rgba(16,185,129,0.45)]',
    textColor: 'text-emerald-300',
    iconBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  {
    role: 'SABOTEUR',
    title: 'IMPOSTOR',
    tag: 'Saboteur',
    accentBorder: 'border-red-400/85',
    accentBg: 'bg-red-500/20',
    accentGlow: 'shadow-[0_0_36px_rgba(239,68,68,0.5)]',
    textColor: 'text-red-300',
    iconBg: 'bg-red-500/20 text-red-300 border-red-400/45',
  },
  {
    role: 'JOKER',
    title: 'JOKER',
    tag: 'Pengecoh',
    accentBorder: 'border-fuchsia-400/85',
    accentBg: 'bg-fuchsia-500/20',
    accentGlow: 'shadow-[0_0_32px_rgba(217,70,239,0.45)]',
    textColor: 'text-fuchsia-300',
    iconBg: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/45',
  },
];

/**
 * Dramatic 3-Card Role Roulette Shuffle (CREW / IMPOSTOR / JOKER):
 * Rapidly cycles across the 3 role cards with decelerating hops & audio ticks,
 * then locks onto the player's actual role and reveals their Secret Word.
 */
export function RoleRevealOverlay({
  visible,
  localRole,
  secretWord,
  isSceneMode = false,
  fellowSaboteurs,
  getDisplayName,
  onDismiss,
}: RoleRevealOverlayProps) {
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const [isLocked, setIsLocked] = useState<boolean>(false);

  useEffect(() => {
    if (!visible) {
      setIsLocked(false);
      return;
    }

    const targetIdx = Math.max(
      0,
      ROLE_CARDS.findIndex((c) => c.role === localRole)
    );

    // Build a decelerating hop sequence that ALWAYS lands cleanly on targetIdx
    const baseHops = 12;
    const totalSteps = baseHops + ((targetIdx - (baseHops % 3) + 3) % 3);
    const timers: number[] = [];

    setIsLocked(false);
    setHighlightedIndex(0);

    let elapsedMs = 0;
    for (let step = 1; step <= totalSteps; step++) {
      // Smooth ease-out deceleration: fast at start (~85ms), dramatic slow ticks at end (~320ms)
      const progress = step / totalSteps;
      const delay = Math.round(80 + Math.pow(progress, 2.3) * 260);
      elapsedMs += delay;

      const idx = step % 3;
      const isFinalStep = step === totalSteps;

      const t = window.setTimeout(() => {
        setHighlightedIndex(idx);
        if (isFinalStep) {
          setIsLocked(true);
          audioEngine.playUiConfirm();
        } else {
          audioEngine.playUiClick();
        }
      }, elapsedMs);

      timers.push(t);
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [localRole, visible]);

  if (!visible) return null;

  const isSaboteur = localRole === 'SABOTEUR';
  const isJoker = localRole === 'JOKER';

  return (
    <div
      onClick={() => {
        if (!isLocked) return;
        audioEngine.playUiClick();
        onDismiss();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 bg-black/82 backdrop-blur-md font-sans"
    >
      {/* Dynamic ambient glow matching locked role */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          !isLocked
            ? 'bg-[radial-gradient(circle_at_center,rgba(245,185,81,0.16)_0%,rgba(5,6,8,0.92)_68%)]'
            : isSaboteur
              ? 'bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.3)_0%,rgba(5,6,8,0.94)_68%)]'
              : isJoker
                ? 'bg-[radial-gradient(circle_at_center,rgba(192,38,211,0.28)_0%,rgba(5,6,8,0.94)_68%)]'
                : 'bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.25)_0%,rgba(5,6,8,0.94)_68%)]'
        }`}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md sm:max-w-lg rounded-3xl border border-white/12 bg-neutral-950/82 backdrop-blur-2xl p-5 sm:p-7 text-center shadow-2xl space-y-5"
      >
        {/* Header Status */}
        <div className="space-y-1">
          <span className="block text-[10px] font-semibold tracking-[0.26em] text-amber-300/85 uppercase">
            {isLocked ? 'PERAN TERPILIH' : 'MENGACAK PERAN...'}
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
            {isLocked
              ? isSaboteur
                ? 'Kamu adalah IMPOSTOR!'
                : isJoker
                  ? 'Kamu adalah JOKER!'
                  : 'Kamu adalah CREW!'
              : 'Menentukan identitasmu di ruangan ini'}
          </h2>
        </div>

        {/* 3 Role Roulette Cards: CREW · IMPOSTOR · JOKER */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 py-1">
          {ROLE_CARDS.map((card, idx) => {
            const isActive = highlightedIndex === idx;
            const isWinner = isLocked && card.role === localRole;
            const isDimmed = isLocked && !isWinner;

            return (
              <div
                key={card.role}
                className={`relative rounded-2xl border p-3 sm:p-4 flex flex-col items-center justify-center gap-2 transition-all duration-200 ${
                  isWinner
                    ? `${card.accentBorder} ${card.accentBg} ${card.accentGlow} scale-105 z-10`
                    : isActive && !isLocked
                      ? `${card.accentBorder} ${card.accentBg} ${card.accentGlow} scale-[1.04]`
                      : isDimmed
                        ? 'border-white/[0.06] bg-white/[0.02] opacity-30 scale-95'
                        : 'border-white/10 bg-white/[0.04] opacity-65'
                }`}
              >
                <div
                  className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center ${card.iconBg}`}
                >
                  {card.role === 'SABOTEUR' ? (
                    <Skull className="w-5 h-5 sm:w-6 sm:h-6" />
                  ) : card.role === 'JOKER' ? (
                    <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                  )}
                </div>

                <div>
                  <span
                    className={`block text-xs sm:text-sm font-extrabold tracking-wide ${
                      isActive || isWinner ? card.textColor : 'text-neutral-300'
                    }`}
                  >
                    {card.title}
                  </span>
                  <span className="block text-[9px] sm:text-[10px] text-neutral-400 mt-0.5">
                    {card.tag}
                  </span>
                </div>

                {isWinner && (
                  <span className="absolute -top-2.5 px-2 py-0.5 rounded-full text-[8px] font-bold tracking-widest uppercase bg-white text-neutral-950 shadow">
                    YOU
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Revealed Details (appears cleanly once roulette locks onto your card) */}
        {isLocked ? (
          <div className="space-y-3.5 pt-1 animate-[cinematic-fade-up_0.35s_ease-out]">
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {isSaboteur
                ? isSceneMode
                  ? 'Kamu hanya tahu LOKASINYA tanpa tahu kejadiannya. Baca alibi Crew, tebak situasinya, dan menyamarlah!'
                  : 'Kamu hanya tahu KATEGORINYA tanpa tahu kata rahasianya. Baca alibi Crew, tebak katanya, dan menyamarlah!'
                : isJoker
                  ? 'Pancing pemain lain agar mencurigai dan mem-vote kamu keluar untuk menang instan!'
                  : isSceneMode
                    ? 'Ceritakan alibi sesuai scene kamu tanpa terlalu terang-terangan, lalu temukan Impostor.'
                    : 'Beri alibi yang pas tanpa membocorkan kata rahasia, lalu temukan semua Impostor.'}
            </p>

            {/* Secret Scene / Word Box */}
            <div className="rounded-2xl bg-white/[0.05] border border-white/10 px-4 py-3 space-y-0.5">
              <span className="block text-[9px] sm:text-[10px] font-medium tracking-[0.2em] text-neutral-400 uppercase">
                {isSaboteur
                  ? isSceneMode
                    ? 'PETUNJUK LOKASI KAMU'
                    : 'KATEGORI KATA KAMU'
                  : isSceneMode
                    ? 'SCENE RAHASIA KAMU'
                    : 'KATA RAHASIA KAMU'}
              </span>
              <div
                className={`font-bold tracking-wide text-white break-words ${
                  isSceneMode || secretWord.length > 18
                    ? 'text-base sm:text-lg leading-snug'
                    : 'text-xl sm:text-2xl'
                }`}
              >
                {secretWord}
              </div>
            </div>

            {fellowSaboteurs.length > 0 && (
              <div className="text-xs text-red-200 bg-red-500/15 border border-red-400/30 rounded-xl px-3.5 py-2">
                <span className="text-red-300/80">Rekan Impostor: </span>
                <strong className="text-white">
                  {fellowSaboteurs.map(getDisplayName).join(', ')}
                </strong>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                onDismiss();
              }}
              className="w-full py-2.5 rounded-full text-xs font-semibold tracking-wider uppercase bg-white text-neutral-950 hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Siap Main
            </button>
          </div>
        ) : (
          <div className="py-2 flex items-center justify-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.2s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.1s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce" />
          </div>
        )}
      </div>
    </div>
  );
}

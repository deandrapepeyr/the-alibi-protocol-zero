import { useEffect, useState } from 'react';
import { Eye, EyeOff, Hand } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SceneMode, SubjectId } from '../../types/game';

interface DossierPanelProps {
  sceneMode: SceneMode;
  localRole: PlayerRole;
  cycle: number;
  wordRevealPulseId: number;
  getDisplayName: (id: SubjectId) => string;
  fellowSaboteurs: SubjectId[];
  secretWord: string;
  currentPrompt: string;
  isJoker: boolean;
  isSceneMode?: boolean;
}

/**
 * Anti-screen-peek Frosted-Glass Dossier Card:
 * - Role & Secret Word stay hidden by default and ONLY reveal while pressing & holding.
 * - Whenever a new Cycle rotates to a brand-new Secret Word (`wordRevealPulseId`),
 *   automatically reveals the new word for 4.5s so players see it first, then hides it again!
 */
export function DossierPanel({
  sceneMode,
  localRole,
  cycle,
  wordRevealPulseId,
  getDisplayName,
  fellowSaboteurs,
  secretWord,
  currentPrompt,
  isJoker,
  isSceneMode = false,
}: DossierPanelProps) {
  const [peeking, setPeeking] = useState(false);
  const [autoRevealingNewWord, setAutoRevealingNewWord] = useState(false);

  // Auto-reveal newly rotated Cycle 2+ Secret Word for 4.5 seconds, then auto-hide!
  useEffect(() => {
    if (wordRevealPulseId <= 0) return;
    setAutoRevealingNewWord(true);
    audioEngine.playUiConfirm();
    const timer = window.setTimeout(() => {
      setAutoRevealingNewWord(false);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [wordRevealPulseId]);

  if (
    sceneMode === 'lobby' ||
    sceneMode === 'intro' ||
    sceneMode === 'wrong_vote' ||
    sceneMode === 'kill_reveal'
  ) {
    return null;
  }

  const isRevealed = peeking || autoRevealingNewWord;

  const roleBadgeClass =
    localRole === 'SABOTEUR'
      ? 'bg-red-500/20 border-red-400/40 text-red-200'
      : localRole === 'JOKER'
        ? 'bg-fuchsia-500/20 border-fuchsia-400/40 text-fuchsia-200'
        : 'bg-emerald-500/20 border-emerald-400/35 text-emerald-200';

  const roleLabel =
    localRole === 'SABOTEUR' ? 'IMPOSTOR' : localRole === 'JOKER' ? 'JOKER' : 'CREW';

  const startPeek = () => {
    if (!peeking) {
      audioEngine.playUiClick();
      setPeeking(true);
    }
  };

  const stopPeek = () => {
    if (peeking) {
      setPeeking(false);
    }
  };

  return (
    <section className="fixed top-14 left-3 sm:top-16 sm:left-4 z-[35] max-w-[225px] sm:max-w-[278px] font-sans select-none">
      <div
        role="button"
        tabIndex={0}
        aria-label="Tahan untuk melihat kata rahasia dan peran"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          startPeek();
        }}
        onPointerUp={stopPeek}
        onPointerCancel={stopPeek}
        onPointerLeave={stopPeek}
        onContextMenu={(e) => e.preventDefault()}
        className={`touch-none cursor-pointer rounded-2xl backdrop-blur-2xl border shadow-xl px-3 py-2.5 sm:px-4 sm:py-3.5 space-y-2 transition-all duration-150 ${
          autoRevealingNewWord
            ? 'bg-neutral-950/80 border-amber-400/70 shadow-[0_0_28px_rgba(245,185,81,0.3)]'
            : peeking
              ? 'bg-neutral-950/75 border-amber-300/45 shadow-[0_12px_36px_rgba(0,0,0,0.65)]'
              : 'bg-neutral-950/45 border-white/10 hover:border-white/20'
        }`}
      >
        {/* Secret Word & Role Privacy Area */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-semibold tracking-[0.12em] uppercase">
              {autoRevealingNewWord ? (
                <>
                  <Eye className="w-3 h-3 text-amber-300 animate-pulse" />
                  <span className="text-amber-300">
                    {localRole === 'SABOTEUR'
                      ? isSceneMode
                        ? 'LOKASI BARU'
                        : 'KATEGORI BARU'
                      : isSceneMode
                        ? 'SCENE BARU'
                        : 'KATA BARU'}{' '}
                    · C{cycle}
                  </span>
                </>
              ) : peeking ? (
                <>
                  <Eye className="w-3 h-3 text-amber-300" />
                  <span className="text-neutral-300">
                    {localRole === 'SABOTEUR'
                      ? isSceneMode
                        ? 'PETUNJUK LOKASI'
                        : 'KATEGORI KATA'
                      : isSceneMode
                        ? 'SCENE RAHASIA'
                        : 'KATA RAHASIA'}
                  </span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3 h-3 text-neutral-500" />
                  <span className="text-neutral-400">RAHASIA TERKUNCI</span>
                </>
              )}
            </span>

            {isRevealed && (
              <span
                className={`px-1.5 py-0.5 rounded-full border text-[8px] sm:text-[9px] font-bold tracking-wider uppercase shrink-0 ${roleBadgeClass}`}
              >
                {roleLabel}
              </span>
            )}
          </div>

          {isRevealed ? (
            <div className="space-y-0.5">
              <div
                className={`font-bold tracking-tight text-white break-words ${
                  isSceneMode || secretWord.length > 18
                    ? 'text-sm sm:text-base leading-snug'
                    : 'text-lg sm:text-2xl leading-tight'
                }`}
              >
                {secretWord}
              </div>
              {localRole === 'SABOTEUR' && (
                <span className="block text-[9px] text-red-200/80">
                  {isSceneMode
                    ? 'Kejadian & waktu dirahasiakan — tebak dari alibi Crew!'
                    : 'Kata asli dirahasiakan — tebak dari alibi Crew!'}
                </span>
              )}
              {autoRevealingNewWord && !peeking && (
                <span className="block text-[9px] text-amber-200/80">
                  Otomatis disembunyikan sebentar lagi...
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 py-0.5">
              <span className="text-base sm:text-lg font-bold tracking-[0.25em] text-neutral-500/80">
                ••••••
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.07] border border-white/10 text-[9px] font-medium text-amber-200/90 shrink-0">
                <Hand className="w-2.5 h-2.5" />
                <span>Tahan</span>
              </span>
            </div>
          )}
        </div>

        {/* Shared Cycle Prompt Question (always safe to show since everyone has the same question) */}
        {currentPrompt && (
          <p className="text-[11px] sm:text-xs text-neutral-300/85 leading-snug sm:leading-relaxed pt-1 border-t border-white/[0.08]">
            {currentPrompt}
          </p>
        )}

        {/* Sensitive Role Notes: ONLY shown while peeking / auto-revealing */}
        {isRevealed && fellowSaboteurs.length > 0 && (
          <p className="pt-1.5 border-t border-white/10 text-[10px] sm:text-[11px] text-red-300/90">
            <span className="text-neutral-400">Rekan: </span>
            <span className="font-semibold text-red-200">
              {fellowSaboteurs.map(getDisplayName).join(', ')}
            </span>
          </p>
        )}

        {isRevealed && isJoker && (
          <p className="pt-1.5 border-t border-white/10 text-[10px] sm:text-[11px] text-fuchsia-300/90">
            <span className="font-semibold">Joker:</span> Pancing mereka agar mem-vote kamu keluar.
          </p>
        )}
      </div>
    </section>
  );
}

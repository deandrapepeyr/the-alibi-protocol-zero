import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SceneMode, SubjectId } from '../../types/game';

interface DossierPanelProps {
  sceneMode: SceneMode;
  localRole: PlayerRole;
  getDisplayName: (id: SubjectId) => string;
  fellowSaboteurs: SubjectId[];
  secretWord: string;
  currentPrompt: string;
  isJoker: boolean;
}

/**
 * Anti-screen-peek Frosted-Glass Dossier Card:
 * Role & Secret Word stay hidden by default and ONLY reveal while the player
 * actively presses & holds the card (prevents friends next to you from peeking).
 */
export function DossierPanel({
  sceneMode,
  localRole,
  getDisplayName,
  fellowSaboteurs,
  secretWord,
  currentPrompt,
  isJoker,
}: DossierPanelProps) {
  const [peeking, setPeeking] = useState(false);

  if (
    sceneMode === 'lobby' ||
    sceneMode === 'intro' ||
    sceneMode === 'wrong_vote' ||
    sceneMode === 'kill_reveal'
  ) {
    return null;
  }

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
    <section className="fixed top-14 left-3 sm:top-16 sm:left-4 z-30 max-w-[215px] sm:max-w-[272px] font-sans select-none">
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
          peeking
            ? 'bg-neutral-950/75 border-amber-300/40 shadow-[0_12px_36px_rgba(0,0,0,0.65)]'
            : 'bg-neutral-950/45 border-white/10 hover:border-white/20'
        }`}
      >
        {/* Secret Word & Role Privacy Area */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-medium tracking-[0.14em] text-neutral-400 uppercase">
              {peeking ? (
                <Eye className="w-3 h-3 text-amber-300" />
              ) : (
                <EyeOff className="w-3 h-3 text-neutral-500" />
              )}
              <span>{peeking ? 'KATA RAHASIA' : 'TAHAN UNTUK INTIP'}</span>
            </span>

            {peeking && (
              <span
                className={`px-1.5 py-0.5 rounded-full border text-[8px] sm:text-[9px] font-bold tracking-wider uppercase shrink-0 ${roleBadgeClass}`}
              >
                {roleLabel}
              </span>
            )}
          </div>

          {peeking ? (
            <div className="text-lg sm:text-2xl font-bold tracking-tight text-white leading-tight break-words">
              {secretWord}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 py-0.5">
              <span className="text-base sm:text-lg font-bold tracking-[0.25em] text-neutral-500/80 select-none">
                ••••••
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

        {/* Sensitive Role Notes: ONLY shown while holding/peeking */}
        {peeking && fellowSaboteurs.length > 0 && (
          <p className="pt-1.5 border-t border-white/10 text-[10px] sm:text-[11px] text-red-300/90">
            <span className="text-neutral-400">Rekan: </span>
            <span className="font-semibold text-red-200">
              {fellowSaboteurs.map(getDisplayName).join(', ')}
            </span>
          </p>
        )}

        {peeking && isJoker && (
          <p className="pt-1.5 border-t border-white/10 text-[10px] sm:text-[11px] text-fuchsia-300/90">
            <span className="font-semibold">Joker:</span> Pancing mereka agar mem-vote kamu keluar.
          </p>
        )}
      </div>
    </section>
  );
}

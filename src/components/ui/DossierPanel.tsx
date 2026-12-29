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
 * Clean single frosted-glass Secret Word & Role card.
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
    localRole === 'SABOTEUR' ? 'SABOTEUR' : localRole === 'JOKER' ? 'JOKER' : 'CREW';

  return (
    <section className="fixed top-14 left-3 sm:top-16 sm:left-4 z-30 max-w-[205px] sm:max-w-[268px] font-sans">
      <div className="rounded-2xl bg-neutral-950/45 backdrop-blur-2xl border border-white/10 shadow-xl px-3 py-2.5 sm:px-4 sm:py-3.5 space-y-1.5 sm:space-y-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] sm:text-[10px] font-medium tracking-[0.14em] text-neutral-400 uppercase">
              KATA RAHASIA
            </span>
            <span
              className={`px-1.5 py-0.5 rounded-full border text-[8px] sm:text-[9px] font-bold tracking-wider uppercase shrink-0 ${roleBadgeClass}`}
            >
              {roleLabel}
            </span>
          </div>
          <div className="mt-0.5 text-lg sm:text-2xl font-bold tracking-tight text-white leading-tight break-words">
            {secretWord}
          </div>
        </div>

        {currentPrompt && (
          <p className="text-[11px] sm:text-xs text-neutral-300/85 leading-snug sm:leading-relaxed">
            {currentPrompt}
          </p>
        )}

        {fellowSaboteurs.length > 0 && (
          <p className="pt-1.5 border-t border-white/10 text-[10px] sm:text-[11px] text-red-300/90">
            <span className="text-neutral-400">Rekan: </span>
            <span className="font-semibold text-red-200">
              {fellowSaboteurs.map(getDisplayName).join(', ')}
            </span>
          </p>
        )}

        {isJoker && (
          <p className="pt-1.5 border-t border-white/10 text-[10px] sm:text-[11px] text-fuchsia-300/90">
            <span className="font-semibold">Joker:</span> Pancing mereka agar mem-vote kamu keluar.
          </p>
        )}
      </div>
    </section>
  );
}

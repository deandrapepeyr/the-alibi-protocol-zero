import { SubjectId, SceneMode } from '../../types/game';

interface DossierPanelProps {
  sceneMode: SceneMode;
  getDisplayName: (id: SubjectId) => string;
  fellowSaboteurs: SubjectId[];
  secretWord: string;
  currentPrompt: string;
  isJoker: boolean;
}

/**
 * Clean single frosted-glass Secret Word card.
 * Identical layout for Crew and Saboteur so roles stay hidden until deduced from clues.
 */
export function DossierPanel({
  sceneMode,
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

  return (
    <section className="fixed top-14 left-3 sm:top-16 sm:left-4 z-30 max-w-[205px] sm:max-w-[268px] font-sans">
      <div className="rounded-2xl bg-neutral-950/45 backdrop-blur-2xl border border-white/10 shadow-xl px-3 py-2.5 sm:px-4 sm:py-3.5 space-y-1.5 sm:space-y-2">
        <div>
          <span className="block text-[9px] sm:text-[10px] font-medium tracking-[0.16em] text-neutral-400 uppercase">
            KATA RAHASIA
          </span>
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

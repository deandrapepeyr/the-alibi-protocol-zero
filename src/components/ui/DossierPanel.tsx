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
    <section className="fixed top-16 left-4 z-30 w-[calc(100%-2rem)] max-w-[272px] font-sans">
      <div className="rounded-2xl bg-neutral-950/45 backdrop-blur-2xl border border-white/10 shadow-xl px-4 py-3.5 space-y-2">
        <div>
          <span className="block text-[10px] font-medium tracking-[0.16em] text-neutral-400 uppercase">
            KATA RAHASIA
          </span>
          <div className="mt-0.5 text-2xl font-bold tracking-tight text-white leading-tight">
            {secretWord}
          </div>
        </div>

        {currentPrompt && (
          <p className="text-xs text-neutral-300/85 leading-relaxed">
            {currentPrompt}
          </p>
        )}

        {fellowSaboteurs.length > 0 && (
          <p className="pt-1.5 border-t border-white/10 text-[11px] text-red-300/90">
            <span className="text-neutral-400">Rekan: </span>
            <span className="font-semibold text-red-200">
              {fellowSaboteurs.map(getDisplayName).join(', ')}
            </span>
          </p>
        )}

        {isJoker && (
          <p className="pt-1.5 border-t border-white/10 text-[11px] text-fuchsia-300/90">
            <span className="font-semibold">Joker:</span> Pancing mereka agar mem-vote kamu keluar.
          </p>
        )}
      </div>
    </section>
  );
}

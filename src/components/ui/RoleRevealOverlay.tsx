import { ShieldCheck, Skull, Sparkles } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SubjectId } from '../../types/game';

interface RoleRevealOverlayProps {
  visible: boolean;
  localRole: PlayerRole;
  secretWord: string;
  fellowSaboteurs: SubjectId[];
  getDisplayName: (id: SubjectId) => string;
  onDismiss: () => void;
}

/**
 * Dramatic full-screen Role Reveal splash shown at the start of every match
 * so every player clearly knows whether they are CREW, SABOTEUR (Impostor), or JOKER.
 */
export function RoleRevealOverlay({
  visible,
  localRole,
  secretWord,
  fellowSaboteurs,
  getDisplayName,
  onDismiss,
}: RoleRevealOverlayProps) {
  if (!visible) return null;

  const isSaboteur = localRole === 'SABOTEUR';
  const isJoker = localRole === 'JOKER';

  return (
    <div
      onClick={() => {
        audioEngine.playUiClick();
        onDismiss();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md font-sans cursor-pointer"
    >
      {/* Subtle colored ambient glow */}
      <div
        className={`pointer-events-none absolute inset-0 ${
          isSaboteur
            ? 'bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.28)_0%,rgba(5,6,8,0.92)_68%)]'
            : isJoker
              ? 'bg-[radial-gradient(circle_at_center,rgba(192,38,211,0.26)_0%,rgba(5,6,8,0.92)_68%)]'
              : 'bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.22)_0%,rgba(5,6,8,0.92)_68%)]'
        }`}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm sm:max-w-md rounded-3xl border border-white/12 bg-neutral-950/80 backdrop-blur-2xl p-6 sm:p-8 text-center shadow-2xl space-y-5 animate-[cinematic-fade-up_0.45s_ease-out]"
      >
        {/* Role Icon */}
        <div className="flex justify-center">
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center border shadow-xl ${
              isSaboteur
                ? 'bg-red-500/20 border-red-400/50 text-red-300 shadow-red-950/60'
                : isJoker
                  ? 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-300 shadow-fuchsia-950/60'
                  : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300 shadow-emerald-950/60'
            }`}
          >
            {isSaboteur ? (
              <Skull className="w-8 h-8" />
            ) : isJoker ? (
              <Sparkles className="w-8 h-8" />
            ) : (
              <ShieldCheck className="w-8 h-8" />
            )}
          </div>
        </div>

        {/* Role Title & Objective */}
        <div className="space-y-1.5">
          <span className="block text-[10px] font-semibold tracking-[0.26em] text-neutral-400 uppercase">
            PERAN KAMU
          </span>
          <h2
            className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${
              isSaboteur
                ? 'text-red-400'
                : isJoker
                  ? 'text-fuchsia-300'
                  : 'text-emerald-300'
            }`}
          >
            {isSaboteur ? 'SABOTEUR' : isJoker ? 'JOKER' : 'CREW'}
          </h2>
          {isSaboteur && (
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-[0.2em] uppercase bg-red-500/20 border border-red-400/35 text-red-200">
              IMPOSTOR
            </span>
          )}
          <p className="pt-1 text-xs sm:text-sm text-neutral-300 leading-relaxed">
            {isSaboteur
              ? 'Kata rahasiamu berbeda dari Crew. Menyamarlah dan eliminasi mereka di kegelapan.'
              : isJoker
                ? 'Pancing pemain lain agar mencurigai dan mem-vote kamu keluar untuk menang instan!'
                : 'Beri alibi yang pas tanpa membocorkan kata rahasia, lalu temukan semua Saboteur.'}
          </p>
        </div>

        {/* Secret Word Box */}
        <div className="rounded-2xl bg-white/[0.05] border border-white/10 px-4 py-3.5 space-y-1">
          <span className="block text-[10px] font-medium tracking-[0.2em] text-neutral-400 uppercase">
            KATA RAHASIA KAMU
          </span>
          <div className="text-2xl font-bold tracking-wide text-white">
            {secretWord}
          </div>
        </div>

        {/* Fellow Saboteurs (7–12 players) */}
        {fellowSaboteurs.length > 0 && (
          <div className="text-xs text-red-200 bg-red-500/15 border border-red-400/30 rounded-xl px-3.5 py-2">
            <span className="text-red-300/80">Rekan Saboteur: </span>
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
    </div>
  );
}

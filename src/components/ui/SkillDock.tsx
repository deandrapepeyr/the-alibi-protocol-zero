import { useState } from 'react';
import { Radio, ZapOff } from 'lucide-react';
import { SUBJECT_IDS } from '../../config/subjects';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SceneMode, SubjectId } from '../../types/game';

interface SkillDockProps {
  sceneMode: SceneMode;
  localSubjectId: SubjectId;
  localRole: PlayerRole;
  turnRound: number;
  isSpectator: boolean;
  sabotageUsed: boolean;
  skipSkillUsed: boolean;
  eligibleSkipTargets: SubjectId[];
  getDisplayName: (id: SubjectId) => string;
  onTriggerGlitchScreen: () => void;
  onTriggerSignalJam: (targetId: SubjectId) => void;
}

const SEAT_ACCENTS = ['#f5b951', '#5ca8ff', '#a78bfa', '#4fd1a5', '#f46b78', '#38bdf8'];

export function SkillDock({
  sceneMode,
  localSubjectId,
  localRole,
  turnRound,
  isSpectator,
  sabotageUsed,
  skipSkillUsed,
  eligibleSkipTargets,
  getDisplayName,
  onTriggerGlitchScreen,
  onTriggerSignalJam,
}: SkillDockProps) {
  const [jamOpen, setJamOpen] = useState(false);

  if (
    isSpectator ||
    sceneMode === 'lobby' ||
    sceneMode === 'intro' ||
    sceneMode === 'wrong_vote' ||
    sceneMode === 'kill_reveal' ||
    sceneMode === 'midnight_kill' ||
    sceneMode === 'reveal'
  ) {
    return null;
  }

  const canUseSignalJam =
    localRole === 'SABOTEUR' &&
    turnRound === 2 &&
    !skipSkillUsed &&
    sceneMode === 'main' &&
    eligibleSkipTargets.length > 0;

  const canUseGlitch = !sabotageUsed;

  if (!canUseSignalJam && !canUseGlitch) {
    return null;
  }

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-30 flex flex-col items-end gap-2.5 sm:gap-3 font-sans pb-[env(safe-area-inset-bottom)]">
      {/* Floating Target Pill List for SIGNAL JAM */}
      {canUseSignalJam && jamOpen && (
        <div className="w-52 rounded-2xl bg-neutral-950/75 backdrop-blur-2xl border border-white/10 shadow-2xl p-2 space-y-1">
          <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-red-300 uppercase">
            Signal Jam Target
          </div>
          <div className="max-h-56 overflow-y-auto terminal-scroll space-y-0.5">
            {eligibleSkipTargets.map((targetId) => {
              const isSelf = targetId === localSubjectId;
              const accent = SEAT_ACCENTS[SUBJECT_IDS.indexOf(targetId) % SEAT_ACCENTS.length];
              return (
                <button
                  key={targetId}
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    onTriggerSignalJam(targetId);
                    setJamOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium text-neutral-100 hover:bg-red-500/25 hover:text-white transition-colors text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: accent }}
                    />
                    <span className="truncate">{getDisplayName(targetId)}</span>
                  </span>
                  {isSelf && (
                    <span className="text-[10px] font-semibold text-amber-300 shrink-0">
                      (YOU)
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Circular Floating Action Buttons */}
      <div className="flex items-end gap-3">
        {canUseGlitch && (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setJamOpen(false);
                onTriggerGlitchScreen();
              }}
              aria-label="Trigger Glitch"
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center bg-neutral-950/55 backdrop-blur-2xl border border-white/15 text-neutral-200 hover:bg-white/15 hover:text-white shadow-xl transition-all active:scale-95 cursor-pointer"
            >
              <ZapOff className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">
              GLITCH
            </span>
          </div>
        )}

        {canUseSignalJam && (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setJamOpen((prev) => !prev);
              }}
              aria-label="Signal Jam"
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center backdrop-blur-2xl border shadow-2xl transition-all active:scale-95 cursor-pointer ${
                jamOpen
                  ? 'bg-red-600/80 border-red-300/70 text-white shadow-[0_0_28px_rgba(239,68,68,0.55)]'
                  : 'bg-red-950/70 border-red-500/45 text-red-200 hover:bg-red-600/60 hover:text-white shadow-[0_0_22px_rgba(220,38,38,0.35)]'
              }`}
            >
              <Radio className="w-5 h-5" />
            </button>
            <span className="text-[10px] font-bold tracking-wider text-red-300 uppercase">
              JAM
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

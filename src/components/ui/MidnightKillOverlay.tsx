import { useEffect, useState } from 'react';
import { Crosshair, Skull, ZapOff } from 'lucide-react';
import { getSubjectAccentColor } from '../../config/subjects';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SceneMode, SubjectId } from '../../types/game';

interface MidnightKillOverlayProps {
  sceneMode: SceneMode;
  localRole: PlayerRole;
  getDisplayName: (id: SubjectId) => string;
  saboteurSubjectIds: SubjectId[];
  isSpectator: boolean;
  aliveSeats: SubjectId[];
  killTimer: number;
  onSelectKillTarget: (targetId: SubjectId | null) => void;
}

export function MidnightKillOverlay({
  sceneMode,
  localRole,
  getDisplayName,
  saboteurSubjectIds,
  isSpectator,
  aliveSeats,
  killTimer,
  onSelectKillTarget,
}: MidnightKillOverlayProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (sceneMode !== 'midnight_kill') {
      setPickerOpen(false);
    }
  }, [sceneMode]);

  if (sceneMode !== 'midnight_kill') return null;

  const isSaboteurHunting = localRole === 'SABOTEUR' && !isSpectator;
  const crewTargets = aliveSeats.filter((id) => !saboteurSubjectIds.includes(id));

  if (isSaboteurHunting) {
    return (
      <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-2.5 sm:gap-3 font-sans pb-[env(safe-area-inset-bottom)]">
        {/* Clean Target Picker Popover (appears on clicking the circular KILL button) */}
        {pickerOpen && (
          <div className="w-56 rounded-2xl bg-neutral-950/80 backdrop-blur-2xl border border-red-500/30 shadow-2xl p-2 space-y-1">
            <div className="flex items-center justify-between px-2.5 py-1">
              <span className="text-[10px] font-semibold tracking-wider text-red-300 uppercase">
                Eliminate Target
              </span>
              <span className="text-[10px] font-semibold text-red-400 tabular-nums">
                {killTimer}s
              </span>
            </div>
            <div className="max-h-60 overflow-y-auto terminal-scroll space-y-0.5">
              {crewTargets.map((targetId) => {
                const accent = getSubjectAccentColor(targetId);
                return (
                  <button
                    key={targetId}
                    type="button"
                    onClick={() => {
                      audioEngine.playUiConfirm();
                      setPickerOpen(false);
                      onSelectKillTarget(targetId);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-neutral-100 hover:bg-red-600/30 hover:text-white transition-colors text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: accent }}
                      />
                      <span className="truncate">{getDisplayName(targetId)}</span>
                    </span>
                    <Skull className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  </button>
                );
              })}
            </div>
            <div className="pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setPickerOpen(false);
                  onSelectKillTarget(null);
                }}
                className="w-full py-2 rounded-xl text-[11px] font-medium text-neutral-400 hover:bg-white/[0.08] hover:text-neutral-100 transition-colors cursor-pointer"
              >
                Lewati (Jangan Kill)
              </button>
            </div>
          </div>
        )}

        {/* Pulsing Crimson Circular KILL Action Button */}
        <div className="flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              setPickerOpen((prev) => !prev);
            }}
            aria-label="Midnight Kill"
            className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex flex-col items-center justify-center bg-red-600/85 hover:bg-red-500/90 border border-red-300/60 text-white shadow-[0_0_32px_rgba(239,68,68,0.65)] transition-all active:scale-95 cursor-pointer"
          >
            <span className="pointer-events-none absolute inset-0 rounded-full border-2 border-red-400/60 animate-ping" />
            <Crosshair className="w-5 h-5" />
            <span className="text-[10px] font-bold tabular-nums leading-none mt-0.5">
              {killTimer}s
            </span>
          </button>
          <span className="text-[10px] font-bold tracking-[0.16em] text-red-300 uppercase">
            KILL
          </span>
        </div>
      </div>
    );
  }

  /* ================= CREW / SPECTATOR BLACKOUT BANNER ================= */
  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md rounded-3xl bg-neutral-950/65 backdrop-blur-2xl border border-white/10 px-6 py-6 text-center shadow-2xl space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/15 text-xs font-semibold text-red-300 tabular-nums">
          <ZapOff className="w-3.5 h-3.5 animate-pulse" />
          <span>Power Failure · {killTimer}s</span>
        </div>
        <p className="text-sm sm:text-base font-medium text-neutral-200 leading-relaxed">
          Seseorang sedang diburu dalam gelap...
        </p>
      </div>
    </div>
  );
}

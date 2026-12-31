import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Radio,
  RotateCcw,
  X,
  ZapOff,
} from 'lucide-react';
import { getSubjectAccentColor } from '../../config/subjects';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SceneMode, SubjectId } from '../../types/game';

interface SkillDockProps {
  sceneMode: SceneMode;
  localSubjectId: SubjectId;
  localRole: PlayerRole;
  aliveSeats: SubjectId[];
  turnRound: number;
  isSpectator: boolean;
  sabotageUsed: boolean;
  skipSkillUsed: boolean;
  eligibleSkipTargets: SubjectId[];
  getDisplayName: (id: SubjectId) => string;
  onTriggerGlitchScreen: () => void;
  onTriggerSignalJam: (targetId: SubjectId) => void;
}

type SuspectMark = 'suspect' | 'clear';

/**
 * Disguised Neutral Notes & Covert Action Dock:
 * - Renders the EXACT same neutral button for Crew, Joker, and Impostor so
 *   nearby players can NEVER tell who the Impostor is by glancing at the screen!
 * - Everyone gets a useful private "Catatan Curiga" (mark players Suspect/Clear).
 * - Impostor covertly sees Glitch & Signal Jam tucked inside the same drawer.
 */
export function SkillDock({
  sceneMode,
  localSubjectId,
  localRole,
  aliveSeats,
  turnRound,
  isSpectator,
  sabotageUsed,
  skipSkillUsed,
  eligibleSkipTargets,
  getDisplayName,
  onTriggerGlitchScreen,
  onTriggerSignalJam,
}: SkillDockProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [jamPickerOpen, setJamPickerOpen] = useState(false);
  const [marks, setMarks] = useState<Partial<Record<SubjectId, SuspectMark>>>({});

  // Close drawer on phase transitions & reset local notes when returning to lobby
  useEffect(() => {
    if (
      sceneMode === 'lobby' ||
      sceneMode === 'intro' ||
      sceneMode === 'wrong_vote' ||
      sceneMode === 'kill_reveal' ||
      sceneMode === 'midnight_kill' ||
      sceneMode === 'reveal'
    ) {
      setDrawerOpen(false);
      setJamPickerOpen(false);
    }
    if (sceneMode === 'lobby') {
      setMarks({});
    }
  }, [sceneMode]);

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

  const canUseGlitch = localRole === 'SABOTEUR' && !sabotageUsed;
  const hasCovertSkills = canUseGlitch || canUseSignalJam;

  const otherAlivePlayers = aliveSeats.filter((id) => id !== localSubjectId);
  const hasAnyMark = Object.keys(marks).length > 0;

  const cycleMark = (targetId: SubjectId) => {
    audioEngine.playUiClick();
    setMarks((prev) => {
      const current = prev[targetId];
      const next = { ...prev };
      if (!current) {
        next[targetId] = 'suspect';
      } else if (current === 'suspect') {
        next[targetId] = 'clear';
      } else {
        delete next[targetId];
      }
      return next;
    });
  };

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-30 flex flex-col items-end gap-2.5 font-sans pb-[env(safe-area-inset-bottom)]">
      {/* Unified Neutral Drawer (Identical look for all players; Impostor skills tucked discreetly at bottom) */}
      {drawerOpen && (
        <div className="w-56 sm:w-60 rounded-2xl bg-[#0b0e16]/90 backdrop-blur-2xl border border-white/12 shadow-2xl p-2.5 space-y-2.5">
          {/* Header */}
          <div className="flex items-center justify-between px-1.5">
            <span className="text-[10px] font-semibold tracking-[0.14em] text-neutral-300 uppercase">
              Catatan Curiga
            </span>
            <div className="flex items-center gap-1">
              {hasAnyMark && (
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setMarks({});
                  }}
                  title="Reset catatan"
                  className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setDrawerOpen(false);
                  setJamPickerOpen(false);
                }}
                aria-label="Tutup catatan"
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Suspect Notes List (Available to ALL roles) */}
          <div className="max-h-44 overflow-y-auto terminal-scroll space-y-1">
            {otherAlivePlayers.length === 0 ? (
              <p className="px-2 py-2 text-[11px] text-neutral-500 italic">
                Belum ada pemain lain.
              </p>
            ) : (
              otherAlivePlayers.map((targetId) => {
                const accent = getSubjectAccentColor(targetId);
                const mark = marks[targetId];
                return (
                  <button
                    key={targetId}
                    type="button"
                    onClick={() => cycleMark(targetId)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-all cursor-pointer ${
                      mark === 'suspect'
                        ? 'bg-amber-500/15 border-amber-400/35 text-amber-100'
                        : mark === 'clear'
                          ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-100'
                          : 'bg-white/[0.03] border-white/[0.06] text-neutral-200 hover:bg-white/[0.07]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: accent }}
                      />
                      <span className="truncate font-medium">{getDisplayName(targetId)}</span>
                    </span>
                    <span className="shrink-0 flex items-center gap-1 text-[10px] font-semibold">
                      {mark === 'suspect' ? (
                        <>
                          <AlertTriangle className="w-3 h-3 text-amber-400" />
                          <span className="text-amber-300">Curiga</span>
                        </>
                      ) : mark === 'clear' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-300">Aman</span>
                        </>
                      ) : (
                        <span className="text-neutral-500">—</span>
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Covert Impostor Actions (Discreetly tucked inside drawer — zero red buttons on main screen) */}
          {hasCovertSkills && (
            <div className="pt-2 border-t border-white/10 space-y-1.5">
              <div className="px-1.5 text-[9px] font-semibold tracking-[0.14em] text-neutral-400 uppercase">
                Aksi Khusus
              </div>

              {canUseGlitch && (
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setJamPickerOpen(false);
                    setDrawerOpen(false);
                    onTriggerGlitchScreen();
                  }}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 text-xs font-medium text-neutral-200 hover:text-white transition-all cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <ZapOff className="w-3.5 h-3.5 text-neutral-300" />
                    <span>Glitch Layar</span>
                  </span>
                  <span className="text-[10px] text-neutral-400">1x</span>
                </button>
              )}

              {canUseSignalJam && (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playUiClick();
                      setJamPickerOpen((prev) => !prev);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      jamPickerOpen
                        ? 'bg-white/12 border-white/25 text-white'
                        : 'bg-white/[0.05] hover:bg-white/[0.11] border-white/10 text-neutral-200 hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Radio className="w-3.5 h-3.5 text-neutral-300" />
                      <span>Signal Jam</span>
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      {jamPickerOpen ? 'Tutup' : 'Pilih'}
                    </span>
                  </button>

                  {jamPickerOpen && (
                    <div className="max-h-36 overflow-y-auto terminal-scroll rounded-xl bg-black/40 border border-white/10 p-1 space-y-0.5">
                      {eligibleSkipTargets.map((targetId) => {
                        const isSelf = targetId === localSubjectId;
                        const accent = getSubjectAccentColor(targetId);
                        return (
                          <button
                            key={targetId}
                            type="button"
                            onClick={() => {
                              audioEngine.playUiConfirm();
                              onTriggerSignalJam(targetId);
                              setJamPickerOpen(false);
                              setDrawerOpen(false);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-neutral-200 hover:bg-white/12 hover:text-white transition-colors text-left cursor-pointer"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: accent }}
                              />
                              <span className="truncate">{getDisplayName(targetId)}</span>
                            </span>
                            {isSelf && (
                              <span className="text-[9px] font-semibold text-neutral-400 shrink-0">
                                (YOU)
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Single Identical Neutral Button for ALL Players (Crew, Joker, Impostor) */}
      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          onClick={() => {
            audioEngine.playUiClick();
            setDrawerOpen((prev) => {
              if (prev) setJamPickerOpen(false);
              return !prev;
            });
          }}
          aria-label="Catatan Curiga"
          title="Catatan Curiga"
          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center backdrop-blur-2xl border shadow-xl transition-all active:scale-95 cursor-pointer ${
            drawerOpen
              ? 'bg-white/18 border-white/35 text-white'
              : 'bg-neutral-950/55 border-white/15 text-neutral-200 hover:bg-white/12 hover:text-white'
          }`}
        >
          <ClipboardList className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <span className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">
          CATATAN
        </span>
      </div>
    </div>
  );
}

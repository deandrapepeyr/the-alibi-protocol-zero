import { LogOut, Play, ShieldAlert, ShieldCheck, Skull } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { EndingOutcome, SceneMode, SubjectId } from '../../types/game';

interface HudOverlayProps {
  sceneMode: SceneMode;
  isHost: boolean;
  lobbyPlayerCount: number;
  getDisplayName: (id: SubjectId) => string;
  spotlightTarget: SubjectId;
  cycle: number;
  turnRound: number;
  isSpectator: boolean;
  sabotageGlitchActive: boolean;
  endingOutcome: EndingOutcome | null;
  onNextRound: () => void;
  onNewProtocol: () => void;
}

export function HudOverlay({
  sceneMode,
  isHost,
  lobbyPlayerCount,
  getDisplayName,
  spotlightTarget,
  cycle,
  turnRound,
  isSpectator,
  sabotageGlitchActive,
  endingOutcome,
  onNextRound,
  onNewProtocol,
}: HudOverlayProps) {
  const isEmergency = sceneMode === 'emergency';
  const isReveal = sceneMode === 'reveal';
  const isWrongVote = sceneMode === 'wrong_vote';
  const isKillReveal = sceneMode === 'kill_reveal';
  const isCutscene = isWrongVote || isKillReveal;
  const isBlackout = sceneMode === 'midnight_kill';
  const isJokerWin = isReveal && endingOutcome?.winner === 'JOKER';
  const isFailedEnding =
    isReveal && endingOutcome !== null && endingOutcome.winner === 'SABOTEUR';

  return (
    <>
      {/* Crimson peripheral vignette during Emergency / Reveal / Blackout / Cutscenes / Sabotage */}
      {(isEmergency || isReveal || isBlackout || isCutscene || sabotageGlitchActive) && (
        <div
          className={`pointer-events-none fixed inset-0 z-10 transition-opacity duration-500 ${
            isBlackout || isKillReveal || isFailedEnding
              ? 'bg-red-950/35 shadow-[inset_0_0_190px_rgba(140,0,18,0.82)]'
              : isReveal || isWrongVote || sabotageGlitchActive
                ? 'shadow-[inset_0_0_130px_rgba(255,30,56,0.42)]'
                : 'shadow-[inset_0_0_110px_rgba(220,38,38,0.28)] animate-pulse'
          }`}
        />
      )}

      {/* Horizontal glitch tear overlay during Reveal, Kill Reveal, or Sabotage */}
      {(isReveal || isKillReveal || sabotageGlitchActive) && (
        <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
          <div className="reveal-glitch-band absolute inset-0 bg-red-500/14 mix-blend-screen" />
        </div>
      )}

      {/* Minimal Frosted Glass Top-Left Bar */}
      {sceneMode !== 'lobby' && !isCutscene && (
        <header className="pointer-events-none fixed top-3 left-3 sm:top-4 sm:left-4 z-30 flex flex-col items-start gap-1.5 sm:gap-2 font-sans">
          <div className="flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-neutral-950/45 backdrop-blur-2xl border border-white/10 shadow-xl">
            <span
              className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0 ${
                isEmergency || isReveal || isBlackout || sabotageGlitchActive
                  ? 'bg-red-500 shadow-[0_0_10px_#ff1e38] animate-ping'
                  : 'bg-amber-400 shadow-[0_0_8px_rgba(245,185,81,0.7)]'
              }`}
            />
            <span className="text-[11px] sm:text-xs font-bold tracking-[0.12em] sm:tracking-[0.14em] text-white">
              THE ALIBI
            </span>
            <span className="h-3 w-px bg-white/15" />
            <span className="text-[10px] sm:text-[11px] font-medium text-neutral-300 tabular-nums">
              C{cycle} · R{turnRound}/2
            </span>
            {isSpectator && (
              <>
                <span className="h-3 w-px bg-white/15" />
                <span className="text-[10px] font-semibold tracking-wider text-sky-300 uppercase">
                  Ghost · Spectator
                </span>
              </>
            )}
          </div>

          {isEmergency && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-950/60 backdrop-blur-2xl border border-red-500/35 text-xs font-medium text-red-200 shadow-lg">
              <ShieldAlert className="w-3.5 h-3.5 text-red-400 animate-pulse" />
              <span>Spotlight · {getDisplayName(spotlightTarget)}</span>
            </div>
          )}
        </header>
      )}

      {/* ================= ENDING REVEAL OVERLAY ================= */}
      {isReveal && endingOutcome && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 pointer-events-none font-sans">
          <div className="pointer-events-auto w-full max-w-sm sm:max-w-xl max-h-[82dvh] overflow-y-auto terminal-scroll rounded-2xl sm:rounded-3xl bg-neutral-950/75 backdrop-blur-2xl border border-white/10 p-5 sm:p-7 text-center shadow-2xl space-y-4 sm:space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] text-[11px] font-semibold tracking-[0.14em] uppercase">
                {isJokerWin ? (
                  <>
                    <Skull className="w-3.5 h-3.5 text-fuchsia-400" />
                    <span className="text-fuchsia-300">Joker Victory</span>
                  </>
                ) : endingOutcome.isCorrect ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Crew Victory</span>
                  </>
                ) : (
                  <>
                    <Skull className="w-3.5 h-3.5 text-red-400" />
                    <span className="text-red-300">Saboteur Victory</span>
                  </>
                )}
              </div>

              <h2
                className={`text-xl sm:text-2xl font-bold tracking-tight ${
                  isJokerWin
                    ? 'text-fuchsia-100'
                    : endingOutcome.isCorrect
                      ? 'text-white'
                      : 'text-red-100'
                }`}
              >
                {isJokerWin
                  ? 'Joker Wins — System Deceived'
                  : endingOutcome.isCorrect
                    ? 'Saboteur Terminated — Crew Wins'
                    : 'Innocent Eliminated — Saboteur Wins'}
              </h2>

              <p className="text-sm text-neutral-300 leading-relaxed">
                {isJokerWin ? (
                  <>
                    <span className="text-fuchsia-300 font-semibold">
                      {endingOutcome.actualJokerId
                        ? getDisplayName(endingOutcome.actualJokerId)
                        : ''}
                    </span>{' '}
                    adalah <strong className="text-white">Joker</strong> yang berhasil memancing
                    vote keluar{' '}
                    <span className="text-neutral-400">{endingOutcome.voteSummary}</span>.
                  </>
                ) : endingOutcome.isCorrect ? (
                  <>
                    Penyamaran{' '}
                    <span className="text-red-300 font-semibold">
                      {endingOutcome.actualSaboteurIds.map(getDisplayName).join(', ')}
                    </span>{' '}
                    terbongkar{' '}
                    <span className="text-neutral-400">{endingOutcome.voteSummary}</span>.
                  </>
                ) : (
                  <>
                    <span className="text-amber-300 font-semibold">
                      {getDisplayName(endingOutcome.accusedSubjectId)}
                    </span>{' '}
                    bukan Saboteur{' '}
                    <span className="text-neutral-400">{endingOutcome.voteSummary}</span>.
                  </>
                )}
              </p>
            </div>

            {/* Role & Word Summary */}
            <div className="rounded-2xl bg-white/[0.04] p-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-neutral-400">
                  Saboteur ({endingOutcome.actualSaboteurIds.length})
                </span>
                <span className="font-semibold text-red-300">
                  {endingOutcome.actualSaboteurIds.map(getDisplayName).join(', ')}
                </span>
              </div>

              {endingOutcome.actualJokerId && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-neutral-400">Joker</span>
                  <span className="font-semibold text-fuchsia-300">
                    {getDisplayName(endingOutcome.actualJokerId)}
                  </span>
                </div>
              )}

              <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-center gap-2.5 text-xs">
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-200 font-medium">
                  Crew: <strong className="text-white">{endingOutcome.crewWord}</strong>
                </span>
                <span className="px-3 py-1 rounded-full bg-red-500/15 text-red-200 font-medium">
                  Petunjuk Impostor: <strong className="text-white">{endingOutcome.saboteurWord}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              {isHost ? (
                <button
                  type="button"
                  disabled={lobbyPlayerCount < 3}
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    onNextRound();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold tracking-wider uppercase bg-gradient-to-r from-red-600 to-rose-600 text-white hover:from-red-500 hover:to-rose-500 shadow-[0_10px_28px_rgba(220,38,38,0.4)] transition-all disabled:opacity-45 disabled:from-neutral-700 disabled:to-neutral-700 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>
                    {lobbyPlayerCount < 3
                      ? `MIN. 3 PEMAIN (${lobbyPlayerCount}/3)`
                      : 'NEXT ROUND'}
                  </span>
                </button>
              ) : (
                <span className="text-xs font-medium text-neutral-300 px-3 py-2">
                  Menunggu Host memulai ronde baru...
                </span>
              )}

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onNewProtocol();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium tracking-wider uppercase bg-white/[0.06] border border-white/10 text-neutral-300 hover:bg-white/[0.12] hover:text-white transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>LOBBY</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

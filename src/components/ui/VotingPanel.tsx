import { useEffect, useState } from 'react';
import { Check, Clock, Lock, X } from 'lucide-react';
import { SUBJECT_IDS, getSubjectAccentColor } from '../../config/subjects';
import { audioEngine } from '../../lib/audioEngine';
import { SubjectId, VoteMap } from '../../types/game';

interface VotingPanelProps {
  open: boolean;
  localSubjectId: SubjectId;
  getDisplayName: (id: SubjectId) => string;
  isSpectator: boolean;
  aliveSeats: SubjectId[];
  eliminatedSubjectIds: SubjectId[];
  votes: VoteMap;
  votesRevealed: boolean;
  votingTimeLeft: number;
  resolveCountdown: number | null;
  onCastVote: (targetId: SubjectId) => void;
  onClose: () => void;
}

export function VotingPanel({
  open,
  localSubjectId,
  getDisplayName,
  isSpectator,
  aliveSeats,
  eliminatedSubjectIds,
  votes,
  votesRevealed,
  votingTimeLeft,
  resolveCountdown,
  onCastVote,
  onClose,
}: VotingPanelProps) {
  const [pendingTarget, setPendingTarget] = useState<SubjectId | null>(null);

  useEffect(() => {
    if (!open || votesRevealed) {
      setPendingTarget(null);
    }
  }, [open, votesRevealed]);

  if (!open) return null;

  const myVote = votes[localSubjectId];
  const lockedCount = aliveSeats.filter((id) => Boolean(votes[id])).length;

  const getVotersFor = (targetId: SubjectId): SubjectId[] => {
    return (Object.entries(votes) as Array<[SubjectId, SubjectId]>)
      .filter(([, votedTarget]) => votedTarget === targetId)
      .map(([voter]) => voter);
  };

  const activeCards = SUBJECT_IDS.filter(
    (id) => aliveSeats.includes(id) || eliminatedSubjectIds.includes(id)
  );

  const gridColsClass =
    activeCards.length > 6
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2';

  const isTimerUrgent = !votesRevealed && votingTimeLeft <= 10;

  return (
    <div className="fixed inset-0 z-[45] flex items-center justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-sm font-sans">
      <div className="w-full max-w-md sm:max-w-2xl lg:max-w-3xl max-h-[86dvh] flex flex-col p-4 sm:p-7 bg-neutral-950/65 backdrop-blur-2xl border border-white/10 rounded-2xl sm:rounded-3xl shadow-2xl">
        {/* Clean Minimal Header */}
        <div className="flex items-center justify-between mb-3.5 sm:mb-6 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3">
            <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-white">VOTE</h2>
            {isSpectator && (
              <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase bg-red-500/15 border border-red-400/30 text-red-300">
                SPECTATOR
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Automatic Voting Timer Pill */}
            {!votesRevealed && (
              <div
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] sm:text-xs font-mono font-semibold tabular-nums transition-colors ${
                  isTimerUrgent
                    ? 'bg-red-500/20 border-red-400/45 text-red-200 animate-pulse'
                    : 'bg-amber-500/15 border-amber-400/30 text-amber-200'
                }`}
              >
                <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>{votingTimeLeft}s</span>
              </div>
            )}

            <div className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] sm:text-xs font-mono text-neutral-200 tabular-nums">
              {lockedCount} / {aliveSeats.length}
            </div>

            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                onClose();
              }}
              aria-label="Close voting panel"
              className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full bg-white/[0.06] border border-white/10 text-neutral-300 hover:bg-white/[0.12] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Clickable Player Cards Grid */}
        <div className={`grid gap-2 sm:gap-3 overflow-y-auto terminal-scroll pr-1 flex-1 min-h-0 ${gridColsClass}`}>
          {activeCards.map((subjectId) => {
            const accent = getSubjectAccentColor(subjectId);
            const nickname = getDisplayName(subjectId);
            const initial = nickname.trim().charAt(0).toUpperCase() || '?';
            const shortCode = subjectId.replace('SUBJECT-', 'S-');

            const voters = getVotersFor(subjectId);
            const isSelected = myVote ? myVote === subjectId : pendingTarget === subjectId;
            const isSelf = subjectId === localSubjectId;
            const isElim = eliminatedSubjectIds.includes(subjectId);
            const hasLocked = Boolean(votes[subjectId]);
            const canSelect =
              !isElim && !isSelf && !isSpectator && !votesRevealed && !myVote;

            return (
              <button
                key={subjectId}
                type="button"
                disabled={!canSelect}
                onClick={() => {
                  if (!canSelect) return;
                  audioEngine.playUiClick();
                  setPendingTarget(subjectId);
                }}
                className={`group relative w-full text-left p-3 sm:p-4 rounded-xl sm:rounded-2xl border transition-all duration-200 disabled:cursor-not-allowed ${
                  isElim
                    ? 'opacity-45 border-white/5 bg-white/[0.02]'
                    : isSelected
                      ? 'border-rose-400/80 bg-rose-500/15 ring-1 ring-rose-400/35 shadow-[0_8px_28px_rgba(244,63,94,0.18)]'
                      : isSelf
                        ? 'opacity-75 border-white/10 bg-white/[0.03]'
                        : 'border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5 sm:gap-3">
                  {/* Left: Initial Avatar + Nickname */}
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <div
                      className="w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold border"
                      style={{
                        backgroundColor: isElim ? 'rgba(255,255,255,0.04)' : `${accent}22`,
                        borderColor: isElim ? 'rgba(255,255,255,0.08)' : `${accent}66`,
                        color: isElim ? '#737373' : accent,
                      }}
                    >
                      {initial}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-sm font-semibold truncate ${
                            isElim ? 'line-through text-neutral-500' : 'text-white'
                          }`}
                        >
                          {nickname}
                        </span>
                        {!isElim && isSelf && (
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold tracking-wider uppercase bg-white/[0.08] border border-white/15 text-neutral-300 shrink-0">
                            YOU
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-mono text-neutral-500">
                          {shortCode}
                        </span>
                        {isElim && (
                          <span className="text-[9px] font-semibold tracking-wider uppercase text-red-400/80">
                            ELIMINATED
                          </span>
                        )}
                        {!isElim && !votesRevealed && isSelected && (
                          <span className="text-[9px] font-semibold tracking-wider uppercase text-rose-300">
                            {myVote ? 'LOCKED PICK' : 'DIPILIH'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Inline Lock Status (Hidden) OR Large Vote Count (Revealed) */}
                  <div className="shrink-0 flex items-center gap-2">
                    {votesRevealed && !isElim && (
                      <span className="text-2xl font-bold font-mono text-white leading-none">
                        {voters.length}
                      </span>
                    )}

                    {!isElim &&
                      (hasLocked ? (
                        <span
                          title="Vote locked"
                          className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center border border-emerald-400/25"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <span
                          title="Waiting for vote"
                          className="w-2 h-2 rounded-full bg-neutral-600 mr-1.5"
                        />
                      ))}
                  </div>
                </div>

                {/* Revealed Voter Nicknames Row */}
                {votesRevealed && voters.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-white/10 text-[11px] text-neutral-300 truncate">
                    {voters.map((v) => getDisplayName(v)).join(', ')}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Clean Fully-Automatic Footer */}
        <div className="flex items-center justify-between gap-2 mt-4 pt-3.5 sm:mt-6 sm:pt-5 border-t border-white/10 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[11px] font-medium tracking-wider uppercase text-neutral-300">
            <Lock className="w-3 h-3 text-neutral-400" />
            <span>{votesRevealed ? 'REVEALED' : 'HIDDEN'}</span>
          </div>

          {votesRevealed ? (
            <span className="text-xs font-medium text-amber-200 animate-pulse tabular-nums">
              Memproses hasil dalam {resolveCountdown ?? 3}s...
            </span>
          ) : !isSpectator && !myVote && pendingTarget ? (
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                onCastVote(pendingTarget);
                setPendingTarget(null);
              }}
              className="px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide bg-gradient-to-r from-red-600 to-rose-600 text-white hover:from-red-500 hover:to-rose-500 shadow-[0_6px_20px_rgba(220,38,38,0.4)] transition-all cursor-pointer"
            >
              Kunci Vote · {getDisplayName(pendingTarget)}
            </button>
          ) : (
            <span className="text-xs text-neutral-400">
              {isSpectator
                ? 'Memantau hasil voting...'
                : myVote
                  ? `Terkunci: ${getDisplayName(myVote)} · Menunggu lainnya...`
                  : 'Ketuk nama target lalu konfirmasi'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

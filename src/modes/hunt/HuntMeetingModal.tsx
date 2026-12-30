import { FormEvent, useEffect, useRef, useState } from 'react';
import { Check, DoorOpen, Send, ShieldCheck, SkipForward, Skull } from 'lucide-react';
import { getCharacterColorPreset } from '../../config/characterColors';
import { audioEngine } from '../../lib/audioEngine';
import { LobbyPlayer, SubjectId } from '../../types/game';
import {
  HuntGameOver,
  HuntMeetingMessage,
  HuntMeetingState,
} from './useHuntGame';

interface HuntMeetingModalProps {
  meeting: HuntMeetingState | null;
  messages: HuntMeetingMessage[];
  players: LobbyPlayer[];
  deadIds: SubjectId[];
  localSubjectId: SubjectId;
  isLocalDead: boolean;
  getDisplayName: (id: SubjectId) => string;
  onSendChat: (text: string) => void;
  onCastVote: (target: SubjectId | 'SKIP') => void;
}

export function HuntMeetingModal({
  meeting,
  messages,
  players,
  deadIds,
  localSubjectId,
  isLocalDead,
  getDisplayName,
  onSendChat,
  onCastVote,
}: HuntMeetingModalProps) {
  const [draft, setDraft] = useState('');
  const [selectedTarget, setSelectedTarget] = useState<SubjectId | 'SKIP' | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    setSelectedTarget(null);
  }, [meeting?.callerId, meeting?.reason]);

  if (!meeting) return null;

  const myVote = meeting.votes[localSubjectId];
  const alivePlayers = players.filter((p) => !deadIds.includes(p.subjectId));
  const votedCount = alivePlayers.filter((p) => Boolean(meeting.votes[p.subjectId])).length;

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendChat(draft);
    setDraft('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-black/82 backdrop-blur-lg font-sans">
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-3xl border border-white/14 bg-[#0a0d16]/95 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4 border-b border-white/10 bg-red-950/25 shrink-0">
          <div className="min-w-0">
            <span className="block text-[9px] font-bold tracking-[0.22em] text-red-300 uppercase">
              {meeting.reason === 'body' ? 'DEAD BODY REPORTED' : 'EMERGENCY MEETING'}
            </span>
            <h2 className="text-sm sm:text-lg font-bold text-white truncate">
              {meeting.reason === 'body' && meeting.victimId
                ? `${getDisplayName(meeting.callerId)} menemukan ${getDisplayName(meeting.victimId)}`
                : `Dipanggil oleh ${getDisplayName(meeting.callerId)}`}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/12 text-[11px] font-bold text-neutral-200 tabular-nums">
              {votedCount}/{alivePlayers.length} Vote
            </span>
            <span
              className={`px-2.5 py-1 rounded-full font-mono text-xs font-bold tabular-nums border ${
                meeting.timeLeft <= 10
                  ? 'bg-red-500/25 border-red-400/50 text-red-200 animate-pulse'
                  : 'bg-amber-500/15 border-amber-400/40 text-amber-200'
              }`}
            >
              {meeting.timeLeft}s
            </span>
          </div>
        </div>

        {/* Ejection Result Banner */}
        {meeting.resolvedResult ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <div
              className={`w-16 h-16 rounded-full border flex items-center justify-center ${
                meeting.resolvedResult.ejectedId
                  ? meeting.resolvedResult.wasImpostor
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-red-500/20 border-red-400/50 text-red-300'
                  : 'bg-white/10 border-white/20 text-neutral-200'
              }`}
            >
              {meeting.resolvedResult.ejectedId ? (
                <Skull className="w-8 h-8" />
              ) : (
                <SkipForward className="w-8 h-8" />
              )}
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-white">
              {meeting.resolvedResult.ejectedId
                ? `${getDisplayName(meeting.resolvedResult.ejectedId)} DIKELUARKAN`
                : 'TIDAK ADA YANG DIKELUARKAN'}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300">
              {meeting.resolvedResult.reasonText}
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10 overflow-hidden">
            {/* LEFT: Voting Grid */}
            <div className="p-3.5 sm:p-5 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto terminal-scroll grid grid-cols-2 gap-2 content-start pr-0.5">
                {players.map((p) => {
                  const isDead = deadIds.includes(p.subjectId);
                  const isMe = p.subjectId === localSubjectId;
                  const color = getCharacterColorPreset(p.colorId, p.subjectId);
                  const hasVoted = Boolean(meeting.votes[p.subjectId]);
                  const isPicked = (myVote ?? selectedTarget) === p.subjectId;
                  const canPick = !isDead && !isMe && !isLocalDead && !myVote;

                  return (
                    <button
                      key={p.subjectId}
                      type="button"
                      disabled={!canPick}
                      onClick={() => {
                        audioEngine.playUiClick();
                        setSelectedTarget(p.subjectId);
                      }}
                      className={`p-2.5 rounded-2xl border text-left transition-all ${
                        isDead
                          ? 'opacity-40 border-white/[0.06] bg-white/[0.02] cursor-not-allowed'
                          : isPicked
                            ? 'border-red-400 bg-red-500/20 shadow-[0_0_16px_rgba(239,68,68,0.25)]'
                            : 'border-white/10 bg-white/[0.04] hover:border-white/25'
                      } ${canPick ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: isDead ? '#525252' : color.swatch }}
                          />
                          <span className="text-xs font-bold text-white truncate">
                            {p.nickname}
                          </span>
                        </span>
                        {isDead ? (
                          <span className="text-[8px] font-bold text-red-400 uppercase">DEAD</span>
                        ) : hasVoted ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Confirm Vote / Skip Footer */}
              {!isLocalDead && !myVote ? (
                <div className="pt-3 mt-2 border-t border-white/10 flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onCastVote('SKIP')}
                    className="px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.14] text-xs font-bold text-neutral-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>SKIP</span>
                  </button>
                  <button
                    type="button"
                    disabled={!selectedTarget}
                    onClick={() => {
                      if (selectedTarget) onCastVote(selectedTarget);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-35 cursor-pointer"
                  >
                    {selectedTarget && selectedTarget !== 'SKIP'
                      ? `VOTE ${getDisplayName(selectedTarget)}`
                      : 'PILIH TARGET'}
                  </button>
                </div>
              ) : (
                <div className="pt-3 mt-2 border-t border-white/10 text-center text-[11px] font-semibold text-emerald-300 shrink-0">
                  {isLocalDead
                    ? 'Kamu Ghost — hanya bisa memantau diskusi.'
                    : `Vote dikunci: ${myVote === 'SKIP' ? 'SKIP' : myVote ? getDisplayName(myVote) : '-'}`}
                </div>
              )}
            </div>

            {/* RIGHT: Live Meeting Chat */}
            <div className="p-3.5 sm:p-5 flex flex-col min-h-[210px] max-h-[38dvh] md:max-h-none">
              <div className="flex-1 overflow-y-auto terminal-scroll space-y-2 pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl px-3 py-2 text-xs ${
                      m.senderId === 'SYSTEM'
                        ? 'bg-amber-500/12 border border-amber-400/25 text-amber-200 text-center font-medium'
                        : 'bg-white/[0.05] text-neutral-100'
                    }`}
                  >
                    {m.senderId !== 'SYSTEM' && (
                      <span className="block text-[10px] font-bold text-amber-300 mb-0.5">
                        {m.senderName}
                      </span>
                    )}
                    <span className="break-words">{m.text}</span>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              {!isLocalDead && (
                <form onSubmit={handleSend} className="pt-2.5 mt-2 border-t border-white/10 flex gap-2 shrink-0">
                  <input
                    type="text"
                    maxLength={140}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Diskusikan siapa mencurigakan..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/12 text-xs text-white placeholder-neutral-400 focus:outline-none focus:border-amber-400/60"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs disabled:opacity-35 flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface HuntGameOverModalProps {
  gameOver: HuntGameOver | null;
  isHost: boolean;
  getDisplayName: (id: SubjectId) => string;
  onReturnToLobby: () => void;
}

export function HuntGameOverModal({
  gameOver,
  isHost,
  getDisplayName,
  onReturnToLobby,
}: HuntGameOverModalProps) {
  if (!gameOver) return null;
  const isCrewWin = gameOver.winner === 'CREW';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-lg font-sans">
      <div className="w-full max-w-md rounded-3xl border border-white/14 bg-[#0a0d16]/95 p-6 sm:p-8 text-center shadow-2xl space-y-5">
        <div
          className={`w-16 h-16 mx-auto rounded-full border flex items-center justify-center ${
            isCrewWin
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
              : 'bg-red-500/20 border-red-400/50 text-red-300'
          }`}
        >
          {isCrewWin ? <ShieldCheck className="w-8 h-8" /> : <Skull className="w-8 h-8" />}
        </div>

        <div className="space-y-1.5">
          <span className="block text-[10px] font-bold tracking-[0.26em] uppercase text-amber-300">
            PROTOCOL HUNT SELESAI
          </span>
          <h2
            className={`text-2xl sm:text-3xl font-extrabold ${
              isCrewWin ? 'text-emerald-300' : 'text-red-400'
            }`}
          >
            {isCrewWin ? 'CREW WINS!' : 'IMPOSTOR WINS!'}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-300">{gameOver.reason}</p>
        </div>

        <div className="rounded-2xl bg-white/[0.05] border border-white/10 px-4 py-3 text-xs">
          <span className="text-neutral-400">Impostor: </span>
          <strong className="text-red-300">
            {gameOver.impostorIds.map(getDisplayName).join(', ')}
          </strong>
        </div>

        <button
          type="button"
          onClick={() => {
            audioEngine.playUiConfirm();
            onReturnToLobby();
          }}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-white text-neutral-950 hover:bg-neutral-200 font-bold text-xs uppercase tracking-wider cursor-pointer"
        >
          <DoorOpen className="w-4 h-4" />
          <span>{isHost ? 'Kembali ke Lobby' : 'Keluar Room'}</span>
        </button>
      </div>
    </div>
  );
}

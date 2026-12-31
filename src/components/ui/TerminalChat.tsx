import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowUp, Clock, Lock, Vote } from 'lucide-react';
import { getSubjectAccentColor } from '../../config/subjects';
import { audioEngine } from '../../lib/audioEngine';
import { ChatMessage, SceneMode, SubjectId } from '../../types/game';

interface TerminalChatProps {
  sceneMode: SceneMode;
  localSubjectId: SubjectId;
  getDisplayName: (id: SubjectId) => string;
  isHost: boolean;
  activeTurnSubjectId: SubjectId | null;
  turnTimer: number;
  isSpectator: boolean;
  jammedSubjectId: SubjectId | null;
  votingReady: boolean;
  votingCountdown: number | null;
  messages: ChatMessage[];
  typingSubjects: SubjectId[];
  onSendMessage: (text: string) => void;
  onPlayerTyping: (isTyping: boolean) => void;
  onOpenVoting: () => void;
}

export function TerminalChat({
  sceneMode,
  localSubjectId,
  getDisplayName,
  isHost,
  activeTurnSubjectId,
  turnTimer,
  isSpectator,
  jammedSubjectId,
  votingReady,
  votingCountdown,
  messages,
  typingSubjects,
  onSendMessage,
  onPlayerTyping,
  onOpenVoting,
}: TerminalChatProps) {
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const turnInputRef = useRef<HTMLInputElement>(null);
  const wasMyTurnRef = useRef(false);

  const visible =
    sceneMode !== 'intro' &&
    sceneMode !== 'lobby' &&
    sceneMode !== 'wrong_vote' &&
    sceneMode !== 'kill_reveal';

  const isMyTurn =
    visible &&
    !isSpectator &&
    !votingReady &&
    jammedSubjectId !== localSubjectId &&
    activeTurnSubjectId === localSubjectId &&
    (sceneMode === 'main' || sceneMode === 'emergency');

  // Auto-focus input & play crisp turn chime the moment your turn starts
  useEffect(() => {
    if (isMyTurn && !wasMyTurnRef.current) {
      audioEngine.playUiConfirm();
      const focusTimer = window.setTimeout(() => {
        turnInputRef.current?.focus();
      }, 90);
      wasMyTurnRef.current = true;
      return () => window.clearTimeout(focusTimer);
    }
    if (!isMyTurn) {
      wasMyTurnRef.current = false;
    }
  }, [isMyTurn]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typingSubjects, votingReady, isMyTurn]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isMyTurn || !draft.trim()) return;
    audioEngine.playUiConfirm();
    onSendMessage(draft);
    setDraft('');
    onPlayerTyping(false);
    turnInputRef.current?.blur();
  };

  const isTimerUrgent = isMyTurn && turnTimer <= 10;

  return (
    <>
      {/* Soft ambient focus vignette behind the centered chat when it is your turn (kept below DossierPanel z-[35] so secret word stays crisp & holdable!) */}
      <div
        className={`pointer-events-none fixed inset-0 z-[25] bg-black/30 backdrop-blur-[2px] transition-opacity duration-300 ${
          isMyTurn ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Unified Morphing Luxury Frosted-Glass Chat Console:
          - Not your turn: compact read-only feed in bottom-left
          - Your turn: glides smoothly to the CENTER with full chat history + sleek auto-focused composer! */}
      <aside
        className={`fixed font-sans transition-all duration-300 ease-out pb-[env(safe-area-inset-bottom)] ${
          isMyTurn
            ? 'z-40 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 top-[42%] -translate-y-1/2 sm:top-1/2 max-w-md sm:w-[460px] mx-auto'
            : 'z-30 left-3 sm:left-4 bottom-3 sm:bottom-4 w-[calc(100%-5.25rem)] max-w-[330px] sm:w-[390px] sm:max-w-none'
        } ${
          visible
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 translate-y-6 pointer-events-none'
        }`}
      >
        <div
          className={`backdrop-blur-2xl overflow-hidden transition-all duration-300 ${
            isMyTurn
              ? 'rounded-3xl bg-[#090b11]/85 border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.06)]'
              : 'rounded-2xl bg-neutral-950/48 border border-white/10 shadow-xl'
          }`}
        >
          {/* Sleek Header */}
          <div
            className={`flex items-center justify-between px-4 py-2.5 border-b ${
              isMyTurn ? 'border-white/10 bg-white/[0.02]' : 'border-white/[0.07]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isMyTurn ? 'animate-pulse shadow-[0_0_10px_rgba(245,185,81,0.8)]' : ''
                }`}
                style={{
                  backgroundColor:
                    activeTurnSubjectId && !votingReady
                      ? getSubjectAccentColor(activeTurnSubjectId)
                      : '#a3a3a3',
                }}
              />
              <span
                className={`text-xs font-semibold truncate ${
                  isMyTurn ? 'text-white tracking-wide' : 'text-neutral-200'
                }`}
              >
                {votingReady
                  ? 'Voting Phase'
                  : jammedSubjectId
                    ? `${getDisplayName(jammedSubjectId)} jammed`
                    : isMyTurn
                      ? 'Giliran Kamu Bicara'
                      : activeTurnSubjectId
                        ? `Giliran ${getDisplayName(activeTurnSubjectId)}`
                        : 'Diskusi'}
              </span>
            </div>

            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono font-semibold tabular-nums shrink-0 ${
                isTimerUrgent
                  ? 'bg-red-500/20 text-red-200 border border-red-400/40 animate-pulse'
                  : isMyTurn
                    ? 'bg-white/[0.08] text-amber-200 border border-white/10'
                    : 'text-neutral-300'
              }`}
            >
              <Clock className="w-3 h-3 opacity-80" />
              <span>
                {votingReady
                  ? votingCountdown !== null && votingCountdown > 0
                    ? `${votingCountdown}s`
                    : 'Vote'
                  : `${turnTimer}s`}
              </span>
            </span>
          </div>

          {/* Live Scrollable Chat History (ALWAYS visible — expands slightly when centered on your turn!) */}
          <div
            ref={scrollRef}
            className={`terminal-scroll overflow-y-auto px-4 py-3 space-y-2.5 transition-all duration-300 ${
              isMyTurn ? 'h-36 sm:h-52' : 'h-28 sm:h-48'
            }`}
          >
            {messages.length === 0 && (
              <p className="text-xs text-neutral-500 italic">
                Belum ada alibi yang masuk...
              </p>
            )}

            {messages.map((msg) => {
              const isSystem = msg.sender === 'SYSTEM';
              const isSelf = msg.sender === localSubjectId;
              const senderColor = isSystem
                ? '#f87171'
                : getSubjectAccentColor(msg.sender as SubjectId);

              return (
                <div key={msg.id} className="space-y-0.5">
                  {!isSystem ? (
                    <>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: senderColor }}
                        >
                          {getDisplayName(msg.sender as SubjectId)}
                        </span>
                        {isSelf && (
                          <span className="text-[10px] font-medium text-neutral-500">
                            You
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-neutral-100/95 leading-snug break-words">
                        {msg.text}
                      </p>
                    </>
                  ) : (
                    <p
                      className={`text-[11px] leading-snug ${
                        msg.isAlert ? 'text-red-300/90 font-medium' : 'text-neutral-400'
                      }`}
                    >
                      {msg.text}
                    </p>
                  )}
                </div>
              );
            })}

            {typingSubjects.length > 0 && (
              <div className="text-[11px] text-neutral-400 animate-pulse">
                {typingSubjects.map(getDisplayName).join(', ')} sedang mengetik...
              </div>
            )}
          </div>

          {/* Sleek Composer (on your turn) OR Minimal Status Bar (when waiting/spectating) */}
          <div className={`px-3 pb-3 pt-1.5 ${isMyTurn ? 'bg-white/[0.02] border-t border-white/[0.07]' : ''}`}>
            {isSpectator ? (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] text-xs text-neutral-400">
                <Lock className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                <span>Ghost · Spectator mode</span>
              </div>
            ) : votingReady && sceneMode !== 'reveal' && sceneMode !== 'midnight_kill' ? (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-400/12 border border-amber-300/25">
                <span className="text-xs font-medium text-amber-100 truncate">
                  {votingCountdown !== null && votingCountdown > 0
                    ? `Voting dibuka dalam ${votingCountdown}...`
                    : 'Voting aktif'}
                </span>
                {(votingCountdown === null || votingCountdown <= 0 || isHost) && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playUiConfirm();
                      onOpenVoting();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white text-neutral-950 hover:bg-neutral-200 transition-colors shrink-0 cursor-pointer"
                  >
                    <Vote className="w-3 h-3" />
                    <span>{votingCountdown && votingCountdown > 0 ? 'Buka' : 'Vote'}</span>
                  </button>
                )}
              </div>
            ) : isMyTurn ? (
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 pl-3.5 pr-1.5 py-1.5 rounded-2xl bg-white/[0.07] border border-white/15 focus-within:border-white/35 focus-within:bg-white/[0.1] transition-all shadow-inner"
              >
                <input
                  ref={turnInputRef}
                  type="text"
                  autoFocus
                  enterKeyHint="send"
                  value={draft}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraft(val);
                    onPlayerTyping(val.trim().length > 0);
                  }}
                  onBlur={() => {
                    if (!draft.trim()) onPlayerTyping(false);
                  }}
                  placeholder="Tulis alibimu..."
                  className="flex-1 bg-transparent text-sm text-white placeholder-neutral-400/80 focus:outline-none min-w-0 py-1"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Kirim alibi"
                  className="w-8 h-8 rounded-xl flex items-center justify-center bg-white text-neutral-950 hover:bg-amber-200 disabled:opacity-25 disabled:hover:bg-white transition-all shrink-0 cursor-pointer shadow-sm"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] text-xs text-neutral-400">
                <Lock className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                <span className="truncate">
                  {jammedSubjectId
                    ? `Koneksi ${getDisplayName(jammedSubjectId)} terputus...`
                    : activeTurnSubjectId
                      ? `Menunggu ${getDisplayName(activeTurnSubjectId)}...`
                      : 'Chat terkunci'}
                </span>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

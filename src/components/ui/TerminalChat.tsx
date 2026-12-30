import { FormEvent, useEffect, useRef, useState } from 'react';
import { Clock, Lock, Send, Vote } from 'lucide-react';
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

  // Auto-focus centered typing input & play turn cue the instant it becomes the player's turn!
  useEffect(() => {
    if (isMyTurn && !wasMyTurnRef.current) {
      audioEngine.playUiConfirm();
      const focusTimer = window.setTimeout(() => {
        turnInputRef.current?.focus();
      }, 80);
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
  }, [messages, typingSubjects, votingReady]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isMyTurn || !draft.trim()) return;
    audioEngine.playUiConfirm();
    onSendMessage(draft);
    setDraft('');
    onPlayerTyping(false);
    turnInputRef.current?.blur();
  };

  // Latest player message shown inside the centered typing spotlight so mobile keyboard never hides context
  const latestPlayerMsg = [...messages].reverse().find((m) => m.sender !== 'SYSTEM');
  const isTimerUrgent = turnTimer <= 10;

  return (
    <>
      {/* ================= CENTERED AUTO-FOCUS TYPING SPOTLIGHT (ONLY ON YOUR TURN) ================= */}
      {isMyTurn && (
        <div className="fixed inset-x-3 top-[38%] -translate-y-1/2 sm:top-1/2 z-40 flex justify-center pointer-events-none font-sans">
          <div className="pointer-events-auto w-full max-w-md rounded-2xl sm:rounded-3xl bg-neutral-950/88 backdrop-blur-2xl border border-amber-400/50 shadow-[0_20px_70px_rgba(0,0,0,0.8),0_0_32px_rgba(245,185,81,0.2)] p-4 sm:p-5 space-y-3 animate-[cinematic-fade-up_0.25s_ease-out]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_10px_#f5b951] animate-pulse" />
                <span className="text-xs sm:text-sm font-bold tracking-wide text-amber-200 uppercase">
                  Giliran Kamu Bicara
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-mono font-bold tabular-nums ${
                  isTimerUrgent
                    ? 'bg-red-500/20 border-red-400/50 text-red-200 animate-pulse'
                    : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>{turnTimer}s</span>
              </span>
            </div>

            {latestPlayerMsg && (
              <div className="px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-xs">
                <span
                  className="font-semibold mr-1.5"
                  style={{
                    color: getSubjectAccentColor(latestPlayerMsg.sender as SubjectId),
                  }}
                >
                  {getDisplayName(latestPlayerMsg.sender as SubjectId)}:
                </span>
                <span className="text-neutral-200 break-words">{latestPlayerMsg.text}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full bg-white/[0.09] border border-amber-300/45 focus-within:border-amber-300 focus-within:bg-white/[0.12] transition-all"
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
                placeholder="Ketik alibi kamu di sini..."
                className="flex-1 bg-transparent text-sm text-white placeholder-neutral-400 focus:outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Kirim alibi"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-amber-400 text-neutral-950 hover:bg-amber-300 disabled:opacity-35 transition-all shrink-0 cursor-pointer"
              >
                <span>Kirim</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= COMPACT READ-ONLY CHAT FEED (BOTTOM-LEFT) ================= */}
      <aside
        className={`fixed left-3 sm:left-4 z-30 w-[calc(100%-5.25rem)] max-w-[330px] sm:w-[390px] sm:max-w-none font-sans transition-all duration-500 pb-[env(safe-area-inset-bottom)] ${
          isSpectator ? 'bottom-36 [@media(pointer:fine)]:bottom-4' : 'bottom-3 sm:bottom-4'
        } ${
          visible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-6 pointer-events-none'
        }`}
      >
        <div className="rounded-2xl bg-neutral-950/45 backdrop-blur-2xl border border-white/10 shadow-xl overflow-hidden">
          {/* Minimal header: active turn indicator + timer */}
          <div className="flex items-center justify-between px-3 py-2 sm:px-4 sm:py-2.5 border-b border-white/[0.07]">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    activeTurnSubjectId && !votingReady
                      ? getSubjectAccentColor(activeTurnSubjectId)
                      : '#a3a3a3',
                }}
              />
              <span className="text-xs font-medium text-neutral-200 truncate">
                {votingReady
                  ? 'Voting Phase'
                  : jammedSubjectId
                    ? `${getDisplayName(jammedSubjectId)} jammed`
                    : activeTurnSubjectId === localSubjectId
                      ? 'Giliran kamu'
                      : activeTurnSubjectId
                        ? `Giliran ${getDisplayName(activeTurnSubjectId)}`
                        : 'Diskusi'}
              </span>
            </div>

            <span className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-300 tabular-nums shrink-0">
              <Clock className="w-3.5 h-3.5 text-neutral-400" />
              <span>
                {votingReady
                  ? votingCountdown !== null && votingCountdown > 0
                    ? `${votingCountdown}s`
                    : 'Vote'
                  : `${turnTimer}s`}
              </span>
            </span>
          </div>

          {/* Clean message feed (no timestamps, no boxy borders) */}
          <div
            ref={scrollRef}
            className="terminal-scroll h-28 sm:h-48 overflow-y-auto px-3 py-2 sm:px-4 sm:py-3 space-y-2 sm:space-y-3"
          >
            {messages.length === 0 && (
              <p className="text-xs text-neutral-500 italic">
                Belum ada pesan...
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
                      className={`text-xs leading-snug ${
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

          {/* Bottom Read-Only Status Bar */}
          <div className="px-3 pb-3 pt-1">
            {isSpectator ? (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.04] text-xs text-neutral-400">
                <Lock className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                <span>Spectator mode</span>
              </div>
            ) : votingReady && sceneMode !== 'reveal' && sceneMode !== 'midnight_kill' ? (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-full bg-amber-400/15 border border-amber-300/25">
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
            ) : (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.04] text-xs text-neutral-400">
                <Lock className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                <span className="truncate">
                  {isMyTurn
                    ? 'Giliran kamu — ketik di kotak tengah'
                    : jammedSubjectId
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

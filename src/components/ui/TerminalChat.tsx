import { FormEvent, useEffect, useRef, useState } from 'react';
import { Clock, Lock, Send, Vote } from 'lucide-react';
import { SUBJECT_IDS } from '../../config/subjects';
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

const SEAT_ACCENTS = ['#f5b951', '#5ca8ff', '#a78bfa', '#4fd1a5', '#f46b78', '#38bdf8'];

function getSubjectAccent(id: SubjectId): string {
  const idx = SUBJECT_IDS.indexOf(id);
  return SEAT_ACCENTS[(idx >= 0 ? idx : 0) % SEAT_ACCENTS.length];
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

  const visible =
    sceneMode !== 'intro' &&
    sceneMode !== 'lobby' &&
    sceneMode !== 'wrong_vote' &&
    sceneMode !== 'kill_reveal';

  const isMyTurn =
    !isSpectator &&
    !votingReady &&
    jammedSubjectId !== localSubjectId &&
    activeTurnSubjectId === localSubjectId &&
    (sceneMode === 'main' || sceneMode === 'emergency');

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
  };

  return (
    <aside
      className={`fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-30 w-[calc(100%-5.25rem)] max-w-[330px] sm:w-[390px] sm:max-w-none font-sans transition-all duration-500 pb-[env(safe-area-inset-bottom)] ${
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
                    ? getSubjectAccent(activeTurnSubjectId)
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
              : getSubjectAccent(msg.sender as SubjectId);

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

        {/* Bottom Pill Input / Status Bar */}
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
          ) : isMyTurn ? (
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full bg-white/[0.08] border border-white/15 focus-within:border-amber-300/50 focus-within:bg-white/[0.1] transition-colors"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft(val);
                  onPlayerTyping(val.trim().length > 0);
                }}
                onBlur={() => {
                  if (!draft.trim()) onPlayerTyping(false);
                }}
                placeholder="Tulis alibi kamu..."
                className="flex-1 bg-transparent text-xs sm:text-[13px] text-white placeholder-neutral-400 focus:outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Kirim alibi"
                className="w-7 h-7 rounded-full flex items-center justify-center bg-white text-neutral-950 hover:bg-neutral-200 disabled:opacity-35 disabled:hover:bg-white transition-all shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.04] text-xs text-neutral-400">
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
  );
}

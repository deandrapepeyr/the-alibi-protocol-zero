import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Play,
  Plus,
  Radio,
  Settings2,
  Users,
} from 'lucide-react';
import { CATEGORY_LABELS, WordCategory } from '../../config/cases';
import {
  SUBJECT_IDS,
  getSaboteurCount,
  getTurnDurationSeconds,
} from '../../config/subjects';
import { audioEngine } from '../../lib/audioEngine';
import { ConnectionMode, LobbyPlayer, SubjectId } from '../../types/game';

interface LobbyOverlayProps {
  connectionMode: ConnectionMode;
  roomCode: string | null;
  isJoining: boolean;
  lobbyError: string | null;
  lobbyPlayers: LobbyPlayer[];
  localSubjectId: SubjectId;
  isHost: boolean;
  selectedCategory: WordCategory;
  onSelectCategory: (cat: WordCategory) => void;
  enableJokerRole: boolean;
  onToggleJokerRole: (enabled: boolean) => void;
  onCreateRoom: (nickname: string) => void;
  onJoinRoom: (code: string, nickname: string) => void;
  onLeaveRoom: () => void;
  onStartProtocol: () => void;
}

const CATEGORIES: WordCategory[] = ['all', 'food', 'social', 'popculture'];

export function LobbyOverlay({
  connectionMode,
  roomCode,
  isJoining,
  lobbyError,
  lobbyPlayers,
  localSubjectId,
  isHost,
  selectedCategory,
  onSelectCategory,
  enableJokerRole,
  onToggleJokerRole,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onStartProtocol,
}: LobbyOverlayProps) {
  const [nickname, setNickname] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [settingsExpanded, setSettingsExpanded] = useState(false);

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    audioEngine.playUiConfirm();
    onJoinRoom(joinCode, nickname);
  };

  const handleCopyCode = () => {
    if (!roomCode) return;
    audioEngine.playUiClick();
    void navigator.clipboard?.writeText(roomCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  /* ================= STATE A: SUPER CLEAN CREATE / JOIN CARD ================= */
  if (!roomCode) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center sm:justify-start p-4 sm:p-10 pointer-events-none font-sans box-border overflow-y-auto">
        <div className="pointer-events-auto relative w-full max-w-[310px] sm:max-w-[350px] rounded-2xl border border-white/12 bg-[#0a0c12]/72 p-5 sm:p-7 shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl box-border">
          {/* Minimal Connection Status Pill */}
          <span
            className={`absolute top-4 right-4 sm:top-5 sm:right-5 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase border ${
              connectionMode === 'realtime'
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                : 'border-amber-400/30 bg-amber-500/10 text-amber-300/90'
            }`}
          >
            {connectionMode === 'realtime' ? 'LIVE' : 'OFFLINE'}
          </span>

          {/* Minimal Title Block */}
          <div className="mb-5 sm:mb-7 pr-14">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[0.06em] text-white leading-none">
              THE ALIBI
            </h1>
            <p className="mt-1 text-[10px] sm:text-[11px] font-medium tracking-[0.24em] text-amber-300/80 uppercase">
              PROTOCOL ZERO
            </p>
          </div>

          <div className="space-y-3">
            {/* Single Clean Nickname Input */}
            <input
              type="text"
              maxLength={18}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Nickname"
              className="w-full px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl text-sm bg-white/[0.06] border border-white/10 text-white placeholder-neutral-400 focus:outline-none focus:border-amber-400/60 focus:bg-white/[0.09] transition-colors"
            />

            {/* Primary CREATE ROOM CTA */}
            <button
              type="button"
              disabled={isJoining}
              onClick={() => {
                audioEngine.playUiConfirm();
                onCreateRoom(nickname);
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-semibold tracking-wide bg-gradient-to-r from-red-600 to-rose-600 text-white hover:from-red-500 hover:to-rose-500 shadow-[0_10px_28px_rgba(220,38,38,0.32)] transition-all disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{isJoining ? 'Creating...' : 'CREATE ROOM'}</span>
            </button>

            {/* Compact 1-Row Join Form */}
            <form onSubmit={handleJoinSubmit} className="flex items-stretch gap-2 pt-0.5">
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4-DIGIT"
                className="min-w-0 flex-1 px-2.5 py-2 sm:py-2.5 rounded-xl text-center font-mono text-xs sm:text-sm tracking-[0.18em] bg-white/[0.05] border border-white/10 text-amber-200 placeholder-neutral-500 focus:outline-none focus:border-amber-400/60"
              />
              <button
                type="submit"
                disabled={isJoining || joinCode.length !== 4}
                className="shrink-0 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs font-semibold tracking-wider uppercase border border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 hover:border-amber-300 transition-all disabled:opacity-35"
              >
                JOIN
              </button>
            </form>

            {lobbyError && (
              <p className="text-xs text-red-300 bg-red-950/50 border border-red-500/35 rounded-lg px-3 py-2">
                {lobbyError}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ================= STATE B: COMPACT COLLAPSIBLE FREE-ROAM TERRACE HUD ================= */
  return (
    <>
      <aside className="fixed top-3 left-3 sm:top-4 sm:left-4 z-40 w-[calc(100%-4.5rem)] max-w-[275px] sm:max-w-[335px] font-sans">
        <div className="rounded-2xl border border-white/12 bg-neutral-950/60 backdrop-blur-2xl shadow-[0_16px_48px_rgba(0,0,0,0.75)] overflow-hidden">
          {/* Compact Top Bar: Back Button + Room Code + Copy + Player Count */}
          <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 sm:px-3 sm:py-2.5 border-b border-white/10 bg-black/25">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onLeaveRoom();
                }}
                title="Back to Create / Join"
                className="flex items-center gap-1 p-1.5 sm:px-2 sm:py-1.5 rounded-lg text-[11px] font-medium border border-white/10 bg-white/[0.05] text-neutral-300 hover:border-red-400/60 hover:text-red-200 hover:bg-red-950/40 transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Back</span>
              </button>

              <div className="pl-0.5 min-w-0">
                <span className="block text-[8px] sm:text-[9px] font-medium tracking-wider text-neutral-400 uppercase leading-none">
                  Room
                </span>
                <span className="font-mono text-sm sm:text-lg font-bold tracking-[0.14em] sm:tracking-[0.22em] text-amber-300 leading-tight">
                  {roomCode}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                title="Copy Room Code"
                className="p-1.5 rounded-lg border border-white/10 bg-white/[0.04] text-neutral-300 hover:border-amber-400/60 hover:text-amber-200 transition-colors shrink-0"
              >
                {copied ? (
                  <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-1 px-2 py-1 rounded-lg border border-white/10 bg-white/[0.04] text-[11px] sm:text-xs font-medium text-amber-200 shrink-0 tabular-nums">
              <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400" />
              <span>{lobbyPlayers.length}/12</span>
            </div>
          </div>

          {/* Primary Action Row: START PROTOCOL (requires >= 3 players) + HOST SETTINGS toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 p-2 sm:p-2.5">
            {isHost ? (
              <button
                type="button"
                disabled={lobbyPlayers.length < 3}
                onClick={() => {
                  audioEngine.playUiConfirm();
                  onStartProtocol();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold tracking-wide uppercase bg-gradient-to-r from-red-600 to-rose-600 text-white hover:from-red-500 hover:to-rose-500 shadow-[0_6px_20px_rgba(220,38,38,0.35)] transition-all disabled:opacity-45 disabled:from-neutral-700 disabled:to-neutral-700 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer truncate"
              >
                <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current shrink-0" />
                <span className="truncate">
                  {lobbyPlayers.length < 3
                    ? `MIN. 3 (${lobbyPlayers.length}/3)`
                    : 'START PROTOCOL'}
                </span>
              </button>
            ) : (
              <div className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-medium border border-amber-500/25 bg-black/40 text-amber-300/90 truncate">
                <Radio className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-pulse text-red-500 shrink-0" />
                <span className="truncate">Waiting Host...</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const next = !settingsExpanded;
                audioEngine.playUiToggle(next);
                setSettingsExpanded(next);
              }}
              className={`flex items-center gap-1 px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-medium border transition-colors shrink-0 ${
                settingsExpanded
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                  : 'border-white/12 bg-white/[0.04] text-neutral-300 hover:border-amber-400/45 hover:text-amber-200'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isHost ? 'Host' : 'Players'}</span>
              {settingsExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Collapsible Drawer: Presence Roster, Auto-Balance, Category, Joker */}
          {settingsExpanded && (
            <div className="px-2.5 pb-2.5 pt-2 sm:px-3 sm:pb-3 space-y-2.5 border-t border-white/10 max-h-[42dvh] overflow-y-auto terminal-scroll">
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-amber-500/20 bg-black/40 text-[11px]">
                <span className="text-neutral-400">Auto-Balance</span>
                <span className="text-amber-300 font-semibold">
                  {getSaboteurCount(Math.max(3, lobbyPlayers.length))} Saboteur ·{' '}
                  {getTurnDurationSeconds(Math.max(3, lobbyPlayers.length))}s
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1 max-h-36 overflow-y-auto terminal-scroll pr-0.5">
                {SUBJECT_IDS.map((subjectId) => {
                  const occupant = lobbyPlayers.find((p) => p.subjectId === subjectId);
                  const isMe = subjectId === localSubjectId;
                  return (
                    <div
                      key={subjectId}
                      className={`flex items-center justify-between px-2 py-1 rounded-md border text-[11px] ${
                        occupant
                          ? isMe
                            ? 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                            : 'border-white/10 bg-white/[0.04] text-neutral-200'
                          : 'border-white/5 bg-black/25 text-neutral-600'
                      }`}
                    >
                      <span className="truncate">
                        {subjectId.replace('SUBJECT-', 'S-')}
                        {occupant ? ` · ${occupant.nickname}` : ''}
                      </span>
                      {occupant?.isHost && (
                        <span className="text-[9px] font-semibold text-red-400 ml-1 shrink-0">
                          H
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {isHost && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    {CATEGORIES.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            audioEngine.playUiClick();
                            onSelectCategory(cat);
                          }}
                          className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold tracking-wide uppercase border transition-all ${
                            active
                              ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                              : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-amber-400/40'
                          }`}
                        >
                          {CATEGORY_LABELS[cat]}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !enableJokerRole;
                      audioEngine.playUiToggle(next);
                      onToggleJokerRole(next);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg border text-[11px] font-medium transition-all ${
                      enableJokerRole
                        ? 'border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-200'
                        : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/25'
                    }`}
                  >
                    <span>Enable Joker Role</span>
                    <span className="font-bold">{enableJokerRole ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Minimal Free-Roam Controls Hint Pill (bottom center, desktop) */}
      <div className="pointer-events-none fixed bottom-4 inset-x-0 z-30 hidden sm:flex justify-center font-sans">
        <div className="px-4 py-1.5 rounded-full border border-white/12 bg-black/50 backdrop-blur-md text-[11px] tracking-wide text-neutral-300">
          <span className="font-semibold text-amber-300">WASD</span> Jalan &nbsp;·&nbsp;{' '}
          <span className="font-semibold text-amber-300">Space</span> Lompat &nbsp;·&nbsp;{' '}
          <span className="font-semibold text-amber-300">E</span> Emote
        </div>
      </div>
    </>
  );
}

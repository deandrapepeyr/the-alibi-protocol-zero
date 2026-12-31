import { FormEvent, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Globe,
  HelpCircle,
  Link2,
  Lock,
  Pencil,
  Play,
  Plus,
  Radio,
  Settings2,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, WordCategory } from '../../config/cases';
import { getCharacterColorPreset } from '../../config/characterColors';
import {
  TurnTimerPreset,
  getSaboteurCount,
  getTurnDurationSeconds,
} from '../../config/subjects';
import { PublicRoomInfo } from '../../hooks/usePublicRooms';
import { audioEngine } from '../../lib/audioEngine';
import { ConnectionMode, GameMode, LobbyPlayer, SubjectId } from '../../types/game';

interface LobbyOverlayProps {
  connectionMode: ConnectionMode;
  roomCode: string | null;
  isJoining: boolean;
  isAutoReconnecting?: boolean;
  lobbyError: string | null;
  lobbyPlayers: LobbyPlayer[];
  localSubjectId: SubjectId;
  isHost: boolean;
  canCreateRoom: boolean;
  onKickPlayer: (clientId: string) => void;
  gameMode: GameMode;
  onSelectGameMode: (mode: GameMode) => void;
  selectedCategory: WordCategory;
  onSelectCategory: (cat: WordCategory) => void;
  turnTimerPreset: TurnTimerPreset;
  onSelectTurnTimerPreset: (preset: TurnTimerPreset) => void;
  enableJokerRole: boolean;
  onToggleJokerRole: (enabled: boolean) => void;
  enableRoleRevealAnim: boolean;
  onToggleRoleRevealAnim: (enabled: boolean) => void;
  isPublicRoom: boolean;
  onTogglePublicRoom: (isPublic: boolean) => void;
  matchInProgressInRoom?: boolean;
  publicRooms: PublicRoomInfo[];
  onCreateRoom: (nickname: string) => void;
  onJoinRoom: (code: string, nickname: string) => void;
  onLeaveRoom: () => void;
  onStartProtocol: () => void;
  onOpenTutorial: () => void;
  onSecretAdminTrigger?: () => void;
}

const CATEGORIES: WordCategory[] = [
  'scene',
  'words',
  'food',
  'drink',
  'hangout',
  'entertainment',
  'activity',
  'transport',
  'gadget',
  'fashion',
  'all',
];

const TIMER_PRESETS: Array<{ value: TurnTimerPreset; label: string }> = [
  { value: 30, label: '30s' },
  { value: 45, label: '45s' },
  { value: 60, label: '60s' },
  { value: 0, label: 'AUTO' },
];

const SAVED_NICKNAME_KEY = 'alibi_saved_nickname';

function loadSavedNickname(): string {
  try {
    return localStorage.getItem(SAVED_NICKNAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function LobbyOverlay({
  connectionMode,
  roomCode,
  isJoining,
  isAutoReconnecting = false,
  lobbyError,
  lobbyPlayers,
  localSubjectId,
  isHost,
  canCreateRoom,
  onKickPlayer,
  gameMode,
  onSelectGameMode,
  selectedCategory,
  onSelectCategory,
  turnTimerPreset,
  onSelectTurnTimerPreset,
  enableJokerRole,
  onToggleJokerRole,
  enableRoleRevealAnim,
  onToggleRoleRevealAnim,
  isPublicRoom,
  onTogglePublicRoom,
  matchInProgressInRoom = false,
  publicRooms,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onStartProtocol,
  onOpenTutorial,
  onSecretAdminTrigger,
}: LobbyOverlayProps) {
  const [nickname, setNickname] = useState<string>(() => loadSavedNickname());
  const [isEditingNickname, setIsEditingNickname] = useState<boolean>(
    () => loadSavedNickname().trim().length === 0
  );
  const [publicListOpen, setPublicListOpen] = useState<boolean>(false);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  const secretTapCountRef = useRef(0);
  const secretTapTimerRef = useRef<number | null>(null);

  const handleNicknameChange = (val: string) => {
    setNickname(val);
    try {
      localStorage.setItem(SAVED_NICKNAME_KEY, val);
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveNickname = () => {
    const trimmed = nickname.trim();
    if (!trimmed) return;
    audioEngine.playUiConfirm();
    setNickname(trimmed);
    try {
      localStorage.setItem(SAVED_NICKNAME_KEY, trimmed);
    } catch {
      // ignore storage errors
    }
    setIsEditingNickname(false);
  };

  const handleTitleTap = () => {
    secretTapCountRef.current += 1;
    if (secretTapTimerRef.current) {
      window.clearTimeout(secretTapTimerRef.current);
    }
    if (secretTapCountRef.current >= 7) {
      secretTapCountRef.current = 0;
      onSecretAdminTrigger?.();
      return;
    }
    secretTapTimerRef.current = window.setTimeout(() => {
      secretTapCountRef.current = 0;
    }, 2500);
  };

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

  const handleCopyInviteLink = () => {
    if (!roomCode) return;
    audioEngine.playUiConfirm();
    const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(inviteUrl);
    } else {
      const ta = document.createElement('textarea');
      ta.value = inviteUrl;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  /* ================= STATE A: SUPER CLEAN CREATE / JOIN CARD ================= */
  if (!roomCode) {
    // While auto-reconnecting on page refresh, the smooth full-screen curtain in App.tsx covers the transition
    if (isAutoReconnecting) {
      return null;
    }

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center md:justify-start p-3 sm:p-6 md:p-10 pointer-events-none font-sans box-border">
        <div className="pointer-events-auto relative w-full max-w-[280px] sm:max-w-[330px] md:max-w-[350px] max-h-[calc(100dvh-1.5rem)] overflow-y-auto terminal-scroll rounded-2xl border border-white/12 bg-[#0a0c12]/74 p-3.5 sm:p-5 md:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.75)] backdrop-blur-2xl box-border">
          {/* Minimal Connection Status Pill */}
          <span
            className={`absolute top-3 right-3 sm:top-4 sm:right-4 px-2 py-0.5 rounded-full text-[8px] sm:text-[10px] font-semibold tracking-wider uppercase border ${
              connectionMode === 'realtime'
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                : 'border-amber-400/30 bg-amber-500/10 text-amber-300/90'
            }`}
          >
            {connectionMode === 'realtime' ? 'LIVE' : 'OFFLINE'}
          </span>

          {/* Minimal Title Block (7x tap opens private Owner Monitor PIN gate) */}
          <div className="mb-3 sm:mb-5 pr-12 select-none" onClick={handleTitleTap}>
            <h1 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[0.06em] text-white leading-none">
              THE ALIBI
            </h1>
            <p className="mt-1 text-[9px] sm:text-[10px] font-medium tracking-[0.22em] text-amber-300/80 uppercase">
              PROTOCOL ZERO
            </p>
          </div>

          <div className="space-y-2 sm:space-y-2.5 md:space-y-3">
            {/* Saved Nickname Pill + Edit Button (or Input + Save when editing/empty) */}
            {!isEditingNickname && nickname.trim().length > 0 ? (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 rounded-xl bg-white/[0.05] border border-white/10">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-200 text-[11px] sm:text-xs font-bold flex items-center justify-center shrink-0">
                    {nickname.trim().charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <span className="block text-[8px] sm:text-[9px] font-medium tracking-wider text-neutral-400 uppercase leading-none">
                      Nickname
                    </span>
                    <span className="block text-xs sm:text-sm font-semibold text-white truncate mt-0.5">
                      {nickname.trim()}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setIsEditingNickname(true);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold bg-white/[0.07] border border-white/10 text-neutral-200 hover:bg-white/[0.15] hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <Pencil className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  <span>Edit</span>
                </button>
              </div>
            ) : (
              <div className="flex items-stretch gap-1.5 sm:gap-2">
                <input
                  type="text"
                  maxLength={18}
                  value={nickname}
                  onChange={(e) => handleNicknameChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveNickname();
                    }
                  }}
                  placeholder="Isi Nickname"
                  className="min-w-0 flex-1 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl text-xs sm:text-sm bg-white/[0.06] border border-white/10 text-white placeholder-neutral-400 focus:outline-none focus:border-amber-400/60 focus:bg-white/[0.09] transition-colors"
                />
                <button
                  type="button"
                  disabled={nickname.trim().length === 0}
                  onClick={handleSaveNickname}
                  className="shrink-0 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-semibold bg-white/[0.1] border border-white/15 text-amber-200 hover:bg-white/[0.18] disabled:opacity-35 transition-colors cursor-pointer"
                >
                  Save
                </button>
              </div>
            )}

            {/* Primary CREATE ROOM CTA (Locked to Dev/Owner request for now) */}
            {canCreateRoom ? (
              <div className="flex items-stretch gap-1.5 sm:gap-2">
                <button
                  type="button"
                  disabled={isJoining}
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    if (nickname.trim().length > 0) setIsEditingNickname(false);
                    onCreateRoom(nickname);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 md:py-3 rounded-xl text-[11px] sm:text-xs md:text-sm font-semibold tracking-wide bg-gradient-to-r from-red-600 to-rose-600 text-white hover:from-red-500 hover:to-rose-500 shadow-[0_10px_28px_rgba(220,38,38,0.32)] transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{isJoining ? 'Creating...' : 'CREATE ROOM'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = !isPublicRoom;
                    audioEngine.playUiToggle(next);
                    onTogglePublicRoom(next);
                  }}
                  title={isPublicRoom ? 'Room Public (muncul di daftar)' : 'Room Private (hanya via kode)'}
                  className={`shrink-0 px-2.5 sm:px-3 rounded-xl border text-[9px] sm:text-[10px] font-bold tracking-wider uppercase flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                    isPublicRoom
                      ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                      : 'border-white/12 bg-white/[0.05] text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {isPublicRoom ? <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                  <span>{isPublicRoom ? 'PUBLIC' : 'PRIVATE'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <button
                  type="button"
                  disabled
                  title="Pembuatan room saat ini dikunci — request ke Dev untuk membuka room."
                  className="w-full flex items-center justify-center gap-1.5 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-semibold tracking-wide bg-white/[0.05] border border-white/12 text-neutral-400 cursor-not-allowed"
                >
                  <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400/80" />
                  <span>CREATE ROOM (LOCKED)</span>
                </button>
                <p className="text-[9px] sm:text-[10px] text-center text-amber-200/75 leading-tight px-1">
                  Request ke Dev untuk buat room, atau Join via kode / Public Rooms.
                </p>
              </div>
            )}

            {/* Compact 1-Row Join Form */}
            <form onSubmit={handleJoinSubmit} className="flex items-stretch gap-1.5 sm:gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4-DIGIT"
                className="min-w-0 flex-1 px-2.5 py-1.5 sm:py-2.5 rounded-xl text-center font-mono text-xs sm:text-sm tracking-[0.16em] bg-white/[0.05] border border-white/10 text-amber-200 placeholder-neutral-500 focus:outline-none focus:border-amber-400/60"
              />
              <button
                type="submit"
                disabled={isJoining || joinCode.length !== 4}
                className="shrink-0 px-3.5 sm:px-5 py-1.5 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-semibold tracking-wider uppercase border border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 hover:border-amber-300 transition-all disabled:opacity-35 cursor-pointer"
              >
                JOIN
              </button>
            </form>

            {/* Dedicated Public Rooms Button (opens spacious full-screen Public Rooms browser) */}
            {connectionMode === 'realtime' && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setPublicListOpen(true);
                }}
                className="w-full flex items-center justify-between px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/[0.08] hover:bg-emerald-500/[0.15] hover:border-emerald-400/55 text-[11px] sm:text-xs font-semibold text-emerald-100 transition-all cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 sm:gap-2">
                  <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
                  <span>PUBLIC ROOMS</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tabular-nums ${
                    publicRooms.length > 0
                      ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/45'
                      : 'bg-white/[0.08] text-neutral-300'
                  }`}
                >
                  {publicRooms.length} aktif
                </span>
              </button>
            )}

            {lobbyError && (
              <p className="text-[11px] sm:text-xs text-red-300 bg-red-950/50 border border-red-500/35 rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2">
                {lobbyError}
              </p>
            )}

            {/* How to Play / Roles Trigger */}
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                onOpenTutorial();
              }}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-medium text-neutral-300 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] transition-colors cursor-pointer"
            >
              <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300" />
              <span>Cara Main &amp; Daftar Role</span>
            </button>
          </div>
        </div>

        {/* FULL-SCREEN SPACIOUS PUBLIC ROOMS BROWSER OVERLAY */}
        {publicListOpen && (
          <div className="pointer-events-auto fixed inset-0 z-50 flex flex-col bg-[#06080e]/96 backdrop-blur-2xl font-sans">
            {/* Full-Screen Header (left Back button only so top-right Audio icon never overlaps) */}
            <div className="flex items-center justify-between gap-3 px-4 py-4 pr-16 sm:px-8 sm:py-5 sm:pr-20 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiToggle(false);
                    setPublicListOpen(false);
                  }}
                  aria-label="Kembali"
                  className="w-9 h-9 rounded-full flex items-center justify-center bg-white/[0.08] border border-white/12 text-neutral-200 hover:bg-white/[0.16] hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-white">
                      PUBLIC ROOMS
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 tabular-nums shrink-0">
                      {publicRooms.length} Aktif
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 truncate">
                    Pilih room yang sedang menunggu pemain untuk langsung bergabung
                  </p>
                </div>
              </div>
            </div>

            {/* Full-Screen Scrollable Room List */}
            <div className="flex-1 overflow-y-auto terminal-scroll p-4 sm:p-8">
              <div className="max-w-3xl mx-auto">
                {publicRooms.length === 0 ? (
                  <div className="min-h-[55dvh] flex flex-col items-center justify-center text-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-emerald-500/12 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                      <Globe className="w-8 h-8" />
                    </div>
                    <div className="space-y-1 max-w-sm">
                      <h3 className="text-base sm:text-lg font-bold text-white">
                        Belum Ada Public Room Aktif
                      </h3>
                      <p className="text-xs sm:text-sm text-neutral-400">
                        {canCreateRoom
                          ? 'Jadilah yang pertama membuka room public supaya pemain lain bisa langsung ikut!'
                          : 'Pembuatan room sedang dikunci sementara. Hubungi Dev untuk meminta room baru!'}
                      </p>
                    </div>
                    {canCreateRoom ? (
                      <button
                        type="button"
                        disabled={isJoining}
                        onClick={() => {
                          audioEngine.playUiConfirm();
                          onTogglePublicRoom(true);
                          if (nickname.trim().length > 0) setIsEditingNickname(false);
                          setPublicListOpen(false);
                          onCreateRoom(nickname);
                        }}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-semibold tracking-wide bg-gradient-to-r from-red-600 to-rose-600 text-white hover:from-red-500 hover:to-rose-500 shadow-[0_10px_28px_rgba(220,38,38,0.35)] transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>CREATE PUBLIC ROOM</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white/[0.06] border border-white/12 text-amber-200">
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Request ke Dev untuk Buat Room</span>
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] divide-y divide-white/[0.08] overflow-hidden">
                    {publicRooms.map((room) => (
                      <div
                        key={room.roomCode}
                        className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 hover:bg-white/[0.05] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-amber-400/18 border border-amber-400/40 text-amber-200 text-sm font-bold flex items-center justify-center shrink-0">
                            {room.hostName.trim().charAt(0).toUpperCase() || 'H'}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm sm:text-base font-bold text-white truncate">
                                {room.hostName}
                              </span>
                              <span className="font-mono text-[11px] text-amber-300/90">
                                #{room.roomCode}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[10px] font-semibold tracking-wide uppercase text-neutral-300">
                                {CATEGORY_LABELS[room.category]}
                              </span>
                            </div>
                            <span className="block text-[11px] text-emerald-300/80 mt-0.5">
                              Menunggu pemain...
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-xs font-semibold text-neutral-200 tabular-nums">
                            <Users className="w-3.5 h-3.5 text-emerald-400" />
                            {room.playerCount}/{room.maxPlayers}
                          </span>

                          <button
                            type="button"
                            disabled={isJoining}
                            onClick={() => {
                              audioEngine.playUiConfirm();
                              if (nickname.trim().length > 0) setIsEditingNickname(false);
                              setPublicListOpen(false);
                              onJoinRoom(room.roomCode, nickname);
                            }}
                            className="px-4 sm:px-5 py-2 rounded-xl text-xs font-bold tracking-wider uppercase bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-500 hover:to-teal-500 shadow-[0_6px_18px_rgba(16,185,129,0.28)] transition-all disabled:opacity-45 cursor-pointer"
                          >
                            JOIN
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ================= STATE B: ULTRA-SLIM SINGLE-ROW FLOATING PILL + MODAL HOST SHEET ================= */
  return (
    <>
      {/* Single-row ultra-slim top pill — never blocks the 3D camera */}
      <aside className="fixed top-3 left-3 right-12 sm:top-4 sm:left-4 sm:right-auto z-40 flex items-center pointer-events-none font-sans">
        <div className="pointer-events-auto inline-flex items-center gap-1.5 sm:gap-2 px-2 py-1.5 sm:px-2.5 sm:py-1.5 rounded-full border border-white/12 bg-neutral-950/55 backdrop-blur-2xl shadow-xl max-w-full">
          {/* Back icon */}
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onLeaveRoom();
            }}
            title="Keluar Room"
            aria-label="Back to Create / Join"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-white/[0.06] text-neutral-300 hover:bg-red-500/20 hover:text-red-200 transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>

          {/* Tap-to-copy Room Code */}
          <button
            type="button"
            onClick={handleCopyCode}
            title="Salin Room Code"
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.1] transition-colors shrink-0 cursor-pointer"
          >
            <span className="font-mono text-xs sm:text-sm font-bold tracking-[0.14em] text-amber-300">
              {roomCode}
            </span>
            {copied ? (
              <Check className="w-3 h-3 text-emerald-400" />
            ) : (
              <Copy className="w-3 h-3 text-neutral-400" />
            )}
          </button>

          {/* One-Tap Copy Direct Invite Link */}
          <button
            type="button"
            onClick={handleCopyInviteLink}
            title="Salin Link Undangan Room"
            aria-label="Salin Link Undangan Room"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-semibold transition-all shrink-0 cursor-pointer ${
              copiedLink
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border-white/10 bg-white/[0.05] text-sky-200 hover:bg-sky-500/20 hover:border-sky-400/40'
            }`}
          >
            {copiedLink ? (
              <Check className="w-3 h-3 text-emerald-400 shrink-0" />
            ) : (
              <Link2 className="w-3 h-3 shrink-0" />
            )}
            <span className="hidden sm:inline">{copiedLink ? 'Tersalin!' : 'Link'}</span>
          </button>

          {/* Player Count */}
          <div className="inline-flex items-center gap-1 px-1.5 text-[11px] font-medium text-neutral-300 tabular-nums shrink-0">
            <Users className="w-3 h-3 text-amber-400" />
            <span>{lobbyPlayers.length}/12</span>
          </div>

          <span className="h-4 w-px bg-white/12 shrink-0" />

          {/* Start / Waiting Pill */}
          {isHost ? (
            <button
              type="button"
              disabled={lobbyPlayers.length < 3}
              onClick={() => {
                audioEngine.playUiConfirm();
                onStartProtocol();
              }}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-full text-[10px] sm:text-xs font-semibold tracking-wide uppercase bg-gradient-to-r from-red-600 to-rose-600 text-white hover:from-red-500 hover:to-rose-500 shadow-[0_4px_16px_rgba(220,38,38,0.35)] transition-all disabled:opacity-45 disabled:from-neutral-700 disabled:to-neutral-700 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              <Play className="w-3 h-3 fill-current shrink-0" />
              <span>
                {lobbyPlayers.length < 3
                  ? `MIN 3 (${lobbyPlayers.length}/3)`
                  : 'START'}
              </span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-xs font-medium text-amber-300/90 shrink-0">
              <Radio className="w-3 h-3 animate-pulse text-red-400" />
              <span className="hidden sm:inline">
                {matchInProgressInRoom ? 'In-Game · Auto Join' : 'Waiting Host'}
              </span>
            </span>
          )}

          {/* How to Play quick icon */}
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onOpenTutorial();
            }}
            title="Cara Main & Daftar Role"
            aria-label="How to play"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-white/[0.06] text-neutral-300 hover:bg-white/[0.12] hover:text-amber-200 transition-colors shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>

          {/* Settings / Players Modal Trigger */}
          <button
            type="button"
            onClick={() => {
              const next = !settingsExpanded;
              audioEngine.playUiToggle(next);
              setSettingsExpanded(next);
            }}
            title={isHost ? 'Pengaturan Host & Pemain' : 'Daftar Pemain'}
            aria-label="Room settings and players"
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              settingsExpanded
                ? 'bg-amber-400/25 text-amber-200 border border-amber-400/50'
                : 'bg-white/[0.06] text-neutral-300 hover:bg-white/[0.12] hover:text-white'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Floating Toast when Invite Link is copied */}
      {copiedLink && (
        <div className="pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full border border-emerald-400/50 bg-neutral-950/90 text-[11px] font-semibold text-emerald-200 shadow-2xl backdrop-blur-xl whitespace-nowrap">
          ✓ Link undangan Room #{roomCode} tersalin — kirim ke teman!
        </div>
      )}

      {/* Late-Joiner Waiting Queue Banner (shown while room is currently in-game) */}
      {matchInProgressInRoom && !isHost && (
        <div className="pointer-events-none fixed top-14 left-3 sm:top-16 sm:left-4 z-40 max-w-[290px] sm:max-w-md font-sans">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border border-amber-400/45 bg-neutral-950/85 backdrop-blur-xl shadow-xl">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
            <div className="text-[11px] leading-snug text-amber-100">
              <strong className="font-bold text-amber-300">Game sedang berlangsung.</strong>{' '}
              Santai dulu di Lobby — kamu otomatis ikut saat <strong>Next Round</strong>!
            </div>
          </div>
        </div>
      )}

      {/* Clean Centered Modal Sheet for Host Settings & Player List (never collides with joystick) */}
      {settingsExpanded && (
        <div
          onClick={() => {
            audioEngine.playUiToggle(false);
            setSettingsExpanded(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm font-sans"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[330px] sm:max-w-[380px] max-h-[82dvh] flex flex-col rounded-2xl border border-white/12 bg-neutral-950/85 backdrop-blur-2xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">
                  {isHost ? 'Host Settings & Players' : 'Players in Room'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiToggle(false);
                  setSettingsExpanded(false);
                }}
                aria-label="Close settings"
                className="w-7 h-7 rounded-full flex items-center justify-center bg-white/[0.06] text-neutral-300 hover:bg-white/[0.14] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-4 space-y-3.5 overflow-y-auto terminal-scroll">
              {/* Direct Invite Link Card */}
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  copiedLink
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-sky-400/35 bg-sky-500/12 text-sky-100 hover:bg-sky-500/20'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  {copiedLink ? (
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Link2 className="w-4 h-4 text-sky-300 shrink-0" />
                  )}
                  <span className="truncate">
                    {copiedLink ? 'Link Undangan Tersalin!' : 'Salin Link Langsung ke Room'}
                  </span>
                </span>
                <span className="font-mono text-[10px] text-amber-300 shrink-0">
                  ?room={roomCode}
                </span>
              </button>

              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
                <span className="text-neutral-400">Auto-Balance</span>
                <span className="text-amber-300 font-semibold">
                  {getSaboteurCount(Math.max(3, lobbyPlayers.length))} Impostor ·{' '}
                  {getTurnDurationSeconds(Math.max(3, lobbyPlayers.length), turnTimerPreset)}s
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">
                  Pemain ({lobbyPlayers.length}/12)
                </span>
                <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto terminal-scroll pr-0.5">
                  {lobbyPlayers.map((occupant) => {
                    const isMe = occupant.subjectId === localSubjectId;
                    const occColor = getCharacterColorPreset(occupant.colorId, occupant.subjectId);
                    return (
                      <div
                        key={occupant.clientId}
                        className={`flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl border text-xs ${
                          isMe
                            ? 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                            : 'border-white/10 bg-white/[0.04] text-neutral-200'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                            style={{ backgroundColor: occColor.swatch }}
                          />
                          <span className="truncate font-medium">{occupant.nickname}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 shrink-0">
                          {occupant.isHost && (
                            <span className="text-[9px] font-bold text-red-400">
                              HOST
                            </span>
                          )}
                          {occupant.isSimulated && (
                            <span className="text-[8px] font-bold text-neutral-400">
                              BOT
                            </span>
                          )}
                          {isHost && !isMe && (
                            <button
                              type="button"
                              title={`Kick ${occupant.nickname}`}
                              aria-label={`Kick ${occupant.nickname}`}
                              onClick={() => {
                                audioEngine.playUiClick();
                                onKickPlayer(occupant.clientId);
                              }}
                              className="w-5 h-5 rounded-md flex items-center justify-center bg-red-500/15 border border-red-500/35 text-red-300 hover:bg-red-500/30 hover:text-white transition-colors cursor-pointer"
                            >
                              <UserX className="w-3 h-3" />
                            </button>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {isHost && (
                <div className="space-y-3 pt-1 border-t border-white/10">
                  {/* Game Mode Switcher: ALIBI (Table Discussion) vs HUNT (3D Free-Roam Map) */}
                  <div className="space-y-1.5">
                    <span className="block text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">
                      Mode Permainan
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playUiClick();
                          onSelectGameMode('alibi');
                        }}
                        className={`px-2.5 py-2 rounded-xl text-left border transition-all cursor-pointer ${
                          gameMode === 'alibi'
                            ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                            : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-amber-400/40'
                        }`}
                      >
                        <span className="block text-[11px] font-bold tracking-wide uppercase">
                          ALIBI
                        </span>
                        <span className="block text-[9px] text-neutral-300/75 mt-0.5">
                          Diskusi Meja &amp; Kata
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playUiClick();
                          onSelectGameMode('hunt');
                        }}
                        className={`px-2.5 py-2 rounded-xl text-left border transition-all cursor-pointer ${
                          gameMode === 'hunt'
                            ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                            : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-sky-400/40'
                        }`}
                      >
                        <span className="flex items-center gap-1 text-[11px] font-bold tracking-wide uppercase">
                          <span>HUNT</span>
                          <span className="px-1 py-0.2 rounded bg-sky-400/25 text-[8px] text-sky-200">
                            BETA
                          </span>
                        </span>
                        <span className="block text-[9px] text-neutral-300/75 mt-0.5">
                          Free-Roam 6 Ruangan
                        </span>
                      </button>
                    </div>
                  </div>

                  {gameMode === 'alibi' && (
                  <div className="space-y-1.5">
                    <span className="block text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">
                      Kategori Soal
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CATEGORIES.map((cat) => {
                        const active = selectedCategory === cat;
                        const isMainMode = cat === 'scene' || cat === 'words';
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              audioEngine.playUiClick();
                              onSelectCategory(cat);
                            }}
                            className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold tracking-wide uppercase border transition-all cursor-pointer ${
                              isMainMode ? 'col-span-2' : ''
                            } ${
                              active
                                ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-amber-400/40'
                            }`}
                          >
                            {CATEGORY_LABELS[cat]}
                            {cat === 'scene'
                              ? ' (2.880 KOMBINASI)'
                              : cat === 'words'
                                ? ' (112 KATA · 8 KATEGORI)'
                                : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  )}

                  {/* Turn Timer Selector */}
                  <div className="space-y-1.5">
                    <span className="block text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">
                      Durasi Chat per Giliran
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {TIMER_PRESETS.map((opt) => {
                        const active = turnTimerPreset === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              audioEngine.playUiClick();
                              onSelectTurnTimerPreset(opt.value);
                            }}
                            className={`py-1.5 rounded-xl text-[11px] font-semibold tracking-wide uppercase border transition-all cursor-pointer ${
                              active
                                ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-amber-400/40'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !isPublicRoom;
                      audioEngine.playUiToggle(next);
                      onTogglePublicRoom(next);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      isPublicRoom
                        ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/25'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {isPublicRoom ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>Public Room</span>
                    </span>
                    <span className="font-bold">{isPublicRoom ? 'PUBLIC' : 'PRIVATE'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !enableJokerRole;
                      audioEngine.playUiToggle(next);
                      onToggleJokerRole(next);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      enableJokerRole
                        ? 'border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-200'
                        : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/25'
                    }`}
                  >
                    <span>Enable Joker Role</span>
                    <span className="font-bold">{enableJokerRole ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !enableRoleRevealAnim;
                      audioEngine.playUiToggle(next);
                      onToggleRoleRevealAnim(next);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      enableRoleRevealAnim
                        ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                        : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/25'
                    }`}
                  >
                    <span>Animasi Card Role</span>
                    <span className="font-bold">{enableRoleRevealAnim ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Desktop-only Free-Roam Controls Hint (NEVER shown on touch/mobile devices) */}
      <div className="pointer-events-none fixed bottom-4 inset-x-0 z-30 hidden [@media(pointer:fine)]:flex justify-center font-sans">
        <div className="px-4 py-1.5 rounded-full border border-white/12 bg-black/50 backdrop-blur-md text-[11px] tracking-wide text-neutral-300">
          <span className="font-semibold text-amber-300">WASD</span> Jalan &nbsp;·&nbsp;{' '}
          <span className="font-semibold text-amber-300">Space</span> Lompat &nbsp;·&nbsp;{' '}
          <span className="font-semibold text-amber-300">E</span> Emote
        </div>
      </div>
    </>
  );
}

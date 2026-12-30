import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCheck,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FastForward,
  FlaskConical,
  Ghost,
  Lock,
  LogIn,
  Monitor,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Skull,
  Smartphone,
  Sparkles,
  Terminal,
  Trash2,
  UserPlus,
  Users,
  UserX,
  Vote,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { WordPairCase } from '../../config/cases';
import { getCharacterColorPreset } from '../../config/characterColors';
import { OnlinePlayerInfo } from '../../hooks/useGlobalPresence';
import { audioEngine } from '../../lib/audioEngine';
import {
  ConnectionMode,
  LobbyPlayer,
  PlayerRole,
  SceneMode,
  SubjectId,
} from '../../types/game';

export type DevScenarioAction =
  | 'open_voting'
  | 'auto_vote_bots'
  | 'dismiss_reveal'
  | 'sabotage_glitch'
  | 'midnight_kill'
  | 'wrong_vote'
  | 'crew_win'
  | 'impostor_win'
  | 'joker_win'
  | 'skip_turn'
  | 'toggle_ghost'
  | 'next_round'
  | 'return_lobby';

interface AdminMonitorModalProps {
  open: boolean;
  isAuthorized: boolean;
  connectionMode: ConnectionMode;
  onlinePlayers: OnlinePlayerInfo[];
  localClientId: string;
  onAuthorize: (pin: string) => boolean;
  onClose: () => void;
  // Live Match & Room Telemetry
  roomCode: string | null;
  sceneMode: SceneMode;
  lobbyPlayers: LobbyPlayer[];
  localSubjectId: SubjectId;
  activeCase: WordPairCase;
  saboteurSubjectIds: SubjectId[];
  jokerSubjectId: SubjectId | null;
  eliminatedSubjectIds: SubjectId[];
  activeTurnSubjectId: SubjectId | null;
  turnTimer: number;
  turnRound: number;
  cycle: number;
  roleRevealVisible: boolean;
  // Owner-Only Dev Sandbox Controls
  totalPlayersInRoom: number;
  devBotCount: number;
  devForcedRole: PlayerRole | null;
  isSpectator: boolean;
  onSetDevForcedRole: (role: PlayerRole | null) => void;
  onCreateTestRoom: () => void;
  onJoinRoomByCode: (code: string) => void;
  onAddBots: (count: number) => void;
  onClearBots: () => void;
  onKickPlayer: (clientId: string) => void;
  onStartProtocol: (skipIntro?: boolean) => void;
  onTriggerScenario: (action: DevScenarioAction) => void;
}

function formatDuration(joinedAt: number, nowMs: number): string {
  const sec = Math.max(0, Math.floor((nowMs - joinedAt) / 1000));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins}m ${sec % 60}s`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

const SCENE_BADGE_MAP: Record<SceneMode, { label: string; cls: string }> = {
  lobby: { label: 'LOBBY', cls: 'bg-slate-800 text-slate-200 border-slate-600' },
  intro: { label: 'INTRO', cls: 'bg-indigo-950 text-indigo-200 border-indigo-500/60' },
  main: { label: 'DISKUSI', cls: 'bg-emerald-950 text-emerald-200 border-emerald-500/60' },
  emergency: { label: 'EMERGENCY', cls: 'bg-red-950 text-red-200 border-red-500/70' },
  wrong_vote: { label: 'WRONG VOTE', cls: 'bg-amber-950 text-amber-200 border-amber-500/70' },
  midnight_kill: { label: 'MIDNIGHT KILL', cls: 'bg-rose-950 text-rose-200 border-rose-500/70' },
  kill_reveal: { label: 'KILL REVEAL', cls: 'bg-rose-950 text-rose-200 border-rose-500/70' },
  reveal: { label: 'ENDING REVEAL', cls: 'bg-purple-950 text-purple-200 border-purple-500/70' },
};

export function AdminMonitorModal({
  open,
  isAuthorized,
  connectionMode,
  onlinePlayers,
  localClientId,
  onAuthorize,
  onClose,
  roomCode,
  sceneMode,
  lobbyPlayers,
  localSubjectId,
  activeCase,
  saboteurSubjectIds,
  jokerSubjectId,
  eliminatedSubjectIds,
  activeTurnSubjectId,
  turnTimer,
  turnRound,
  cycle,
  roleRevealVisible,
  totalPlayersInRoom,
  devBotCount,
  devForcedRole,
  isSpectator,
  onSetDevForcedRole,
  onCreateTestRoom,
  onJoinRoomByCode,
  onAddBots,
  onClearBots,
  onKickPlayer,
  onStartProtocol,
  onTriggerScenario,
}: AdminMonitorModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [activeTab, setActiveTab] = useState<'monitor' | 'sandbox'>('sandbox');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'In-Game' | 'Lobby' | 'Home'>('ALL');
  const [showSecrets, setShowSecrets] = useState(true);
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Tick every 1s while open so live session durations stay crisp & accurate
  useEffect(() => {
    if (!open || !isAuthorized) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, isAuthorized]);

  const filteredOnlinePlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return onlinePlayers.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.nickname.toLowerCase().includes(q) ||
        (p.roomCode && p.roomCode.toLowerCase().includes(q)) ||
        p.device.toLowerCase().includes(q)
      );
    });
  }, [onlinePlayers, searchQuery, statusFilter]);

  const groupedRooms = useMemo(() => {
    const map = new Map<string, OnlinePlayerInfo[]>();
    for (const p of onlinePlayers) {
      if (!p.roomCode) continue;
      const arr = map.get(p.roomCode) ?? [];
      arr.push(p);
      map.set(p.roomCode, arr);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [onlinePlayers]);

  if (!open) return null;

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ok = onAuthorize(pinInput.trim());
    if (ok) {
      audioEngine.playUiConfirm();
      setPinError(false);
      setPinInput('');
    } else {
      audioEngine.playUiClick();
      setPinError(true);
    }
  };

  const handleCopyRoomCode = () => {
    if (!roomCode) return;
    audioEngine.playUiClick();
    void navigator.clipboard?.writeText(roomCode);
    setCopiedRoom(true);
    window.setTimeout(() => setCopiedRoom(false), 1500);
  };

  const inGameCount = onlinePlayers.filter((p) => p.status === 'In-Game').length;
  const lobbyCount = onlinePlayers.filter((p) => p.status === 'Lobby').length;
  const mobileCount = onlinePlayers.filter((p) => p.device === 'Mobile').length;
  const desktopCount = onlinePlayers.length - mobileCount;
  const remainingSlots = Math.max(0, 12 - totalPlayersInRoom);
  const isInMatch = sceneMode !== 'lobby';
  const sceneBadge = SCENE_BADGE_MAP[sceneMode] ?? SCENE_BADGE_MAP.lobby;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-black/85 font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl border border-slate-700 bg-[#0c1018] text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.95)] overflow-hidden"
      >
        {/* ================= SOLID HIGH-CONTRAST HEADER ================= */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-[#121826] border-b border-slate-700/90 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/20 border border-emerald-500/50 flex items-center justify-center shrink-0">
              <Terminal className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-white tracking-wide">
                  OWNER DEV CONSOLE
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                    connectionMode === 'realtime'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                      : 'bg-amber-950 text-amber-300 border-amber-500/50'
                  }`}
                >
                  {connectionMode === 'realtime' ? (
                    <Wifi className="w-3 h-3" />
                  ) : (
                    <WifiOff className="w-3 h-3" />
                  )}
                  <span>{connectionMode === 'realtime' ? 'LIVE' : 'LOCAL'}</span>
                </span>
                {isAuthorized && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${sceneBadge.cls}`}
                  >
                    {sceneBadge.label}
                  </span>
                )}
              </div>
              {isAuthorized && (
                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                  {roomCode ? (
                    <button
                      type="button"
                      onClick={handleCopyRoomCode}
                      className="inline-flex items-center gap-1 font-mono text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      <span>Room #{roomCode}</span>
                      <Copy className="w-3 h-3" />
                      {copiedRoom && <span className="text-emerald-400 text-[10px]">Copied!</span>}
                    </button>
                  ) : (
                    <span>Belum masuk room</span>
                  )}
                  <span>·</span>
                  <span className="tabular-nums">{onlinePlayers.length} online</span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close monitor"
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-800 border border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isAuthorized ? (
          /* ================= SOLID PIN GATE ================= */
          <form onSubmit={handlePinSubmit} className="p-6 space-y-4 bg-[#0c1018]">
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#141b2a] border border-slate-700 text-xs text-slate-200">
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Masukkan Owner PIN untuk membuka Live Monitor &amp; Dev Sandbox.</span>
            </div>

            <input
              type="password"
              autoFocus
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              placeholder="Masukkan Owner PIN..."
              className="w-full px-4 py-3 rounded-xl text-sm bg-[#161e2e] border border-slate-600 text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
            />

            {pinError && (
              <p className="text-xs font-semibold text-red-400 bg-red-950 border border-red-700 rounded-lg px-3 py-2">
                PIN salah. Akses ditolak.
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl text-xs font-bold tracking-wider uppercase bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              Unlock Dev Console
            </button>
          </form>
        ) : (
          <>
            {/* ================= TAB BAR ================= */}
            <div className="grid grid-cols-2 gap-2 px-4 py-2.5 bg-[#0f1420] border-b border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setActiveTab('monitor');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  activeTab === 'monitor'
                    ? 'bg-emerald-600 border-emerald-400 text-white shadow-md'
                    : 'bg-[#161e2e] border-slate-700 text-slate-300 hover:bg-[#1d273b] hover:text-white'
                }`}
              >
                <Activity className="w-4 h-4" />
                <span>Live Monitor ({onlinePlayers.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setActiveTab('sandbox');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  activeTab === 'sandbox'
                    ? 'bg-amber-500 border-amber-300 text-slate-950 shadow-md'
                    : 'bg-[#161e2e] border-slate-700 text-slate-300 hover:bg-[#1d273b] hover:text-white'
                }`}
              >
                <FlaskConical className="w-4 h-4" />
                <span>Dev Sandbox</span>
              </button>
            </div>

            {activeTab === 'monitor' ? (
              /* ================= TAB 1: HIGH-CONTRAST LIVE MONITOR ================= */
              <div className="p-4 space-y-4 overflow-y-auto terminal-scroll bg-[#0c1018]">
                {/* 4 Solid KPI Telemetry Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#131a29] border border-emerald-500/40">
                    <span className="block text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                      Online Now
                    </span>
                    <span className="block text-2xl font-extrabold text-white tabular-nums mt-0.5">
                      {onlinePlayers.length}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#131a29] border border-amber-500/40">
                    <span className="block text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                      Active Rooms
                    </span>
                    <span className="block text-2xl font-extrabold text-white tabular-nums mt-0.5">
                      {groupedRooms.length}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#131a29] border border-rose-500/40">
                    <span className="block text-[10px] font-bold text-rose-400 uppercase tracking-wider">
                      In-Game / Lobby
                    </span>
                    <span className="block text-2xl font-extrabold text-white tabular-nums mt-0.5">
                      {inGameCount}
                      <span className="text-sm font-semibold text-slate-400"> / {lobbyCount}</span>
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#131a29] border border-sky-500/40">
                    <span className="block text-[10px] font-bold text-sky-400 uppercase tracking-wider">
                      PC / Mobile
                    </span>
                    <span className="block text-2xl font-extrabold text-white tabular-nums mt-0.5">
                      {desktopCount}
                      <span className="text-sm font-semibold text-slate-400"> / {mobileCount}</span>
                    </span>
                  </div>
                </div>

                {/* Active Rooms Breakdown (with Quick Join!) */}
                {groupedRooms.length > 0 && (
                  <div className="rounded-xl bg-[#131a29] border border-slate-700 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Active Rooms ({groupedRooms.length})
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Klik Join untuk langsung masuk room
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {groupedRooms.map(([code, members]) => {
                        const isPlaying = members.some((m) => m.status === 'In-Game');
                        const isCurrentRoom = roomCode === code;
                        return (
                          <div
                            key={code}
                            className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#1a2235] border border-slate-600/80"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-amber-300">
                                  #{code}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                                    isPlaying
                                      ? 'bg-rose-950 text-rose-200 border-rose-500/60'
                                      : 'bg-emerald-950 text-emerald-200 border-emerald-500/60'
                                  }`}
                                >
                                  {isPlaying ? 'IN-GAME' : 'LOBBY'}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-300 truncate mt-0.5">
                                {members.length}/12 · {members.map((m) => m.nickname).join(', ')}
                              </p>
                            </div>
                            {isCurrentRoom ? (
                              <span className="px-2 py-1 rounded-lg bg-emerald-950 border border-emerald-500/60 text-[10px] font-bold text-emerald-300 shrink-0">
                                HERE
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  audioEngine.playUiConfirm();
                                  onJoinRoomByCode(code);
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                              >
                                <LogIn className="w-3 h-3" />
                                <span>Join</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Search & Status Filter Bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nickname / kode room..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-[#141c2c] border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    {(['ALL', 'In-Game', 'Lobby', 'Home'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          audioEngine.playUiClick();
                          setStatusFilter(st);
                        }}
                        className={`px-2.5 py-2 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                          statusFilter === st
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : 'bg-[#141c2c] border-slate-700 text-slate-300 hover:bg-[#1c263b]'
                        }`}
                      >
                        {st === 'ALL' ? 'Semua' : st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Players List */}
                <div className="rounded-xl bg-[#131a29] border border-slate-700 overflow-hidden">
                  <div className="flex items-center justify-between px-3.5 py-2 bg-[#182135] border-b border-slate-700 text-[11px] font-bold text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Daftar Pemain Online ({filteredOnlinePlayers.length})</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 font-normal">
                      <Clock className="w-3 h-3" />
                      <span>Live Uptime</span>
                    </span>
                  </div>

                  {filteredOnlinePlayers.length === 0 ? (
                    <p className="text-center text-xs text-slate-400 py-8">
                      Tidak ada pemain yang cocok dengan filter.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-800 max-h-60 overflow-y-auto terminal-scroll">
                      {filteredOnlinePlayers.map((player) => {
                        const isMe = player.clientId === localClientId;
                        const statusBadge =
                          player.status === 'In-Game'
                            ? 'bg-rose-950 text-rose-200 border-rose-500/60'
                            : player.status === 'Lobby'
                              ? 'bg-amber-950 text-amber-200 border-amber-500/60'
                              : 'bg-slate-800 text-slate-200 border-slate-600';

                        return (
                          <div
                            key={player.clientId}
                            className="flex items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-[#1a2438] transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-[#1e2940] border border-slate-700 flex items-center justify-center text-slate-300 shrink-0">
                                {player.device === 'Mobile' ? (
                                  <Smartphone className="w-3.5 h-3.5 text-sky-400" />
                                ) : (
                                  <Monitor className="w-3.5 h-3.5 text-emerald-400" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-white truncate">
                                    {player.nickname}
                                  </span>
                                  {isMe && (
                                    <span className="px-1.5 py-0.2 rounded bg-emerald-600 text-[9px] font-extrabold text-white">
                                      YOU
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] font-mono text-slate-400">
                                  {player.roomCode ? `Room #${player.roomCode}` : 'Menu Utama'} ·{' '}
                                  {player.device} · {formatDuration(player.joinedAt, nowMs)}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${statusBadge}`}
                            >
                              {player.status}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* ================= TAB 2: FULL-POWERED SOLID DEV SANDBOX ================= */
              <div className="p-4 space-y-4 overflow-y-auto terminal-scroll bg-[#0c1018] text-xs">
                {/* 1. LIVE MATCH SECRET INSPECTOR (God-View for Testing!) */}
                {isInMatch && (
                  <div className="rounded-xl bg-[#131a29] border border-emerald-500/50 p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                        <Eye className="w-3.5 h-3.5" />
                        <span>Live Match Inspector</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-amber-300 tabular-nums">
                          Cycle {cycle} · R{turnRound}/2 · {turnTimer}s
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowSecrets((v) => !v)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 border border-slate-600 text-[10px] font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          {showSecrets ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          <span>{showSecrets ? 'Hide' : 'Show'}</span>
                        </button>
                      </div>
                    </div>

                    {showSecrets && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="p-2.5 rounded-lg bg-[#0d121d] border border-emerald-700/60">
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                            Crew Secret ({activeCase.category})
                          </span>
                          <span className="block text-xs font-bold text-white mt-0.5 break-words">
                            {activeCase.crewWord}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#0d121d] border border-rose-700/60">
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-rose-400">
                            Impostor Clue / Secret
                          </span>
                          <span className="block text-xs font-bold text-rose-200 mt-0.5 break-words">
                            {activeCase.saboteurWord}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. ROOM & BOT MANAGER */}
                <div className="rounded-xl bg-[#131a29] border border-slate-700 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-300 uppercase tracking-wider text-[11px]">
                      <Bot className="w-4 h-4" />
                      <span>Room &amp; Bot Manager</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-600 font-mono text-[11px] font-bold text-slate-200 tabular-nums">
                      {roomCode ? `${totalPlayersInRoom}/12 (${devBotCount} Bot)` : 'No Room'}
                    </span>
                  </div>

                  {!roomCode ? (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onCreateTestRoom();
                      }}
                      className="w-full py-2.5 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                    >
                      + Buat Room Testing (Private)
                    </button>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                        <button
                          type="button"
                          disabled={remainingSlots <= 0 || isInMatch}
                          onClick={() => {
                            audioEngine.playUiClick();
                            onAddBots(1);
                          }}
                          className="flex items-center justify-center gap-1 py-2 rounded-xl bg-[#1b2438] border border-slate-600 text-white font-semibold hover:bg-[#24314c] disabled:opacity-40 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                          <span>+1 Bot</span>
                        </button>

                        <button
                          type="button"
                          disabled={remainingSlots <= 0 || isInMatch}
                          onClick={() => {
                            audioEngine.playUiClick();
                            onAddBots(3);
                          }}
                          className="flex items-center justify-center gap-1 py-2 rounded-xl bg-[#1b2438] border border-slate-600 text-white font-semibold hover:bg-[#24314c] disabled:opacity-40 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                          <span>+3 Bot</span>
                        </button>

                        <button
                          type="button"
                          disabled={remainingSlots <= 0 || isInMatch}
                          onClick={() => {
                            audioEngine.playUiClick();
                            onAddBots(5);
                          }}
                          className="flex items-center justify-center gap-1 py-2 rounded-xl bg-[#1b2438] border border-slate-600 text-white font-semibold hover:bg-[#24314c] disabled:opacity-40 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                          <span>+5 Bot</span>
                        </button>

                        <button
                          type="button"
                          disabled={remainingSlots <= 0 || isInMatch}
                          onClick={() => {
                            audioEngine.playUiConfirm();
                            onAddBots(remainingSlots);
                          }}
                          className="flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-700 border border-emerald-500 text-white font-bold hover:bg-emerald-600 disabled:opacity-40 cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Fill 12</span>
                        </button>

                        <button
                          type="button"
                          disabled={devBotCount === 0 || isInMatch}
                          onClick={() => {
                            audioEngine.playUiClick();
                            onClearBots();
                          }}
                          className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1 py-2 rounded-xl bg-rose-900/90 border border-rose-500/70 text-rose-100 font-bold hover:bg-rose-800 disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear</span>
                        </button>
                      </div>

                      {!isInMatch && totalPlayersInRoom >= 3 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playUiConfirm();
                              onStartProtocol(false);
                              onClose();
                            }}
                            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wide bg-red-600 hover:bg-red-500 text-white border border-red-400 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Start + Intro ({totalPlayersInRoom})</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playUiConfirm();
                              onStartProtocol(true);
                              onClose();
                            }}
                            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wide bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400 cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5 fill-current" />
                            <span>Instant Start (Skip Intro)</span>
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* 3. ROOM ROSTER TABLE (Colors, Roles, Turn Indicator & Quick Kick!) */}
                {roomCode && lobbyPlayers.length > 0 && (
                  <div className="rounded-xl bg-[#131a29] border border-slate-700 overflow-hidden">
                    <div className="flex items-center justify-between px-3.5 py-2 bg-[#182135] border-b border-slate-700">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
                        Roster Room ({lobbyPlayers.length}/12)
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {isInMatch ? 'Role & Status Live' : 'Siap di Lobby'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2.5 max-h-44 overflow-y-auto terminal-scroll">
                      {lobbyPlayers.map((p) => {
                        const isMe = p.subjectId === localSubjectId;
                        const preset = getCharacterColorPreset(p.colorId, p.subjectId);
                        const isElim = eliminatedSubjectIds.includes(p.subjectId);
                        const isSpeaker = isInMatch && activeTurnSubjectId === p.subjectId;
                        const roleTag = saboteurSubjectIds.includes(p.subjectId)
                          ? 'IMPOSTOR'
                          : jokerSubjectId === p.subjectId
                            ? 'JOKER'
                            : 'CREW';

                        return (
                          <div
                            key={p.clientId}
                            className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border ${
                              isSpeaker
                                ? 'bg-amber-950/70 border-amber-400'
                                : isElim
                                  ? 'bg-[#10141f] border-slate-800 opacity-60'
                                  : 'bg-[#192235] border-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-3 h-3 rounded-full shrink-0 border border-white/40"
                                style={{ backgroundColor: preset.swatch }}
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1">
                                  <span className="text-xs font-bold text-white truncate">
                                    {p.nickname}
                                  </span>
                                  {isMe && (
                                    <span className="text-[9px] font-extrabold text-amber-300">
                                      (YOU)
                                    </span>
                                  )}
                                  {p.isSimulated && (
                                    <span className="text-[9px] font-bold text-slate-400">
                                      BOT
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] font-mono text-slate-400">
                                  {p.subjectId.replace('SUBJECT-', 'S-')} · {preset.name}
                                  {isElim ? ' · DEAD' : isSpeaker ? ' · SPEAKING' : ''}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {isInMatch && showSecrets && (
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold border ${
                                    roleTag === 'IMPOSTOR'
                                      ? 'bg-rose-950 text-rose-200 border-rose-500/70'
                                      : roleTag === 'JOKER'
                                        ? 'bg-fuchsia-950 text-fuchsia-200 border-fuchsia-500/70'
                                        : 'bg-emerald-950 text-emerald-200 border-emerald-500/70'
                                  }`}
                                >
                                  {roleTag}
                                </span>
                              )}
                              {!isMe && (
                                <button
                                  type="button"
                                  title={`Kick ${p.nickname}`}
                                  onClick={() => {
                                    audioEngine.playUiClick();
                                    onKickPlayer(p.clientId);
                                  }}
                                  className="w-6 h-6 rounded-md flex items-center justify-center bg-rose-950 border border-rose-600 text-rose-200 hover:bg-rose-700 hover:text-white cursor-pointer"
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. FORCE YOUR ROLE */}
                <div className="rounded-xl bg-[#131a29] border border-slate-700 p-3.5 space-y-2">
                  <span className="block font-extrabold text-amber-300 uppercase tracking-wider text-[11px]">
                    Force Role Kamu (Match / Ronde Berikutnya)
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {(
                      [
                        { value: null, label: 'AUTO', activeCls: 'bg-slate-200 border-white text-slate-950' },
                        { value: 'CREW', label: 'CREW', activeCls: 'bg-emerald-600 border-emerald-300 text-white' },
                        { value: 'SABOTEUR', label: 'IMPOSTOR', activeCls: 'bg-rose-600 border-rose-300 text-white' },
                        { value: 'JOKER', label: 'JOKER', activeCls: 'bg-fuchsia-600 border-fuchsia-300 text-white' },
                      ] as Array<{ value: PlayerRole | null; label: string; activeCls: string }>
                    ).map((opt) => {
                      const active = devForcedRole === opt.value;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => {
                            audioEngine.playUiClick();
                            onSetDevForcedRole(opt.value);
                          }}
                          className={`py-2 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                            active
                              ? `${opt.activeCls} shadow-md`
                              : 'border-slate-700 bg-[#1a2336] text-slate-300 hover:bg-[#24314a] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 5. INSTANT IN-GAME SCENARIO TRIGGERS */}
                <div className="rounded-xl bg-[#131a29] border border-slate-700 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-amber-300 uppercase tracking-wider text-[11px]">
                      Kontrol &amp; Skenario In-Game
                    </span>
                    {!isInMatch && (
                      <span className="text-[10px] font-semibold text-slate-400">
                        Aktif saat match berjalan
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiClick();
                        onTriggerScenario('skip_turn');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1b2438] border border-slate-600 text-white font-semibold hover:bg-[#26334f] disabled:opacity-35 cursor-pointer"
                    >
                      <FastForward className="w-3.5 h-3.5 text-amber-400" />
                      <span>Skip Turn</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onTriggerScenario('open_voting');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1b2438] border border-slate-600 text-white font-semibold hover:bg-[#26334f] disabled:opacity-35 cursor-pointer"
                    >
                      <Vote className="w-3.5 h-3.5 text-amber-400" />
                      <span>Buka Voting</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onTriggerScenario('auto_vote_bots');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-900/90 border border-indigo-500/70 text-indigo-100 font-semibold hover:bg-indigo-800 disabled:opacity-35 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5 text-indigo-300" />
                      <span>Bot Auto-Vote</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch || !roleRevealVisible}
                      onClick={() => {
                        audioEngine.playUiClick();
                        onTriggerScenario('dismiss_reveal');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1b2438] border border-slate-600 text-white font-semibold hover:bg-[#26334f] disabled:opacity-35 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-sky-400" />
                      <span>Tutup Reveal</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onTriggerScenario('midnight_kill');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-950 border border-rose-500/70 text-rose-100 font-semibold hover:bg-rose-900 disabled:opacity-35 cursor-pointer"
                    >
                      <Skull className="w-3.5 h-3.5 text-rose-400" />
                      <span>Midnight Kill</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiClick();
                        onTriggerScenario('wrong_vote');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-950 border border-amber-500/70 text-amber-100 font-semibold hover:bg-amber-900 disabled:opacity-35 cursor-pointer"
                    >
                      <Skull className="w-3.5 h-3.5 text-amber-400" />
                      <span>Wrong Vote</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiClick();
                        onTriggerScenario('sabotage_glitch');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-orange-950 border border-orange-500/70 text-orange-100 font-semibold hover:bg-orange-900 disabled:opacity-35 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-orange-400" />
                      <span>Test Glitch</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiClick();
                        onTriggerScenario('toggle_ghost');
                        onClose();
                      }}
                      className="col-span-2 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-sky-950 border border-sky-500/70 text-sky-100 font-semibold hover:bg-sky-900 disabled:opacity-35 cursor-pointer"
                    >
                      <Ghost className="w-3.5 h-3.5 text-sky-400" />
                      <span>{isSpectator ? 'Hidupkan Kembali (Exit Ghost)' : 'Tes Mode Ghost'}</span>
                    </button>
                  </div>

                  {/* Ending Triggers + Match Reset */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onTriggerScenario('crew_win');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-950 border border-emerald-500/70 text-emerald-100 font-bold hover:bg-emerald-900 disabled:opacity-35 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Crew Win</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onTriggerScenario('impostor_win');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1 py-2 rounded-xl bg-rose-950 border border-rose-500/70 text-rose-100 font-bold hover:bg-rose-900 disabled:opacity-35 cursor-pointer"
                    >
                      <Skull className="w-3.5 h-3.5 text-rose-400" />
                      <span>Impostor</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onTriggerScenario('joker_win');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1 py-2 rounded-xl bg-fuchsia-950 border border-fuchsia-500/70 text-fuchsia-100 font-bold hover:bg-fuchsia-900 disabled:opacity-35 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
                      <span>Joker Win</span>
                    </button>
                  </div>

                  {isInMatch && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playUiConfirm();
                          onTriggerScenario('next_round');
                          onClose();
                        }}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#1b2438] border border-slate-600 text-slate-100 font-bold hover:bg-[#26334f] cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Ronde Baru</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playUiClick();
                          onTriggerScenario('return_lobby');
                          onClose();
                        }}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#1b2438] border border-slate-600 text-slate-100 font-bold hover:bg-[#26334f] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                        <span>Kembali ke Lobby</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

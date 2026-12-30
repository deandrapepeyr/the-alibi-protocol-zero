import { FormEvent, useState } from 'react';
import {
  Activity,
  Bot,
  FastForward,
  FlaskConical,
  Ghost,
  Lock,
  Monitor,
  Play,
  ShieldCheck,
  Skull,
  Smartphone,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { OnlinePlayerInfo } from '../../hooks/useGlobalPresence';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SceneMode } from '../../types/game';

export type DevScenarioAction =
  | 'open_voting'
  | 'midnight_kill'
  | 'wrong_vote'
  | 'crew_win'
  | 'impostor_win'
  | 'joker_win'
  | 'skip_turn'
  | 'toggle_ghost';

interface AdminMonitorModalProps {
  open: boolean;
  isAuthorized: boolean;
  onlinePlayers: OnlinePlayerInfo[];
  localClientId: string;
  onAuthorize: (pin: string) => boolean;
  onClose: () => void;
  // Owner-Only Dev Sandbox Props
  roomCode: string | null;
  sceneMode: SceneMode;
  totalPlayersInRoom: number;
  devBotCount: number;
  devForcedRole: PlayerRole | null;
  isSpectator: boolean;
  onSetDevForcedRole: (role: PlayerRole | null) => void;
  onCreateTestRoom: () => void;
  onAddBots: (count: number) => void;
  onClearBots: () => void;
  onStartProtocol: () => void;
  onTriggerScenario: (action: DevScenarioAction) => void;
}

function formatDuration(joinedAt: number): string {
  const sec = Math.max(0, Math.floor((Date.now() - joinedAt) / 1000));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export function AdminMonitorModal({
  open,
  isAuthorized,
  onlinePlayers,
  localClientId,
  onAuthorize,
  onClose,
  roomCode,
  sceneMode,
  totalPlayersInRoom,
  devBotCount,
  devForcedRole,
  isSpectator,
  onSetDevForcedRole,
  onCreateTestRoom,
  onAddBots,
  onClearBots,
  onStartProtocol,
  onTriggerScenario,
}: AdminMonitorModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [activeTab, setActiveTab] = useState<'monitor' | 'sandbox'>('monitor');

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

  const activeRooms = new Set(
    onlinePlayers.map((p) => p.roomCode).filter((c): c is string => Boolean(c))
  );
  const inGameCount = onlinePlayers.filter((p) => p.status === 'In-Game').length;
  const lobbyCount = onlinePlayers.filter((p) => p.status === 'Lobby').length;
  const remainingSlots = Math.max(0, 12 - totalPlayersInRoom);
  const isInMatch = sceneMode !== 'lobby';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/72 backdrop-blur-sm font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[86dvh] flex flex-col rounded-2xl border border-white/12 bg-neutral-950/92 backdrop-blur-2xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="text-sm font-bold text-white tracking-wide">
              OWNER DEV CONSOLE
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close monitor"
            className="w-7 h-7 rounded-full flex items-center justify-center bg-white/[0.06] text-neutral-300 hover:bg-white/[0.14] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isAuthorized ? (
          /* ================= PRIVATE PIN GATE ================= */
          <form onSubmit={handlePinSubmit} className="p-5 space-y-3.5">
            <div className="flex items-center gap-2 text-xs text-neutral-300">
              <Lock className="w-4 h-4 text-amber-300" />
              <span>Masukkan Owner PIN untuk akses Monitor &amp; Dev Sandbox:</span>
            </div>

            <input
              type="password"
              autoFocus
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              placeholder="Owner PIN"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/[0.06] border border-white/12 text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400/60"
            />

            {pinError && (
              <p className="text-xs text-red-400">PIN salah. Akses ditolak.</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-xs font-semibold tracking-wider uppercase bg-white text-neutral-950 hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Unlock Console
            </button>
          </form>
        ) : (
          <>
            {/* Mode Tabs: LIVE MONITOR vs DEV SANDBOX */}
            <div className="grid grid-cols-2 gap-1.5 px-4 pt-3 pb-2 border-b border-white/[0.08] shrink-0">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setActiveTab('monitor');
                }}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  activeTab === 'monitor'
                    ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/[0.03] border-white/10 text-neutral-400 hover:text-white'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Live Monitor</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setActiveTab('sandbox');
                }}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  activeTab === 'sandbox'
                    ? 'bg-amber-500/18 border-amber-400/50 text-amber-200'
                    : 'bg-white/[0.03] border-white/10 text-neutral-400 hover:text-white'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Dev Sandbox</span>
              </button>
            </div>

            {activeTab === 'monitor' ? (
              /* ================= TAB 1: LIVE ONLINE DASHBOARD ================= */
              <div className="p-4 space-y-4 overflow-y-auto terminal-scroll">
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-center">
                    <span className="block text-xl font-bold text-emerald-300 tabular-nums">
                      {onlinePlayers.length}
                    </span>
                    <span className="text-[10px] font-medium text-neutral-400 uppercase">
                      Online
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 text-center">
                    <span className="block text-xl font-bold text-amber-300 tabular-nums">
                      {activeRooms.size}
                    </span>
                    <span className="text-[10px] font-medium text-neutral-400 uppercase">
                      Rooms
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-400/25 text-center">
                    <span className="block text-xl font-bold text-red-300 tabular-nums">
                      {inGameCount}
                    </span>
                    <span className="text-[10px] font-medium text-neutral-400 uppercase">
                      In-Game
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-neutral-400 px-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>Daftar Pemain Aktif</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {lobbyCount} Lobby · {inGameCount} Main
                    </span>
                  </span>
                </div>

                {onlinePlayers.length === 0 ? (
                  <p className="text-center text-xs text-neutral-500 py-6">
                    Belum ada pemain online terdeteksi.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {onlinePlayers.map((player) => {
                      const isMe = player.clientId === localClientId;
                      const statusBadge =
                        player.status === 'In-Game'
                          ? 'bg-red-500/20 text-red-300 border-red-400/30'
                          : player.status === 'Lobby'
                            ? 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                            : 'bg-white/[0.06] text-neutral-300 border-white/10';

                      return (
                        <div
                          key={player.clientId}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-neutral-400 shrink-0">
                              {player.device === 'Mobile' ? (
                                <Smartphone className="w-3.5 h-3.5" />
                              ) : (
                                <Monitor className="w-3.5 h-3.5" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-white truncate">
                                  {player.nickname}
                                </span>
                                {isMe && (
                                  <span className="text-[9px] font-bold text-emerald-400">
                                    (YOU)
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] font-mono text-neutral-400">
                                {player.roomCode ? `Room ${player.roomCode}` : 'Home'} ·{' '}
                                {formatDuration(player.joinedAt)}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${statusBadge}`}
                          >
                            {player.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* ================= TAB 2: OWNER-ONLY DEV SANDBOX ================= */
              <div className="p-4 space-y-4 overflow-y-auto terminal-scroll text-xs">
                {/* 1. Bot Spawner (up to 11 bots -> 12 players max) */}
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-bold text-amber-200 uppercase tracking-wider text-[11px]">
                      <Bot className="w-3.5 h-3.5" />
                      <span>Bot Manager (Max 12)</span>
                    </span>
                    <span className="font-mono text-[11px] text-neutral-300 tabular-nums">
                      {roomCode ? `${totalPlayersInRoom}/12 (${devBotCount} Bot)` : 'Belum di Room'}
                    </span>
                  </div>

                  {!roomCode ? (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onCreateTestRoom();
                      }}
                      className="w-full py-2.5 rounded-xl text-xs font-semibold bg-amber-500/20 border border-amber-400/50 text-amber-100 hover:bg-amber-500/30 transition-colors cursor-pointer"
                    >
                      + Buat Room Testing Sekarang
                    </button>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={remainingSlots <= 0 || isInMatch}
                          onClick={() => {
                            audioEngine.playUiClick();
                            onAddBots(1);
                          }}
                          className="flex items-center justify-center gap-1 py-2 rounded-xl bg-white/[0.07] border border-white/12 text-white hover:bg-white/[0.15] disabled:opacity-35 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-emerald-300" />
                          <span>+1 Bot</span>
                        </button>

                        <button
                          type="button"
                          disabled={remainingSlots <= 0 || isInMatch}
                          onClick={() => {
                            audioEngine.playUiClick();
                            onAddBots(3);
                          }}
                          className="flex items-center justify-center gap-1 py-2 rounded-xl bg-white/[0.07] border border-white/12 text-white hover:bg-white/[0.15] disabled:opacity-35 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-emerald-300" />
                          <span>+3 Bot</span>
                        </button>

                        <button
                          type="button"
                          disabled={remainingSlots <= 0 || isInMatch}
                          onClick={() => {
                            audioEngine.playUiConfirm();
                            onAddBots(remainingSlots);
                          }}
                          className="flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-500/18 border border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-35 font-semibold cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Fill 12 ({remainingSlots})</span>
                        </button>

                        <button
                          type="button"
                          disabled={devBotCount === 0 || isInMatch}
                          onClick={() => {
                            audioEngine.playUiClick();
                            onClearBots();
                          }}
                          className="flex items-center justify-center gap-1 py-2 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 hover:bg-red-500/25 disabled:opacity-35 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear Bots</span>
                        </button>
                      </div>

                      {!isInMatch && totalPlayersInRoom >= 3 && (
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playUiConfirm();
                            onStartProtocol();
                            onClose();
                          }}
                          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold tracking-wider uppercase bg-gradient-to-r from-red-600 to-rose-600 text-white hover:from-red-500 hover:to-rose-500 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Start Match ({totalPlayersInRoom} Pemain)</span>
                        </button>
                      )}
                    </>
                  )}
                </div>

                {/* 2. Force Your Own Role (Next Match / Next Round) */}
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2">
                  <span className="block font-bold text-amber-200 uppercase tracking-wider text-[11px]">
                    Force Role Kamu (Match Berikutnya)
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { value: null, label: 'AUTO' },
                        { value: 'CREW', label: 'CREW' },
                        { value: 'SABOTEUR', label: 'IMPOSTOR' },
                        { value: 'JOKER', label: 'JOKER' },
                      ] as Array<{ value: PlayerRole | null; label: string }>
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
                          className={`py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                            active
                              ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                              : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Instant In-Game Scenario Triggers */}
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2">
                  <span className="block font-bold text-amber-200 uppercase tracking-wider text-[11px]">
                    Test Skenario Instan (Saat In-Game)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiClick();
                        onTriggerScenario('skip_turn');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-neutral-100 hover:bg-white/[0.14] disabled:opacity-35 cursor-pointer"
                    >
                      <FastForward className="w-3.5 h-3.5 text-amber-300" />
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
                      className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-neutral-100 hover:bg-white/[0.14] disabled:opacity-35 cursor-pointer"
                    >
                      <Vote className="w-3.5 h-3.5 text-amber-300" />
                      <span>Buka Voting</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onTriggerScenario('midnight_kill');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 hover:bg-red-500/25 disabled:opacity-35 cursor-pointer"
                    >
                      <Skull className="w-3.5 h-3.5" />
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
                      className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25 disabled:opacity-35 cursor-pointer"
                    >
                      <Skull className="w-3.5 h-3.5" />
                      <span>Wrong Vote</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiClick();
                        onTriggerScenario('toggle_ghost');
                        onClose();
                      }}
                      className="col-span-2 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-200 hover:bg-sky-500/25 disabled:opacity-35 cursor-pointer"
                    >
                      <Ghost className="w-3.5 h-3.5" />
                      <span>{isSpectator ? 'Hidupkan Kembali (Exit Ghost)' : 'Tes Mode Ghost'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onTriggerScenario('crew_win');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-35 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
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
                      className="flex items-center justify-center gap-1 py-1.5 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 hover:bg-red-500/25 disabled:opacity-35 cursor-pointer"
                    >
                      <Skull className="w-3.5 h-3.5" />
                      <span>Impostor Win</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isInMatch}
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        onTriggerScenario('joker_win');
                        onClose();
                      }}
                      className="col-span-2 flex items-center justify-center gap-1 py-1.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-200 hover:bg-fuchsia-500/25 disabled:opacity-35 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Joker Win</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

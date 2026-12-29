import { FormEvent, useState } from 'react';
import {
  Activity,
  Lock,
  Monitor,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { OnlinePlayerInfo } from '../../hooks/useGlobalPresence';
import { audioEngine } from '../../lib/audioEngine';

interface AdminMonitorModalProps {
  open: boolean;
  isAuthorized: boolean;
  onlinePlayers: OnlinePlayerInfo[];
  localClientId: string;
  onAuthorize: (pin: string) => boolean;
  onClose: () => void;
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
}: AdminMonitorModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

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

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[84dvh] flex flex-col rounded-2xl border border-white/12 bg-neutral-950/90 backdrop-blur-2xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="text-sm font-bold text-white tracking-wide">
              OWNER LIVE MONITOR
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
              <span>Masukkan Owner PIN untuk melihat pemain online:</span>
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
              Unlock Monitor
            </button>
          </form>
        ) : (
          /* ================= LIVE ONLINE DASHBOARD ================= */
          <div className="p-4 space-y-4 overflow-y-auto terminal-scroll">
            {/* Summary Stats */}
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

            {/* Live Player List */}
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
        )}
      </div>
    </div>
  );
}

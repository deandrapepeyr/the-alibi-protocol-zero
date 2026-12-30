import { useState } from 'react';
import {
  AlertTriangle,
  Compass,
  DoorOpen,
  Eye,
  EyeOff,
  Map as MapIcon,
  Wrench,
} from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SubjectId } from '../../types/game';
import { HUNT_MAP_BOUNDS, HUNT_ROOMS, HUNT_TASK_STATIONS } from './mapConfig';
import { HuntRoomId, HuntTaskStation } from './types';

interface HuntHudOverlayProps {
  localRole: PlayerRole;
  fellowSaboteurs: SubjectId[];
  getDisplayName: (id: SubjectId) => string;
  isHost: boolean;
  playerX: number;
  playerZ: number;
  currentRoomId: HuntRoomId;
  currentRoomName: string;
  nearbyTask: HuntTaskStation | null;
  nearEmergency: boolean;
  onReturnToLobby: () => void;
}

export function HuntHudOverlay({
  localRole,
  fellowSaboteurs,
  getDisplayName,
  isHost,
  playerX,
  playerZ,
  currentRoomId,
  currentRoomName,
  nearbyTask,
  nearEmergency,
  onReturnToLobby,
}: HuntHudOverlayProps) {
  const [peekingRole, setPeekingRole] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showQuickToast = (msg: string) => {
    audioEngine.playUiClick();
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const toMapPercentX = (x: number) =>
    ((x - HUNT_MAP_BOUNDS.minX) / (HUNT_MAP_BOUNDS.maxX - HUNT_MAP_BOUNDS.minX)) * 100;
  const toMapPercentZ = (z: number) =>
    ((z - HUNT_MAP_BOUNDS.minZ) / (HUNT_MAP_BOUNDS.maxZ - HUNT_MAP_BOUNDS.minZ)) * 100;

  const isImpostor = localRole === 'SABOTEUR';

  return (
    <div className="pointer-events-none fixed inset-0 z-30 font-sans select-none">
      {/* Top-Left: Mode Badge + Current Room + Hold-to-Peek Role */}
      <div className="pointer-events-auto fixed top-3 left-3 sm:top-4 sm:left-4 flex flex-col gap-2 max-w-[230px]">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-950/70 border border-white/12 backdrop-blur-xl shadow-lg">
          <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-[10px] font-bold tracking-wider uppercase text-amber-200">
            HUNT
          </span>
          <span className="text-white/25">·</span>
          <span className="text-xs font-semibold text-white truncate">
            {currentRoomName}
          </span>
        </div>

        {/* Anti-peek Role Pill */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            audioEngine.playUiClick();
            setPeekingRole(true);
          }}
          onPointerUp={() => setPeekingRole(false)}
          onPointerCancel={() => setPeekingRole(false)}
          onPointerLeave={() => setPeekingRole(false)}
          className="touch-none inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-950/65 border border-white/10 backdrop-blur-xl text-left shadow-lg cursor-pointer"
        >
          {peekingRole ? (
            <>
              <Eye className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <span
                  className={`block text-[11px] font-bold tracking-wider uppercase ${
                    isImpostor ? 'text-red-300' : 'text-emerald-300'
                  }`}
                >
                  {isImpostor ? 'IMPOSTOR' : 'CREW'}
                </span>
                {isImpostor && fellowSaboteurs.length > 0 && (
                  <span className="block text-[9px] text-red-200/80 truncate">
                    Rekan: {fellowSaboteurs.map(getDisplayName).join(', ')}
                  </span>
                )}
              </div>
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span className="text-[10px] font-semibold text-neutral-300">
                Tahan untuk lihat Role
              </span>
            </>
          )}
        </button>
      </div>

      {/* Top-Right: Live 2D Radar Mini-Map + Return to Lobby */}
      <div className="pointer-events-auto fixed top-3 right-3 sm:top-4 sm:right-4 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              setMapExpanded((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-neutral-950/70 border border-white/12 text-[10px] font-semibold text-neutral-200 hover:bg-white/10 backdrop-blur-xl cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5 text-sky-300" />
            <span>{mapExpanded ? 'Kecilkan' : 'Peta'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onReturnToLobby();
            }}
            title={isHost ? 'Kembali ke Lobby' : 'Keluar Room'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-neutral-950/70 border border-white/12 text-[10px] font-semibold text-neutral-200 hover:bg-red-500/20 hover:text-red-200 backdrop-blur-xl cursor-pointer"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isHost ? 'Lobby' : 'Keluar'}</span>
          </button>
        </div>

        {/* Live 6-Room Radar Mini-Map */}
        <div
          onClick={() => setMapExpanded((v) => !v)}
          className={`relative rounded-2xl border border-white/14 bg-neutral-950/80 backdrop-blur-xl shadow-2xl overflow-hidden transition-all duration-200 cursor-pointer ${
            mapExpanded
              ? 'w-[210px] h-[210px] sm:w-[250px] sm:h-[250px]'
              : 'w-[116px] h-[116px] sm:w-[144px] sm:h-[144px]'
          }`}
        >
          {HUNT_ROOMS.map((room) => {
            const left = toMapPercentX(room.minX);
            const top = toMapPercentZ(room.minZ);
            const width = toMapPercentX(room.maxX) - left;
            const height = toMapPercentZ(room.maxZ) - top;
            const active = room.id === currentRoomId;
            return (
              <div
                key={room.id}
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: `${width}%`,
                  height: `${height}%`,
                  borderColor: active ? room.accentColor : 'rgba(255,255,255,0.16)',
                  backgroundColor: active ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)',
                }}
                className="absolute border flex items-center justify-center"
              >
                <span className="text-[6px] sm:text-[7px] font-bold tracking-wider text-neutral-300/85 uppercase text-center leading-none px-0.5">
                  {room.shortName}
                </span>
              </div>
            );
          })}

          {/* Task Station Yellow Dots */}
          {HUNT_TASK_STATIONS.map((task) => (
            <span
              key={task.id}
              style={{
                left: `${toMapPercentX(task.x)}%`,
                top: `${toMapPercentZ(task.z)}%`,
              }}
              className="absolute w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300 shadow-[0_0_6px_rgba(251,191,36,0.9)]"
            />
          ))}

          {/* Live Local Player Dot */}
          <span
            style={{
              left: `${toMapPercentX(playerX)}%`,
              top: `${toMapPercentZ(playerZ)}%`,
            }}
            className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white border-2 border-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)]"
          />
        </div>
      </div>

      {/* Center Toast Feedback */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-neutral-950/90 border border-amber-400/45 text-xs font-semibold text-amber-100 shadow-2xl backdrop-blur-xl">
          {toast}
        </div>
      )}

      {/* Bottom-Right Context Action Button (Primed for Tahap 2 Tasks & Tahap 4 Meeting) */}
      <div className="pointer-events-auto fixed bottom-24 right-4 sm:bottom-8 sm:right-6 flex items-center gap-2.5">
        {nearbyTask && (
          <button
            type="button"
            onClick={() =>
              showQuickToast(`Task "${nearbyTask.title}" siap di Tahap 2!`)
            }
            className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-500/90 hover:bg-amber-400 text-neutral-950 font-bold text-xs shadow-[0_10px_28px_rgba(245,158,11,0.45)] transition-transform active:scale-95 cursor-pointer"
          >
            <Wrench className="w-4 h-4" />
            <span>USE · {nearbyTask.title}</span>
          </button>
        )}

        {nearEmergency && (
          <button
            type="button"
            onClick={() =>
              showQuickToast('Tombol Emergency Meeting siap di Tahap 4!')
            }
            className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-red-600/90 hover:bg-red-500 text-white font-bold text-xs shadow-[0_10px_28px_rgba(220,38,38,0.45)] transition-transform active:scale-95 cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>EMERGENCY</span>
          </button>
        )}
      </div>
    </div>
  );
}

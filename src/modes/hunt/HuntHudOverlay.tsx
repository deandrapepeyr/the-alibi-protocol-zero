import { useState } from 'react';
import {
  AlertTriangle,
  Compass,
  DoorOpen,
  Eye,
  EyeOff,
  Flame,
  Map as MapIcon,
  Megaphone,
  Skull,
  Wrench,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SubjectId } from '../../types/game';
import {
  HUNT_CORRIDORS,
  HUNT_MAP_BOUNDS,
  HUNT_ROOMS,
  HUNT_SABOTAGE_STATIONS,
  HUNT_TASK_STATIONS,
  HUNT_VENTS,
} from './mapConfig';
import { HuntRoomId, HuntTaskStation, HuntVent } from './types';
import { HuntActiveSabotage, HuntBody } from './useHuntGame';

interface HuntHudOverlayProps {
  localRole: PlayerRole;
  isLocalDead: boolean;
  fellowSaboteurs: SubjectId[];
  getDisplayName: (id: SubjectId) => string;
  isHost: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  currentRoomId: HuntRoomId;
  currentRoomName: string;
  completedTaskIds: string[];
  taskProgressPercent: number;
  nearbyTask: HuntTaskStation | null;
  nearEmergency: boolean;
  emergencyUsed: boolean;
  nearbyBody: HuntBody | null;
  nearbyKillTarget: { subjectId: SubjectId; nickname: string; x: number; z: number } | null;
  killCooldown: number;
  sabotageCooldown: number;
  activeSabotage: HuntActiveSabotage | null;
  nearSabotageFix: boolean;
  nearbyVent: HuntVent | null;
  bannerText: string | null;
  onOpenTask: (task: HuntTaskStation) => void;
  onReportBody: (victimId: SubjectId) => void;
  onCallEmergency: () => void;
  onKillTarget: (victimId: SubjectId, x: number, z: number) => void;
  onUseVent: (vent: HuntVent) => void;
  onTriggerSabotage: (type: 'lights' | 'reactor') => void;
  onFixSabotage: () => void;
  onReturnToLobby: () => void;
}

export function HuntHudOverlay({
  localRole,
  isLocalDead,
  fellowSaboteurs,
  getDisplayName,
  isHost,
  playerX,
  playerZ,
  playerYaw,
  currentRoomId,
  currentRoomName,
  completedTaskIds,
  taskProgressPercent,
  nearbyTask,
  nearEmergency,
  emergencyUsed,
  nearbyBody,
  nearbyKillTarget,
  killCooldown,
  sabotageCooldown,
  activeSabotage,
  nearSabotageFix,
  nearbyVent,
  bannerText,
  onOpenTask,
  onReportBody,
  onCallEmergency,
  onKillTarget,
  onUseVent,
  onTriggerSabotage,
  onFixSabotage,
  onReturnToLobby,
}: HuntHudOverlayProps) {
  const [peekingRole, setPeekingRole] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [sabotageMenuOpen, setSabotageMenuOpen] = useState(false);

  const toMapPercentX = (x: number) =>
    ((x - HUNT_MAP_BOUNDS.minX) / (HUNT_MAP_BOUNDS.maxX - HUNT_MAP_BOUNDS.minX)) * 100;
  const toMapPercentZ = (z: number) =>
    ((z - HUNT_MAP_BOUNDS.minZ) / (HUNT_MAP_BOUNDS.maxZ - HUNT_MAP_BOUNDS.minZ)) * 100;

  const isImpostor = localRole === 'SABOTEUR';

  return (
    <div className="pointer-events-none fixed inset-0 z-30 font-sans select-none">
      {/* Top-Left: Room Badge, Task Progress Bar & Anti-Peek Role */}
      <div className="pointer-events-auto fixed top-3 left-3 sm:top-4 sm:left-4 flex flex-col gap-1.5 w-[185px] sm:w-[235px]">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-neutral-950/75 border border-white/12 backdrop-blur-xl shadow-lg">
          <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-[10px] font-bold tracking-wider uppercase text-amber-200">
            HUNT
          </span>
          <span className="text-white/25">·</span>
          <span className="text-xs font-semibold text-white truncate">
            {currentRoomName}
          </span>
        </div>

        {/* Global Crew Task Progress Bar */}
        <div className="rounded-xl bg-neutral-950/75 border border-white/10 backdrop-blur-xl px-2.5 py-1.5 shadow-lg space-y-1">
          <div className="flex items-center justify-between text-[9px] font-bold tracking-wider uppercase">
            <span className="text-emerald-300">TASK PROGRESS</span>
            <span className="text-white tabular-nums">{taskProgressPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              style={{ width: `${taskProgressPercent}%` }}
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300"
            />
          </div>
        </div>

        {/* Hold-to-Peek Role Pill */}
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
          className="touch-none inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-950/70 border border-white/10 backdrop-blur-xl text-left shadow-lg cursor-pointer"
        >
          {peekingRole ? (
            <>
              <Eye className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <span
                  className={`block text-[11px] font-bold tracking-wider uppercase ${
                    isLocalDead
                      ? 'text-sky-300'
                      : isImpostor
                        ? 'text-red-300'
                        : 'text-emerald-300'
                  }`}
                >
                  {isLocalDead ? 'GHOST (LANJUT TASK)' : isImpostor ? 'IMPOSTOR' : 'CREW'}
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

      {/* Top-Center: Active Sabotage Critical Alert Banner */}
      {activeSabotage && (
        <div className="fixed top-16 sm:top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-2xl bg-red-950/90 border border-red-400/75 text-center shadow-[0_0_28px_rgba(239,68,68,0.45)] backdrop-blur-xl animate-pulse">
          <span className="block text-[10px] sm:text-xs font-extrabold tracking-wider text-red-200 uppercase">
            {activeSabotage.type === 'lights'
              ? '⚡ LISTRIK MATI — PERBAIKI DI POWER CORE'
              : `☢️ SERVER MELTDOWN (${activeSabotage.timeLeft}s) — PERBAIKI DI SERVER ROOM`}
          </span>
        </div>
      )}

      {/* Center Status Toast */}
      {bannerText && (
        <div className="fixed top-28 sm:top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-neutral-950/90 border border-amber-400/45 text-xs font-semibold text-amber-100 shadow-2xl backdrop-blur-xl text-center max-w-[85vw]">
          {bannerText}
        </div>
      )}

      {/* Top-Right: Live 2D Radar Mini-Map + Return to Lobby */}
      <div className="pointer-events-auto fixed top-3 right-3 sm:top-4 sm:right-4 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              setMapExpanded((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-neutral-950/75 border border-white/12 text-[10px] font-semibold text-neutral-200 hover:bg-white/10 backdrop-blur-xl cursor-pointer"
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
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-neutral-950/75 border border-white/12 text-[10px] font-semibold text-neutral-200 hover:bg-red-500/20 hover:text-red-200 backdrop-blur-xl cursor-pointer"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isHost ? 'Lobby' : 'Keluar'}</span>
          </button>
        </div>

        {/* Live Cikunir Tech Office 360° Ring Radar Mini-Map */}
        <div
          onClick={() => setMapExpanded((v) => !v)}
          className={`relative rounded-2xl border border-white/14 bg-neutral-950/85 backdrop-blur-xl shadow-2xl overflow-hidden transition-all duration-200 cursor-pointer ${
            mapExpanded
              ? 'w-[245px] h-[175px] sm:w-[300px] sm:h-[215px]'
              : 'w-[136px] h-[98px] sm:w-[172px] sm:h-[124px]'
          }`}
        >
          {/* 360° Ring Corridors */}
          {HUNT_CORRIDORS.map((cor) => {
            const left = toMapPercentX(cor.minX);
            const top = toMapPercentZ(cor.minZ);
            const width = toMapPercentX(cor.maxX) - left;
            const height = toMapPercentZ(cor.maxZ) - top;
            return (
              <div
                key={cor.id}
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: `${width}%`,
                  height: `${height}%`,
                }}
                className="absolute bg-slate-400/20"
              />
            );
          })}

          {/* 6 Named Rooms */}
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
                  borderColor: active ? room.accentColor : 'rgba(255,255,255,0.22)',
                  backgroundColor: active ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)',
                }}
                className="absolute border flex items-center justify-center"
              >
                <span className="text-[6px] sm:text-[7px] font-bold tracking-wider text-neutral-200 uppercase text-center leading-none px-0.5">
                  {room.shortName}
                </span>
              </div>
            );
          })}

          {/* Impostor Vent Markers on Radar */}
          {isImpostor &&
            HUNT_VENTS.map((vent) => (
              <span
                key={vent.id}
                style={{
                  left: `${toMapPercentX(vent.x)}%`,
                  top: `${toMapPercentZ(vent.z)}%`,
                }}
                className="absolute w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 bg-sky-300 border border-slate-900"
              />
            ))}

          {/* Task Station Dots (Amber = pending, Green = completed) */}
          {!isImpostor &&
            HUNT_TASK_STATIONS.map((task) => {
              const done = completedTaskIds.includes(task.id);
              return (
                <span
                  key={task.id}
                  style={{
                    left: `${toMapPercentX(task.x)}%`,
                    top: `${toMapPercentZ(task.z)}%`,
                  }}
                  className={`absolute w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    done
                      ? 'bg-emerald-400'
                      : 'bg-amber-300 shadow-[0_0_6px_rgba(251,191,36,0.9)]'
                  }`}
                />
              );
            })}

          {/* Active Sabotage Blinking Red Beacon on Radar */}
          {activeSabotage &&
            HUNT_SABOTAGE_STATIONS.filter((s) => s.type === activeSabotage.type).map((s) => (
              <span
                key={s.id}
                style={{
                  left: `${toMapPercentX(s.x)}%`,
                  top: `${toMapPercentZ(s.z)}%`,
                }}
                className="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500 animate-ping"
              />
            ))}

          {/* Live Local Player Dot with First-Person Facing Direction Arrow */}
          <span
            style={{
              left: `${toMapPercentX(playerX)}%`,
              top: `${toMapPercentZ(playerZ)}%`,
              transform: `translate(-50%, -50%) rotate(${(-playerYaw * 180) / Math.PI}deg)`,
            }}
            className="absolute flex flex-col items-center justify-center"
          >
            <span className="w-0 h-0 border-l-[3.5px] border-r-[3.5px] border-b-[6px] border-l-transparent border-r-transparent border-b-emerald-300 -mb-0.5" />
            <span className="w-2.5 h-2.5 rounded-full bg-white border-2 border-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)]" />
          </span>
        </div>
      </div>

      {/* Subtle First-Person Center Crosshair Dot + Look Hint */}
      <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
        <span className="w-1.5 h-1.5 rounded-full bg-white/45 ring-2 ring-black/30" />
      </div>
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/50 border border-white/10 text-[9px] text-neutral-300/85 backdrop-blur-md whitespace-nowrap">
        Geser layar kanan untuk menoleh · WASD / Joystick untuk jalan
      </div>

      {/* Bottom-Right: Among Us-Style Circular Action Dock */}
      <div className="pointer-events-auto fixed bottom-24 right-4 sm:bottom-8 sm:right-6 flex flex-col items-end gap-2.5">
        {/* Impostor Sabotage Popover */}
        {isImpostor && !isLocalDead && sabotageMenuOpen && (
          <div className="rounded-2xl border border-red-400/40 bg-neutral-950/92 backdrop-blur-2xl p-2.5 shadow-2xl space-y-1.5 w-48">
            <button
              type="button"
              disabled={Boolean(activeSabotage) || sabotageCooldown > 0}
              onClick={() => {
                setSabotageMenuOpen(false);
                onTriggerSabotage('lights');
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25 text-xs font-bold disabled:opacity-35 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Matikan Lampu</span>
            </button>
            <button
              type="button"
              disabled={Boolean(activeSabotage) || sabotageCooldown > 0}
              onClick={() => {
                setSabotageMenuOpen(false);
                onTriggerSabotage('reactor');
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 hover:bg-red-500/25 text-xs font-bold disabled:opacity-35 cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Meltdown Server (35s)</span>
            </button>
          </div>
        )}

        <div className="flex items-end gap-2.5">
          {/* FIX SABOTAGE */}
          {nearSabotageFix && activeSabotage && !isLocalDead && (
            <button
              type="button"
              onClick={onFixSabotage}
              className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-500 to-red-500 border-2 border-white/40 text-white font-extrabold text-[10px] flex flex-col items-center justify-center gap-0.5 shadow-[0_0_24px_rgba(239,68,68,0.65)] animate-pulse cursor-pointer"
            >
              <Wrench className="w-5 h-5" />
              <span>PERBAIKI</span>
            </button>
          )}

          {/* TASK USE (Crew & Ghost) */}
          {nearbyTask && !isImpostor && (
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                onOpenTask(nearbyTask);
              }}
              className="w-16 h-16 rounded-full bg-amber-400 hover:bg-amber-300 border-2 border-amber-200/70 text-neutral-950 font-extrabold text-[10px] flex flex-col items-center justify-center gap-0.5 shadow-[0_10px_28px_rgba(245,158,11,0.45)] cursor-pointer"
            >
              <Wrench className="w-5 h-5" />
              <span>TASK</span>
            </button>
          )}

          {/* REPORT BODY */}
          {nearbyBody && !isLocalDead && (
            <button
              type="button"
              onClick={() => onReportBody(nearbyBody.victimId)}
              className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 border-2 border-rose-300/70 text-white font-extrabold text-[10px] flex flex-col items-center justify-center gap-0.5 shadow-[0_0_28px_rgba(225,29,72,0.65)] animate-pulse cursor-pointer"
            >
              <Megaphone className="w-5 h-5" />
              <span>REPORT</span>
            </button>
          )}

          {/* EMERGENCY BUTTON */}
          {nearEmergency && !isLocalDead && !emergencyUsed && !activeSabotage && (
            <button
              type="button"
              onClick={onCallEmergency}
              className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 border-2 border-red-300/60 text-white font-extrabold text-[9px] flex flex-col items-center justify-center gap-0.5 shadow-[0_10px_28px_rgba(220,38,38,0.5)] cursor-pointer"
            >
              <AlertTriangle className="w-5 h-5" />
              <span>MEETING</span>
            </button>
          )}

          {/* IMPOSTOR: VENT TELEPORT */}
          {isImpostor && !isLocalDead && nearbyVent && (
            <button
              type="button"
              onClick={() => onUseVent(nearbyVent)}
              className="w-14 h-14 rounded-full bg-sky-600/90 hover:bg-sky-500 border-2 border-sky-200/70 text-white font-extrabold text-[9px] flex flex-col items-center justify-center gap-0.5 shadow-[0_0_20px_rgba(56,189,248,0.55)] cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>VENT</span>
            </button>
          )}

          {/* IMPOSTOR: SABOTAGE */}
          {isImpostor && !isLocalDead && (
            <button
              type="button"
              disabled={Boolean(activeSabotage) || sabotageCooldown > 0}
              onClick={() => {
                audioEngine.playUiClick();
                setSabotageMenuOpen((v) => !v);
              }}
              className="w-14 h-14 rounded-full bg-neutral-900/90 border-2 border-amber-400/50 text-amber-200 font-bold text-[9px] flex flex-col items-center justify-center gap-0.5 shadow-xl disabled:opacity-40 cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>{sabotageCooldown > 0 ? `${sabotageCooldown}s` : 'SABOT'}</span>
            </button>
          )}

          {/* IMPOSTOR: KILL */}
          {isImpostor && !isLocalDead && (
            <button
              type="button"
              disabled={!nearbyKillTarget || killCooldown > 0}
              onClick={() => {
                if (nearbyKillTarget) {
                  onKillTarget(
                    nearbyKillTarget.subjectId,
                    nearbyKillTarget.x,
                    nearbyKillTarget.z
                  );
                }
              }}
              className={`w-16 h-16 rounded-full border-2 font-extrabold text-[10px] flex flex-col items-center justify-center gap-0.5 shadow-2xl transition-all ${
                nearbyKillTarget && killCooldown === 0
                  ? 'bg-red-600 hover:bg-red-500 border-red-300 text-white shadow-[0_0_28px_rgba(220,38,38,0.75)] scale-105 cursor-pointer'
                  : 'bg-neutral-900/85 border-white/15 text-neutral-400 opacity-55 cursor-not-allowed'
              }`}
            >
              <Skull className="w-5 h-5" />
              <span>{killCooldown > 0 ? `${killCooldown}s` : 'KILL'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Compass,
  DoorOpen,
  Eye,
  EyeOff,
  Flame,
  LogOut,
  Map as MapIcon,
  Megaphone,
  Skull,
  Wrench,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { PlayerRole, SubjectId } from '../../types/game';
import {
  HUNT_MAP_BOUNDS,
  HUNT_MAP_IMAGE_URL,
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
  localVentId: string | null;
  introActive: boolean;
  bannerText: string | null;
  onOpenTask: (task: HuntTaskStation) => void;
  onReportBody: (victimId: SubjectId) => void;
  onCallEmergency: () => void;
  onKillTarget: (victimId: SubjectId, x: number, z: number) => void;
  onEnterVent: (vent: HuntVent) => void;
  onMoveVent: (targetVent: HuntVent) => void;
  onExitVent: () => void;
  onSkipIntro: () => void;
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
  localVentId,
  introActive,
  bannerText,
  onOpenTask,
  onReportBody,
  onCallEmergency,
  onKillTarget,
  onEnterVent,
  onMoveVent,
  onExitVent,
  onSkipIntro,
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
  const activeVent = localVentId ? HUNT_VENTS.find((v) => v.id === localVentId) ?? null : null;
  const targetVent = activeVent
    ? HUNT_VENTS.find((v) => v.id === activeVent.targetVentId) ?? null
    : null;
  const activeVentRoomName = activeVent ? activeVent.label : '';
  const targetVentRoomName = targetVent ? targetVent.label : '';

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
              ? '⚡ LISTRIK MATI — PERBAIKI DI POWER GENERATOR'
              : `☢️ SERVER MELTDOWN (${activeSabotage.timeLeft}s) — PERBAIKI DI SERVER VAULT`}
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

        {/* 1:1 Live Artwork Mini-Map (shows the exact Penthouse Tower image with live player, tasks, vents & sabotage!) */}
        <div
          onClick={() => setMapExpanded((v) => !v)}
          className={`relative rounded-2xl border border-amber-400/35 bg-[#0c121e]/95 backdrop-blur-xl shadow-2xl overflow-hidden transition-all duration-200 cursor-pointer ${
            mapExpanded
              ? 'w-[300px] h-[169px] sm:w-[400px] sm:h-[225px]'
              : 'w-[156px] h-[88px] sm:w-[208px] sm:h-[117px]'
          }`}
        >
          <img
            src={HUNT_MAP_IMAGE_URL}
            alt="Midnight Penthouse Tower Map"
            draggable={false}
            className="w-full h-full object-cover opacity-95"
          />

          {/* Impostor Vent Dots */}
          {isImpostor &&
            HUNT_VENTS.map((vent) => (
              <span
                key={vent.id}
                style={{
                  left: `${toMapPercentX(vent.x)}%`,
                  top: `${toMapPercentZ(vent.z)}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-[2px] bg-sky-400 border border-slate-950"
              />
            ))}

          {/* Crew Task Markers (Yellow = pending, Green = done) */}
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
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-950 ${
                    done ? 'w-2 h-2 bg-emerald-400' : 'w-2.5 h-2.5 bg-amber-300 animate-pulse'
                  }`}
                />
              );
            })}

          {/* Active Sabotage Flashing Beacon */}
          {activeSabotage &&
            HUNT_SABOTAGE_STATIONS.filter((s) => s.type === activeSabotage.type).map((s) => (
              <span
                key={s.id}
                style={{
                  left: `${toMapPercentX(s.x)}%`,
                  top: `${toMapPercentZ(s.z)}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-red-500 border-2 border-white animate-ping"
              />
            ))}

          {/* Live Local Player Dot */}
          <span
            style={{
              left: `${toMapPercentX(playerX)}%`,
              top: `${toMapPercentZ(playerZ)}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-emerald-400 shadow-[0_0_10px_rgba(52,211,153,1)]"
          />
        </div>
      </div>

      {/* Cinematic Post-Meeting Dispersal Intro Banner */}
      {introActive && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex flex-col items-center justify-end pb-14 sm:pb-20 px-4 bg-gradient-to-t from-black/70 via-transparent to-black/35">
          <div className="w-full max-w-md rounded-3xl bg-[#0b101c]/90 border border-white/15 backdrop-blur-2xl px-5 py-4 text-center shadow-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/35 text-[10px] font-extrabold tracking-[0.2em] text-amber-200 uppercase">
              MEETING SELESAI
            </span>
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
              Bubar &amp; Mulai Misi!
            </h2>
            <p className="text-xs text-neutral-300 leading-relaxed">
              {isImpostor
                ? 'Sebarkan diri ke koridor tower, manfaatkan 3 jaringan Vent & Sabotase, lalu eliminasi Crew!'
                : 'Sebarkan diri ke 11 ruangan Midnight Penthouse Tower dan selesaikan seluruh task bersama!'}
            </p>
            <button
              type="button"
              onClick={onSkipIntro}
              className="mt-1 px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-semibold text-neutral-200 cursor-pointer transition-colors"
            >
              Lewati
            </button>
          </div>
        </div>
      )}

      {/* Vent Hiding Top-Center Status Badge */}
      {activeVent && !introActive && (
        <div className="fixed top-16 sm:top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-[#091524]/92 border border-sky-400/60 text-center shadow-[0_0_24px_rgba(56,189,248,0.4)] backdrop-blur-xl flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
          <span className="text-[11px] sm:text-xs font-extrabold tracking-wider text-sky-200 uppercase whitespace-nowrap">
            SEMBUNYI DI VENT · {activeVentRoomName}
          </span>
        </div>
      )}

      {/* Subtle Desktop Movement Hint (hidden while in Vent or Intro) */}
      {!activeVent && !introActive && (
        <div className="hidden sm:block fixed bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/55 border border-white/10 text-[10px] text-neutral-300/90 backdrop-blur-md whitespace-nowrap">
          WASD / Panah untuk bergerak
        </div>
      )}

      {/* Vent Hiding Controls (Large ergonomic Move & Exit Vent buttons!) */}
      {activeVent && !introActive && (
        <div className="pointer-events-auto fixed bottom-6 inset-x-4 pb-[env(safe-area-inset-bottom)] flex items-center justify-center gap-3">
          {targetVent && (
            <button
              type="button"
              onClick={() => onMoveVent(targetVent)}
              className="flex items-center gap-2.5 px-5 py-4 rounded-2xl bg-sky-600 hover:bg-sky-500 active:scale-95 border-2 border-sky-200/75 text-white font-extrabold text-sm shadow-[0_0_28px_rgba(56,189,248,0.55)] transition-all cursor-pointer"
            >
              <ArrowRightLeft className="w-5 h-5 shrink-0" />
              <span>PINDAH → {targetVentRoomName}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExitVent}
            className="flex items-center gap-2 px-5 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-95 border-2 border-amber-100/80 text-neutral-950 font-black text-sm shadow-[0_0_28px_rgba(245,158,11,0.55)] transition-all cursor-pointer"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span>KELUAR VENT</span>
          </button>
        </div>
      )}

      {/* Bottom-Right: Ergonomic Large Mobile Action Dock (hidden during Intro or while inside Vent) */}
      {!activeVent && !introActive && (
        <div className="pointer-events-auto fixed bottom-5 right-4 sm:bottom-8 sm:right-6 pb-[env(safe-area-inset-bottom)] flex flex-col items-end gap-3">
          {/* Impostor Sabotage Popover */}
          {isImpostor && !isLocalDead && sabotageMenuOpen && (
            <div className="rounded-2xl border border-red-400/45 bg-neutral-950/95 backdrop-blur-2xl p-3 shadow-2xl space-y-2 w-56">
              <button
                type="button"
                disabled={Boolean(activeSabotage) || sabotageCooldown > 0}
                onClick={() => {
                  setSabotageMenuOpen(false);
                  onTriggerSabotage('lights');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25 active:scale-95 text-sm font-bold disabled:opacity-35 cursor-pointer"
              >
                <Zap className="w-4 h-4 shrink-0" />
                <span>Matikan Lampu</span>
              </button>
              <button
                type="button"
                disabled={Boolean(activeSabotage) || sabotageCooldown > 0}
                onClick={() => {
                  setSabotageMenuOpen(false);
                  onTriggerSabotage('reactor');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 hover:bg-red-500/25 active:scale-95 text-sm font-bold disabled:opacity-35 cursor-pointer"
              >
                <Flame className="w-4 h-4 shrink-0" />
                <span>Meltdown Server (35s)</span>
              </button>
            </div>
          )}

          {/* Kill Target Lock-On Pill right above the KILL button */}
          {isImpostor && !isLocalDead && nearbyKillTarget && killCooldown === 0 && (
            <div className="px-3 py-1 rounded-full bg-red-600/90 border border-red-200/70 text-[11px] font-extrabold text-white shadow-[0_0_20px_rgba(239,68,68,0.65)]">
              ☠ Target: {nearbyKillTarget.nickname}
            </div>
          )}

          <div className="flex items-end gap-3">
            {/* FIX SABOTAGE */}
            {nearSabotageFix && activeSabotage && !isLocalDead && (
              <button
                type="button"
                onClick={onFixSabotage}
                className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-500 to-red-500 border-2 border-white/50 text-white font-black text-[11px] flex flex-col items-center justify-center gap-1 shadow-[0_0_28px_rgba(239,68,68,0.7)] active:scale-95 animate-pulse cursor-pointer"
              >
                <Wrench className="w-7 h-7" />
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
                className="w-20 h-20 rounded-full bg-amber-400 hover:bg-amber-300 border-2 border-amber-100/80 text-neutral-950 font-black text-xs flex flex-col items-center justify-center gap-1 shadow-[0_10px_30px_rgba(245,158,11,0.5)] active:scale-95 cursor-pointer"
              >
                <Wrench className="w-7 h-7" />
                <span>TASK</span>
              </button>
            )}

            {/* REPORT BODY */}
            {nearbyBody && !isLocalDead && (
              <button
                type="button"
                onClick={() => onReportBody(nearbyBody.victimId)}
                className="w-20 h-20 rounded-full bg-rose-600 hover:bg-rose-500 border-2 border-rose-200/80 text-white font-black text-[11px] flex flex-col items-center justify-center gap-1 shadow-[0_0_30px_rgba(225,29,72,0.7)] active:scale-95 animate-pulse cursor-pointer"
              >
                <Megaphone className="w-7 h-7" />
                <span>REPORT</span>
              </button>
            )}

            {/* EMERGENCY BUTTON */}
            {nearEmergency && !isLocalDead && !emergencyUsed && !activeSabotage && (
              <button
                type="button"
                onClick={onCallEmergency}
                className="w-20 h-20 rounded-full bg-red-600 hover:bg-red-500 border-2 border-red-200/70 text-white font-black text-[10px] flex flex-col items-center justify-center gap-1 shadow-[0_10px_30px_rgba(220,38,38,0.55)] active:scale-95 cursor-pointer"
              >
                <AlertTriangle className="w-7 h-7" />
                <span>MEETING</span>
              </button>
            )}

            {/* IMPOSTOR: ENTER VENT */}
            {isImpostor && !isLocalDead && nearbyVent && (
              <button
                type="button"
                onClick={() => onEnterVent(nearbyVent)}
                className="w-[68px] h-[68px] rounded-full bg-sky-600/95 hover:bg-sky-500 border-2 border-sky-200/80 text-white font-black text-[10px] flex flex-col items-center justify-center gap-1 shadow-[0_0_24px_rgba(56,189,248,0.6)] active:scale-95 cursor-pointer"
              >
                <Compass className="w-6 h-6" />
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
                className="w-[68px] h-[68px] rounded-full bg-neutral-900/92 border-2 border-amber-400/55 text-amber-200 font-extrabold text-[10px] flex flex-col items-center justify-center gap-1 shadow-xl active:scale-95 disabled:opacity-40 cursor-pointer"
              >
                <Zap className="w-6 h-6" />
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
                className={`w-20 h-20 rounded-full border-2 font-black text-xs flex flex-col items-center justify-center gap-1 shadow-2xl active:scale-95 transition-all ${
                  nearbyKillTarget && killCooldown === 0
                    ? 'bg-red-600 hover:bg-red-500 border-red-200 text-white shadow-[0_0_32px_rgba(220,38,38,0.85)] scale-105 cursor-pointer'
                    : 'bg-neutral-900/88 border-white/15 text-neutral-400 opacity-55 cursor-not-allowed'
                }`}
              >
                <Skull className="w-7 h-7" />
                <span>{killCooldown > 0 ? `${killCooldown}s` : 'KILL'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

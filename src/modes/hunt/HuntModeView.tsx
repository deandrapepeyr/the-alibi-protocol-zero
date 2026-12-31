import { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import { ShieldCheck, Skull } from 'lucide-react';
import { MobileLobbyControls } from '../../components/ui/MobileLobbyControls';
import { MobileLobbyInput } from '../../scene/LobbyCharacterController';
import {
  LobbyPlayer,
  LobbyTransform,
  LobbyTransformMap,
  PlayerRole,
  SubjectId,
} from '../../types/game';
import { audioEngine } from '../../lib/audioEngine';
import { HuntHudTickInfo } from './HuntCanvas2D';
import { HuntHudOverlay } from './HuntHudOverlay';
import { HuntGameOverModal, HuntMeetingModal } from './HuntMeetingModal';
import { HuntTopDown3D } from './HuntTopDown3D';
import { TaskMiniGameModal } from './TaskMiniGameModal';
import { HuntTaskStation, HuntVent } from './types';
import { useHuntGame } from './useHuntGame';

interface HuntModeViewProps {
  roomCode: string | null;
  players: LobbyPlayer[];
  saboteurIds: SubjectId[];
  localSubjectId: SubjectId;
  localRole: PlayerRole;
  fellowSaboteurs: SubjectId[];
  getDisplayName: (id: SubjectId) => string;
  isHost: boolean;
  localTransformRef: MutableRefObject<LobbyTransform>;
  remoteTransformsRef: MutableRefObject<LobbyTransformMap>;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
  onUpdateLocalTransform: (transform: LobbyTransform, forceBroadcast?: boolean) => void;
  onReturnToLobby: () => void;
}

const INTRO_DURATION_MS = 6500;

/** Dramatic Hunt-specific Role Assignment Roulette (CREW vs IMPOSTOR) shown at match start */
function HuntRoleRevealModal({
  visible,
  localRole,
  fellowSaboteurs,
  getDisplayName,
  onDone,
}: {
  visible: boolean;
  localRole: PlayerRole;
  fellowSaboteurs: SubjectId[];
  getDisplayName: (id: SubjectId) => string;
  onDone: () => void;
}) {
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [locked, setLocked] = useState(false);

  const isImpostor = localRole === 'SABOTEUR';

  useEffect(() => {
    if (!visible) {
      setLocked(false);
      return;
    }
    const targetIdx = isImpostor ? 1 : 0;
    const totalSteps = 10 + (targetIdx === 1 ? 1 : 0);
    const timers: number[] = [];
    setLocked(false);
    setHighlightIdx(0);

    let elapsed = 0;
    for (let step = 1; step <= totalSteps; step++) {
      const p = step / totalSteps;
      elapsed += Math.round(90 + Math.pow(p, 2.1) * 260);
      const idx = step % 2;
      const isFinal = step === totalSteps;
      timers.push(
        window.setTimeout(() => {
          setHighlightIdx(idx);
          if (isFinal) {
            setLocked(true);
            audioEngine.playUiConfirm();
          } else {
            audioEngine.playUiClick();
          }
        }, elapsed)
      );
    }

    // Auto-continue cleanly into the Meeting Dispersal camera after players see their role
    timers.push(
      window.setTimeout(() => {
        onDone();
      }, elapsed + 2800)
    );

    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [isImpostor, onDone, visible]);

  if (!visible) return null;

  return (
    <div
      onClick={() => {
        if (locked) onDone();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05070e]/92 backdrop-blur-md font-sans select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-[#0d1220] border border-white/15 p-6 text-center shadow-2xl space-y-5"
      >
        <div className="space-y-1">
          <span className="block text-[10px] font-bold tracking-[0.26em] text-amber-300 uppercase">
            {locked ? 'PERAN TERPILIH · HUNT' : 'MENGACAK PERAN HUNT...'}
          </span>
          <h2 className="text-xl font-black text-white tracking-tight">
            {locked
              ? isImpostor
                ? 'KAMU ADALAH IMPOSTOR'
                : 'KAMU ADALAH CREW'
              : 'Menentukan Peranmu...'}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            {
              key: 'crew',
              label: 'CREW',
              sub: 'Selesaikan Task',
              icon: ShieldCheck,
              activeCls:
                'border-emerald-400 bg-emerald-500/20 text-emerald-100 shadow-[0_0_28px_rgba(16,185,129,0.4)] scale-[1.03]',
            },
            {
              key: 'impostor',
              label: 'IMPOSTOR',
              sub: 'Sabotase & Kill',
              icon: Skull,
              activeCls:
                'border-red-400 bg-red-500/20 text-red-100 shadow-[0_0_28px_rgba(239,68,68,0.45)] scale-[1.03]',
            },
          ].map((card, idx) => {
            const Icon = card.icon;
            const active = highlightIdx === idx;
            const dimmed = locked && !active;
            return (
              <div
                key={card.key}
                className={`rounded-2xl border-2 p-4 flex flex-col items-center gap-2 transition-all duration-150 ${
                  active
                    ? card.activeCls
                    : dimmed
                      ? 'border-white/5 bg-white/[0.02] text-neutral-600 opacity-35 scale-95'
                      : 'border-white/10 bg-white/[0.04] text-neutral-400'
                }`}
              >
                <Icon className="w-8 h-8" />
                <span className="text-sm font-black tracking-wider">{card.label}</span>
                <span className="text-[11px] opacity-80">{card.sub}</span>
              </div>
            );
          })}
        </div>

        {locked ? (
          <div className="space-y-3">
            <p className="text-xs text-neutral-300 leading-relaxed">
              {isImpostor
                ? 'Gunakan Vent untuk sembunyi, lakukan Sabotase, dan eliminasi Crew saat cooldown siap!'
                : 'Jelajahi 6 ruangan kantor, selesaikan seluruh task, dan laporkan jasad yang ditemukan.'}
            </p>
            {isImpostor && fellowSaboteurs.length > 0 && (
              <div className="text-xs text-red-200 bg-red-500/15 border border-red-400/30 rounded-xl px-3.5 py-2">
                <span className="text-red-300/80">Rekan Impostor: </span>
                <strong className="text-white">
                  {fellowSaboteurs.map(getDisplayName).join(', ')}
                </strong>
              </div>
            )}
            <button
              type="button"
              onClick={onDone}
              className="w-full py-2.5 rounded-full text-xs font-extrabold tracking-wider uppercase bg-white text-neutral-950 hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Masuk Meeting Room
            </button>
          </div>
        ) : (
          <div className="py-1 flex items-center justify-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.2s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.1s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce" />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Complete Self-Contained Protocol Hunt Mode (Tasks, Kill, Bodies, Report, Sabotage, Meeting & Voting).
 * Completely isolated from Alibi mode via its own `alibi-hunt-<roomCode>` Supabase channel.
 */
export function HuntModeView({
  roomCode,
  players,
  saboteurIds,
  localSubjectId,
  localRole,
  fellowSaboteurs,
  getDisplayName,
  isHost,
  localTransformRef,
  remoteTransformsRef,
  mobileInputRef,
  onUpdateLocalTransform,
  onReturnToLobby,
}: HuntModeViewProps) {
  const hunt = useHuntGame({
    roomCode,
    players,
    localSubjectId,
    localRole,
    saboteurIds,
    isHost,
    getDisplayName,
  });

  const [openTask, setOpenTask] = useState<HuntTaskStation | null>(null);
  const [roleRevealActive, setRoleRevealActive] = useState<boolean>(true);
  const [introActive, setIntroActive] = useState<boolean>(false);
  const [introStartedAt, setIntroStartedAt] = useState<number>(() => performance.now());
  const wasInMeetingRef = useRef<boolean>(false);

  const handleFinishRoleReveal = useCallback(() => {
    setRoleRevealActive(false);
    setIntroStartedAt(performance.now());
    setIntroActive(true);
  }, []);

  // Trigger smooth Post-Meeting Dispersal camera animation right after any Meeting closes
  useEffect(() => {
    const inMeeting = Boolean(hunt.meeting);
    if (wasInMeetingRef.current && !inMeeting && !hunt.gameOver) {
      setIntroStartedAt(performance.now());
      setIntroActive(true);
    }
    wasInMeetingRef.current = inMeeting;
  }, [hunt.gameOver, hunt.meeting]);

  useEffect(() => {
    if (!introActive) return;
    audioEngine.playUiConfirm();
    const timer = window.setTimeout(() => {
      setIntroActive(false);
    }, INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [introActive, introStartedAt]);

  const [hudState, setHudState] = useState<HuntHudTickInfo>({
    x: 0,
    z: 3.5,
    yaw: 0,
    roomId: 'meeting',
    roomName: 'Meeting Room',
    nearbyTask: null,
    nearEmergency: false,
    nearbyBody: null,
    nearbyKillTarget: null,
    nearSabotageFix: false,
    nearbyVent: null,
  });

  const handleHudTick = useCallback((info: HuntHudTickInfo) => {
    setHudState(info);
  }, []);

  // Enter Vent -> hide character inside vent & switch camera smoothly to 360° 3rd-Person Vent POV
  const handleEnterVent = useCallback(
    (vent: HuntVent) => {
      audioEngine.playSoftLanding();
      const cur = localTransformRef.current;
      const next = { ...cur, x: vent.x, y: 0, z: vent.z, isMoving: false, isJumping: false };
      localTransformRef.current = next;
      onUpdateLocalTransform(next, true);
      hunt.setLocalVentState(vent.id);
    },
    [hunt, localTransformRef, onUpdateLocalTransform]
  );

  // Move to paired Vent while STAYING hidden in 3rd-Person Vent POV!
  const handleMoveVent = useCallback(
    (targetVent: HuntVent) => {
      audioEngine.playUiClick();
      const cur = localTransformRef.current;
      const next = {
        ...cur,
        x: targetVent.x,
        y: 0,
        z: targetVent.z,
        isMoving: false,
        isJumping: false,
      };
      localTransformRef.current = next;
      onUpdateLocalTransform(next, true);
      hunt.setLocalVentState(targetVent.id);
    },
    [hunt, localTransformRef, onUpdateLocalTransform]
  );

  // Exit Vent -> pop back out at current vent & return to First-Person POV
  const handleExitVent = useCallback(() => {
    audioEngine.playSoftLanding();
    hunt.setLocalVentState(null);
  }, [hunt]);

  const controlsLocked = Boolean(openTask || hunt.meeting || hunt.gameOver || roleRevealActive);
  const activeKillTargetId =
    localRole === 'SABOTEUR' &&
    !hunt.isLocalDead &&
    hunt.killCooldown === 0 &&
    !hunt.localVentId &&
    !introActive &&
    !roleRevealActive
      ? hudState.nearbyKillTarget?.subjectId ?? null
      : null;

  return (
    <main className="fixed inset-0 w-full h-full overflow-hidden bg-[#0b111c]">
      <HuntTopDown3D
        players={players}
        deadIds={hunt.deadIds}
        saboteurIds={saboteurIds}
        bodies={hunt.bodies}
        ventingPlayers={hunt.ventingPlayers}
        localVentId={hunt.localVentId}
        killTargetId={activeKillTargetId}
        introActive={introActive || roleRevealActive}
        introStartedAt={introStartedAt}
        completedTaskIds={hunt.localCompletedTaskIds}
        activeSabotage={hunt.activeSabotage}
        localSubjectId={localSubjectId}
        localRole={localRole}
        isLocalDead={hunt.isLocalDead}
        controlsLocked={controlsLocked}
        teleportResetNonce={hunt.teleportResetNonce}
        localTransformRef={localTransformRef}
        remoteTransformsRef={remoteTransformsRef}
        mobileInputRef={mobileInputRef}
        onUpdateLocalTransform={onUpdateLocalTransform}
        onHudTick={handleHudTick}
      />

      <HuntHudOverlay
        localRole={localRole}
        isLocalDead={hunt.isLocalDead}
        fellowSaboteurs={fellowSaboteurs}
        getDisplayName={getDisplayName}
        isHost={isHost}
        playerX={hudState.x}
        playerZ={hudState.z}
        playerYaw={hudState.yaw}
        currentRoomId={hudState.roomId}
        currentRoomName={hudState.roomName}
        completedTaskIds={hunt.localCompletedTaskIds}
        taskProgressPercent={hunt.taskProgressPercent}
        nearbyTask={hudState.nearbyTask}
        nearEmergency={hudState.nearEmergency}
        emergencyUsed={hunt.emergencyUsed}
        nearbyBody={hudState.nearbyBody}
        nearbyKillTarget={hudState.nearbyKillTarget}
        killCooldown={hunt.killCooldown}
        sabotageCooldown={hunt.sabotageCooldown}
        activeSabotage={hunt.activeSabotage}
        nearSabotageFix={hudState.nearSabotageFix}
        nearbyVent={hudState.nearbyVent}
        localVentId={hunt.localVentId}
        introActive={introActive}
        bannerText={hunt.bannerText}
        onOpenTask={(task) => setOpenTask(task)}
        onReportBody={(victimId) => hunt.callMeeting('body', victimId)}
        onCallEmergency={() => hunt.callMeeting('emergency')}
        onKillTarget={(victimId, x, z) => hunt.performKill(victimId, x, z)}
        onEnterVent={handleEnterVent}
        onMoveVent={handleMoveVent}
        onExitVent={handleExitVent}
        onSkipIntro={() => setIntroActive(false)}
        onTriggerSabotage={(type) => hunt.triggerSabotage(type)}
        onFixSabotage={hunt.fixActiveSabotage}
        onReturnToLobby={onReturnToLobby}
      />

      {/* Match-Start Role Selection Roulette (CREW vs IMPOSTOR) */}
      <HuntRoleRevealModal
        visible={roleRevealActive}
        localRole={localRole}
        fellowSaboteurs={fellowSaboteurs}
        getDisplayName={getDisplayName}
        onDone={handleFinishRoleReveal}
      />

      {/* Interactive Crew Task Mini-Game Modal */}
      <TaskMiniGameModal
        task={openTask}
        onComplete={(taskId) => {
          hunt.completeTask(taskId);
          setOpenTask(null);
        }}
        onClose={() => setOpenTask(null)}
      />

      {/* Emergency / Dead Body Meeting Chat & Voting Modal */}
      <HuntMeetingModal
        meeting={hunt.meeting}
        messages={hunt.meetingMessages}
        players={players}
        deadIds={hunt.deadIds}
        localSubjectId={localSubjectId}
        isLocalDead={hunt.isLocalDead}
        getDisplayName={getDisplayName}
        onSendChat={hunt.sendMeetingChat}
        onCastVote={hunt.castMeetingVote}
      />

      {/* Crew / Impostor Victory Overlay */}
      <HuntGameOverModal
        gameOver={hunt.gameOver}
        isHost={isHost}
        getDisplayName={getDisplayName}
        onReturnToLobby={onReturnToLobby}
      />

      {/* Large Ergonomic Mobile Joystick (hidden during modal, meeting, role reveal, intro, or while inside a Vent) */}
      <MobileLobbyControls
        visible={!controlsLocked && !introActive && !hunt.localVentId}
        mobileInputRef={mobileInputRef}
        hideActionButtons
        size="large"
      />
    </main>
  );
}

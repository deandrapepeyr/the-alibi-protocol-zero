import { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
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
import { HuntHudOverlay } from './HuntHudOverlay';
import { HuntGameOverModal, HuntMeetingModal } from './HuntMeetingModal';
import { HuntHudTickInfo, HuntScene } from './HuntScene';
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

const INTRO_DURATION_MS = 3300;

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
  const [introActive, setIntroActive] = useState<boolean>(true);
  const [introStartedAt, setIntroStartedAt] = useState<number>(() => performance.now());
  const wasInMeetingRef = useRef<boolean>(false);

  // Trigger smooth Post-Meeting Dispersal camera animation on initial match entry AND right after any Meeting closes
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

  // Enter Vent -> hide character inside vent & switch camera smoothly to 3rd-Person Vent POV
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

  const controlsLocked = Boolean(openTask || hunt.meeting || hunt.gameOver);
  const activeKillTargetId =
    localRole === 'SABOTEUR' &&
    !hunt.isLocalDead &&
    hunt.killCooldown === 0 &&
    !hunt.localVentId &&
    !introActive
      ? hudState.nearbyKillTarget?.subjectId ?? null
      : null;

  return (
    <main className="fixed inset-0 w-full h-full overflow-hidden bg-[#060911]">
      <HuntScene
        players={players}
        deadIds={hunt.deadIds}
        saboteurIds={saboteurIds}
        bodies={hunt.bodies}
        ventingPlayers={hunt.ventingPlayers}
        localVentId={hunt.localVentId}
        killTargetId={activeKillTargetId}
        introActive={introActive}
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

      {/* Large Ergonomic Mobile Joystick (hidden during modal, meeting, intro, or while inside a Vent) */}
      <MobileLobbyControls
        visible={!controlsLocked && !introActive && !hunt.localVentId}
        mobileInputRef={mobileInputRef}
        hideActionButtons
        size="large"
      />
    </main>
  );
}

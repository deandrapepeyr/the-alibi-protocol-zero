import { MutableRefObject, Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { buildSubjectConfigs, getTableMetrics } from '../config/subjects';
import {
  EndingOutcome,
  IntroTimelineState,
  LobbyBubbleMap,
  LobbyPlayer,
  LobbyTransform,
  LobbyTransformMap,
  SceneMode,
  SubjectId,
  SubjectRuntimeState,
} from '../types/game';
import { BlastDoor } from './BlastDoor';
import { BunkerRoom } from './BunkerRoom';
import { CameraRig } from './CameraRig';
import { DustParticles } from './DustParticles';
import { InterrogationTable } from './InterrogationTable';
import {
  LobbyCharacterController,
  MobileLobbyInput,
} from './LobbyCharacterController';
import { OverheadLamp } from './OverheadLamp';
import { SceneEffects } from './SceneEffects';
import { SubjectAvatar } from './SubjectAvatar';

interface BunkerSceneProps {
  sceneMode: SceneMode;
  isInLobbyFreeRoam: boolean;
  isGhostFreeRoam: boolean;
  lobbyPlayers: LobbyPlayer[];
  lobbyBubbles: LobbyBubbleMap;
  localLobbyTransformRef: MutableRefObject<LobbyTransform>;
  remoteLobbyTransformsRef: MutableRefObject<LobbyTransformMap>;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
  onUpdateLocalLobbyTransform: (transform: LobbyTransform, forceBroadcast?: boolean) => void;
  introTimeline: IntroTimelineState;
  subjects: Record<SubjectId, SubjectRuntimeState>;
  activeSeats: SubjectId[];
  localSubjectId: SubjectId;
  getDisplayName: (id: SubjectId) => string;
  spotlightTarget: SubjectId;
  activeTurnSubjectId: SubjectId | null;
  eliminatedSubjectIds: SubjectId[];
  jammedSubjectId: SubjectId | null;
  sabotageGlitchActive: boolean;
  endingOutcome: EndingOutcome | null;
}

export function BunkerScene({
  sceneMode,
  isInLobbyFreeRoam,
  isGhostFreeRoam,
  lobbyPlayers,
  lobbyBubbles,
  localLobbyTransformRef,
  remoteLobbyTransformsRef,
  mobileInputRef,
  onUpdateLocalLobbyTransform,
  introTimeline,
  subjects,
  activeSeats,
  localSubjectId,
  getDisplayName,
  spotlightTarget,
  activeTurnSubjectId,
  eliminatedSubjectIds,
  jammedSubjectId,
  sabotageGlitchActive,
  endingOutcome,
}: BunkerSceneProps) {
  const displaySeatCount = Math.max(3, activeSeats.length);
  const subjectConfigs = useMemo(
    () => buildSubjectConfigs(displaySeatCount),
    [displaySeatCount]
  );
  const tableMetrics = useMemo(
    () => getTableMetrics(displaySeatCount),
    [displaySeatCount]
  );
  const isCrimson =
    sceneMode === 'emergency' ||
    sceneMode === 'wrong_vote' ||
    sceneMode === 'kill_reveal' ||
    sceneMode === 'reveal' ||
    sceneMode === 'midnight_kill';
  const isBlackout = sceneMode === 'midnight_kill' || sceneMode === 'kill_reveal';
  const isFailedEnding =
    sceneMode === 'reveal' && endingOutcome !== null && !endingOutcome.isCorrect;

  return (
    <div className="fixed inset-0 w-full h-[100lvh] min-h-full bg-[#050608]">
      <Canvas
        shadows
        dpr={[1, 2]}
        resize={{ scroll: false, debounce: { scroll: 0, resize: 50 } }}
        camera={{ fov: 62, near: 0.1, far: 65, position: [0, 1.62, 11.4] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color
          attach="background"
          args={[isBlackout || isFailedEnding ? '#090103' : '#070a14']}
        />
        <fog
          attach="fog"
          args={[
            isBlackout || isFailedEnding
              ? '#180206'
              : isCrimson
                ? '#14050a'
                : '#090d1b',
            isBlackout ? 4.0 : 7.5,
            isBlackout ? 18 : 34,
          ]}
        />

        {/* Balanced Midnight Penthouse Lighting: warm ambient + cool midnight-blue city window fill */}
        <ambientLight
          intensity={isBlackout ? 0.08 : isCrimson ? 0.2 : 0.28}
          color={isCrimson ? '#520f1a' : '#2a3758'}
        />
        {/* Cool blue-violet moonlight / city glow spilling from panoramic -Z window */}
        <pointLight
          position={[0, 2.6, -5.2]}
          color={isCrimson ? '#dc2626' : '#5374c4'}
          intensity={isBlackout ? 1.8 : isCrimson ? 7.0 : 5.5}
          distance={14}
          decay={1.8}
        />
        <pointLight
          position={[-4.6, 2.2, -3.5]}
          color={isCrimson ? '#dc2626' : '#7353b8'}
          intensity={isCrimson ? 5.5 : 2.6}
          distance={12}
          decay={2}
        />
        <pointLight
          position={[4.6, 2.2, -3.5]}
          color={isCrimson ? '#dc2626' : '#c98a32'}
          intensity={isCrimson ? 5.5 : 2.4}
          distance={12}
          decay={2}
        />

        <Suspense fallback={null}>
          <BunkerRoom sceneMode={sceneMode} />
          <BlastDoor
            openProgress={introTimeline.doorOpenProgress}
            isShaking={isBlackout}
          />
          <InterrogationTable
            subjectConfigs={subjectConfigs}
            tableRadius={tableMetrics.tableRadius}
            subjects={subjects}
            sceneMode={sceneMode}
            spotlightTarget={spotlightTarget}
            activeTurnSubjectId={activeTurnSubjectId}
            jammedSubjectId={jammedSubjectId}
          />

          {subjectConfigs
            .filter((cfg) => activeSeats.includes(cfg.id))
            .map((cfg) => (
            <SubjectAvatar
              key={cfg.id}
              config={cfg}
              displayName={getDisplayName(cfg.id)}
              state={subjects[cfg.id]}
              sceneMode={sceneMode}
              localSubjectId={localSubjectId}
              spotlightTarget={spotlightTarget}
              activeTurnSubjectId={activeTurnSubjectId}
              isEliminated={eliminatedSubjectIds.includes(cfg.id)}
              isJammed={cfg.id === jammedSubjectId}
              endingOutcome={endingOutcome}
            />
          ))}

          {/* Interactive 3D Free-Roam Lobby Characters */}
          {isInLobbyFreeRoam && (
            <LobbyCharacterController
              mode="lobby"
              lobbyPlayers={lobbyPlayers}
              lobbyBubbles={lobbyBubbles}
              localSubjectId={localSubjectId}
              tableRadius={tableMetrics.tableRadius}
              localLobbyTransformRef={localLobbyTransformRef}
              remoteLobbyTransformsRef={remoteLobbyTransformsRef}
              mobileInputRef={mobileInputRef}
              onUpdateLocalTransform={onUpdateLocalLobbyTransform}
            />
          )}

          {/* Eliminated Ghost Free-Roam inside Midnight Penthouse (visible ONLY to eliminated Ghosts) */}
          {isGhostFreeRoam && (
            <LobbyCharacterController
              mode="ghost"
              lobbyPlayers={lobbyPlayers.filter((p) =>
                eliminatedSubjectIds.includes(p.subjectId)
              )}
              lobbyBubbles={lobbyBubbles}
              localSubjectId={localSubjectId}
              tableRadius={tableMetrics.tableRadius}
              localLobbyTransformRef={localLobbyTransformRef}
              remoteLobbyTransformsRef={remoteLobbyTransformsRef}
              mobileInputRef={mobileInputRef}
              onUpdateLocalTransform={onUpdateLocalLobbyTransform}
            />
          )}

          <OverheadLamp
            subjectConfigs={subjectConfigs}
            sceneMode={sceneMode}
            spotlightTarget={spotlightTarget}
            endingOutcome={endingOutcome}
          />
          <DustParticles sceneMode={sceneMode} />
          <CameraRig
            subjectConfigs={subjectConfigs}
            eyeRadius={tableMetrics.eyeRadius}
            sceneMode={sceneMode}
            isInLobbyFreeRoam={isInLobbyFreeRoam}
            isGhostFreeRoam={isGhostFreeRoam}
            localLobbyTransformRef={localLobbyTransformRef}
            introTimeline={introTimeline}
            localSubjectId={localSubjectId}
            spotlightTarget={spotlightTarget}
            activeTurnSubjectId={activeTurnSubjectId}
          />
          <SceneEffects
            sceneMode={sceneMode}
            sabotageGlitchActive={sabotageGlitchActive}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

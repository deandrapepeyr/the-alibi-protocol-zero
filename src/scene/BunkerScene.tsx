import { MutableRefObject, Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { CharacterColorId } from '../config/characterColors';
import { ParkourCoin } from '../config/lobbyParkour';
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
import { LobbyParkourCourse } from './LobbyParkourCourse';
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
  parkourCollectedUntil: Record<string, number>;
  parkourCollectedUntilRef: MutableRefObject<Record<string, number>>;
  onCollectParkourCoin: (coin: ParkourCoin) => void;
  introTimeline: IntroTimelineState;
  subjects: Record<SubjectId, SubjectRuntimeState>;
  activeSeats: SubjectId[];
  localSubjectId: SubjectId;
  getDisplayName: (id: SubjectId) => string;
  getSubjectColorId: (id: SubjectId) => CharacterColorId;
  spotlightTarget: SubjectId;
  activeTurnSubjectId: SubjectId | null;
  eliminatedSubjectIds: SubjectId[];
  jammedSubjectId: SubjectId | null;
  sabotageGlitchActive: boolean;
  endingOutcome: EndingOutcome | null;
  tutorialPreview?: { role: 'CREW' | 'IMPOSTOR' | 'JOKER'; slideIndex: number } | null;
}

const TUTORIAL_DEMO_SEATS: SubjectId[] = [
  'SUBJECT-A',
  'SUBJECT-B',
  'SUBJECT-C',
  'SUBJECT-D',
];

const TUTORIAL_DEMO_NAMES: Partial<Record<SubjectId, string>> = {
  'SUBJECT-A': 'Kamu',
  'SUBJECT-B': 'Raka',
  'SUBJECT-C': 'Dito',
  'SUBJECT-D': 'Nadia',
};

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
  parkourCollectedUntil,
  parkourCollectedUntilRef,
  onCollectParkourCoin,
  introTimeline,
  subjects,
  activeSeats,
  localSubjectId,
  getDisplayName,
  getSubjectColorId,
  spotlightTarget,
  activeTurnSubjectId,
  eliminatedSubjectIds,
  jammedSubjectId,
  sabotageGlitchActive,
  endingOutcome,
  tutorialPreview = null,
}: BunkerSceneProps) {
  const isMobile = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 768
    );
  }, []);

  const isTutorialLive = tutorialPreview !== null;

  const effectiveSceneMode: SceneMode = useMemo(() => {
    if (!tutorialPreview) return sceneMode;
    if (tutorialPreview.role === 'IMPOSTOR' && tutorialPreview.slideIndex === 2) {
      return 'midnight_kill';
    }
    if (
      (tutorialPreview.role === 'CREW' && tutorialPreview.slideIndex === 2) ||
      (tutorialPreview.role === 'JOKER' && tutorialPreview.slideIndex === 3)
    ) {
      return 'emergency';
    }
    return 'main';
  }, [sceneMode, tutorialPreview]);

  const effectiveActiveSeats = isTutorialLive ? TUTORIAL_DEMO_SEATS : activeSeats;
  const effectiveLocalSubjectId: SubjectId = isTutorialLive ? 'SUBJECT-A' : localSubjectId;
  const effectiveSpotlightTarget: SubjectId = isTutorialLive ? 'SUBJECT-C' : spotlightTarget;
  const effectiveActiveTurn: SubjectId | null = isTutorialLive
    ? tutorialPreview.slideIndex === 1
      ? 'SUBJECT-C'
      : 'SUBJECT-A'
    : activeTurnSubjectId;
  const effectiveJammedId: SubjectId | null =
    isTutorialLive && tutorialPreview.role === 'IMPOSTOR' && tutorialPreview.slideIndex === 1
      ? 'SUBJECT-B'
      : jammedSubjectId;
  const effectiveEliminated: SubjectId[] =
    isTutorialLive && tutorialPreview.role === 'CREW' && tutorialPreview.slideIndex === 3
      ? ['SUBJECT-A']
      : eliminatedSubjectIds;

  const effectiveSubjects = useMemo(() => {
    if (!isTutorialLive) return subjects;
    const demo = { ...subjects };
    for (const id of TUTORIAL_DEMO_SEATS) {
      const isTypingDemo = tutorialPreview.slideIndex === 1 && id === 'SUBJECT-C';
      demo[id] = {
        id,
        isLit: true,
        isTyping: isTypingDemo,
        bpm: 74,
        status: isTypingDemo ? 'TRANSMITTING' : 'ONLINE',
      };
    }
    return demo;
  }, [isTutorialLive, subjects, tutorialPreview]);

  const effectiveDisplayName = (id: SubjectId): string => {
    if (isTutorialLive) return TUTORIAL_DEMO_NAMES[id] ?? id;
    return getDisplayName(id);
  };

  const displaySeatCount = Math.max(3, effectiveActiveSeats.length);
  const subjectConfigs = useMemo(
    () => buildSubjectConfigs(displaySeatCount),
    [displaySeatCount]
  );
  const tableMetrics = useMemo(
    () => getTableMetrics(displaySeatCount),
    [displaySeatCount]
  );
  const isCrimson =
    effectiveSceneMode === 'emergency' ||
    effectiveSceneMode === 'wrong_vote' ||
    effectiveSceneMode === 'kill_reveal' ||
    effectiveSceneMode === 'reveal' ||
    effectiveSceneMode === 'midnight_kill';
  const isBlackout =
    effectiveSceneMode === 'midnight_kill' || effectiveSceneMode === 'kill_reveal';
  const isFailedEnding =
    effectiveSceneMode === 'reveal' && endingOutcome !== null && !endingOutcome.isCorrect;

  return (
    <div className="fixed inset-0 w-full h-[100lvh] min-h-full bg-[#050608]">
      <Canvas
        shadows={!isMobile}
        dpr={isMobile ? [1, 1.25] : [1, 1.5]}
        resize={{ scroll: false, debounce: { scroll: 0, resize: 50 } }}
        camera={{ fov: 62, near: 0.1, far: 65, position: [0, 1.62, 11.4] }}
        gl={{ antialias: isMobile, powerPreference: 'high-performance' }}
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
        {/* Cool blue-violet moonlight / city glow spilling from panoramic -Z window (interior only) */}
        {effectiveSceneMode !== 'lobby' && (
          <>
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
          </>
        )}

        <Suspense fallback={null}>
          <BunkerRoom sceneMode={effectiveSceneMode} />
          <BlastDoor
            openProgress={
              isTutorialLive || effectiveSceneMode === 'lobby'
                ? 0
                : introTimeline.doorOpenProgress
            }
            isShaking={isBlackout}
          />
          <InterrogationTable
            subjectConfigs={subjectConfigs}
            tableRadius={tableMetrics.tableRadius}
            subjects={effectiveSubjects}
            sceneMode={effectiveSceneMode}
            spotlightTarget={effectiveSpotlightTarget}
            activeTurnSubjectId={effectiveActiveTurn}
            jammedSubjectId={effectiveJammedId}
          />

          {subjectConfigs
            .filter((cfg) => effectiveActiveSeats.includes(cfg.id))
            .map((cfg) => (
            <SubjectAvatar
              key={cfg.id}
              config={cfg}
              displayName={effectiveDisplayName(cfg.id)}
              colorId={getSubjectColorId(cfg.id)}
              state={effectiveSubjects[cfg.id]}
              sceneMode={effectiveSceneMode}
              localSubjectId={effectiveLocalSubjectId}
              spotlightTarget={effectiveSpotlightTarget}
              activeTurnSubjectId={effectiveActiveTurn}
              isEliminated={effectiveEliminated.includes(cfg.id)}
              isJammed={cfg.id === effectiveJammedId}
              endingOutcome={isTutorialLive ? null : endingOutcome}
              forceShowInThirdPerson={isTutorialLive}
            />
          ))}

          {/* Rooftop Sky Parkour Mini-Game Platforms & Spinning Gold Coins */}
          <LobbyParkourCourse
            visible={effectiveSceneMode === 'lobby' && !isTutorialLive}
            collectedUntil={parkourCollectedUntil}
          />

          {/* Interactive 3D Free-Roam Lobby Characters */}
          {isInLobbyFreeRoam && !isTutorialLive && (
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
              parkourCollectedUntilRef={parkourCollectedUntilRef}
              onCollectParkourCoin={onCollectParkourCoin}
            />
          )}

          {/* Eliminated Ghost Free-Roam inside Midnight Penthouse (visible ONLY to eliminated Ghosts) */}
          {isGhostFreeRoam && !isTutorialLive && (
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
            sceneMode={effectiveSceneMode}
            spotlightTarget={effectiveSpotlightTarget}
            endingOutcome={isTutorialLive ? null : endingOutcome}
          />
          <DustParticles sceneMode={effectiveSceneMode} />
          <CameraRig
            subjectConfigs={subjectConfigs}
            eyeRadius={tableMetrics.eyeRadius}
            sceneMode={effectiveSceneMode}
            isInLobbyFreeRoam={isInLobbyFreeRoam && !isTutorialLive}
            isGhostFreeRoam={isGhostFreeRoam && !isTutorialLive}
            tutorialPreview={tutorialPreview}
            localLobbyTransformRef={localLobbyTransformRef}
            introTimeline={introTimeline}
            localSubjectId={effectiveLocalSubjectId}
            spotlightTarget={effectiveSpotlightTarget}
            activeTurnSubjectId={effectiveActiveTurn}
          />
          <SceneEffects
            sceneMode={effectiveSceneMode}
            isMobile={isMobile}
            sabotageGlitchActive={
              sabotageGlitchActive ||
              (isTutorialLive &&
                tutorialPreview.role === 'IMPOSTOR' &&
                tutorialPreview.slideIndex === 1)
            }
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

import { Html } from '@react-three/drei';
import {
  CharacterColorId,
  getCharacterColorPreset,
} from '../config/characterColors';
import {
  EndingOutcome,
  SceneMode,
  SubjectConfig,
  SubjectId,
  SubjectRuntimeState,
} from '../types/game';
import { OperativeCharacter } from './OperativeCharacter';

interface SubjectAvatarProps {
  config: SubjectConfig;
  displayName: string;
  colorId?: CharacterColorId;
  state: SubjectRuntimeState;
  sceneMode: SceneMode;
  localSubjectId: SubjectId;
  spotlightTarget: SubjectId;
  activeTurnSubjectId: SubjectId | null;
  isEliminated: boolean;
  isJammed: boolean;
  endingOutcome: EndingOutcome | null;
  forceShowInThirdPerson?: boolean;
}

export function SubjectAvatar({
  config,
  displayName,
  colorId,
  state,
  sceneMode,
  localSubjectId,
  spotlightTarget,
  activeTurnSubjectId,
  isEliminated,
  isJammed,
  endingOutcome,
  forceShowInThirdPerson = false,
}: SubjectAvatarProps) {
  // Hide local player's own avatar while in first-person Main View so it never obscures the lens
  const hideForPlayerFps =
    !forceShowInThirdPerson && config.id === localSubjectId && sceneMode === 'main';
  const isRevealedSaboteur =
    sceneMode === 'reveal' &&
    (endingOutcome
      ? endingOutcome.actualSaboteurIds.includes(config.id)
      : config.id === spotlightTarget);
  const isRevealedJoker =
    sceneMode === 'reveal' &&
    endingOutcome !== null &&
    endingOutcome.actualJokerId === config.id;
  const isWronglyAccused =
    sceneMode === 'reveal' &&
    endingOutcome !== null &&
    !endingOutcome.isCorrect &&
    !isRevealedJoker &&
    config.id === endingOutcome.accusedSubjectId;

  const isRevealAnomaly = isRevealedSaboteur;
  const isWrongVoteTarget = sceneMode === 'wrong_vote' && config.id === spotlightTarget;
  const isKillRevealTarget = sceneMode === 'kill_reveal' && config.id === spotlightTarget;
  const isEmergencyTarget = sceneMode === 'emergency' && config.id === spotlightTarget;
  const isActiveSpeaker = sceneMode === 'main' && config.id === activeTurnSubjectId;

  // Once eliminated (Ghost), character stays seated invisibly (except during ejection/kill cutscenes & final Reveal)
  const hideAsInvisibleGhost =
    isEliminated &&
    sceneMode !== 'reveal' &&
    !isWrongVoteTarget &&
    !isKillRevealTarget;

  const isVisible =
    (state.isLit ||
      sceneMode === 'wrong_vote' ||
      sceneMode === 'kill_reveal' ||
      sceneMode === 'reveal') &&
    !hideAsInvisibleGhost &&
    !hideForPlayerFps &&
    sceneMode !== 'lobby';

  if (!isVisible) return null;

  const colorPreset = getCharacterColorPreset(colorId, config.id);

  const accentColor =
    isRevealAnomaly || isJammed || isWrongVoteTarget || isKillRevealTarget
      ? '#ff1e38'
      : isRevealedJoker
        ? '#e879f9'
        : isEmergencyTarget
          ? '#ef4444'
          : isActiveSpeaker || state.isTyping
            ? '#ffd27d'
            : colorPreset.swatch;

  return (
    <group
      position={config.seatPosition}
      rotation={[0, config.angleRad + Math.PI, 0]}
      name={`avatar-${config.id}`}
    >
      {/* 3D Sabotager Character (GLB Model with 16-color dynamic tinting) Seated at Penthouse Table */}
      <OperativeCharacter
        accentColor={accentColor}
        colorId={colorPreset.id}
        pose="seated"
        isActiveSpeaker={isActiveSpeaker}
        isTyping={state.isTyping}
        isEliminated={(isEliminated && sceneMode !== 'reveal' && !isWrongVoteTarget) || isKillRevealTarget}
        isGlitching={isRevealAnomaly || isJammed || isKillRevealTarget}
        seedOffset={config.seatIndex * 1.4}
      />

      {/* Subtle Per-Player Glowing Accent Floor Ring beneath the chair */}
      <mesh
        position={[0, 0.026, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.42, 0.49, 40]} />
        <meshBasicMaterial
          color={isEliminated && sceneMode !== 'reveal' ? '#404040' : accentColor}
          transparent
          opacity={
            isEliminated && sceneMode !== 'reveal'
              ? 0.16
              : isActiveSpeaker || state.isTyping || isRevealAnomaly || isJammed
                ? 0.85
                : 0.48
          }
          depthWrite={false}
        />
      </mesh>
      <mesh
        position={[0, 0.024, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.49, 0.62, 40]} />
        <meshBasicMaterial
          color={isEliminated && sceneMode !== 'reveal' ? '#262626' : accentColor}
          transparent
          opacity={
            isEliminated && sceneMode !== 'reveal'
              ? 0.05
              : isActiveSpeaker || state.isTyping || isRevealAnomaly || isJammed
                ? 0.28
                : 0.12
          }
          depthWrite={false}
        />
      </mesh>

      {/* Sleek Compact Subject Nameplate Pill */}
      <Html
        position={[0, 1.72, 0]}
        center
        distanceFactor={5.2}
        zIndexRange={[10, 0]}
      >
        <div className="pointer-events-none flex flex-col items-center gap-0.5 font-mono whitespace-nowrap">
          <div
            className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full backdrop-blur-sm text-[9px] tracking-[0.14em] transition-all duration-300 ${
              isRevealAnomaly || isJammed
                ? 'bg-red-950/85 text-red-200 shadow-[0_0_12px_rgba(255,30,56,0.55)]'
                : isEmergencyTarget
                  ? 'bg-red-950/75 text-red-200'
                  : isActiveSpeaker || state.isTyping
                    ? 'bg-amber-950/80 text-amber-100'
                    : 'bg-black/60 text-neutral-200'
            }`}
          >
            <span
              className="inline-block w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: isEliminated && sceneMode !== 'reveal' ? '#525252' : accentColor }}
            />
            <span className="font-sans font-semibold">{displayName}</span>
            <span className="text-[8px] text-neutral-400">
              {config.id.replace('SUBJECT-', 'S-')}
            </span>
          </div>

          {isJammed && (
            <span className="text-[8px] tracking-[0.2em] text-red-400 font-bold animate-pulse">
              SIGNAL JAMMED
            </span>
          )}
          {!isJammed && isEliminated && sceneMode !== 'reveal' && (
            <span className="text-[8px] tracking-[0.2em] text-red-500/80 font-semibold">
              ELIMINATED
            </span>
          )}
          {isRevealAnomaly && (
            <span className="text-[8px] tracking-[0.22em] text-red-500 font-bold animate-pulse">
              SABOTEUR
            </span>
          )}
          {isRevealedJoker && (
            <span className="text-[8px] tracking-[0.22em] text-fuchsia-400 font-bold animate-pulse">
              JOKER
            </span>
          )}
          {isWronglyAccused && (
            <span className="text-[8px] tracking-[0.2em] text-amber-300 font-bold">
              INNOCENT CREW
            </span>
          )}
          {!isRevealAnomaly && !isWronglyAccused && !isJammed && state.isTyping && (
            <span className="text-[8px] tracking-[0.18em] text-amber-300 animate-pulse">
              TRANSMITTING...
            </span>
          )}
          {!isRevealAnomaly &&
            !isWronglyAccused &&
            !isJammed &&
            !state.isTyping &&
            isActiveSpeaker && (
              <span className="text-[8px] tracking-[0.18em] text-amber-200/90">
                GILIRAN BICARA
              </span>
            )}
        </div>
      </Html>
    </group>
  );
}

import { MutableRefObject, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getCharacterColorPreset } from '../../config/characterColors';
import { audioEngine } from '../../lib/audioEngine';
import { MobileLobbyInput } from '../../scene/LobbyCharacterController';
import { OperativeCharacter } from '../../scene/OperativeCharacter';
import {
  LobbyPlayer,
  LobbyTransform,
  LobbyTransformMap,
  PlayerRole,
  SubjectId,
} from '../../types/game';
import { HuntMap3D } from './HuntMap3D';
import {
  HUNT_EMERGENCY_BUTTON,
  HUNT_SABOTAGE_STATIONS,
  HUNT_TASK_STATIONS,
  HUNT_VENTS,
  getHuntSpawnPoint,
  getRoomAtPosition,
  resolveHuntCollision,
} from './mapConfig';
import { HuntRoomId, HuntTaskStation, HuntVent } from './types';
import { HuntActiveSabotage, HuntBody } from './useHuntGame';

export interface HuntHudTickInfo {
  x: number;
  z: number;
  yaw: number;
  roomId: HuntRoomId;
  roomName: string;
  nearbyTask: HuntTaskStation | null;
  nearEmergency: boolean;
  nearbyBody: HuntBody | null;
  nearbyKillTarget: { subjectId: SubjectId; nickname: string; x: number; z: number } | null;
  nearSabotageFix: boolean;
  nearbyVent: HuntVent | null;
}

interface HuntSceneProps {
  players: LobbyPlayer[];
  deadIds: SubjectId[];
  saboteurIds: SubjectId[];
  bodies: HuntBody[];
  completedTaskIds: string[];
  activeSabotage: HuntActiveSabotage | null;
  localSubjectId: SubjectId;
  localRole: PlayerRole;
  isLocalDead: boolean;
  controlsLocked: boolean;
  teleportResetNonce: number;
  localTransformRef: MutableRefObject<LobbyTransform>;
  remoteTransformsRef: MutableRefObject<LobbyTransformMap>;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
  onUpdateLocalTransform: (transform: LobbyTransform, forceBroadcast?: boolean) => void;
  onHudTick: (info: HuntHudTickInfo) => void;
}

const HUNT_MOVE_SPEED = 5.4;
const KEYBOARD_TURN_SPEED = 2.1;
const EYE_HEIGHT = 1.48;
const JUMP_VELOCITY = 5.0;
const GRAVITY = -16.5;

function lerpAngle(current: number, target: number, alpha: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * alpha;
}

interface HuntRemoteAvatarProps {
  player: LobbyPlayer;
  isGhost: boolean;
  spawnIndex: number;
  totalPlayers: number;
  remoteTransformsRef: MutableRefObject<LobbyTransformMap>;
}

/** Remote player avatar (local player is hidden in First-Person POV so it never blocks camera) */
function HuntRemoteAvatar({
  player,
  isGhost,
  spawnIndex,
  totalPlayers,
  remoteTransformsRef,
}: HuntRemoteAvatarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [animFlags, setAnimFlags] = useState({ isMoving: false, isJumping: false });
  const animFlagsRef = useRef(animFlags);

  const [spawnX, spawnZ] = useMemo(
    () => getHuntSpawnPoint(spawnIndex, totalPlayers),
    [spawnIndex, totalPlayers]
  );

  const smoothState = useRef({ x: spawnX, y: 0, z: spawnZ, rotY: 0 });
  const colorPreset = getCharacterColorPreset(player.colorId, player.subjectId);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    let isMoving = false;
    let isJumping = false;

    const remote = remoteTransformsRef.current[player.subjectId];
    if (remote) {
      const prevX = smoothState.current.x;
      const prevZ = smoothState.current.z;
      const alpha = 1 - Math.exp(-dt * 12);
      smoothState.current.x = THREE.MathUtils.lerp(prevX, remote.x, alpha);
      smoothState.current.y = THREE.MathUtils.lerp(smoothState.current.y, remote.y, alpha);
      smoothState.current.z = THREE.MathUtils.lerp(prevZ, remote.z, alpha);
      smoothState.current.rotY = lerpAngle(smoothState.current.rotY, remote.rotY, alpha);

      const dist = Math.hypot(remote.x - smoothState.current.x, remote.z - smoothState.current.z);
      const speed =
        Math.hypot(smoothState.current.x - prevX, smoothState.current.z - prevZ) /
        Math.max(dt, 0.001);
      isMoving = (remote.isMoving && dist > 0.02) || speed > 0.25;
      isJumping = remote.isJumping || smoothState.current.y > 0.04;
    }

    if (
      animFlagsRef.current.isMoving !== isMoving ||
      animFlagsRef.current.isJumping !== isJumping
    ) {
      const next = { isMoving, isJumping };
      animFlagsRef.current = next;
      setAnimFlags(next);
    }

    if (groupRef.current) {
      groupRef.current.position.set(
        smoothState.current.x,
        smoothState.current.y + (isGhost ? 0.22 : 0),
        smoothState.current.z
      );
      groupRef.current.rotation.y = smoothState.current.rotY;
    }
  });

  return (
    <group ref={groupRef} position={[spawnX, 0, spawnZ]}>
      <OperativeCharacter
        accentColor={isGhost ? '#7dd3fc' : colorPreset.swatch}
        colorId={isGhost ? 'frost' : colorPreset.id}
        pose="standing"
        isMoving={animFlags.isMoving}
        isJumping={animFlags.isJumping}
        isEliminated={isGhost}
        seedOffset={spawnIndex * 1.1}
      />

      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.34, 24]} />
        <meshBasicMaterial
          color={isGhost ? '#7dd3fc' : colorPreset.swatch}
          transparent
          opacity={isGhost ? 0.35 : 0.6}
        />
      </mesh>

      <Html position={[0, 1.9, 0]} center distanceFactor={8} zIndexRange={[10, 0]}>
        <div className="pointer-events-none flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-sm whitespace-nowrap">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: isGhost ? '#7dd3fc' : colorPreset.swatch }}
          />
          <span
            className={`text-[9px] font-sans font-semibold ${
              isGhost ? 'text-sky-200' : 'text-neutral-100'
            }`}
          >
            {player.nickname} {isGhost ? '· GHOST' : ''}
          </span>
        </div>
      </Html>
    </group>
  );
}

interface WorldControllerProps extends HuntSceneProps {
  yawRef: MutableRefObject<number>;
  pitchRef: MutableRefObject<number>;
}

function HuntFirstPersonController({
  players,
  deadIds,
  saboteurIds,
  bodies,
  completedTaskIds,
  activeSabotage,
  localSubjectId,
  localRole,
  isLocalDead,
  controlsLocked,
  teleportResetNonce,
  localTransformRef,
  remoteTransformsRef,
  mobileInputRef,
  onUpdateLocalTransform,
  onHudTick,
  yawRef,
  pitchRef,
}: WorldControllerProps) {
  const keysRef = useRef<Record<string, boolean>>({});
  const velocityYRef = useRef(0);
  const groundedRef = useRef(true);
  const lastHudSyncRef = useRef(0);
  const footstepTimerRef = useRef(0);
  const eulerScratch = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  const playerLightRef = useRef<THREE.PointLight>(null);

  // Spawn around Central Meeting Table facing outward/inward cleanly
  useEffect(() => {
    const myIdx = Math.max(
      0,
      players.findIndex((p) => p.subjectId === localSubjectId)
    );
    const [sx, sz] = getHuntSpawnPoint(myIdx, Math.max(1, players.length));
    const faceCenterYaw = Math.atan2(-sx, -sz);
    yawRef.current = faceCenterYaw + Math.PI; // camera looks along -Z in local frame
    pitchRef.current = -0.05;

    const init: LobbyTransform = {
      x: sx,
      y: 0,
      z: sz,
      rotY: faceCenterYaw,
      isMoving: false,
      isJumping: false,
      emoteAt: 0,
    };
    localTransformRef.current = init;
    onUpdateLocalTransform(init, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSubjectId, teleportResetNonce]);

  useEffect(() => {
    const isInput = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
    };
    const onDown = (e: KeyboardEvent) => {
      if (isInput(e.target)) return;
      keysRef.current[e.code] = true;
      if (e.code === 'Space' && groundedRef.current) {
        e.preventDefault();
        velocityYRef.current = JUMP_VELOCITY;
        groundedRef.current = false;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.08);
    const keys = keysRef.current;
    const mobile = mobileInputRef.current;

    if (mobile.jumpRequested) {
      mobile.jumpRequested = false;
      if (groundedRef.current && !controlsLocked) {
        velocityYRef.current = JUMP_VELOCITY;
        groundedRef.current = false;
      }
    }

    // Optional keyboard look left/right (Q/E or ArrowLeft/ArrowRight)
    if (!controlsLocked) {
      if (keys['KeyQ'] || keys['ArrowLeft']) yawRef.current += KEYBOARD_TURN_SPEED * dt;
      if (keys['KeyE'] || keys['ArrowRight']) yawRef.current -= KEYBOARD_TURN_SPEED * dt;
    }

    // Input axes: forwardInput (-1 = forward, +1 = backward), strafeInput (-1 = left, +1 = right)
    let strafe = !controlsLocked && Math.abs(mobile.joyX) > 0.04 ? mobile.joyX : 0;
    let forward = !controlsLocked && Math.abs(mobile.joyY) > 0.04 ? -mobile.joyY : 0;
    if (!controlsLocked) {
      if (keys['KeyW'] || keys['ArrowUp']) forward += 1;
      if (keys['KeyS'] || keys['ArrowDown']) forward -= 1;
      if (keys['KeyA']) strafe -= 1;
      if (keys['KeyD']) strafe += 1;
    }

    const mag = Math.hypot(strafe, forward);
    const isMoving = mag > 0.04;
    const cur = localTransformRef.current;
    const yaw = yawRef.current;

    let nextX = cur.x;
    let nextZ = cur.z;

    if (isMoving) {
      const clampedMag = Math.min(1, mag);
      const nf = forward / mag;
      const ns = strafe / mag;
      // Camera forward vector in XZ plane is (-sin(yaw), -cos(yaw)); right vector is (cos(yaw), -sin(yaw))
      const worldMoveX = -Math.sin(yaw) * nf + Math.cos(yaw) * ns;
      const worldMoveZ = -Math.cos(yaw) * nf - Math.sin(yaw) * ns;
      nextX += worldMoveX * HUNT_MOVE_SPEED * clampedMag * dt;
      nextZ += worldMoveZ * HUNT_MOVE_SPEED * clampedMag * dt;
    }

    [nextX, nextZ] = resolveHuntCollision(nextX, nextZ, 0.48);

    let nextY = cur.y;
    const wasGrounded = groundedRef.current;
    if (!groundedRef.current || velocityYRef.current !== 0) {
      nextY += velocityYRef.current * dt;
      velocityYRef.current += GRAVITY * dt;
      if (nextY <= 0) {
        nextY = 0;
        velocityYRef.current = 0;
        groundedRef.current = true;
        if (!wasGrounded) audioEngine.playSoftLanding();
      }
    }

    // Remote character facing direction matches where camera is looking (+PI because character model faces +Z)
    const characterRotY = yaw + Math.PI;

    const nextTransform: LobbyTransform = {
      x: nextX,
      y: nextY,
      z: nextZ,
      rotY: characterRotY,
      isMoving,
      isJumping: !groundedRef.current,
      emoteAt: cur.emoteAt,
    };

    const transitioned =
      cur.isMoving !== nextTransform.isMoving ||
      cur.isJumping !== nextTransform.isJumping;

    if (isMoving || !groundedRef.current || transitioned || Math.abs(cur.rotY - characterRotY) > 0.08) {
      onUpdateLocalTransform(nextTransform, transitioned);
    }

    // FIRST-PERSON CAMERA (with gentle natural walk head-bob + surface-aware footsteps!)
    const bob = isMoving && groundedRef.current ? Math.sin(clock.getElapsedTime() * 11) * 0.045 : 0;
    camera.position.set(nextX, EYE_HEIGHT + nextY + bob, nextZ);
    eulerScratch.set(pitchRef.current, yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(eulerScratch);

    if (isMoving && groundedRef.current && !controlsLocked) {
      footstepTimerRef.current -= dt;
      if (footstepTimerRef.current <= 0) {
        footstepTimerRef.current = 0.36;
        const curRoom = getRoomAtPosition(nextX, nextZ);
        const surface =
          curRoom.id === 'pantry' || curRoom.id === 'owner'
            ? 'wood'
            : curRoom.id === 'meeting' || curRoom.id === 'office'
              ? 'carpet'
              : 'tile';
        audioEngine.playFootstep(surface);
      }
    } else {
      footstepTimerRef.current = 0.08;
    }

    // Move personal vision radius light right with the player's eyes!
    if (playerLightRef.current) {
      playerLightRef.current.position.set(nextX, EYE_HEIGHT + 0.55 + nextY, nextZ);
    }

    // Throttled HUD & proximity detection (~10 Hz)
    const now = performance.now();
    if (now - lastHudSyncRef.current > 100) {
      lastHudSyncRef.current = now;
      const room = getRoomAtPosition(nextX, nextZ);

      let nearbyTask: HuntTaskStation | null = null;
      if (localRole !== 'SABOTEUR') {
        for (const task of HUNT_TASK_STATIONS) {
          if (completedTaskIds.includes(task.id)) continue;
          if (Math.hypot(nextX - task.x, nextZ - task.z) <= 2.95) {
            nearbyTask = task;
            break;
          }
        }
      }

      const nearEmergency =
        !isLocalDead &&
        Math.hypot(nextX - HUNT_EMERGENCY_BUTTON.x, nextZ - HUNT_EMERGENCY_BUTTON.z) <=
          HUNT_EMERGENCY_BUTTON.interactRadius;

      let nearbyBody: HuntBody | null = null;
      if (!isLocalDead) {
        for (const body of bodies) {
          if (Math.hypot(nextX - body.x, nextZ - body.z) <= 3.2) {
            nearbyBody = body;
            break;
          }
        }
      }

      let nearSabotageFix = false;
      if (!isLocalDead && activeSabotage) {
        const station = HUNT_SABOTAGE_STATIONS.find((s) => s.type === activeSabotage.type);
        if (station && Math.hypot(nextX - station.x, nextZ - station.z) <= 2.8) {
          nearSabotageFix = true;
        }
      }

      let nearbyKillTarget: { subjectId: SubjectId; nickname: string; x: number; z: number } | null =
        null;
      if (localRole === 'SABOTEUR' && !isLocalDead) {
        let bestDist = 2.8;
        for (let i = 0; i < players.length; i++) {
          const p = players[i];
          if (
            p.subjectId === localSubjectId ||
            deadIds.includes(p.subjectId) ||
            saboteurIds.includes(p.subjectId)
          ) {
            continue;
          }
          const remote = remoteTransformsRef.current[p.subjectId];
          const [fallbackX, fallbackZ] = getHuntSpawnPoint(i, players.length);
          const px = remote ? remote.x : fallbackX;
          const pz = remote ? remote.z : fallbackZ;
          const d = Math.hypot(nextX - px, nextZ - pz);
          if (d <= bestDist) {
            bestDist = d;
            nearbyKillTarget = { subjectId: p.subjectId, nickname: p.nickname, x: px, z: pz };
          }
        }
      }

      let nearbyVent: HuntVent | null = null;
      if (localRole === 'SABOTEUR' && !isLocalDead) {
        for (const vent of HUNT_VENTS) {
          if (Math.hypot(nextX - vent.x, nextZ - vent.z) <= 2.2) {
            nearbyVent = vent;
            break;
          }
        }
      }

      onHudTick({
        x: nextX,
        z: nextZ,
        yaw,
        roomId: room.id,
        roomName: room.name,
        nearbyTask,
        nearEmergency,
        nearbyBody,
        nearbyKillTarget,
        nearSabotageFix,
        nearbyVent,
      });
    }
  });

  // Hide local player's own mesh in First-Person POV; hide dead Ghosts from alive players!
  const visibleRemotePlayers = players.filter((p) => {
    if (p.subjectId === localSubjectId) return false;
    const isPlayerDead = deadIds.includes(p.subjectId);
    if (!isPlayerDead) return true;
    return isLocalDead;
  });

  const isLightsOutForMe =
    activeSabotage?.type === 'lights' && localRole !== 'SABOTEUR' && !isLocalDead;
  const isImpostorVision = localRole === 'SABOTEUR' || isLocalDead;

  return (
    <>
      {/* Player-attached personal vision light (creates crisp Among Us-style visibility radius!) */}
      <pointLight
        ref={playerLightRef}
        position={[0, EYE_HEIGHT + 0.55, 3.5]}
        color={activeSabotage?.type === 'reactor' ? '#fecaca' : '#eef5ff'}
        intensity={isLightsOutForMe ? 5.5 : isImpostorVision ? 26 : 18}
        distance={isLightsOutForMe ? 7.5 : isImpostorVision ? 23 : 15}
        decay={1.55}
      />

      <HuntMap3D
        completedTaskIds={completedTaskIds}
        bodies={bodies}
        players={players}
        activeSabotage={activeSabotage}
      />
      {visibleRemotePlayers.map((p, idx) => (
        <HuntRemoteAvatar
          key={p.subjectId}
          player={p}
          isGhost={deadIds.includes(p.subjectId)}
          spawnIndex={idx}
          totalPlayers={players.length}
          remoteTransformsRef={remoteTransformsRef}
        />
      ))}
    </>
  );
}

export function HuntScene(props: HuntSceneProps) {
  const isMobile = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  }, []);

  const yawRef = useRef<number>(0);
  const pitchRef = useRef<number>(-0.05);
  const lookDragRef = useRef<{ pointerId: number; lastX: number; lastY: number } | null>(null);

  const isLightsOutForMe =
    props.activeSabotage?.type === 'lights' &&
    props.localRole !== 'SABOTEUR' &&
    !props.isLocalDead;
  const isReactorAlert = props.activeSabotage?.type === 'reactor';
  const isImpostorVision = props.localRole === 'SABOTEUR' || props.isLocalDead;

  // Tight Among Us-style vision radius fog:
  // - Crew normal: clear up to ~6m, fades into shadow by 16.5m
  // - Impostor / Ghost: wider vision (9m..26m)
  // - Lights Out Sabotage (Crew): tight 2.2m..7.2m flashlight radius!
  const fogNear = isLightsOutForMe ? 2.2 : isImpostorVision ? 9.0 : 5.5;
  const fogFar = isLightsOutForMe ? 7.2 : isImpostorVision ? 26.0 : 16.5;

  return (
    <div
      className="fixed inset-0 w-full h-[100lvh] min-h-full bg-[#090d16] touch-none select-none"
      onPointerDown={(e) => {
        if (props.controlsLocked) return;
        // On mobile, left half is reserved for the floating movement joystick; right half drags to look!
        if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.48) return;
        lookDragRef.current = {
          pointerId: e.pointerId,
          lastX: e.clientX,
          lastY: e.clientY,
        };
      }}
      onPointerMove={(e) => {
        const drag = lookDragRef.current;
        if (!drag || drag.pointerId !== e.pointerId || props.controlsLocked) return;
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        yawRef.current -= dx * 0.0055;
        pitchRef.current = THREE.MathUtils.clamp(
          pitchRef.current - dy * 0.0038,
          -0.48,
          0.42
        );
      }}
      onPointerUp={(e) => {
        if (lookDragRef.current?.pointerId === e.pointerId) {
          lookDragRef.current = null;
        }
      }}
      onPointerCancel={() => {
        lookDragRef.current = null;
      }}
    >
      <Canvas
        dpr={isMobile ? [1, 1.25] : [1, 1.5]}
        camera={{ fov: 68, near: 0.1, far: 45, position: [0, EYE_HEIGHT, 3.5] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color
          attach="background"
          args={[isLightsOutForMe ? '#020408' : isReactorAlert ? '#1a060b' : '#090d16']}
        />
        <fog
          attach="fog"
          args={[
            isLightsOutForMe ? '#020408' : isReactorAlert ? '#1a060b' : '#090d16',
            fogNear,
            fogFar,
          ]}
        />

        {/* Moody Late-Night Office Ambience — player's personal vision light illuminates nearby surroundings! */}
        <ambientLight
          intensity={isLightsOutForMe ? 0.08 : isImpostorVision ? 0.55 : 0.36}
          color={isReactorAlert ? '#f87171' : '#b8cceb'}
        />
        <hemisphereLight
          args={[
            isReactorAlert ? '#ef4444' : '#cbdcf7',
            '#1e2636',
            isLightsOutForMe ? 0.08 : isImpostorVision ? 0.45 : 0.3,
          ]}
        />
        <directionalLight
          position={[14, 24, 16]}
          intensity={isLightsOutForMe ? 0.06 : 0.28}
          color={isReactorAlert ? '#fecaca' : '#e2ecff'}
        />

        <Suspense fallback={null}>
          <HuntFirstPersonController
            {...props}
            yawRef={yawRef}
            pitchRef={pitchRef}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

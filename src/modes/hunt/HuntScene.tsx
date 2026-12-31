import { MutableRefObject, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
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
import { getNameplateTexture } from './officeTextures';
import {
  HUNT_EMERGENCY_BUTTON,
  HUNT_MEETING_CENTER,
  HUNT_SABOTAGE_STATIONS,
  HUNT_TASK_STATIONS,
  HUNT_VENTS,
  getHuntSeatFacingRotY,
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
  ventingPlayers: Partial<Record<SubjectId, string>>;
  localVentId: string | null;
  killTargetId: SubjectId | null;
  introActive: boolean;
  introStartedAt: number;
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
  isKillTarget: boolean;
  introActive: boolean;
  spawnIndex: number;
  totalPlayers: number;
  remoteTransformsRef: MutableRefObject<LobbyTransformMap>;
}

/** Remote player avatar (sits naturally on Meeting Room chair facing table during intro/before moving!) */
function HuntRemoteAvatar({
  player,
  isGhost,
  isKillTarget,
  introActive,
  spawnIndex,
  totalPlayers,
  remoteTransformsRef,
}: HuntRemoteAvatarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const killRingRef = useRef<THREE.Mesh>(null);
  const killMarkerRef = useRef<THREE.Mesh>(null);
  const [animFlags, setAnimFlags] = useState({
    isMoving: false,
    isJumping: false,
    isSeated: true,
  });
  const animFlagsRef = useRef(animFlags);

  const [spawnX, spawnZ] = useMemo(
    () => getHuntSpawnPoint(spawnIndex, totalPlayers),
    [spawnIndex, totalPlayers]
  );
  const seatFacingRotY = useMemo(
    () => getHuntSeatFacingRotY(spawnX, spawnZ),
    [spawnX, spawnZ]
  );

  const smoothState = useRef({ x: spawnX, y: 0, z: spawnZ, rotY: seatFacingRotY });
  const colorPreset = getCharacterColorPreset(player.colorId, player.subjectId);
  const nameplateTex = useMemo(
    () =>
      getNameplateTexture(
        isKillTarget
          ? `☠ TARGET · ${player.nickname}`
          : isGhost
            ? `${player.nickname} · GHOST`
            : player.nickname,
        isKillTarget ? '#ef4444' : isGhost ? '#7dd3fc' : colorPreset.swatch,
        isKillTarget
      ),
    [colorPreset.swatch, isGhost, isKillTarget, player.nickname]
  );

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    let isMoving = false;
    let isJumping = false;
    let isSeated = introActive;

    const remote = remoteTransformsRef.current[player.subjectId];
    if (introActive) {
      // During Post-Meeting intro, seat everyone neatly on their Meeting Room chair facing the table!
      smoothState.current.x = spawnX;
      smoothState.current.y = 0;
      smoothState.current.z = spawnZ;
      smoothState.current.rotY = seatFacingRotY;
      isSeated = true;
    } else if (remote) {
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
      const distFromChair = Math.hypot(remote.x - spawnX, remote.z - spawnZ);
      isSeated = !isMoving && !isJumping && distFromChair < 0.35;
      if (isSeated) {
        smoothState.current.rotY = lerpAngle(smoothState.current.rotY, seatFacingRotY, alpha);
      }
    } else {
      // Idle player/bot who hasn't moved yet stays seated cleanly on their chair facing the table
      smoothState.current.x = spawnX;
      smoothState.current.y = 0;
      smoothState.current.z = spawnZ;
      smoothState.current.rotY = seatFacingRotY;
      isSeated = true;
    }

    if (
      animFlagsRef.current.isMoving !== isMoving ||
      animFlagsRef.current.isJumping !== isJumping ||
      animFlagsRef.current.isSeated !== isSeated
    ) {
      const next = { isMoving, isJumping, isSeated };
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

    // Pulse crimson kill-target indicator on the victim's feet & overhead diamond
    const t = clock.getElapsedTime();
    if (killRingRef.current) {
      const s = 1 + Math.sin(t * 7.5) * 0.14;
      killRingRef.current.scale.set(s, s, 1);
    }
    if (killMarkerRef.current) {
      killMarkerRef.current.position.y = 2.24 + Math.sin(t * 6.5) * 0.07;
      killMarkerRef.current.rotation.y = t * 2.8;
    }
  });

  return (
    <group ref={groupRef} position={[spawnX, 0, spawnZ]}>
      <OperativeCharacter
        accentColor={isGhost ? '#7dd3fc' : colorPreset.swatch}
        colorId={isGhost ? 'frost' : colorPreset.id}
        pose={animFlags.isSeated ? 'seated' : 'standing'}
        isMoving={animFlags.isMoving}
        isJumping={animFlags.isJumping}
        isEliminated={isGhost}
        seedOffset={spawnIndex * 1.1}
      />

      {/* Standard ground ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.34, 24]} />
        <meshBasicMaterial
          color={isKillTarget ? '#ef4444' : isGhost ? '#7dd3fc' : colorPreset.swatch}
          transparent
          opacity={isKillTarget ? 0.95 : isGhost ? 0.35 : 0.6}
        />
      </mesh>

      {/* Crimson pulsing Kill Target Lock-On Ring & Overhead Marker (Impostor only) */}
      {isKillTarget && (
        <>
          <mesh ref={killRingRef} position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.48, 0.62, 32]} />
            <meshBasicMaterial color="#ef4444" transparent opacity={0.9} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={killMarkerRef} position={[0, 2.24, 0]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.14, 0.24, 4]} />
            <meshBasicMaterial color="#ff2e4c" />
          </mesh>
        </>
      )}

      {/* Depth-tested & fog-affected 3D WebGL Sprite Nameplate (NEVER bleeds through walls!) */}
      <sprite position={[0, 1.92, 0]} scale={isKillTarget ? [1.72, 0.4, 1] : [1.35, 0.34, 1]}>
        <spriteMaterial
          map={nameplateTex}
          transparent
          depthTest
          depthWrite={false}
          fog
        />
      </sprite>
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
  ventingPlayers,
  localVentId,
  killTargetId,
  introActive,
  introStartedAt,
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
  const lookAtScratch = useMemo(() => new THREE.Vector3(), []);
  const camTargetScratch = useMemo(() => new THREE.Vector3(), []);
  const playerLightRef = useRef<THREE.PointLight>(null);

  // Spawn seated on our exact Meeting Room chair facing the center table (just like Alibi mode!)
  useEffect(() => {
    const myIdx = Math.max(
      0,
      players.findIndex((p) => p.subjectId === localSubjectId)
    );
    const [sx, sz] = getHuntSpawnPoint(myIdx, Math.max(1, players.length));
    const faceCenterRotY = getHuntSeatFacingRotY(sx, sz);
    yawRef.current = faceCenterRotY + Math.PI; // camera looks along -Z -> faces center table directly!
    pitchRef.current = -0.06;

    const init: LobbyTransform = {
      x: sx,
      y: 0,
      z: sz,
      rotY: faceCenterRotY,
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

    const movementDisabled = controlsLocked || introActive || Boolean(localVentId);

    if (mobile.jumpRequested) {
      mobile.jumpRequested = false;
      if (groundedRef.current && !movementDisabled) {
        velocityYRef.current = JUMP_VELOCITY;
        groundedRef.current = false;
      }
    }

    // Optional keyboard look left/right (Q/E or ArrowLeft/ArrowRight) — works in both First-Person AND 3rd-Person Vent spying!
    if (!controlsLocked && !introActive) {
      if (keys['KeyQ'] || keys['ArrowLeft']) yawRef.current += KEYBOARD_TURN_SPEED * dt;
      if (keys['KeyE'] || keys['ArrowRight']) yawRef.current -= KEYBOARD_TURN_SPEED * dt;
    }

    // Input axes: forwardInput (-1 = forward, +1 = backward), strafeInput (-1 = left, +1 = right)
    let strafe = !movementDisabled && Math.abs(mobile.joyX) > 0.04 ? mobile.joyX : 0;
    let forward = !movementDisabled && Math.abs(mobile.joyY) > 0.04 ? -mobile.joyY : 0;
    if (!movementDisabled) {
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

    // CAMERA MODES:
    // 1. Cinematic Post-Meeting Dispersal Intro (orbits Meeting Table then glides into 1st-Person!)
    // 2. 3rd-Person Vent Hiding View (elevated angled camera locked over the active vent grate)
    // 3. Normal First-Person POV (with natural head-bob + surface-aware footsteps)
    const activeVent = localVentId ? HUNT_VENTS.find((v) => v.id === localVentId) ?? null : null;

    if (introActive) {
      const elapsedSec = Math.max(0, (performance.now() - introStartedAt) / 1000);
      const tNorm = Math.min(1, elapsedSec / 6.5);
      // Slow cinematic orbit above the Meeting Table (6.5s total), then gentle glide into eye-level at our seat!
      const baseAngle = Math.atan2(
        nextX - HUNT_MEETING_CENTER.x,
        nextZ - HUNT_MEETING_CENTER.z
      );
      const orbitAngle = baseAngle - 1.05 * (1 - tNorm);
      const orbitX = HUNT_MEETING_CENTER.x + Math.sin(orbitAngle) * 5.6;
      const orbitY = 3.25;
      const orbitZ = HUNT_MEETING_CENTER.z + Math.cos(orbitAngle) * 5.6;

      if (tNorm < 0.65) {
        camera.position.set(orbitX, orbitY, orbitZ);
        camera.lookAt(HUNT_MEETING_CENTER.x, 0.95, HUNT_MEETING_CENTER.z);
      } else {
        const blend = (tNorm - 0.65) / 0.35;
        const ease = blend * blend * (3 - 2 * blend);
        camera.position.set(
          THREE.MathUtils.lerp(orbitX, nextX, ease),
          THREE.MathUtils.lerp(orbitY, EYE_HEIGHT + nextY, ease),
          THREE.MathUtils.lerp(orbitZ, nextZ, ease)
        );
        const lookForwardX = nextX - Math.sin(yaw) * 4;
        const lookForwardZ = nextZ - Math.cos(yaw) * 4;
        lookAtScratch.set(
          THREE.MathUtils.lerp(HUNT_MEETING_CENTER.x, lookForwardX, ease),
          THREE.MathUtils.lerp(0.95, EYE_HEIGHT - 0.12, ease),
          THREE.MathUtils.lerp(HUNT_MEETING_CENTER.z, lookForwardZ, ease)
        );
        camera.lookAt(lookAtScratch);
      }
      if (playerLightRef.current) {
        playerLightRef.current.position.set(HUNT_MEETING_CENTER.x, 3.2, HUNT_MEETING_CENTER.z);
      }
    } else if (activeVent) {
      // 360° Free-Look 3rd-Person Vent Spying Camera (strictly BELOW the 3.6m ceiling & wall-collision safe!)
      const alpha = 1 - Math.exp(-dt * 9);
      const orbitDist = 1.55;
      const rawCamX = activeVent.x + Math.sin(yaw) * orbitDist;
      const rawCamZ = activeVent.z + Math.cos(yaw) * orbitDist;
      const [safeCamX, safeCamZ] = resolveHuntCollision(rawCamX, rawCamZ, 0.35);
      const safeCamY = THREE.MathUtils.clamp(2.2 - pitchRef.current * 0.9, 1.35, 2.95);

      camTargetScratch.set(safeCamX, safeCamY, safeCamZ);
      camera.position.lerp(camTargetScratch, alpha);

      // Look past the vent grate in the direction the player is rotating so they can spy down hallways & rooms!
      const lookAheadX = activeVent.x - Math.sin(yaw) * 2.4;
      const lookAheadZ = activeVent.z - Math.cos(yaw) * 2.4;
      const lookAheadY = THREE.MathUtils.clamp(0.85 + pitchRef.current * 1.4, 0.15, 2.1);
      lookAtScratch.set(lookAheadX, lookAheadY, lookAheadZ);
      camera.lookAt(lookAtScratch);

      if (playerLightRef.current) {
        playerLightRef.current.position.set(activeVent.x, 2.5, activeVent.z);
      }
    } else {
      // FIRST-PERSON CAMERA (with gentle natural walk head-bob + surface-aware footsteps!)
      const bob = isMoving && groundedRef.current ? Math.sin(clock.getElapsedTime() * 11) * 0.045 : 0;
      camera.position.set(nextX, EYE_HEIGHT + nextY + bob, nextZ);
      eulerScratch.set(pitchRef.current, yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(eulerScratch);

      if (isMoving && groundedRef.current && !movementDisabled) {
        footstepTimerRef.current -= dt;
        if (footstepTimerRef.current <= 0) {
          footstepTimerRef.current = 0.36;
          const curRoom = getRoomAtPosition(nextX, nextZ);
          const surface =
            curRoom.id === 'pantry' || curRoom.id === 'ceo' || curRoom.id === 'sky_lounge'
              ? 'wood'
              : curRoom.id === 'meeting' || curRoom.id === 'workspace'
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
      if (localRole === 'SABOTEUR' && !isLocalDead && !localVentId && !introActive) {
        let bestDist = 3.2;
        for (let i = 0; i < players.length; i++) {
          const p = players[i];
          if (
            p.subjectId === localSubjectId ||
            deadIds.includes(p.subjectId) ||
            saboteurIds.includes(p.subjectId) ||
            Boolean(ventingPlayers[p.subjectId])
          ) {
            continue;
          }
          const remote = remoteTransformsRef.current[p.subjectId];
          const [fallbackX, fallbackZ] = getHuntSpawnPoint(i, players.length);
          const px = remote ? remote.x : fallbackX;
          const pz = remote ? remote.z : fallbackZ;
          const d = Math.hypot(nextX - px, nextZ - pz);
          if (d < bestDist) {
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

  // Hide local player's own mesh in First-Person POV; hide venting Impostors; hide dead Ghosts from alive players!
  // IMPORTANT: Preserve original index from `players` so spawn coordinates match proximity kill detection 100%!
  const visibleRemoteEntries = players
    .map((p, origIdx) => ({ p, origIdx }))
    .filter(({ p }) => {
      if (p.subjectId === localSubjectId) return false;
      if (ventingPlayers[p.subjectId]) return false;
      const isPlayerDead = deadIds.includes(p.subjectId);
      if (!isPlayerDead) return true;
      return isLocalDead;
    });

  const isLightsOutActive = activeSabotage?.type === 'lights';
  const isLightsOutForMe =
    isLightsOutActive && localRole !== 'SABOTEUR' && !isLocalDead;
  const isImpostorVision = localRole === 'SABOTEUR' || isLocalDead;

  return (
    <>
      {/* Player-attached personal vision light (moody tight vision radius for normal play; tiny ~2m glow for Crew during Lights Out!) */}
      <pointLight
        ref={playerLightRef}
        position={[0, EYE_HEIGHT + 0.55, 3.5]}
        color={activeSabotage?.type === 'reactor' ? '#fecaca' : '#eef5ff'}
        intensity={
          isLightsOutForMe
            ? 1.5
            : isImpostorVision
              ? isLightsOutActive
                ? 7.5
                : 14.5
              : 11
        }
        distance={
          isLightsOutForMe
            ? 2.35
            : isImpostorVision
              ? isLightsOutActive
                ? 9.0
                : 13.5
              : 9.5
        }
        decay={isLightsOutForMe ? 2.4 : isLightsOutActive ? 1.9 : isImpostorVision ? 1.65 : 1.75}
      />

      <HuntMap3D
        completedTaskIds={completedTaskIds}
        bodies={bodies}
        players={players}
        activeSabotage={activeSabotage}
      />
      {visibleRemoteEntries.map(({ p, origIdx }) => (
        <HuntRemoteAvatar
          key={p.subjectId}
          player={p}
          isGhost={deadIds.includes(p.subjectId)}
          isKillTarget={killTargetId === p.subjectId}
          introActive={introActive}
          spawnIndex={origIdx}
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

  const isLightsOutActive = props.activeSabotage?.type === 'lights';
  const isLightsOutForMe =
    isLightsOutActive &&
    props.localRole !== 'SABOTEUR' &&
    !props.isLocalDead;
  const isReactorAlert = props.activeSabotage?.type === 'reactor';
  const isImpostorVision = props.localRole === 'SABOTEUR' || props.isLocalDead;

  // Tight Among Us-style vision radius fog:
  // - Crew normal: clear up to ~2.4m, fades into deep midnight shadow by 9.2m
  // - Impostor / Ghost: moderately wider vision (3.8m..13.5m, or 1.8m..7.5m during Lights Out)
  // - Lights Out Sabotage (Crew): pitch-black ultra-tight ~2m tunnel (just enough to see doorway/wall to walk!)
  const fogNear = isLightsOutForMe
    ? 0.25
    : isImpostorVision
      ? isLightsOutActive
        ? 1.8
        : 3.8
      : 2.4;
  const fogFar = isLightsOutForMe
    ? 2.05
    : isImpostorVision
      ? isLightsOutActive
        ? 7.5
        : 13.5
      : 9.2;

  return (
    <div
      className="fixed inset-0 w-full h-[100lvh] min-h-full bg-[#090d16] touch-none select-none"
      onPointerDown={(e) => {
        if (props.controlsLocked || props.introActive) return;
        // On mobile, left half is reserved for joystick ONLY when not inside a Vent; inside a Vent, full screen drags to look 360°!
        if (!props.localVentId && e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.48) {
          return;
        }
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
          args={[
            isLightsOutForMe
              ? '#000000'
              : isLightsOutActive
                ? '#03050a'
                : isReactorAlert
                  ? '#1a060b'
                  : '#05070d',
          ]}
        />
        <fog
          attach="fog"
          args={[
            isLightsOutForMe
              ? '#000000'
              : isLightsOutActive
                ? '#03050a'
                : isReactorAlert
                  ? '#1a060b'
                  : '#05070d',
            fogNear,
            fogFar,
          ]}
        />

        {/* Moody Late-Night Office Ambience — tighter normal vision & pitch black during Lights Out! */}
        <ambientLight
          intensity={
            isLightsOutForMe
              ? 0.005
              : isImpostorVision
                ? isLightsOutActive
                  ? 0.08
                  : 0.24
                : 0.16
          }
          color={isReactorAlert ? '#f87171' : '#b8cceb'}
        />
        <hemisphereLight
          args={[
            isReactorAlert ? '#ef4444' : '#cbdcf7',
            '#18202e',
            isLightsOutForMe
              ? 0.005
              : isImpostorVision
                ? isLightsOutActive
                  ? 0.08
                  : 0.2
                : 0.14
          ]}
        />
        <directionalLight
          position={[14, 24, 16]}
          intensity={isLightsOutActive ? 0 : 0.1}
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

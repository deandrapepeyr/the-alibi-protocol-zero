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
  getHuntSpawnPoint,
  getRoomAtPosition,
  resolveHuntCollision,
} from './mapConfig';
import { HuntRoomId, HuntTaskStation } from './types';
import { HuntActiveSabotage, HuntBody } from './useHuntGame';

export interface HuntHudTickInfo {
  x: number;
  z: number;
  roomId: HuntRoomId;
  roomName: string;
  nearbyTask: HuntTaskStation | null;
  nearEmergency: boolean;
  nearbyBody: HuntBody | null;
  nearbyKillTarget: { subjectId: SubjectId; nickname: string; x: number; z: number } | null;
  nearSabotageFix: boolean;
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

const HUNT_MOVE_SPEED = 4.4;
const JUMP_VELOCITY = 5.0;
const GRAVITY = -16.5;

function lerpAngle(current: number, target: number, alpha: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * alpha;
}

interface HuntAvatarProps {
  player: LobbyPlayer;
  isLocal: boolean;
  isGhost: boolean;
  spawnIndex: number;
  totalPlayers: number;
  localTransformRef: MutableRefObject<LobbyTransform>;
  remoteTransformsRef: MutableRefObject<LobbyTransformMap>;
}

function HuntAvatar({
  player,
  isLocal,
  isGhost,
  spawnIndex,
  totalPlayers,
  localTransformRef,
  remoteTransformsRef,
}: HuntAvatarProps) {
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

    if (isLocal) {
      const t = localTransformRef.current;
      smoothState.current.x = t.x;
      smoothState.current.y = t.y;
      smoothState.current.z = t.z;
      smoothState.current.rotY = t.rotY;
      isMoving = t.isMoving;
      isJumping = t.isJumping;
    } else {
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
        const speed = Math.hypot(smoothState.current.x - prevX, smoothState.current.z - prevZ) / Math.max(dt, 0.001);
        isMoving = (remote.isMoving && dist > 0.02) || speed > 0.25;
        isJumping = remote.isJumping || smoothState.current.y > 0.04;
      }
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

      {/* Lightweight floor accent ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.34, 24]} />
        <meshBasicMaterial
          color={isGhost ? '#7dd3fc' : colorPreset.swatch}
          transparent
          opacity={isGhost ? 0.35 : 0.55}
        />
      </mesh>

      <Html position={[0, 1.9, 0]} center distanceFactor={6.5} zIndexRange={[10, 0]}>
        <div className="pointer-events-none flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-sm whitespace-nowrap">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: isGhost ? '#7dd3fc' : colorPreset.swatch }}
          />
          <span
            className={`text-[9px] font-sans font-semibold ${
              isGhost ? 'text-sky-200' : isLocal ? 'text-amber-200' : 'text-neutral-100'
            }`}
          >
            {player.nickname} {isGhost ? '· GHOST' : ''}
          </span>
        </div>
      </Html>
    </group>
  );
}

function HuntWorldController({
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
}: HuntSceneProps) {
  const keysRef = useRef<Record<string, boolean>>({});
  const velocityYRef = useRef(0);
  const groundedRef = useRef(true);
  const lastHudSyncRef = useRef(0);
  const camTargetVec = useMemo(() => new THREE.Vector3(), []);
  const camLookVec = useMemo(() => new THREE.Vector3(), []);

  // Spawn around Central Meeting Table on entering Hunt Mode or after a Meeting
  useEffect(() => {
    const myIdx = Math.max(
      0,
      players.findIndex((p) => p.subjectId === localSubjectId)
    );
    const [sx, sz] = getHuntSpawnPoint(myIdx, Math.max(1, players.length));
    const init: LobbyTransform = {
      x: sx,
      y: 0,
      z: sz,
      rotY: Math.atan2(-sx, -sz),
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

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.08);
    const keys = keysRef.current;
    const mobile = mobileInputRef.current;

    if (mobile.jumpRequested) {
      mobile.jumpRequested = false;
      if (groundedRef.current) {
        velocityYRef.current = JUMP_VELOCITY;
        groundedRef.current = false;
      }
    }

    let moveX = !controlsLocked && Math.abs(mobile.joyX) > 0.04 ? mobile.joyX : 0;
    let moveZ = !controlsLocked && Math.abs(mobile.joyY) > 0.04 ? mobile.joyY : 0;
    if (!controlsLocked) {
      if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;
    }

    const mag = Math.hypot(moveX, moveZ);
    const isMoving = mag > 0.04;
    const cur = localTransformRef.current;

    let nextX = cur.x;
    let nextZ = cur.z;
    let nextRotY = cur.rotY;

    if (isMoving) {
      const clampedMag = Math.min(1, mag);
      const nx = moveX / mag;
      const nz = moveZ / mag;
      nextX += nx * HUNT_MOVE_SPEED * clampedMag * dt;
      nextZ += nz * HUNT_MOVE_SPEED * clampedMag * dt;
      nextRotY = lerpAngle(cur.rotY, Math.atan2(nx, nz), 1 - Math.exp(-dt * 14));
    }

    [nextX, nextZ] = resolveHuntCollision(nextX, nextZ, 0.42);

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

    const nextTransform: LobbyTransform = {
      x: nextX,
      y: nextY,
      z: nextZ,
      rotY: nextRotY,
      isMoving,
      isJumping: !groundedRef.current,
      emoteAt: cur.emoteAt,
    };

    const transitioned =
      cur.isMoving !== nextTransform.isMoving ||
      cur.isJumping !== nextTransform.isJumping;

    if (isMoving || !groundedRef.current || transitioned) {
      onUpdateLocalTransform(nextTransform, transitioned);
    }

    // Elevated angled third-person follow camera (sleek 3D Among Us vantage point!)
    camTargetVec.set(nextX, 7.2 + nextY * 0.4, nextZ + 6.4);
    camera.position.lerp(camTargetVec, 1 - Math.exp(-dt * 8));
    camLookVec.set(nextX, 0.65 + nextY * 0.3, nextZ - 0.3);
    camera.lookAt(camLookVec);

    // Throttled HUD & proximity detection (~10 Hz to avoid React re-render overhead)
    const now = performance.now();
    if (now - lastHudSyncRef.current > 100) {
      lastHudSyncRef.current = now;
      const room = getRoomAtPosition(nextX, nextZ);

      let nearbyTask: HuntTaskStation | null = null;
      if (localRole !== 'SABOTEUR') {
        for (const task of HUNT_TASK_STATIONS) {
          if (completedTaskIds.includes(task.id)) continue;
          if (Math.hypot(nextX - task.x, nextZ - task.z) <= 2.0) {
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
          if (Math.hypot(nextX - body.x, nextZ - body.z) <= 2.8) {
            nearbyBody = body;
            break;
          }
        }
      }

      let nearSabotageFix = false;
      if (!isLocalDead && activeSabotage) {
        const station = HUNT_SABOTAGE_STATIONS.find((s) => s.type === activeSabotage.type);
        if (station && Math.hypot(nextX - station.x, nextZ - station.z) <= 2.4) {
          nearSabotageFix = true;
        }
      }

      let nearbyKillTarget: { subjectId: SubjectId; nickname: string; x: number; z: number } | null =
        null;
      if (localRole === 'SABOTEUR' && !isLocalDead) {
        let bestDist = 2.4;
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

      onHudTick({
        x: nextX,
        z: nextZ,
        roomId: room.id,
        roomName: room.name,
        nearbyTask,
        nearEmergency,
        nearbyBody,
        nearbyKillTarget,
        nearSabotageFix,
      });
    }
  });

  // Alive players NEVER see dead Ghosts; Ghosts see everyone!
  const visiblePlayers = players.filter((p) => {
    const isPlayerDead = deadIds.includes(p.subjectId);
    if (!isPlayerDead) return true;
    return isLocalDead;
  });

  return (
    <>
      <HuntMap3D
        completedTaskIds={completedTaskIds}
        bodies={bodies}
        players={players}
        activeSabotage={activeSabotage}
      />
      {visiblePlayers.map((p, idx) => (
        <HuntAvatar
          key={p.subjectId}
          player={p}
          isLocal={p.subjectId === localSubjectId}
          isGhost={deadIds.includes(p.subjectId)}
          spawnIndex={idx}
          totalPlayers={players.length}
          localTransformRef={localTransformRef}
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

  const isLightsOutForMe =
    props.activeSabotage?.type === 'lights' &&
    props.localRole !== 'SABOTEUR' &&
    !props.isLocalDead;
  const isReactorAlert = props.activeSabotage?.type === 'reactor';

  return (
    <div className="fixed inset-0 w-full h-[100lvh] min-h-full bg-[#060911]">
      <Canvas
        dpr={isMobile ? [1, 1.25] : [1, 1.5]}
        camera={{ fov: 50, near: 0.1, far: 80, position: [0, 7.2, 8.8] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color
          attach="background"
          args={[isLightsOutForMe ? '#020306' : isReactorAlert ? '#140407' : '#060911']}
        />
        <fog
          attach="fog"
          args={[
            isLightsOutForMe ? '#020306' : isReactorAlert ? '#1c050a' : '#060911',
            isLightsOutForMe ? 4.5 : 16,
            isLightsOutForMe ? 11.5 : 42,
          ]}
        />

        {/* Clean, lightweight 3-light rig (dims dramatically for Crew during Lights Out sabotage!) */}
        <ambientLight
          intensity={isLightsOutForMe ? 0.14 : 0.75}
          color={isReactorAlert ? '#fca5a5' : '#b8c9e8'}
        />
        <hemisphereLight
          args={[isReactorAlert ? '#f87171' : '#a5b4fc', '#1e2433', isLightsOutForMe ? 0.12 : 0.65]}
        />
        <directionalLight
          position={[8, 18, 10]}
          intensity={isLightsOutForMe ? 0.25 : 1.1}
          color={isReactorAlert ? '#fecaca' : '#fff4df'}
        />

        <Suspense fallback={null}>
          <HuntWorldController {...props} />
        </Suspense>
      </Canvas>
    </div>
  );
}

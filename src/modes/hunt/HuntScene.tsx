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
  SubjectId,
} from '../../types/game';
import { HuntMap3D } from './HuntMap3D';
import {
  HUNT_EMERGENCY_BUTTON,
  HUNT_TASK_STATIONS,
  getHuntSpawnPoint,
  getRoomAtPosition,
  resolveHuntCollision,
} from './mapConfig';
import { HuntRoomId, HuntTaskStation } from './types';

interface HuntSceneProps {
  players: LobbyPlayer[];
  localSubjectId: SubjectId;
  localTransformRef: MutableRefObject<LobbyTransform>;
  remoteTransformsRef: MutableRefObject<LobbyTransformMap>;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
  onUpdateLocalTransform: (transform: LobbyTransform, forceBroadcast?: boolean) => void;
  onHudTick: (info: {
    x: number;
    z: number;
    roomId: HuntRoomId;
    roomName: string;
    nearbyTask: HuntTaskStation | null;
    nearEmergency: boolean;
  }) => void;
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
  spawnIndex: number;
  totalPlayers: number;
  localTransformRef: MutableRefObject<LobbyTransform>;
  remoteTransformsRef: MutableRefObject<LobbyTransformMap>;
}

function HuntAvatar({
  player,
  isLocal,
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
        smoothState.current.y,
        smoothState.current.z
      );
      groupRef.current.rotation.y = smoothState.current.rotY;
    }
  });

  return (
    <group ref={groupRef} position={[spawnX, 0, spawnZ]}>
      <OperativeCharacter
        accentColor={colorPreset.swatch}
        colorId={colorPreset.id}
        pose="standing"
        isMoving={animFlags.isMoving}
        isJumping={animFlags.isJumping}
        seedOffset={spawnIndex * 1.1}
      />

      {/* Lightweight floor accent ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.34, 24]} />
        <meshBasicMaterial color={colorPreset.swatch} transparent opacity={0.55} />
      </mesh>

      <Html position={[0, 1.9, 0]} center distanceFactor={6.5} zIndexRange={[10, 0]}>
        <div className="pointer-events-none flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-sm whitespace-nowrap">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: colorPreset.swatch }}
          />
          <span
            className={`text-[9px] font-sans font-semibold ${
              isLocal ? 'text-amber-200' : 'text-neutral-100'
            }`}
          >
            {player.nickname}
          </span>
        </div>
      </Html>
    </group>
  );
}

function HuntWorldController({
  players,
  localSubjectId,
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

  // Spawn around Central Meeting Table on entering Hunt Mode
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
  }, [localSubjectId]);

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

    let moveX = Math.abs(mobile.joyX) > 0.04 ? mobile.joyX : 0;
    let moveZ = Math.abs(mobile.joyY) > 0.04 ? mobile.joyY : 0;
    if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;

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

    // Throttled HUD & Mini-Map update (~10 Hz to avoid React re-render overhead)
    const now = performance.now();
    if (now - lastHudSyncRef.current > 100) {
      lastHudSyncRef.current = now;
      const room = getRoomAtPosition(nextX, nextZ);
      let nearbyTask: HuntTaskStation | null = null;
      for (const task of HUNT_TASK_STATIONS) {
        if (Math.hypot(nextX - task.x, nextZ - task.z) <= 1.9) {
          nearbyTask = task;
          break;
        }
      }
      const nearEmergency =
        Math.hypot(nextX - HUNT_EMERGENCY_BUTTON.x, nextZ - HUNT_EMERGENCY_BUTTON.z) <=
        HUNT_EMERGENCY_BUTTON.interactRadius;

      onHudTick({
        x: nextX,
        z: nextZ,
        roomId: room.id,
        roomName: room.name,
        nearbyTask,
        nearEmergency,
      });
    }
  });

  return (
    <>
      <HuntMap3D />
      {players.map((p, idx) => (
        <HuntAvatar
          key={p.subjectId}
          player={p}
          isLocal={p.subjectId === localSubjectId}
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

  return (
    <div className="fixed inset-0 w-full h-[100lvh] min-h-full bg-[#060911]">
      <Canvas
        dpr={isMobile ? [1, 1.25] : [1, 1.5]}
        camera={{ fov: 50, near: 0.1, far: 80, position: [0, 7.2, 8.8] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#060911']} />
        <fog attach="fog" args={['#060911', 16, 42]} />

        {/* Clean, lightweight 3-light rig for crisp visibility across all 6 rooms */}
        <ambientLight intensity={0.75} color="#b8c9e8" />
        <hemisphereLight args={['#a5b4fc', '#1e2433', 0.65]} />
        <directionalLight position={[8, 18, 10]} intensity={1.1} color="#fff4df" />

        <Suspense fallback={null}>
          <HuntWorldController {...props} />
        </Suspense>
      </Canvas>
    </div>
  );
}

import { MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getCharacterColorPreset } from '../config/characterColors';
import { audioEngine } from '../lib/audioEngine';
import {
  LobbyBubbleMap,
  LobbyPlayer,
  LobbyTransform,
  LobbyTransformMap,
  SubjectId,
} from '../types/game';
import { OperativeCharacter } from './OperativeCharacter';

export interface MobileLobbyInput {
  joyX: number; // -1..1 analog horizontal axis
  joyY: number; // -1..1 analog vertical axis (-1 = forward, +1 = backward)
  jumpRequested: boolean;
  emoteRequested: boolean;
}

interface LobbyCharacterControllerProps {
  mode?: 'lobby' | 'ghost';
  lobbyPlayers: LobbyPlayer[];
  lobbyBubbles: LobbyBubbleMap;
  localSubjectId: SubjectId;
  tableRadius: number;
  localLobbyTransformRef: MutableRefObject<LobbyTransform>;
  remoteLobbyTransformsRef: MutableRefObject<LobbyTransformMap>;
  mobileInputRef: MutableRefObject<MobileLobbyInput>;
  onUpdateLocalTransform: (transform: LobbyTransform, forceBroadcast?: boolean) => void;
}

const MOVE_SPEED = 3.6;
const JUMP_VELOCITY = 5.4;
const EMOTE_HOP_VELOCITY = 3.1;
const GRAVITY = -16.5;

// Outdoor Rooftop Terrace / VIP Foyer free-roam bounds (outside the z=6.0 VIP glass doors!)
const TERRACE_MIN_X = -5.45;
const TERRACE_MAX_X = 5.45;
const TERRACE_MIN_Z = 7.05;
const TERRACE_MAX_Z = 14.75;

// Interior Midnight Penthouse free-roam bounds for eliminated Ghost players
const PENTHOUSE_MIN_X = -5.3;
const PENTHOUSE_MAX_X = 5.3;
const PENTHOUSE_MIN_Z = -5.3;
const PENTHOUSE_MAX_Z = 5.35;

function getSpawnPoint(
  index: number,
  total: number,
  tableRadius: number,
  mode: 'lobby' | 'ghost' = 'lobby'
): [number, number] {
  if (mode === 'ghost') {
    const angle = (index * Math.PI * 2) / Math.max(1, total) + Math.PI * 0.15;
    const r = Math.min(4.8, tableRadius + 2.35);
    return [Math.sin(angle) * r, Math.cos(angle) * r];
  }
  const count = Math.max(1, total);
  const spread = Math.min(3.4, 1.15 * (count - 1));
  const row = Math.floor(index / 4);
  const col = index % 4;
  const colsInRow = Math.min(4, count - row * 4);
  const x =
    colsInRow <= 1
      ? 0
      : -spread / 2 + (col / (colsInRow - 1)) * spread;
  const z = 10.6 + row * 1.45;
  return [x, Math.min(13.8, z)];
}

function lerpAngle(current: number, target: number, alpha: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * alpha;
}

interface RoamingAvatarMeshProps {
  player: LobbyPlayer;
  mode: 'lobby' | 'ghost';
  bubbleText?: string;
  isLocal: boolean;
  spawnIndex: number;
  totalPlayers: number;
  tableRadius: number;
  localLobbyTransformRef: MutableRefObject<LobbyTransform>;
  remoteLobbyTransformsRef: MutableRefObject<LobbyTransformMap>;
}

function RoamingAvatarMesh({
  player,
  mode,
  bubbleText,
  isLocal,
  spawnIndex,
  totalPlayers,
  tableRadius,
  localLobbyTransformRef,
  remoteLobbyTransformsRef,
}: RoamingAvatarMeshProps) {
  const isGhost = mode === 'ghost';
  const groupRef = useRef<THREE.Group>(null);
  const floorRingRef = useRef<THREE.Mesh>(null);
  const emoteRingRef = useRef<THREE.Mesh>(null);
  const lastEmoteRef = useRef<number>(0);
  const emoteProgressRef = useRef<number>(1);

  const [animFlags, setAnimFlags] = useState({ isMoving: false, isJumping: false });
  const animFlagsRef = useRef(animFlags);

  const [spawnX, spawnZ] = useMemo(
    () => getSpawnPoint(spawnIndex, totalPlayers, tableRadius, mode),
    [mode, spawnIndex, tableRadius, totalPlayers]
  );

  const smoothState = useRef({
    x: spawnX,
    y: 0,
    z: spawnZ,
    rotY: Math.PI, // Facing the VIP glass entrance doors (-Z)
  });

  // Player's chosen 16-color suit palette (or spectral icy-cyan for Ghost mode)
  const colorPreset = getCharacterColorPreset(player.colorId, player.subjectId);
  const accentColor = isGhost ? '#7dd3fc' : colorPreset.swatch;

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    let target: LobbyTransform;
    let effectiveIsMoving = false;
    let effectiveIsJumping = false;

    if (isLocal) {
      target = localLobbyTransformRef.current;
      smoothState.current.x = target.x;
      smoothState.current.y = target.y;
      smoothState.current.z = target.z;
      smoothState.current.rotY = target.rotY;
      effectiveIsMoving = target.isMoving;
      effectiveIsJumping = target.isJumping;
    } else {
      const remote = remoteLobbyTransformsRef.current[player.subjectId];
      if (remote) {
        const prevX = smoothState.current.x;
        const prevZ = smoothState.current.z;
        const alpha = 1 - Math.exp(-dt * 11);
        smoothState.current.x = THREE.MathUtils.lerp(prevX, remote.x, alpha);
        smoothState.current.y = THREE.MathUtils.lerp(smoothState.current.y, remote.y, alpha);
        smoothState.current.z = THREE.MathUtils.lerp(prevZ, remote.z, alpha);
        smoothState.current.rotY = lerpAngle(smoothState.current.rotY, remote.rotY, alpha);
        target = remote;

        // Only animate walking if actually moving toward a new position (prevents walk-in-place)
        const distToTarget = Math.hypot(
          remote.x - smoothState.current.x,
          remote.z - smoothState.current.z
        );
        const frameSpeed = Math.hypot(
          smoothState.current.x - prevX,
          smoothState.current.z - prevZ
        ) / Math.max(dt, 0.001);
        effectiveIsMoving = (remote.isMoving && distToTarget > 0.015) || frameSpeed > 0.25;
        effectiveIsJumping = remote.isJumping || smoothState.current.y > 0.04;
      } else {
        target = {
          x: spawnX,
          y: 0,
          z: spawnZ,
          rotY: Math.atan2(-spawnX, -spawnZ),
          isMoving: false,
          isJumping: false,
          emoteAt: 0,
        };
      }
    }

    if (
      animFlagsRef.current.isMoving !== effectiveIsMoving ||
      animFlagsRef.current.isJumping !== effectiveIsJumping
    ) {
      const nextFlags = { isMoving: effectiveIsMoving, isJumping: effectiveIsJumping };
      animFlagsRef.current = nextFlags;
      setAnimFlags(nextFlags);
    }

    if (groupRef.current) {
      const ghostHover = isGhost ? 0.16 + Math.sin(t * 2.6 + spawnIndex) * 0.055 : 0;
      groupRef.current.position.set(
        smoothState.current.x,
        smoothState.current.y + ghostHover,
        smoothState.current.z
      );
      groupRef.current.rotation.y = smoothState.current.rotY;
    }

    // Subtle floating hover on base floor ring
    if (floorRingRef.current) {
      floorRingRef.current.position.y =
        0.02 + Math.sin(t * 2.4 + spawnIndex) * 0.008 - smoothState.current.y;
    }

    // Trigger neon floor ring pulse when emoteAt changes
    if (target.emoteAt > 0 && target.emoteAt !== lastEmoteRef.current) {
      lastEmoteRef.current = target.emoteAt;
      emoteProgressRef.current = 0;
    }

    if (emoteRingRef.current) {
      emoteRingRef.current.position.y = 0.03 - smoothState.current.y;
      if (emoteProgressRef.current < 1) {
        emoteProgressRef.current = Math.min(1, emoteProgressRef.current + dt * 1.4);
        const p = emoteProgressRef.current;
        const scale = 0.5 + p * 2.4;
        emoteRingRef.current.scale.set(scale, scale, 1);
        const mat = emoteRingRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - p) * 0.85;
      } else {
        const mat = emoteRingRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = 0;
      }
    }
  });

  return (
    <group
      ref={groupRef}
      position={[spawnX, 0, spawnZ]}
      name={`lobby-avatar-${player.subjectId}`}
    >
      {/* Stylized Sabotager Character with player's chosen suit color */}
      <OperativeCharacter
        accentColor={accentColor}
        colorId={isGhost ? 'frost' : colorPreset.id}
        pose="standing"
        isMoving={animFlags.isMoving}
        isJumping={animFlags.isJumping}
        isEliminated={isGhost}
        seedOffset={spawnIndex * 1.3}
      />

      {/* Spectral Ghost Halo Ring when floating as eliminated Crew */}
      {isGhost && (
        <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.015, 10, 32]} />
          <meshBasicMaterial color="#7dd3fc" transparent opacity={0.45} />
        </mesh>
      )}

      {/* Base subtle neon floor ring */}
      <mesh ref={floorRingRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.33, 32]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.55} />
      </mesh>

      {/* Expanding Neon Emote Pulse Ring */}
      <mesh ref={emoteRingRef} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.32, 0.42, 36]} />
        <meshBasicMaterial color="#ffd27d" transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Compact Sleek Floating Nameplate Pill + Optional Live Speech/Emote Bubble */}
      <Html position={[0, 1.92, 0]} center distanceFactor={5.2} zIndexRange={[10, 0]}>
        <div className="pointer-events-none flex flex-col items-center gap-1">
          {bubbleText && (
            <div className="max-w-[155px] px-2.5 py-1 rounded-2xl bg-neutral-950/85 border border-amber-300/40 text-[10px] font-sans font-medium text-white text-center leading-tight shadow-xl backdrop-blur-md break-words">
              {bubbleText}
            </div>
          )}
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-sm font-mono whitespace-nowrap">
            <span
              className="inline-block w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
            <span
              className={`text-[9px] font-medium tracking-[0.1em] ${
                isGhost ? 'text-sky-200' : isLocal ? 'text-amber-200' : 'text-neutral-200'
              }`}
            >
              {player.nickname}
            </span>
            <span className="text-[8px] text-neutral-500">
              {isGhost ? 'GHOST' : player.subjectId.replace('SUBJECT-', 'S-')}
            </span>
          </div>
        </div>
      </Html>
    </group>
  );
}

export function LobbyCharacterController({
  mode = 'lobby',
  lobbyPlayers,
  lobbyBubbles,
  localSubjectId,
  tableRadius,
  localLobbyTransformRef,
  remoteLobbyTransformsRef,
  mobileInputRef,
  onUpdateLocalTransform,
}: LobbyCharacterControllerProps) {
  const keysRef = useRef<Record<string, boolean>>({});
  const velocityYRef = useRef<number>(0);
  const groundedRef = useRef<boolean>(true);
  const emoteCooldownRef = useRef<number>(0);

  useEffect(() => {
    const myIndex = Math.max(
      0,
      lobbyPlayers.findIndex((p) => p.subjectId === localSubjectId)
    );
    const [sx, sz] = getSpawnPoint(
      myIndex,
      Math.max(1, lobbyPlayers.length),
      tableRadius,
      mode
    );
    const initial: LobbyTransform = {
      x: sx,
      y: 0,
      z: sz,
      rotY: Math.atan2(-sx, -sz),
      isMoving: false,
      isJumping: false,
      emoteAt: 0,
    };
    localLobbyTransformRef.current = initial;
    onUpdateLocalTransform(initial, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSubjectId, mode]);

  useEffect(() => {
    const isTypingInInput = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingInInput(e.target)) return;
      const code = e.code;
      keysRef.current[code] = true;

      if (code === 'Space') {
        e.preventDefault();
        if (groundedRef.current) {
          velocityYRef.current = JUMP_VELOCITY;
          groundedRef.current = false;
        }
      } else if (code === 'KeyE') {
        const now = performance.now();
        if (now - emoteCooldownRef.current > 650) {
          emoteCooldownRef.current = now;
          audioEngine.playEmotePing();
          if (groundedRef.current) {
            velocityYRef.current = EMOTE_HOP_VELOCITY;
            groundedRef.current = false;
          }
          const cur = localLobbyTransformRef.current;
          onUpdateLocalTransform({ ...cur, isJumping: true, emoteAt: now }, true);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [localLobbyTransformRef, onUpdateLocalTransform]);

  useFrame((_, delta) => {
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

    let forcedBroadcast = false;
    let nextEmoteAt = localLobbyTransformRef.current.emoteAt;

    if (mobile.emoteRequested) {
      mobile.emoteRequested = false;
      const now = performance.now();
      if (now - emoteCooldownRef.current > 650) {
        emoteCooldownRef.current = now;
        audioEngine.playEmotePing();
        nextEmoteAt = now;
        forcedBroadcast = true;
        if (groundedRef.current) {
          velocityYRef.current = EMOTE_HOP_VELOCITY;
          groundedRef.current = false;
        }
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
    const cur = localLobbyTransformRef.current;

    let nextX = cur.x;
    let nextZ = cur.z;
    let nextRotY = cur.rotY;

    if (isMoving) {
      const clampedMag = Math.min(1, mag);
      const nx = moveX / mag;
      const nz = moveZ / mag;
      nextX += nx * MOVE_SPEED * clampedMag * dt;
      nextZ += nz * MOVE_SPEED * clampedMag * dt;

      const desiredRotY = Math.atan2(nx, nz);
      nextRotY = lerpAngle(cur.rotY, desiredRotY, 1 - Math.exp(-dt * 12));
    }

    if (mode === 'ghost') {
      // Interior Midnight Penthouse bounds (free-roam around the interrogation room!)
      nextX = THREE.MathUtils.clamp(nextX, PENTHOUSE_MIN_X, PENTHOUSE_MAX_X);
      nextZ = THREE.MathUtils.clamp(nextZ, PENTHOUSE_MIN_Z, PENTHOUSE_MAX_Z);

      // Keep ghost from clipping straight through the center table
      const minTableDist = tableRadius + 0.45;
      const distFromCenter = Math.hypot(nextX, nextZ);
      if (distFromCenter < minTableDist && distFromCenter > 0.001) {
        const push = minTableDist / distFromCenter;
        nextX *= push;
        nextZ *= push;
      }
    } else {
      // Outdoor Rooftop Terrace wall & glass railing bounds (stay outside the z=6.0 VIP doors!)
      nextX = THREE.MathUtils.clamp(nextX, TERRACE_MIN_X, TERRACE_MAX_X);
      nextZ = THREE.MathUtils.clamp(nextZ, TERRACE_MIN_Z, TERRACE_MAX_Z);

      // Keep players from walking through the 2 side lounge sofas (|x| > 3.85, z in [9.2, 12.8])
      if (nextZ > 9.15 && nextZ < 12.85) {
        if (nextX < -3.85) nextX = -3.85;
        if (nextX > 3.85) nextX = 3.85;
      }
    }

    let nextY = cur.y;
    const wasGrounded = groundedRef.current;
    if (!groundedRef.current || velocityYRef.current !== 0) {
      nextY += velocityYRef.current * dt;
      velocityYRef.current += GRAVITY * dt;
      if (nextY <= 0) {
        nextY = 0;
        velocityYRef.current = 0;
        groundedRef.current = true;
        if (!wasGrounded) {
          audioEngine.playSoftLanding();
          forcedBroadcast = true;
        }
      }
    }

    const nextTransform: LobbyTransform = {
      x: nextX,
      y: nextY,
      z: nextZ,
      rotY: nextRotY,
      isMoving,
      isJumping: !groundedRef.current,
      emoteAt: nextEmoteAt,
    };

    const stateTransitioned =
      cur.isMoving !== nextTransform.isMoving ||
      cur.isJumping !== nextTransform.isJumping;

    const movedEnough = isMoving || !groundedRef.current || stateTransitioned;

    // Force-broadcast on state transitions (e.g. stop walking / land) so throttle NEVER drops isMoving=false!
    if (movedEnough || forcedBroadcast) {
      onUpdateLocalTransform(nextTransform, forcedBroadcast || stateTransitioned);
    }
  });

  return (
    <group name={mode === 'ghost' ? 'ghost-free-roam-characters' : 'lobby-free-roam-characters'}>
      {lobbyPlayers.map((player, idx) => (
        <RoamingAvatarMesh
          key={player.subjectId}
          mode={mode}
          player={player}
          bubbleText={mode === 'lobby' ? lobbyBubbles[player.subjectId]?.text : undefined}
          isLocal={player.subjectId === localSubjectId}
          spawnIndex={idx}
          totalPlayers={lobbyPlayers.length}
          tableRadius={tableRadius}
          localLobbyTransformRef={localLobbyTransformRef}
          remoteLobbyTransformsRef={remoteLobbyTransformsRef}
        />
      ))}
    </group>
  );
}

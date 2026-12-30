import { MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getCharacterColorPreset } from '../config/characterColors';
import {
  COIN_RESPAWN_MS,
  PARKOUR_COINS,
  PARKOUR_PLATFORMS,
  ParkourCoin,
  ParkourPlatform,
  getPlatformWorldPos,
} from '../config/lobbyParkour';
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
  parkourCollectedUntilRef?: MutableRefObject<Record<string, number>>;
  onCollectParkourCoin?: (coin: ParkourCoin) => void;
}

const MOVE_SPEED = 3.6;
const JUMP_VELOCITY = 5.4;
const EMOTE_HOP_VELOCITY = 3.1;
const GRAVITY = -16.5;
const COYOTE_TIME_SEC = 0.11;
const JUMP_BUFFER_SEC = 0.11;

// Side Sky-Parkour Wing bounds (to the RIGHT of the Rooftop Terrace glass railing at X=6.35)
const PARKOUR_WING_MAX_X = 15.2;
const PARKOUR_WING_MIN_Z = 6.2;
const PARKOUR_WING_MAX_Z = 15.8;
const SKY_VOID_RESPAWN_Y = -1.8;

/**
 * Returns the highest walkable surface Y and optional platform directly beneath `(x, z)`
 * at or below `feetY + stepTolerance`. Outside the main terrace (X > 5.85), there is NO
 * floor at Y=0 so missing a jump drops you into the night sky and respawns you back in Lobby!
 */
function getSupportSurface(
  x: number,
  z: number,
  feetY: number,
  tSec: number,
  stepTolerance = 0.15
): { surfaceY: number; platform: ParkourPlatform | null } {
  const onTerraceFloor =
    x >= TERRACE_MIN_X - 0.3 &&
    x <= TERRACE_MAX_X + 0.2 &&
    z >= TERRACE_MIN_Z - 0.3 &&
    z <= TERRACE_MAX_Z + 0.3;

  let highest = onTerraceFloor ? 0 : -99;
  let landedPlat: ParkourPlatform | null = null;

  for (const plat of PARKOUR_PLATFORMS) {
    const pos = getPlatformWorldPos(plat, tSec);
    const halfW = plat.width / 2 + 0.22;
    const halfD = plat.depth / 2 + 0.22;
    if (
      Math.abs(x - pos.x) <= halfW &&
      Math.abs(z - pos.z) <= halfD &&
      plat.topY <= feetY + stepTolerance
    ) {
      if (plat.topY > highest) {
        highest = plat.topY;
        landedPlat = plat;
      }
    }
  }
  return { surfaceY: highest, platform: landedPlat };
}

// Outdoor Rooftop Terrace / VIP Foyer free-roam bounds (outside the z=6.0 VIP glass doors!)
const TERRACE_MIN_X = -5.65;
const TERRACE_MAX_X = 5.65;
const TERRACE_MIN_Z = 7.05;
const TERRACE_MAX_Z = 15.05;

const PLAYER_COLLIDER_RADIUS = 0.36;

// Exact AABB obstacles on the Rooftop Terrace (2 lounge sofas + 4 corner planters from BunkerRoom.tsx)
const TERRACE_OBSTACLES: ReadonlyArray<{
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}> = [
  // Left lounge sofa (center -4.75, 11.0; size 1.05 x 3.0)
  { minX: -5.32, maxX: -4.22, minZ: 9.48, maxZ: 12.52 },
  // Right lounge sofa (center +4.75, 11.0; size 1.05 x 3.0)
  { minX: 4.22, maxX: 5.32, minZ: 9.48, maxZ: 12.52 },
  // 4 corner planters (centers ±5.25, 7.45 / 14.55; size 0.85 x 0.85)
  { minX: -5.68, maxX: -4.82, minZ: 7.02, maxZ: 7.88 },
  { minX: 4.82, maxX: 5.68, minZ: 7.02, maxZ: 7.88 },
  { minX: -5.68, maxX: -4.82, minZ: 14.12, maxZ: 14.98 },
  { minX: 4.82, maxX: 5.68, minZ: 14.12, maxZ: 14.98 },
];

/**
 * Smooth Circle-vs-AABB collision push-out: resolves penetration along the nearest
 * surface normal (or minimum-penetration axis) so walking past/around sofas slides
 * smoothly with ZERO sudden teleporting!
 */
function resolveCircleAabb(
  x: number,
  z: number,
  radius: number,
  box: { minX: number; maxX: number; minZ: number; maxZ: number }
): [number, number] {
  const closestX = THREE.MathUtils.clamp(x, box.minX, box.maxX);
  const closestZ = THREE.MathUtils.clamp(z, box.minZ, box.maxZ);
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return [x, z];
  }

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return [x + (dx / dist) * push, z + (dz / dist) * push];
  }

  // Center is inside the box: push out along whichever edge is closest (minimum penetration)
  const penLeft = x - box.minX + radius;
  const penRight = box.maxX - x + radius;
  const penFront = z - box.minZ + radius;
  const penBack = box.maxZ - z + radius;
  const minPen = Math.min(penLeft, penRight, penFront, penBack);

  if (minPen === penLeft) return [box.minX - radius, z];
  if (minPen === penRight) return [box.maxX + radius, z];
  if (minPen === penFront) return [x, box.minZ - radius];
  return [x, box.maxZ + radius];
}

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

    // Project glowing ring onto the exact surface (floor or parkour platform) directly under feet!
    const supportInfo =
      mode === 'lobby'
        ? getSupportSurface(smoothState.current.x, smoothState.current.z, smoothState.current.y, t, 0.18)
        : { surfaceY: 0, platform: null };
    const hasSupportBelow = supportInfo.surfaceY > -50;
    const supportY = hasSupportBelow ? supportInfo.surfaceY : smoothState.current.y;

    if (floorRingRef.current) {
      floorRingRef.current.visible = hasSupportBelow;
      floorRingRef.current.position.y =
        0.02 + Math.sin(t * 2.4 + spawnIndex) * 0.008 + supportY - smoothState.current.y;
    }

    // Trigger neon floor ring pulse when emoteAt changes
    if (target.emoteAt > 0 && target.emoteAt !== lastEmoteRef.current) {
      lastEmoteRef.current = target.emoteAt;
      emoteProgressRef.current = 0;
    }

    if (emoteRingRef.current) {
      emoteRingRef.current.position.y = 0.03 + supportY - smoothState.current.y;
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
  parkourCollectedUntilRef,
  onCollectParkourCoin,
}: LobbyCharacterControllerProps) {
  const keysRef = useRef<Record<string, boolean>>({});
  const velocityYRef = useRef<number>(0);
  const groundedRef = useRef<boolean>(true);
  const coyoteTimerRef = useRef<number>(0);
  const jumpBufferTimerRef = useRef<number>(0);
  const emoteCooldownRef = useRef<number>(0);
  const standingPlatRef = useRef<{ id: string; x: number; z: number } | null>(null);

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
        jumpBufferTimerRef.current = JUMP_BUFFER_SEC;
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

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.08);
    const tSec = clock.getElapsedTime();
    const keys = keysRef.current;
    const mobile = mobileInputRef.current;

    if (mobile.jumpRequested) {
      mobile.jumpRequested = false;
      jumpBufferTimerRef.current = JUMP_BUFFER_SEC;
    }

    // Track coyote time & jump buffer for crisp, forgiving 3D platformer jumps!
    if (groundedRef.current) {
      coyoteTimerRef.current = COYOTE_TIME_SEC;
    } else {
      coyoteTimerRef.current = Math.max(0, coyoteTimerRef.current - dt);
    }

    if (jumpBufferTimerRef.current > 0) {
      jumpBufferTimerRef.current = Math.max(0, jumpBufferTimerRef.current - dt);
      if (coyoteTimerRef.current > 0) {
        velocityYRef.current = JUMP_VELOCITY;
        groundedRef.current = false;
        coyoteTimerRef.current = 0;
        jumpBufferTimerRef.current = 0;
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

    // Carry player smoothly with moving Sky Parkour platforms while standing on them!
    if (mode === 'lobby' && groundedRef.current && standingPlatRef.current) {
      const prevPlat = PARKOUR_PLATFORMS.find((p) => p.id === standingPlatRef.current?.id);
      if (prevPlat && prevPlat.moveAxis) {
        const nowPos = getPlatformWorldPos(prevPlat, tSec);
        nextX += nowPos.x - standingPlatRef.current.x;
        nextZ += nowPos.z - standingPlatRef.current.z;
        standingPlatRef.current = { id: prevPlat.id, x: nowPos.x, z: nowPos.z };
      }
    }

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
      // Allow crossing out over the RIGHT railing (X > 5.65) onto the Side Sky-Parkour Wing
      // when elevated (jumping off the Start Pad) or already out on the parkour course!
      const canAccessParkourWing = cur.y >= 0.35 || cur.x > TERRACE_MAX_X;
      nextX = THREE.MathUtils.clamp(
        nextX,
        TERRACE_MIN_X,
        canAccessParkourWing ? PARKOUR_WING_MAX_X : TERRACE_MAX_X
      );
      nextZ = THREE.MathUtils.clamp(
        nextZ,
        canAccessParkourWing ? PARKOUR_WING_MIN_Z : TERRACE_MIN_Z,
        canAccessParkourWing ? PARKOUR_WING_MAX_Z : TERRACE_MAX_Z
      );

      // Smooth Circle-vs-AABB collision against the 2 lounge sofas & 4 corner planters (ground level inside terrace!)
      if (cur.y < 0.72 && nextX <= TERRACE_MAX_X + 0.15) {
        for (let pass = 0; pass < 2; pass++) {
          for (const obstacle of TERRACE_OBSTACLES) {
            [nextX, nextZ] = resolveCircleAabb(nextX, nextZ, PLAYER_COLLIDER_RADIUS, obstacle);
          }
          nextX = THREE.MathUtils.clamp(
            nextX,
            TERRACE_MIN_X,
            canAccessParkourWing ? PARKOUR_WING_MAX_X : TERRACE_MAX_X
          );
          nextZ = THREE.MathUtils.clamp(
            nextZ,
            canAccessParkourWing ? PARKOUR_WING_MIN_Z : TERRACE_MIN_Z,
            canAccessParkourWing ? PARKOUR_WING_MAX_Z : TERRACE_MAX_Z
          );
        }
      }
    }

    let nextY = cur.y;
    const wasGrounded = groundedRef.current;
    const support =
      mode === 'lobby'
        ? getSupportSurface(nextX, nextZ, cur.y, tSec, 0.15)
        : { surfaceY: 0, platform: null };
    const supportY = support.surfaceY;

    // Walked off a parkour platform edge -> begin falling smoothly!
    if (groundedRef.current && cur.y > supportY + 0.02) {
      groundedRef.current = false;
      standingPlatRef.current = null;
    }

    if (!groundedRef.current || velocityYRef.current !== 0) {
      nextY += velocityYRef.current * dt;
      velocityYRef.current += GRAVITY * dt;

      if (velocityYRef.current <= 0 && nextY <= supportY) {
        nextY = supportY;
        velocityYRef.current = 0;
        groundedRef.current = true;
        if (support.platform) {
          const pPos = getPlatformWorldPos(support.platform, tSec);
          standingPlatRef.current = { id: support.platform.id, x: pPos.x, z: pPos.z };
        } else {
          standingPlatRef.current = null;
        }
        if (!wasGrounded) {
          audioEngine.playSoftLanding();
          forcedBroadcast = true;
        }
      }
    } else {
      nextY = supportY;
      if (support.platform) {
        const pPos = getPlatformWorldPos(support.platform, tSec);
        standingPlatRef.current = { id: support.platform.id, x: pPos.x, z: pPos.z };
      } else {
        standingPlatRef.current = null;
      }
    }

    // Fell off the Side Sky-Parkour into the night sky -> smoothly respawn back on the Lobby Terrace!
    if (mode === 'lobby' && nextY < SKY_VOID_RESPAWN_Y) {
      nextX = 3.5;
      nextY = 0.25;
      nextZ = 13.5;
      velocityYRef.current = 0;
      groundedRef.current = false;
      standingPlatRef.current = null;
      forcedBroadcast = true;
      audioEngine.playSoftLanding();
    }

    // Real-time 3D Parkour Coin pickup detection (Lobby only!)
    if (mode === 'lobby' && parkourCollectedUntilRef && onCollectParkourCoin) {
      const nowMs = Date.now();
      const playerCenterY = nextY + 0.72;
      for (const coin of PARKOUR_COINS) {
        const expiry = parkourCollectedUntilRef.current[coin.id] ?? 0;
        if (expiry > nowMs) continue;

        const pickupRadius = coin.isSummitCrown ? 0.85 : 0.68;
        const dx = nextX - coin.x;
        const dy = playerCenterY - coin.y;
        const dz = nextZ - coin.z;
        if (dx * dx + dy * dy + dz * dz <= pickupRadius * pickupRadius) {
          parkourCollectedUntilRef.current[coin.id] = nowMs + COIN_RESPAWN_MS;
          if (coin.isSummitCrown) {
            audioEngine.playParkourSummitWin();
          } else {
            audioEngine.playCoinCollect();
          }
          onCollectParkourCoin(coin);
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

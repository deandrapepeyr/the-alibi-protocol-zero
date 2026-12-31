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
import {
  HUNT_CORRIDORS,
  HUNT_EMERGENCY_BUTTON,
  HUNT_MEETING_CENTER,
  HUNT_MEETING_ELLIPSE,
  HUNT_ROOMS,
  HUNT_SABOTAGE_STATIONS,
  HUNT_SHADOW_SEGMENTS,
  HUNT_TASK_STATIONS,
  HUNT_VENTS,
  getHuntSeatFacingRotY,
  getHuntSpawnPoint,
  getRoomAtPosition,
  resolveHuntMove2D,
} from './mapConfig';
import { getNameplateTexture } from './officeTextures';
import {
  BankVaultDoor3D,
  BistroDiningSet3D,
  CctvCameraProp3D,
  ElectricalBreakerRow3D,
  ExecutiveChair3D,
  ExecutiveWorkstation3D,
  FilingCabinetRow3D,
  HelipadAirlockBay3D,
  LoungeSofaSet3D,
  PH_MATS,
  Photocopier3D,
  PottedPlant3D,
  PowerGeneratorUnit3D,
  SecurityCctvConsole3D,
  ServerVaultRack3D,
  SkyLoungeBar3D,
  SkylineWindow3D,
  SteelVaultSafe3D,
  StorageCargoRack3D,
  ToolPegboard3D,
  VipPantryKitchen3D,
  WoodenCrateCluster3D,
  getPenthouseTextures,
} from './penthouseProps';
import { HuntHudTickInfo } from './HuntCanvas2D';
import { HuntTaskStation, HuntVent } from './types';
import { HuntActiveSabotage, HuntBody } from './useHuntGame';

interface HuntTopDown3DProps {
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

/** Scale factor converting 160x90 blueprint units into true-scale Three.js meters (64m x 36m) */
const S = 0.4;
const wx = (x: number) => (x - 80) * S;
const wz = (z: number) => (z - 45) * S;

const MOVE_SPEED_2D = 12.8;
const WALL_H = 2.15;
const WALL_THICK = 0.34;

function lerpAngle(current: number, target: number, alpha: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * alpha;
}

/** Ray-vs-segment intersection for exact Among Us 2D Line-of-Sight Shadows */
function intersectRaySegment(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): number | null {
  const sx = x2 - x1;
  const sz = z2 - z1;
  const denom = dx * sz - dz * sx;
  if (Math.abs(denom) < 1e-8) return null;
  const qpx = x1 - ox;
  const qpz = z1 - oz;
  const t = (qpx * sz - qpz * sx) / denom;
  const u = (qpx * dz - qpz * dx) / denom;
  if (t >= 0 && u >= 0 && u <= 1) return t;
  return null;
}

function hasLineOfSight(
  ox: number,
  oz: number,
  tx: number,
  tz: number,
  maxDist: number
): boolean {
  const dx = tx - ox;
  const dz = tz - oz;
  const dist = Math.hypot(dx, dz);
  if (dist > maxDist) return false;
  if (dist < 0.05) return true;
  const ndx = dx / dist;
  const ndz = dz / dist;
  for (const [x1, z1, x2, z2] of HUNT_SHADOW_SEGMENTS) {
    const hit = intersectRaySegment(ox, oz, ndx, ndz, x1, z1, x2, z2);
    if (hit !== null && hit < dist - 0.15) return false;
  }
  return true;
}

function computeVisionPolygon(
  ox: number,
  oz: number,
  radius: number
): Array<{ x: number; z: number; angle: number }> {
  const angles: number[] = [];
  for (let i = 0; i < 48; i++) {
    angles.push((i / 48) * Math.PI * 2 - Math.PI);
  }
  const rPad = radius + 4;
  for (const [x1, z1, x2, z2] of HUNT_SHADOW_SEGMENTS) {
    if (
      Math.max(x1, x2) < ox - rPad ||
      Math.min(x1, x2) > ox + rPad ||
      Math.max(z1, z2) < oz - rPad ||
      Math.min(z1, z2) > oz + rPad
    ) {
      continue;
    }
    const a1 = Math.atan2(z1 - oz, x1 - ox);
    const a2 = Math.atan2(z2 - oz, x2 - ox);
    angles.push(a1 - 0.0008, a1, a1 + 0.0008, a2 - 0.0008, a2, a2 + 0.0008);
  }

  const pts: Array<{ x: number; z: number; angle: number }> = [];
  for (const angle of angles) {
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    let minT = radius;
    for (const [x1, z1, x2, z2] of HUNT_SHADOW_SEGMENTS) {
      const hit = intersectRaySegment(ox, oz, dx, dz, x1, z1, x2, z2);
      if (hit !== null && hit < minT) minT = hit;
    }
    pts.push({ x: ox + dx * minT, z: oz + dz * minT, angle });
  }
  pts.sort((a, b) => a.angle - b.angle);
  return pts;
}

/** Crisp 3D Cutaway Wall Segment with Dark Top Cap & Gold Trim */
function CutawayWallSegment({ seg }: { seg: [number, number, number, number] }) {
  const [x1, z1, x2, z2] = seg;
  const ax = wx(x1);
  const az = wz(z1);
  const bx = wx(x2);
  const bz = wz(z2);
  const len = Math.hypot(bx - ax, bz - az);
  const cx = (ax + bx) / 2;
  const cz = (az + bz) / 2;
  const rotY = -Math.atan2(bz - az, bx - ax);

  return (
    <group position={[cx, 0, cz]} rotation={[0, rotY, 0]}>
      <mesh position={[0, WALL_H / 2, 0]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[len + 0.14, WALL_H, WALL_THICK]} />
      </mesh>
      <mesh position={[0, WALL_H + 0.04, 0]} material={PH_MATS.obsidian}>
        <boxGeometry args={[len + 0.18, 0.08, WALL_THICK + 0.08]} />
      </mesh>
      <mesh position={[0, WALL_H - 0.16, 0]} material={PH_MATS.gold}>
        <boxGeometry args={[len + 0.15, 0.06, WALL_THICK + 0.04]} />
      </mesh>
    </group>
  );
}

/** Outer Perimeter Walls sealing all 10 wing rooms cleanly for cutaway 2.5D view */
const OUTER_ROOM_WALLS: ReadonlyArray<[number, number, number, number]> = [
  // Sky Lounge & Helipad North/West/East
  [48.0, 13.5, 112.0, 13.5],
  [48.0, 13.5, 48.0, 18.0],
  [112.0, 13.5, 112.0, 18.0],
  // West Wing (Server, Generator, Security) outer walls
  [11.0, 21.5, 39.8, 21.5],
  [11.0, 21.5, 11.0, 38.5],
  [9.0, 38.5, 9.0, 56.5],
  [11.0, 56.5, 11.0, 73.5],
  [11.0, 73.5, 39.8, 73.5],
  // East Wing (CEO, Archive, Workspace) outer walls
  [120.2, 21.5, 148.5, 21.5],
  [148.5, 21.5, 148.5, 38.5],
  [150.5, 38.5, 150.5, 56.5],
  [148.5, 56.5, 148.5, 73.5],
  [120.2, 73.5, 148.5, 73.5],
  // South Wing (VIP Pantry & Storage) outer walls
  [48.0, 84.6, 112.0, 84.6],
  [48.0, 79.8, 48.0, 84.6],
  [112.0, 79.8, 112.0, 84.6],
];

const MEETING_CHAIR_ANGLES = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2 - Math.PI / 2);

/** 4K-Crisp 2.5D Cutaway Midnight Penthouse Tower Architecture + Detailed Props */
function PenthouseTopDownWorld({
  completedTaskIds,
  bodies,
  players,
  activeSabotage,
  visionOriginRef,
  visionRadiusRef,
  introActive,
}: {
  completedTaskIds: string[];
  bodies: HuntBody[];
  players: LobbyPlayer[];
  activeSabotage: HuntActiveSabotage | null;
  visionOriginRef: MutableRefObject<{ x: number; z: number }>;
  visionRadiusRef: MutableRefObject<number>;
  introActive: boolean;
}) {
  const emergencyMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const tex = useMemo(() => getPenthouseTextures(), []);

  const mats = useMemo(
    () => ({
      marble: new THREE.MeshStandardMaterial({ map: tex.midnightMarble, roughness: 0.36, metalness: 0.22 }),
      carpet: new THREE.MeshStandardMaterial({ map: tex.navyCarpet, roughness: 0.85, metalness: 0.05 }),
      parquet: new THREE.MeshStandardMaterial({ map: tex.walnutParquet, roughness: 0.5, metalness: 0.14 }),
      steel: new THREE.MeshStandardMaterial({ map: tex.industrialSteel, roughness: 0.52, metalness: 0.42 }),
      hazard: new THREE.MeshBasicMaterial({ map: tex.hazardStripe }),
      ventGrate: new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.35, metalness: 0.78 }),
    }),
    [tex]
  );

  // Dynamic 2D Raycasted Fog-of-War Shadow Texture mapped cleanly over the 64m x 36m tower!
  const shadowCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 288;
    return c;
  }, []);
  const shadowTex = useMemo(() => {
    const t = new THREE.CanvasTexture(shadowCanvas);
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  }, [shadowCanvas]);

  const isLightsOut = activeSabotage?.type === 'lights';
  const isReactor = activeSabotage?.type === 'reactor';

  useFrame(({ clock }) => {
    if (emergencyMatRef.current) {
      emergencyMatRef.current.emissiveIntensity = 1.15 + Math.sin(clock.getElapsedTime() * 4.5) * 0.55;
    }

    // Update Raycasted Among Us Fog-of-War Shadow Texture cleanly every frame
    const ctx = shadowCanvas.getContext('2d');
    if (ctx) {
      const cw = shadowCanvas.width;
      const ch = shadowCanvas.height;
      ctx.clearRect(0, 0, cw, ch);

      if (!introActive) {
        const ox = visionOriginRef.current.x;
        const oz = visionOriginRef.current.z;
        const radius = visionRadiusRef.current;
        const poly = computeVisionPolygon(ox, oz, radius);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, cw, ch);
        if (poly.length > 2) {
          ctx.moveTo((poly[0].x / 160) * cw, (poly[0].z / 90) * ch);
          for (let i = 1; i < poly.length; i++) {
            ctx.lineTo((poly[i].x / 160) * cw, (poly[i].z / 90) * ch);
          }
          ctx.closePath();
        }
        ctx.fillStyle = isLightsOut ? 'rgba(0, 0, 0, 0.96)' : 'rgba(5, 8, 16, 0.80)';
        ctx.fill('evenodd');

        // Soft feathered edge around the vision circle
        const cx = (ox / 160) * cw;
        const cy = (oz / 90) * ch;
        const rPx = (radius / 160) * cw;
        const grad = ctx.createRadialGradient(cx, cy, rPx * 0.45, cx, cy, rPx);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, isLightsOut ? 'rgba(0,0,0,0.95)' : 'rgba(5,8,16,0.72)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, rPx + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      shadowTex.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Outer Dark Architectural Base Slab */}
      <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[90, 62]} />
        <meshBasicMaterial color="#0b111c" />
      </mesh>

      {/* Corridors (Slate Marble) */}
      {HUNT_CORRIDORS.map((cor) => {
        const w = (cor.maxX - cor.minX) * S;
        const d = (cor.maxZ - cor.minZ) * S;
        return (
          <mesh
            key={cor.id}
            position={[wx((cor.minX + cor.maxX) / 2), 0, wz((cor.minZ + cor.maxZ) / 2)]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={mats.marble}
          >
            <planeGeometry args={[w, d]} />
          </mesh>
        );
      })}

      {/* 10 Rectangular Wing Room Floors (1:1 material match to the blueprint!) */}
      {HUNT_ROOMS.filter((r) => r.id !== 'meeting').map((room) => {
        const w = (room.maxX - room.minX) * S;
        const d = (room.maxZ - room.minZ) * S;
        const mat =
          room.id === 'ceo'
            ? mats.parquet
            : room.id === 'sky_lounge' ||
                room.id === 'helipad' ||
                room.id === 'pantry' ||
                room.id === 'workspace'
              ? mats.marble
              : mats.steel;
        return (
          <mesh
            key={room.id}
            position={[wx((room.minX + room.maxX) / 2), 0.01, wz((room.minZ + room.maxZ) / 2)]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={mat}
          >
            <planeGeometry args={[w, d]} />
          </mesh>
        );
      })}

      {/* Circular Grand Meeting Hall Carpet (EXACT 2-Door Circular Room!) */}
      <mesh
        position={[wx(HUNT_MEETING_ELLIPSE.cx), 0.015, wz(HUNT_MEETING_ELLIPSE.cz)]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[1, HUNT_MEETING_ELLIPSE.rz / HUNT_MEETING_ELLIPSE.rx, 1]}
        material={mats.carpet}
      >
        <circleGeometry args={[HUNT_MEETING_ELLIPSE.rx * S, 48]} />
      </mesh>
      <mesh
        position={[wx(HUNT_MEETING_CENTER.x), 0.025, wz(HUNT_MEETING_CENTER.z)]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={PH_MATS.gold}
      >
        <ringGeometry args={[4.6, 4.78, 48]} />
      </mesh>

      {/* Cutaway Interior & Outer Walls (exact openings at all doorways, ONLY 2 doors on Meeting Hall!) */}
      {HUNT_SHADOW_SEGMENTS.map((seg, i) => (
        <CutawayWallSegment key={`sw-${i}`} seg={seg} />
      ))}
      {OUTER_ROOM_WALLS.map((seg, i) => (
        <CutawayWallSegment key={`ow-${i}`} seg={seg} />
      ))}

      {/* ================= GRAND MEETING HALL (CENTER · 12 EXECUTIVE CHAIRS) ================= */}
      <group position={[wx(HUNT_MEETING_CENTER.x), 0, wz(HUNT_MEETING_CENTER.z)]}>
        <mesh position={[0, 0.45, 0]} material={PH_MATS.obsidian}>
          <cylinderGeometry args={[1.3, 1.6, 0.9, 24]} />
        </mesh>
        <mesh position={[0, 0.92, 0]} scale={[1.18, 1, 0.85]} material={PH_MATS.mahogany}>
          <cylinderGeometry args={[2.55, 2.55, 0.14, 40]} />
        </mesh>
        <mesh position={[0, 0.995, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.18, 0.85, 1]} material={PH_MATS.gold}>
          <ringGeometry args={[2.35, 2.52, 40]} />
        </mesh>
        <mesh position={[0, 1.05, 0]} material={PH_MATS.obsidian}>
          <boxGeometry args={[0.8, 0.12, 0.8]} />
        </mesh>
        <mesh position={[0, 1.15, 0]}>
          <cylinderGeometry args={[0.28, 0.3, 0.14, 24]} />
          <meshStandardMaterial
            ref={emergencyMatRef}
            color="#ef4444"
            emissive="#dc2626"
            emissiveIntensity={1.5}
            roughness={0.22}
          />
        </mesh>
        {MEETING_CHAIR_ANGLES.map((ang, i) => {
          const cx = Math.cos(ang) * (10.6 * S);
          const cz = Math.sin(ang) * (7.4 * S);
          return (
            <ExecutiveChair3D
              key={`chair-${i}`}
              position={[cx, 0, cz]}
              rotationY={Math.atan2(-cx, -cz) + Math.PI}
            />
          );
        })}
      </group>

      {/* ================= 1:1 BLUEPRINT PROPS IN ALL 10 WING ROOMS ================= */}
      {/* Doorway Yellow-Black Hazard Floor Stripes (matching every doorway in the artwork!) */}
      {[
        [39.8, 28.6, true],
        [39.8, 48.0, true],
        [39.8, 66.2, true],
        [120.2, 28.6, true],
        [120.2, 48.0, true],
        [120.2, 66.2, true],
        [48.0, 21.8, true],
        [112.0, 21.8, true],
        [48.0, 75.2, true],
        [112.0, 75.2, true],
      ].map(([hx, hz, vert], i) => (
        <mesh
          key={`hz-${i}`}
          position={[wx(hx as number), 0.022, wz(hz as number)]}
          rotation={[-Math.PI / 2, 0, vert ? Math.PI / 2 : 0]}
          material={mats.hazard}
        >
          <planeGeometry args={[2.1, 0.36]} />
        </mesh>
      ))}

      {/* 1. SERVER VAULT (2 rows of 4 server racks + red/blue floor cable conduits!) */}
      {[16, 20.5, 25, 29.5].map((rx) => (
        <ServerVaultRack3D key={`srv-t-${rx}`} position={[wx(rx), 0, wz(24.5)]} alertRed={isReactor} />
      ))}
      {[16, 20.5, 25].map((rx) => (
        <ServerVaultRack3D
          key={`srv-b-${rx}`}
          position={[wx(rx), 0, wz(34.2)]}
          rotationY={Math.PI}
          alertRed={isReactor}
        />
      ))}
      <mesh position={[wx(24), 0.025, wz(29.2)]} material={PH_MATS.ledRed}>
        <boxGeometry args={[8.5, 0.03, 0.12]} />
      </mesh>
      <mesh position={[wx(24), 0.025, wz(29.7)]} material={PH_MATS.ledCyan}>
        <boxGeometry args={[8.5, 0.03, 0.12]} />
      </mesh>

      {/* 2. POWER GENERATOR (3 electrical breaker cabinets on North wall + 2 yellow-black generators on South!) */}
      <ElectricalBreakerRow3D position={[wx(23.5), 0, wz(42.2)]} isOffline={isLightsOut} />
      <PowerGeneratorUnit3D position={[wx(16.5), 0, wz(52.4)]} isOffline={isLightsOut} />
      <PowerGeneratorUnit3D position={[wx(26.5), 0, wz(52.4)]} isOffline={isLightsOut} />

      {/* 3. CCTV SECURITY (curved multi-monitor desk + tool pegboard on North-East + secondary desk on South!) */}
      <SecurityCctvConsole3D position={[wx(19.5), 0, wz(64.5)]} rotationY={0.32} />
      <ToolPegboard3D position={[wx(33.2), 1.25, wz(58.8)]} />
      <ExecutiveWorkstation3D position={[wx(23.5), 0, wz(71.5)]} rotationY={Math.PI} />

      {/* 4. SKY LOUNGE (panoramic skyline window + curved cocktail bar + 2 cozy velvet sofa clusters + plant!) */}
      <SkylineWindow3D position={[wx(66), 1.25, wz(13.9)]} width={11.5} />
      <SkyLoungeBar3D position={[wx(56.5), 0, wz(17.5)]} rotationY={0.28} />
      <LoungeSofaSet3D position={[wx(75.5), 0, wz(17.2)]} />
      <LoungeSofaSet3D position={[wx(67.5), 0, wz(26.2)]} rotationY={Math.PI} />
      <PottedPlant3D position={[wx(51.2), 0, wz(26.5)]} />

      {/* 5. HELIPAD ACCESS (4 gear lockers + double glass airlock doors + yellow hazard border + red box!) */}
      <HelipadAirlockBay3D position={[wx(98.5), 0, wz(15.2)]} />
      <mesh position={[wx(100.5), 0.025, wz(17.5)]} rotation={[-Math.PI / 2, 0, 0]} material={mats.hazard}>
        <planeGeometry args={[2.8, 0.36]} />
      </mesh>
      <mesh position={[wx(92), 0.45, wz(25.8)]} material={PH_MATS.hazardYellow}>
        <boxGeometry args={[1.6, 0.9, 0.8]} />
      </mesh>

      {/* 6. RUANG CEO (herringbone oak parquet + skyline window + mahogany desk + safe + brown leather sofa + plant!) */}
      <SkylineWindow3D position={[wx(135), 1.25, wz(21.9)]} width={6.8} />
      <ExecutiveWorkstation3D position={[wx(135), 0, wz(26.8)]} />
      <SteelVaultSafe3D position={[wx(145.2), 0, wz(24.8)]} rotationY={-Math.PI / 4} />
      <LoungeSofaSet3D position={[wx(144.8), 0, wz(32.5)]} rotationY={-Math.PI / 2} />
      <PottedPlant3D position={[wx(124.2), 0, wz(24.2)]} />

      {/* 7. ARCHIVE & BRANKAS (4 steel filing cabinets + huge circular bank-vault door + central evidence table!) */}
      <FilingCabinetRow3D position={[wx(127.8), 0, wz(42.2)]} />
      <BankVaultDoor3D position={[wx(142.2), 0, wz(42.0)]} />
      <mesh position={[wx(135.5), 0.78, wz(51.2)]} material={PH_MATS.creamMarble}>
        <boxGeometry args={[2.8, 0.1, 1.3]} />
      </mesh>
      <mesh position={[wx(135.5), 0.38, wz(51.2)]} material={PH_MATS.darkSteel}>
        <boxGeometry args={[2.4, 0.76, 1.0]} />
      </mesh>
      <WoodenCrateCluster3D position={[wx(147.2), 0, wz(52.5)]} />

      {/* 8. MAIN WORKSPACE (2 rows of dual-monitor desks + 2 white photocopiers on East + blue water dispenser!) */}
      <ExecutiveWorkstation3D position={[wx(134), 0, wz(62.2)]} />
      <ExecutiveWorkstation3D position={[wx(134), 0, wz(70.0)]} />
      <Photocopier3D position={[wx(145.5), 0, wz(62.6)]} rotationY={-Math.PI / 2} />
      <Photocopier3D position={[wx(145.5), 0, wz(70.2)]} rotationY={-Math.PI / 2} />
      {/* Blue Gallon Water Dispenser at South-West */}
      <group position={[wx(123.8), 0, wz(71.2)]}>
        <mesh position={[0, 0.52, 0]} material={PH_MATS.whiteAppliance}>
          <boxGeometry args={[0.5, 1.04, 0.5]} />
        </mesh>
        <mesh position={[0, 1.28, 0]} material={PH_MATS.waterGallon}>
          <cylinderGeometry args={[0.18, 0.18, 0.5, 14]} />
        </mesh>
      </group>

      {/* 9. VIP PANTRY (espresso counter + stainless fridge + 3 colored recycling bins + 2 square wooden dining sets!) */}
      <VipPantryKitchen3D position={[wx(61.5), 0, wz(70.6)]} />
      <BistroDiningSet3D position={[wx(56.5), 0, wz(80.6)]} />
      <BistroDiningSet3D position={[wx(66.5), 0, wz(80.6)]} />

      {/* 10. STORAGE BASEMENT (3 metal cargo shelves on North-East + wooden shipping crates on West & South-East!) */}
      <StorageCargoRack3D position={[wx(95.5), 0, wz(70.8)]} />
      <StorageCargoRack3D position={[wx(104.5), 0, wz(70.8)]} />
      <WoodenCrateCluster3D position={[wx(84.2), 0, wz(79.8)]} />
      <WoodenCrateCluster3D position={[wx(104.5), 0, wz(80.8)]} rotationY={0.8} />

      {/* Corridor Corner CCTV Cameras (all 6 corridor intersections!) */}
      <CctvCameraProp3D position={[wx(47.2), WALL_H, wz(28.5)]} rotationY={Math.PI / 4} />
      <CctvCameraProp3D position={[wx(47.2), WALL_H, wz(53.5)]} rotationY={(3 * Math.PI) / 4} />
      <CctvCameraProp3D position={[wx(47.2), WALL_H, wz(71.0)]} rotationY={(3 * Math.PI) / 4} />
      <CctvCameraProp3D position={[wx(112.8), WALL_H, wz(28.5)]} rotationY={-Math.PI / 4} />
      <CctvCameraProp3D position={[wx(112.8), WALL_H, wz(53.5)]} rotationY={(-3 * Math.PI) / 4} />
      <CctvCameraProp3D position={[wx(112.8), WALL_H, wz(71.0)]} rotationY={(-3 * Math.PI) / 4} />

      {/* 9 Metal Floor Vents */}
      {HUNT_VENTS.map((v) => (
        <group key={v.id} position={[wx(v.x), 0.03, wz(v.z)]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={mats.ventGrate}>
            <planeGeometry args={[1.15, 0.88]} />
          </mesh>
          {[-0.24, 0, 0.24].map((oz) => (
            <mesh key={oz} position={[0, 0.015, oz]} material={PH_MATS.obsidian}>
              <boxGeometry args={[0.92, 0.02, 0.06]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 10 Task Station Glow Rings */}
      {HUNT_TASK_STATIONS.map((task) => {
        const done = completedTaskIds.includes(task.id);
        return (
          <group key={task.id} position={[wx(task.x), 0.035, wz(task.z)]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.62, 0.82, 24]} />
              <meshBasicMaterial
                color={done ? '#22c55e' : '#facc15'}
                transparent
                opacity={done ? 0.45 : 0.92}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        );
      })}

      {/* Active Sabotage Beacon */}
      {activeSabotage &&
        HUNT_SABOTAGE_STATIONS.filter((s) => s.type === activeSabotage.type).map((st) => (
          <mesh key={st.id} position={[wx(st.x), 0.05, wz(st.z)]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.9, 1.3, 28]} />
            <meshBasicMaterial color="#ef4444" transparent opacity={0.95} side={THREE.DoubleSide} />
          </mesh>
        ))}

      {/* Fallen Bodies (Real 3D OperativeCharacter lying flat, strictly Line-of-Sight culled!) */}
      {bodies.map((body, idx) => {
        const visible =
          introActive ||
          hasLineOfSight(
            visionOriginRef.current.x,
            visionOriginRef.current.z,
            body.x,
            body.z,
            visionRadiusRef.current + 1.5
          );
        if (!visible) return null;
        const victim = players.find((p) => p.subjectId === body.victimId);
        const color = getCharacterColorPreset(victim?.colorId, body.victimId);
        const bodyTex = getNameplateTexture(`☠ ${victim?.nickname ?? body.victimId}`, '#ef4444', true);
        return (
          <group key={body.id} position={[wx(body.x), 0, wz(body.z)]}>
            <group position={[0, 0.2, 0]} rotation={[0, 0.6 + idx, 0]}>
              <group position={[0, 0, -0.5]} rotation={[Math.PI / 2, 0, 0]}>
                <OperativeCharacter
                  accentColor={color.swatch}
                  colorId={color.id}
                  pose="standing"
                  isMoving={false}
                  isJumping={false}
                  isEliminated={false}
                  seedOffset={idx * 1.7}
                />
              </group>
            </group>
            <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.75, 24]} />
              <meshBasicMaterial color="#7f1d1d" transparent opacity={0.75} />
            </mesh>
            <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.75, 0.9, 28]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.95} side={THREE.DoubleSide} />
            </mesh>
            <sprite position={[0, 1.15, 0]} scale={[1.65, 0.4, 1]}>
              <spriteMaterial map={bodyTex} transparent depthWrite={false} />
            </sprite>
          </group>
        );
      })}

      {/* 2D Raycasted Among Us Fog-of-War Shadow Plane flush on the floor (ZERO parallax at 40° full-body camera angle!) */}
      <mesh position={[0, 0.048, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[160 * S, 90 * S]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Real 3D OperativeCharacter Avatar (Local OR Remote) in Top-Down 2.5D View */
function TopDownOperativeAvatar({
  player,
  isLocal,
  isGhost,
  isKillTarget,
  introActive,
  spawnIndex,
  totalPlayers,
  localTransformRef,
  remoteTransformsRef,
  visionOriginRef,
  visionRadiusRef,
}: {
  player: LobbyPlayer;
  isLocal: boolean;
  isGhost: boolean;
  isKillTarget: boolean;
  introActive: boolean;
  spawnIndex: number;
  totalPlayers: number;
  localTransformRef: MutableRefObject<LobbyTransform>;
  remoteTransformsRef: MutableRefObject<LobbyTransformMap>;
  visionOriginRef: MutableRefObject<{ x: number; z: number }>;
  visionRadiusRef: MutableRefObject<number>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const killRingRef = useRef<THREE.Mesh>(null);
  const [animFlags, setAnimFlags] = useState({ isMoving: false, isSeated: true });
  const animFlagsRef = useRef(animFlags);

  const [spawnX, spawnZ] = useMemo(
    () => getHuntSpawnPoint(spawnIndex, totalPlayers),
    [spawnIndex, totalPlayers]
  );
  const seatRotY = useMemo(() => getHuntSeatFacingRotY(spawnX, spawnZ), [spawnX, spawnZ]);
  const smoothRef = useRef({ x: spawnX, z: spawnZ, rotY: seatRotY });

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
    const dt = Math.min(delta, 0.08);
    const alpha = 1 - Math.exp(-dt * 14);
    let isMoving = false;
    let isSeated = introActive;

    if (introActive) {
      smoothRef.current.x = spawnX;
      smoothRef.current.z = spawnZ;
      smoothRef.current.rotY = seatRotY;
      isSeated = true;
    } else if (isLocal) {
      const loc = localTransformRef.current;
      smoothRef.current.x = loc.x;
      smoothRef.current.z = loc.z;
      smoothRef.current.rotY = lerpAngle(smoothRef.current.rotY, loc.rotY, alpha);
      isMoving = loc.isMoving;
      isSeated = !isMoving && Math.hypot(loc.x - spawnX, loc.z - spawnZ) < 0.7;
    } else {
      const rem = remoteTransformsRef.current[player.subjectId];
      if (rem) {
        const prevX = smoothRef.current.x;
        const prevZ = smoothRef.current.z;
        smoothRef.current.x = THREE.MathUtils.lerp(prevX, rem.x, alpha);
        smoothRef.current.z = THREE.MathUtils.lerp(prevZ, rem.z, alpha);
        smoothRef.current.rotY = lerpAngle(smoothRef.current.rotY, rem.rotY, alpha);
        const speed = Math.hypot(smoothRef.current.x - prevX, smoothRef.current.z - prevZ) / Math.max(dt, 0.001);
        isMoving = rem.isMoving || speed > 0.6;
        isSeated = !isMoving && Math.hypot(rem.x - spawnX, rem.z - spawnZ) < 0.7;
      } else {
        smoothRef.current.x = spawnX;
        smoothRef.current.z = spawnZ;
        smoothRef.current.rotY = seatRotY;
        isSeated = true;
      }
    }

    if (
      animFlagsRef.current.isMoving !== isMoving ||
      animFlagsRef.current.isSeated !== isSeated
    ) {
      const next = { isMoving, isSeated };
      animFlagsRef.current = next;
      setAnimFlags(next);
    }

    if (groupRef.current) {
      // Strictly hide remote players who are behind walls / outside Line-of-Sight!
      const inSight =
        isLocal ||
        introActive ||
        hasLineOfSight(
          visionOriginRef.current.x,
          visionOriginRef.current.z,
          smoothRef.current.x,
          smoothRef.current.z,
          visionRadiusRef.current + 1.2
        );
      groupRef.current.visible = inSight;
      groupRef.current.position.set(
        wx(smoothRef.current.x),
        isGhost ? 0.25 : 0,
        wz(smoothRef.current.z)
      );
      groupRef.current.rotation.y = smoothRef.current.rotY;
    }

    if (killRingRef.current) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 8) * 0.14;
      killRingRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group ref={groupRef} position={[wx(spawnX), 0, wz(spawnZ)]}>
      <OperativeCharacter
        accentColor={isGhost ? '#7dd3fc' : colorPreset.swatch}
        colorId={isGhost ? 'frost' : colorPreset.id}
        pose={animFlags.isSeated ? 'seated' : 'standing'}
        isMoving={animFlags.isMoving}
        isJumping={false}
        isEliminated={isGhost}
        seedOffset={spawnIndex * 1.15}
      />
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.38, 0.48, 24]} />
        <meshBasicMaterial
          color={isKillTarget ? '#ef4444' : isGhost ? '#7dd3fc' : colorPreset.swatch}
          transparent
          opacity={isKillTarget ? 0.95 : 0.72}
        />
      </mesh>
      {isKillTarget && (
        <mesh ref={killRingRef} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.62, 0.78, 32]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.95} side={THREE.DoubleSide} />
        </mesh>
      )}
      <sprite position={[0, 2.08, 0]} scale={isKillTarget ? [1.9, 0.44, 1] : [1.5, 0.36, 1]}>
        <spriteMaterial map={nameplateTex} transparent depthWrite={false} />
      </sprite>
    </group>
  );
}

function HuntTopDownController(props: HuntTopDown3DProps) {
  const keysRef = useRef<Record<string, boolean>>({});
  const lastHudSyncRef = useRef(0);
  const footstepTimerRef = useRef(0);
  const camPosRef = useRef(new THREE.Vector3(0, 20, 11));
  const camLookRef = useRef(new THREE.Vector3(0, 0, 0));
  const visionOriginRef = useRef<{ x: number; z: number }>({
    x: HUNT_MEETING_CENTER.x,
    z: HUNT_MEETING_CENTER.z,
  });
  const visionRadiusRef = useRef(24);

  // Spawn seated cleanly around the 12 Grand Meeting Hall chairs
  useEffect(() => {
    const myIdx = Math.max(
      0,
      props.players.findIndex((p) => p.subjectId === props.localSubjectId)
    );
    const [sx, sz] = getHuntSpawnPoint(myIdx, Math.max(1, props.players.length));
    const faceCenter = getHuntSeatFacingRotY(sx, sz);

    const init: LobbyTransform = {
      x: sx,
      y: 0,
      z: sz,
      rotY: faceCenter,
      isMoving: false,
      isJumping: false,
      emoteAt: 0,
    };
    props.localTransformRef.current = init;
    props.onUpdateLocalTransform(init, true);
    visionOriginRef.current = { x: sx, z: sz };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.localSubjectId, props.teleportResetNonce]);

  useEffect(() => {
    const isInput = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
    };
    const onDown = (e: KeyboardEvent) => {
      if (isInput(e.target)) return;
      keysRef.current[e.code] = true;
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
    const mobile = props.mobileInputRef.current;
    const movementDisabled =
      props.controlsLocked || props.introActive || Boolean(props.localVentId);

    let moveX = !movementDisabled && Math.abs(mobile.joyX) > 0.04 ? mobile.joyX : 0;
    let moveZ = !movementDisabled && Math.abs(mobile.joyY) > 0.04 ? mobile.joyY : 0;
    if (!movementDisabled) {
      if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;
      if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;
    }

    const mag = Math.hypot(moveX, moveZ);
    const isMoving = mag > 0.04;
    const cur = props.localTransformRef.current;
    let nextX = cur.x;
    let nextZ = cur.z;
    let nextRotY = cur.rotY;

    if (isMoving) {
      const clamped = Math.min(1, mag);
      const stepX = (moveX / mag) * MOVE_SPEED_2D * clamped * dt;
      const stepZ = (moveZ / mag) * MOVE_SPEED_2D * clamped * dt;
      [nextX, nextZ] = resolveHuntMove2D(cur.x, cur.z, cur.x + stepX, cur.z + stepZ);
      nextRotY = Math.atan2(moveX, moveZ);
    }

    const nextTransform: LobbyTransform = {
      x: nextX,
      y: 0,
      z: nextZ,
      rotY: nextRotY,
      isMoving,
      isJumping: false,
      emoteAt: cur.emoteAt,
    };
    const transitioned = cur.isMoving !== nextTransform.isMoving;
    if (isMoving || transitioned) {
      props.onUpdateLocalTransform(nextTransform, transitioned);
    }

    if (isMoving && !movementDisabled) {
      footstepTimerRef.current -= dt;
      if (footstepTimerRef.current <= 0) {
        footstepTimerRef.current = 0.34;
        const room = getRoomAtPosition(nextX, nextZ);
        const surface =
          room.id === 'ceo' || room.id === 'pantry' || room.id === 'sky_lounge'
            ? 'wood'
            : room.id === 'meeting' || room.id === 'workspace'
              ? 'carpet'
              : 'tile';
        audioEngine.playFootstep(surface);
      }
    } else {
      footstepTimerRef.current = 0.08;
    }

    // Update vision origin & radius for raycasted shadows + entity culling
    const activeVent = props.localVentId
      ? HUNT_VENTS.find((v) => v.id === props.localVentId) ?? null
      : null;
    const isLightsOutActive = props.activeSabotage?.type === 'lights';
    const isLightsOutForMe =
      isLightsOutActive && props.localRole !== 'SABOTEUR' && !props.isLocalDead;
    const isImpostorVision = props.localRole === 'SABOTEUR' || props.isLocalDead;

    visionOriginRef.current = activeVent
      ? { x: activeVent.x, z: activeVent.z }
      : { x: nextX, z: nextZ };
    visionRadiusRef.current = props.introActive
      ? 45
      : isLightsOutForMe
        ? 8.5
        : isImpostorVision
          ? isLightsOutActive
            ? 18
            : 30
          : 23;

    // Smooth 40° Full-Body 2.5D Follow Camera (clearly shows OperativeCharacter head-to-toe, cloak, visor & walk animation!)
    const focusX = props.introActive
      ? wx(HUNT_MEETING_CENTER.x)
      : wx(visionOriginRef.current.x);
    const focusZ = props.introActive
      ? wz(HUNT_MEETING_CENTER.z)
      : wz(visionOriginRef.current.z);
    const camHeight = props.introActive ? 14.5 : activeVent ? 10.2 : 9.2;
    const camOffsetZ = props.introActive ? 15.5 : activeVent ? 11.4 : 10.6;

    const alpha = 1 - Math.exp(-dt * 7.5);
    camPosRef.current.x = THREE.MathUtils.lerp(camPosRef.current.x, focusX, alpha);
    camPosRef.current.y = THREE.MathUtils.lerp(camPosRef.current.y, camHeight, alpha);
    camPosRef.current.z = THREE.MathUtils.lerp(camPosRef.current.z, focusZ + camOffsetZ, alpha);
    camLookRef.current.x = THREE.MathUtils.lerp(camLookRef.current.x, focusX, alpha);
    camLookRef.current.z = THREE.MathUtils.lerp(camLookRef.current.z, focusZ, alpha);

    camera.position.copy(camPosRef.current);
    camera.lookAt(camLookRef.current.x, 0.85, camLookRef.current.z);

    // Throttled HUD & Proximity Sync (~10 Hz)
    const now = performance.now();
    if (now - lastHudSyncRef.current > 100) {
      lastHudSyncRef.current = now;
      const room = getRoomAtPosition(nextX, nextZ);

      let nearbyTask: HuntTaskStation | null = null;
      if (props.localRole !== 'SABOTEUR') {
        for (const task of HUNT_TASK_STATIONS) {
          if (props.completedTaskIds.includes(task.id)) continue;
          if (Math.hypot(nextX - task.x, nextZ - task.z) <= 6.2) {
            nearbyTask = task;
            break;
          }
        }
      }

      const nearEmergency =
        !props.isLocalDead &&
        Math.hypot(nextX - HUNT_EMERGENCY_BUTTON.x, nextZ - HUNT_EMERGENCY_BUTTON.z) <=
          HUNT_EMERGENCY_BUTTON.interactRadius;

      let nearbyBody: HuntBody | null = null;
      if (!props.isLocalDead) {
        for (const body of props.bodies) {
          if (Math.hypot(nextX - body.x, nextZ - body.z) <= 7.5) {
            nearbyBody = body;
            break;
          }
        }
      }

      let nearSabotageFix = false;
      if (!props.isLocalDead && props.activeSabotage) {
        const st = HUNT_SABOTAGE_STATIONS.find((s) => s.type === props.activeSabotage?.type);
        if (st && Math.hypot(nextX - st.x, nextZ - st.z) <= 7.0) nearSabotageFix = true;
      }

      let nearbyKillTarget: { subjectId: SubjectId; nickname: string; x: number; z: number } | null =
        null;
      if (props.localRole === 'SABOTEUR' && !props.isLocalDead && !props.localVentId && !props.introActive) {
        let bestDist = 7.4;
        for (let i = 0; i < props.players.length; i++) {
          const pl = props.players[i];
          if (
            pl.subjectId === props.localSubjectId ||
            props.deadIds.includes(pl.subjectId) ||
            props.saboteurIds.includes(pl.subjectId) ||
            Boolean(props.ventingPlayers[pl.subjectId])
          ) {
            continue;
          }
          const rem = props.remoteTransformsRef.current[pl.subjectId];
          const [fx, fz] = getHuntSpawnPoint(i, props.players.length);
          const px = rem ? rem.x : fx;
          const pz = rem ? rem.z : fz;
          const d = Math.hypot(nextX - px, nextZ - pz);
          if (d < bestDist && hasLineOfSight(nextX, nextZ, px, pz, bestDist + 1)) {
            bestDist = d;
            nearbyKillTarget = { subjectId: pl.subjectId, nickname: pl.nickname, x: px, z: pz };
          }
        }
      }

      let nearbyVent: HuntVent | null = null;
      if (props.localRole === 'SABOTEUR' && !props.isLocalDead) {
        for (const v of HUNT_VENTS) {
          if (Math.hypot(nextX - v.x, nextZ - v.z) <= 5.4) {
            nearbyVent = v;
            break;
          }
        }
      }

      props.onHudTick({
        x: nextX,
        z: nextZ,
        yaw: 0,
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

  // Render local player (hidden while tucked inside a vent) + all non-venting visible players
  const visibleEntries = props.players
    .map((pl, origIdx) => ({ pl, origIdx }))
    .filter(({ pl }) => {
      if (pl.subjectId === props.localSubjectId) return !props.localVentId;
      if (props.ventingPlayers[pl.subjectId]) return false;
      const isPlDead = props.deadIds.includes(pl.subjectId);
      if (isPlDead && !props.isLocalDead) return false;
      return true;
    });

  return (
    <>
      <PenthouseTopDownWorld
        completedTaskIds={props.completedTaskIds}
        bodies={props.bodies}
        players={props.players}
        activeSabotage={props.activeSabotage}
        visionOriginRef={visionOriginRef}
        visionRadiusRef={visionRadiusRef}
        introActive={props.introActive}
      />
      {visibleEntries.map(({ pl, origIdx }) => (
        <TopDownOperativeAvatar
          key={pl.subjectId}
          player={pl}
          isLocal={pl.subjectId === props.localSubjectId}
          isGhost={props.deadIds.includes(pl.subjectId)}
          isKillTarget={props.killTargetId === pl.subjectId}
          introActive={props.introActive}
          spawnIndex={origIdx}
          totalPlayers={props.players.length}
          localTransformRef={props.localTransformRef}
          remoteTransformsRef={props.remoteTransformsRef}
          visionOriginRef={visionOriginRef}
          visionRadiusRef={visionRadiusRef}
        />
      ))}
    </>
  );
}

export function HuntTopDown3D(props: HuntTopDown3DProps) {
  const isMobile = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  }, []);

  const isReactor = props.activeSabotage?.type === 'reactor';

  return (
    <div className="fixed inset-0 w-full h-[100lvh] min-h-full bg-[#0b111c] touch-none select-none">
      <Canvas
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        camera={{ fov: 40, near: 0.5, far: 120, position: [0, 14.5, 15.5] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[isReactor ? '#1c070d' : '#0b111c']} />
        <ambientLight intensity={0.78} color={isReactor ? '#fca5a5' : '#f1f5f9'} />
        <hemisphereLight args={[isReactor ? '#ef4444' : '#ffffff', '#2c3a4f', 0.65]} />
        <directionalLight position={[18, 32, 16]} intensity={0.75} color="#fff7ed" />

        <Suspense fallback={null}>
          <HuntTopDownController {...props} />
        </Suspense>
      </Canvas>
    </div>
  );
}

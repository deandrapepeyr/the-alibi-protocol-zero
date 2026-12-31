import { MutableRefObject, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getCharacterColorPreset } from '../../config/characterColors';
import { OperativeCharacter } from '../../scene/OperativeCharacter';
import { LobbyPlayer, LobbyTransform } from '../../types/game';
import {
  HUNT_CORRIDORS,
  HUNT_EMERGENCY_BUTTON,
  HUNT_ROOMS,
  HUNT_SABOTAGE_STATIONS,
  HUNT_TASK_STATIONS,
  HUNT_VENTS,
  HUNT_WALLS,
} from './mapConfig';
import { getNameplateTexture, getRoomSignTexture } from './officeTextures';
import {
  AutoSlidingDoor3D,
  BankVaultDoor3D,
  BistroDiningSet3D,
  CctvCameraProp3D,
  CeilingProjector3D,
  ElectricalBreakerRow3D,
  ExecutiveChair3D,
  ExecutiveWorkstation3D,
  FilingCabinetRow3D,
  FireExtinguisher3D,
  FramedPainting3D,
  HelipadAirlockBay3D,
  LoungeSofaSet3D,
  MeetingPresentationScreen3D,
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
  TablePlaceSetting3D,
  ToolPegboard3D,
  VipPantryKitchen3D,
  WallSconce3D,
  WoodenCrateCluster3D,
  getPenthouseTextures,
} from './penthouseProps';
import { HuntActiveSabotage, HuntBody } from './useHuntGame';

interface HuntMap3DProps {
  completedTaskIds: string[];
  bodies: HuntBody[];
  players: LobbyPlayer[];
  activeSabotage: HuntActiveSabotage | null;
  playerTransformRef: MutableRefObject<LobbyTransform>;
}

const WALL_HEIGHT = 3.8;
const CEILING_MAT = new THREE.MeshStandardMaterial({
  color: '#18202f',
  roughness: 0.85,
  metalness: 0.15,
  side: THREE.DoubleSide,
});
const CEILING_LIGHT_ON_MAT = new THREE.MeshBasicMaterial({ color: '#f8e6c0' });
const CEILING_LIGHT_OFF_MAT = new THREE.MeshBasicMaterial({ color: '#0d111a' });
const VENT_GRATE_MAT = new THREE.MeshStandardMaterial({
  color: '#64748b',
  roughness: 0.35,
  metalness: 0.78,
});

const MEETING_CHAIR_ANGLES = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);

/** 3D Wall-Mounted Room Signboard (depth-tested & occluded by walls — never bleeds through!) */
function WallSignboard3D({
  label,
  position,
  rotationY = 0,
}: {
  label: string;
  position: [number, number, number];
  rotationY?: number;
}) {
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: getRoomSignTexture(label),
        side: THREE.DoubleSide,
      }),
    [label]
  );
  return (
    <mesh position={position} rotation={[0, rotationY, 0]} material={mat}>
      <planeGeometry args={[2.6, 0.56]} />
    </mesh>
  );
}

/**
 * MAP 1: MIDNIGHT PENTHOUSE TOWER (11 ROOMS · 12-PLAYER EDITION)
 * Assembled cleanly from the Penthouse 3D Environment Kit (`penthouseProps.tsx`).
 */
export function HuntMap3D({
  completedTaskIds,
  bodies,
  players,
  activeSabotage,
  playerTransformRef,
}: HuntMap3DProps) {
  const emergencyMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const helipadBeaconRef = useRef<THREE.Group>(null);
  const tex = useMemo(() => getPenthouseTextures(), []);

  const floorMats = useMemo(
    () => ({
      marble: new THREE.MeshStandardMaterial({
        map: tex.midnightMarble,
        roughness: 0.36,
        metalness: 0.25,
      }),
      carpet: new THREE.MeshStandardMaterial({
        map: tex.navyCarpet,
        roughness: 0.88,
        metalness: 0.05,
      }),
      parquet: new THREE.MeshStandardMaterial({
        map: tex.walnutParquet,
        roughness: 0.5,
        metalness: 0.14,
      }),
      steel: new THREE.MeshStandardMaterial({
        map: tex.industrialSteel,
        roughness: 0.55,
        metalness: 0.45,
      }),
      wall: new THREE.MeshStandardMaterial({
        map: tex.noirFlutedWall,
        roughness: 0.55,
        metalness: 0.18,
      }),
      hazard: new THREE.MeshBasicMaterial({
        map: tex.hazardStripe,
      }),
      cctvWall: new THREE.MeshBasicMaterial({
        map: tex.cctvScreen,
      }),
      serverTerm: new THREE.MeshBasicMaterial({
        map: tex.serverScreen,
      }),
    }),
    [tex]
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (emergencyMatRef.current) {
      emergencyMatRef.current.emissiveIntensity = 1.15 + Math.sin(t * 4.2) * 0.55;
    }
    if (helipadBeaconRef.current) {
      helipadBeaconRef.current.rotation.y = t * 2.2;
    }
  });

  const isLightsOut = activeSabotage?.type === 'lights';
  const isReactor = activeSabotage?.type === 'reactor';
  const ceilingLightMat = isLightsOut ? CEILING_LIGHT_OFF_MAT : CEILING_LIGHT_ON_MAT;

  return (
    <group>
      {/* ================= 1. CORRIDOR FLOORS & CEILINGS ================= */}
      {HUNT_CORRIDORS.map((cor) => {
        const w = cor.maxX - cor.minX;
        const d = cor.maxZ - cor.minZ;
        const cx = (cor.minX + cor.maxX) / 2;
        const cz = (cor.minZ + cor.maxZ) / 2;
        return (
          <group key={cor.id}>
            <mesh position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]} material={floorMats.marble}>
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh position={[cx, WALL_HEIGHT, cz]} rotation={[Math.PI / 2, 0, 0]} material={CEILING_MAT}>
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh
              position={[cx, WALL_HEIGHT - 0.04, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={ceilingLightMat}
            >
              <planeGeometry args={[Math.min(w * 0.55, 11), Math.min(d * 0.26, 1.3)]} />
            </mesh>
          </group>
        );
      })}

      {/* ================= 2. 11 DISTINCT ROOM FLOORS & CEILINGS ================= */}
      {HUNT_ROOMS.map((room) => {
        const w = room.maxX - room.minX;
        const d = room.maxZ - room.minZ;
        const cx = (room.minX + room.maxX) / 2;
        const cz = (room.minZ + room.maxZ) / 2;
        const floorMat =
          room.id === 'meeting' || room.id === 'workspace'
            ? floorMats.carpet
            : room.id === 'ceo' || room.id === 'sky_lounge' || room.id === 'pantry'
              ? floorMats.parquet
              : floorMats.steel;

        return (
          <group key={room.id}>
            <mesh position={[cx, 0.006, cz]} rotation={[-Math.PI / 2, 0, 0]} material={floorMat}>
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh position={[cx, WALL_HEIGHT, cz]} rotation={[Math.PI / 2, 0, 0]} material={CEILING_MAT}>
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh
              position={[cx, WALL_HEIGHT - 0.04, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={ceilingLightMat}
            >
              <planeGeometry args={[Math.min(w * 0.42, 6.2), Math.min(d * 0.28, 3.2)]} />
            </mesh>
          </group>
        );
      })}

      {/* ================= 3. NOIR FLUTED ARCHITECTURAL WALLS WITH GOLD TRIM ================= */}
      {HUNT_WALLS.map((wall) => {
        const w = wall.maxX - wall.minX;
        const d = wall.maxZ - wall.minZ;
        const h = wall.height ?? WALL_HEIGHT;
        const cx = (wall.minX + wall.maxX) / 2;
        const cz = (wall.minZ + wall.maxZ) / 2;
        return (
          <group key={wall.id}>
            <mesh position={[cx, h / 2, cz]} material={floorMats.wall}>
              <boxGeometry args={[w, h, d]} />
            </mesh>
            <mesh position={[cx, 0.14, cz]} material={PH_MATS.obsidian}>
              <boxGeometry args={[w + 0.05, 0.28, d + 0.05]} />
            </mesh>
            <mesh position={[cx, h - 0.1, cz]} material={PH_MATS.gold}>
              <boxGeometry args={[w + 0.04, 0.08, d + 0.04]} />
            </mesh>
          </group>
        );
      })}

      {/* ================= 4. AUTO-SLIDING 3D DOORS (EXACT BLUEPRINT CONNECTIONS: 14 DOORS!) ================= */}
      {[
        { pos: [-23.6, 3.12, -14.0] as [number, number, number], rot: Math.PI / 2, label: 'SERVER VAULT', hz: [-24.0, -14.0, true, 4.0] as const },
        { pos: [-23.6, 3.12, 0.0] as [number, number, number], rot: Math.PI / 2, label: 'POWER GENERATOR', hz: [-24.0, 0.0, true, 4.0] as const },
        { pos: [-23.6, 3.12, 14.0] as [number, number, number], rot: Math.PI / 2, label: 'CCTV SECURITY', hz: [-24.0, 14.0, true, 4.0] as const },
        { pos: [23.6, 3.12, -14.0] as [number, number, number], rot: -Math.PI / 2, label: 'RUANG CEO', hz: [24.0, -14.0, true, 4.0] as const },
        { pos: [23.6, 3.12, 0.0] as [number, number, number], rot: -Math.PI / 2, label: 'ARCHIVE & BRANKAS', hz: [24.0, 0.0, true, 4.0] as const },
        { pos: [23.6, 3.12, 14.0] as [number, number, number], rot: -Math.PI / 2, label: 'MAIN WORKSPACE', hz: [24.0, 14.0, true, 4.0] as const },
        // Direct North Room Bridge Doors: West Hall <-> Sky Lounge <-> Helipad Access <-> East Hall
        { pos: [-19.2, 3.12, -19.5] as [number, number, number], rot: -Math.PI / 2, label: 'SKY LOUNGE', hz: [-18.8, -19.5, true, 4.0] as const },
        { pos: [0.4, 3.12, -19.5] as [number, number, number], rot: Math.PI / 2, label: 'HELIPAD ACCESS', hz: [0.0, -19.5, true, 4.0] as const },
        { pos: [19.2, 3.12, -19.5] as [number, number, number], rot: Math.PI / 2, label: 'HELIPAD ACCESS', hz: [18.8, -19.5, true, 4.0] as const },
        // Direct South Room Bridge Doors: West Hall <-> VIP Pantry <-> Storage Basement <-> East Hall
        { pos: [-19.2, 3.12, 19.5] as [number, number, number], rot: -Math.PI / 2, label: 'VIP PANTRY', hz: [-18.8, 19.5, true, 4.0] as const },
        { pos: [0.4, 3.12, 19.5] as [number, number, number], rot: Math.PI / 2, label: 'STORAGE BASEMENT', hz: [0.0, 19.5, true, 4.0] as const },
        { pos: [19.2, 3.12, 19.5] as [number, number, number], rot: Math.PI / 2, label: 'STORAGE BASEMENT', hz: [18.8, 19.5, true, 4.0] as const },
        // ONLY 2 Grand Meeting Hall Doors (West & East)
        { pos: [-12.1, 3.12, 0] as [number, number, number], rot: Math.PI / 2, label: 'GRAND MEETING HALL', hz: [-12.5, 0, true, 5.2] as const },
        { pos: [12.1, 3.12, 0] as [number, number, number], rot: -Math.PI / 2, label: 'GRAND MEETING HALL', hz: [12.5, 0, true, 5.2] as const },
      ].map((s, idx) => (
        <group key={idx}>
          <AutoSlidingDoor3D
            position={[s.hz[0], 0, s.hz[1]]}
            rotationY={s.hz[2] ? Math.PI / 2 : 0}
            openingWidth={s.hz[3]}
            wallHeight={WALL_HEIGHT}
            isOffline={isLightsOut}
            playerTransformRef={playerTransformRef}
          />
          <WallSignboard3D label={s.label} position={s.pos} rotationY={s.rot} />
          <mesh
            position={[s.hz[0], 0.018, s.hz[1]]}
            rotation={[-Math.PI / 2, 0, s.hz[2] ? Math.PI / 2 : 0]}
            material={floorMats.hazard}
          >
            <planeGeometry args={[s.hz[3] - 0.3, 0.55]} />
          </mesh>
        </group>
      ))}

      {/* ================= 4B. VERTICAL CORRIDOR DETAILS (West Hall & East Hall ONLY — matches blueprint!) ================= */}
      {[-22.7, -20.1, 20.1, 22.7].map((x) => (
        <mesh key={`we-line-${x}`} position={[x, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]} material={PH_MATS.gold}>
          <planeGeometry args={[0.09, 46.8]} />
        </mesh>
      ))}
      {[-23.2, -7.2, 7.2, 23.2].map((z) => (
        <group key={`sconce-we-${z}`}>
          <WallSconce3D position={[-23.66, 2.15, z]} rotationY={Math.PI / 2} isOffline={isLightsOut} />
          <WallSconce3D position={[-18.82, 2.15, z]} rotationY={-Math.PI / 2} isOffline={isLightsOut} />
          <WallSconce3D position={[23.66, 2.15, z]} rotationY={-Math.PI / 2} isOffline={isLightsOut} />
          <WallSconce3D position={[18.82, 2.15, z]} rotationY={Math.PI / 2} isOffline={isLightsOut} />
        </group>
      ))}

      {/* Wall-Mounted Fire Extinguishers (APAR) along West & East Halls */}
      <FireExtinguisher3D position={[-23.64, 0, -9.8]} rotationY={Math.PI / 2} />
      <FireExtinguisher3D position={[23.64, 0, -9.8]} rotationY={-Math.PI / 2} />
      <FireExtinguisher3D position={[-23.64, 0, 9.8]} rotationY={Math.PI / 2} />
      <FireExtinguisher3D position={[23.64, 0, 9.8]} rotationY={-Math.PI / 2} />

      {/* Corridor CCTV Cameras at the 4 outer corners */}
      <CctvCameraProp3D position={[-21.4, WALL_HEIGHT - 0.35, -14.6]} rotationY={Math.PI / 4} />
      <CctvCameraProp3D position={[21.4, WALL_HEIGHT - 0.35, -14.6]} rotationY={-Math.PI / 4} />
      <CctvCameraProp3D position={[-21.4, WALL_HEIGHT - 0.35, 14.6]} rotationY={(3 * Math.PI) / 4} />
      <CctvCameraProp3D position={[21.4, WALL_HEIGHT - 0.35, 14.6]} rotationY={(-3 * Math.PI) / 4} />

      {/* ================= 5. ROOM 0: GRAND MEETING HALL (CENTER · CLEAN CARPET · 12 EXECUTIVE CHAIRS · NO PILLARS) ================= */}
      <group position={[HUNT_EMERGENCY_BUTTON.x, 0, HUNT_EMERGENCY_BUTTON.z]}>
        {/* Grand Circular Mahogany + Gold-Inlay Conference Table */}
        <mesh position={[0, 0.45, 0]} material={PH_MATS.obsidian}>
          <cylinderGeometry args={[1.25, 1.55, 0.9, 24]} />
        </mesh>
        <mesh position={[0, 0.92, 0]} material={PH_MATS.mahogany}>
          <cylinderGeometry args={[2.65, 2.65, 0.14, 40]} />
        </mesh>
        <mesh position={[0, 0.995, 0]} rotation={[-Math.PI / 2, 0, 0]} material={PH_MATS.gold}>
          <ringGeometry args={[2.46, 2.62, 40]} />
        </mesh>

        {/* Emergency Meeting Red Button Pedestal */}
        <mesh position={[0, 1.05, 0]} material={PH_MATS.obsidian}>
          <boxGeometry args={[0.78, 0.12, 0.78]} />
        </mesh>
        <mesh position={[0, 1.15, 0]}>
          <cylinderGeometry args={[0.26, 0.28, 0.12, 24]} />
          <meshStandardMaterial
            ref={emergencyMatRef}
            color="#ef4444"
            emissive="#dc2626"
            emissiveIntensity={1.5}
            roughness={0.25}
          />
        </mesh>

        {/* 12 Executive Leather Chairs + Tabletop Dossier, Glass & Mic at Every Seat! */}
        {MEETING_CHAIR_ANGLES.map((ang, i) => (
          <group key={`gm-seat-${i}`}>
            <ExecutiveChair3D
              position={[Math.cos(ang) * 3.55, 0, Math.sin(ang) * 3.55]}
              rotationY={-ang + Math.PI / 2}
            />
            <TablePlaceSetting3D
              position={[Math.cos(ang) * 1.98, 0.995, Math.sin(ang) * 1.98]}
              rotationY={-ang - Math.PI / 2}
            />
          </group>
        ))}

        {/* Wall-Mounted Executive Briefing Screen (North Wall) + Ceiling Projector */}
        <MeetingPresentationScreen3D
          position={[0, 2.02, -9.42]}
          rotationY={0}
          isOffline={isLightsOut}
        />
        <CeilingProjector3D
          position={[0, WALL_HEIGHT - 0.45, -3.4]}
          rotationY={0}
          isOffline={isLightsOut}
        />

        {/* South Wall Framed Gold-Noir Artworks & Warm Wall Sconces */}
        <FramedPainting3D position={[-4.8, 2.05, 9.42]} rotationY={Math.PI} />
        <FramedPainting3D position={[4.8, 2.05, 9.42]} rotationY={Math.PI} />
        <WallSconce3D position={[-4.4, 2.1, -9.44]} rotationY={0} isOffline={isLightsOut} />
        <WallSconce3D position={[4.4, 2.1, -9.44]} rotationY={0} isOffline={isLightsOut} />
        <WallSconce3D position={[0, 2.1, 9.44]} rotationY={Math.PI} isOffline={isLightsOut} />

        {/* Clean Corner Potted Plants */}
        <PottedPlant3D position={[-10.6, 0, -7.8]} />
        <PottedPlant3D position={[10.6, 0, -7.8]} />
        <PottedPlant3D position={[-10.6, 0, 7.8]} />
        <PottedPlant3D position={[10.6, 0, 7.8]} />
      </group>

      {/* ================= 6. ROOM 1: SERVER VAULT (STAGE 3 UPGRADE · 6 Racks + Overhead Cable Trays + Terminal) ================= */}
      <group>
        {/* 2 Rows × 3 Full Server Racks with wide walkable aisles */}
        <ServerVaultRack3D position={[-36.5, 0, -21.2]} alertRed={isReactor} />
        <ServerVaultRack3D position={[-32.5, 0, -21.2]} alertRed={isReactor} />
        <ServerVaultRack3D position={[-28.8, 0, -21.2]} alertRed={isReactor} />
        <ServerVaultRack3D position={[-36.5, 0, -14.8]} rotationY={Math.PI} alertRed={isReactor} />
        <ServerVaultRack3D position={[-32.5, 0, -14.8]} rotationY={Math.PI} alertRed={isReactor} />
        <ServerVaultRack3D position={[-28.8, 0, -14.8]} rotationY={Math.PI} alertRed={isReactor} />

        {/* Overhead Industrial Cable Trays connecting both server rows */}
        <mesh position={[-32.6, 3.15, -21.2]} material={PH_MATS.darkSteel}>
          <boxGeometry args={[9.4, 0.14, 0.65]} />
        </mesh>
        <mesh position={[-32.6, 3.15, -14.8]} material={PH_MATS.darkSteel}>
          <boxGeometry args={[9.4, 0.14, 0.65]} />
        </mesh>
        <mesh position={[-34.5, 3.15, -18.0]} material={PH_MATS.darkSteel}>
          <boxGeometry args={[0.65, 0.14, 6.4]} />
        </mesh>
        <mesh position={[-30.5, 3.15, -18.0]} material={PH_MATS.darkSteel}>
          <boxGeometry args={[0.65, 0.14, 6.4]} />
        </mesh>

        {/* Dedicated Wall Diagnostic Terminal at West Wall (task-server-sync) */}
        <group position={[-39.35, 1.35, -18.0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={PH_MATS.obsidian}>
            <boxGeometry args={[2.1, 1.35, 0.25]} />
          </mesh>
          <mesh position={[0, 0.05, 0.14]} material={isLightsOut ? PH_MATS.obsidian : floorMats.serverTerm}>
            <planeGeometry args={[1.88, 1.08]} />
          </mesh>
        </group>

        {/* Floor fiber optic cable runs */}
        <mesh position={[-33.5, 0.02, -18.0]} material={PH_MATS.ledCyan}>
          <boxGeometry args={[10.5, 0.025, 0.16]} />
        </mesh>
        <mesh position={[-33.5, 0.02, -17.55]} material={PH_MATS.ledRed}>
          <boxGeometry args={[10.5, 0.025, 0.12]} />
        </mesh>
      </group>

      {/* ================= 7. ROOM 2: POWER GENERATOR (STAGE 3 UPGRADE · 3 Breaker Cabinets + Twin Turbines + Pipes) ================= */}
      <group>
        {/* 3 Electrical Breaker Switchboard Cabinets along North Wall */}
        <ElectricalBreakerRow3D position={[-31.2, 0, -5.85]} isOffline={isLightsOut} />

        {/* Twin Heavy Power Generator Turbines + Vertical Exhaust Stacks to Ceiling */}
        <PowerGeneratorUnit3D position={[-35.4, 0, -3.3]} isOffline={isLightsOut} />
        <PowerGeneratorUnit3D position={[-35.4, 0, 3.3]} isOffline={isLightsOut} />
        <mesh position={[-34.65, 2.95, -3.3]} material={PH_MATS.darkSteel}>
          <cylinderGeometry args={[0.16, 0.16, 1.65, 10]} />
        </mesh>
        <mesh position={[-34.65, 2.95, 3.3]} material={PH_MATS.darkSteel}>
          <cylinderGeometry args={[0.16, 0.16, 1.65, 10]} />
        </mesh>

        {/* High-Voltage Floor Cable Conduits connecting Turbines -> West Main Switchboard */}
        <mesh position={[-37.8, 0.025, -3.3]} material={PH_MATS.hazardYellow}>
          <boxGeometry args={[2.8, 0.04, 0.2]} />
        </mesh>
        <mesh position={[-37.8, 0.025, 3.3]} material={PH_MATS.hazardYellow}>
          <boxGeometry args={[2.8, 0.04, 0.2]} />
        </mesh>

        {/* Main West Wall Breaker Switchboard (task-generator-wires) */}
        <mesh position={[-39.4, 1.45, 0]} material={PH_MATS.darkSteel}>
          <boxGeometry args={[0.45, 2.1, 2.8]} />
        </mesh>
        <mesh position={[-39.15, 1.75, 0]} material={isLightsOut ? PH_MATS.ledRed : PH_MATS.ledGreen}>
          <boxGeometry args={[0.05, 0.22, 1.8]} />
        </mesh>
        <mesh position={[-39.15, 1.15, 0]} material={PH_MATS.hazardYellow}>
          <boxGeometry args={[0.05, 0.16, 2.2]} />
        </mesh>
      </group>

      {/* ================= 8. ROOM 3: CCTV SECURITY (STAGE 3 UPGRADE · Curved Desk + Wall Cam Screen + Pegboard + 2nd Desk) ================= */}
      <group>
        <SecurityCctvConsole3D position={[-34.4, 0, 16.9]} rotationY={0} />

        {/* Large Wall-Mounted Multi-Camera Live Display on West Wall */}
        <group position={[-39.45, 2.05, 16.9]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={PH_MATS.obsidian}>
            <boxGeometry args={[3.4, 1.85, 0.14]} />
          </mesh>
          <mesh position={[0, 0, 0.08]} material={isLightsOut ? PH_MATS.obsidian : floorMats.cctvWall}>
            <planeGeometry args={[3.15, 1.62]} />
          </mesh>
        </group>

        {/* Wall-Mounted Pegboard Tool Wall on North Wall */}
        <ToolPegboard3D position={[-30.8, 1.65, 9.88]} rotationY={0} />

        {/* Secondary Operator Desk along South Wall */}
        <ExecutiveWorkstation3D position={[-31.6, 0, 23.2]} rotationY={Math.PI} />

        {/* Security Recording Server Rack & Corner Plant */}
        <ServerVaultRack3D position={[-38.2, 0, 22.8]} rotationY={Math.PI / 2} />
        <PottedPlant3D position={[-26.2, 0, 11.4]} />
      </group>

      {/* ================= 9. ROOM 4: SKY LOUNGE (NORTH BRIDGE WEST · X: -18.8..0, Z: -25..-14.5) ================= */}
      <group>
        <SkyLoungeBar3D position={[-13.5, 0, -23.3]} rotationY={0} />
        {/* Backlit Bar Bottle Display Shelf against South Wall of Sky Lounge */}
        <group position={[-13.5, 0, -14.85]} rotation={[0, Math.PI, 0]}>
          <mesh position={[0, 1.35, 0]} material={PH_MATS.mahogany}>
            <boxGeometry args={[3.4, 2.1, 0.36]} />
          </mesh>
          {[0.95, 1.55, 2.05].map((y, row) => (
            <group key={y}>
              <mesh position={[0, y, 0.16]} material={isLightsOut ? PH_MATS.obsidian : PH_MATS.warmGlow}>
                <boxGeometry args={[3.15, 0.04, 0.14]} />
              </mesh>
              {[-1.2, -0.7, -0.2, 0.3, 0.8, 1.25].map((bx, bi) => (
                <mesh
                  key={bx}
                  position={[bx, y + 0.18, 0.12]}
                  material={(row + bi) % 3 === 0 ? PH_MATS.ledAmber : (row + bi) % 3 === 1 ? PH_MATS.leafGreen : PH_MATS.waterGallon}
                >
                  <cylinderGeometry args={[0.055, 0.06, 0.3, 8]} />
                </mesh>
              ))}
            </group>
          ))}
        </group>

        {/* Cozy Velvet Lounge Sofa + Warm Floor Lamps */}
        <LoungeSofaSet3D position={[-5.2, 0, -22.8]} rotationY={0} />
        <LoungeSofaSet3D position={[-5.8, 0, -16.2]} rotationY={Math.PI} />
        {[-7.6, -2.8].map((lx) => (
          <group key={lx} position={[lx, 0, -23.8]}>
            <mesh position={[0, 0.82, 0]} material={PH_MATS.gold}>
              <cylinderGeometry args={[0.03, 0.04, 1.64, 8]} />
            </mesh>
            <mesh position={[0, 0.04, 0]} material={PH_MATS.obsidian}>
              <cylinderGeometry args={[0.2, 0.22, 0.08, 10]} />
            </mesh>
            <mesh position={[0, 1.72, 0]} material={isLightsOut ? PH_MATS.obsidian : PH_MATS.warmGlow}>
              <cylinderGeometry args={[0.16, 0.24, 0.34, 12]} />
            </mesh>
          </group>
        ))}

        <SkylineWindow3D position={[-9.4, 2.05, -24.62]} rotationY={0} width={14.5} />
        <PottedPlant3D position={[-17.4, 0, -16.0]} />
        <PottedPlant3D position={[-1.4, 0, -23.6]} />
      </group>

      {/* ================= 10. ROOM 5: HELIPAD ACCESS (NORTH BRIDGE EAST · X: 0..18.8, Z: -25..-14.5) ================= */}
      <group>
        <SkylineWindow3D position={[9.4, 2.05, -24.62]} rotationY={0} width={14.5} />

        {/* Flight Gear Locker Bay + Double Glass Airlock Sliding Doors + Red Emergency Box */}
        <HelipadAirlockBay3D position={[12.0, 0, -23.5]} />
        <mesh position={[12.8, 0.025, -22.2]} rotation={[-Math.PI / 2, 0, 0]} material={floorMats.hazard}>
          <planeGeometry args={[3.2, 0.52]} />
        </mesh>

        {/* Helipad Floor "H" Aviation Deck Decal + 4 Corner Landing Lights */}
        <mesh position={[5.8, 0.02, -19.8]} rotation={[-Math.PI / 2, 0, 0]} material={PH_MATS.hazardYellow}>
          <ringGeometry args={[2.1, 2.35, 32]} />
        </mesh>
        <mesh position={[5.0, 0.02, -19.8]} rotation={[-Math.PI / 2, 0, 0]} material={PH_MATS.hazardYellow}>
          <planeGeometry args={[0.35, 2.3]} />
        </mesh>
        <mesh position={[6.6, 0.02, -19.8]} rotation={[-Math.PI / 2, 0, 0]} material={PH_MATS.hazardYellow}>
          <planeGeometry args={[0.35, 2.3]} />
        </mesh>
        <mesh position={[5.8, 0.02, -19.8]} rotation={[-Math.PI / 2, 0, 0]} material={PH_MATS.hazardYellow}>
          <planeGeometry args={[1.6, 0.35]} />
        </mesh>
        {[
          [3.6, -22.0],
          [8.0, -22.0],
          [3.6, -17.6],
          [8.0, -17.6],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.08, lz]} material={isLightsOut ? PH_MATS.obsidian : PH_MATS.ledAmber}>
            <cylinderGeometry args={[0.14, 0.18, 0.16, 10]} />
          </mesh>
        ))}

        <group ref={helipadBeaconRef} position={[12.0, 2.45, -23.5]}>
          <mesh material={PH_MATS.ledAmber}>
            <cylinderGeometry args={[0.18, 0.22, 0.32, 12]} />
          </mesh>
        </group>

        {/* Flight Dispatch Wall Monitor on South Wall */}
        <group position={[9.4, 1.75, -14.85]} rotation={[0, Math.PI, 0]}>
          <mesh material={PH_MATS.obsidian}>
            <boxGeometry args={[2.4, 1.25, 0.16]} />
          </mesh>
          <mesh position={[0, 0, 0.09]} material={isLightsOut ? PH_MATS.obsidian : floorMats.serverTerm}>
            <planeGeometry args={[2.15, 1.02]} />
          </mesh>
        </group>
      </group>

      {/* ================= 11. ROOM 6: RUANG CEO (STAGE 5 UPGRADE · Skyline + Bookshelf + Desk Lamp + Safe + Sofa) ================= */}
      <group>
        <mesh position={[32.3, 0.015, -17.5]} rotation={[-Math.PI / 2, 0, 0]} material={PH_MATS.burgundyVelvet}>
          <planeGeometry args={[7.4, 5.4]} />
        </mesh>
        <ExecutiveWorkstation3D position={[32.3, 0, -18.5]} rotationY={0} />
        {/* Warm Brass Executive Desk Lamp on CEO Desk */}
        <group position={[33.3, 0.84, -18.8]}>
          <mesh position={[0, 0.18, 0]} material={PH_MATS.gold}>
            <cylinderGeometry args={[0.025, 0.04, 0.36, 8]} />
          </mesh>
          <mesh position={[0, 0.38, 0]} material={isLightsOut ? PH_MATS.obsidian : PH_MATS.warmGlow}>
            <coneGeometry args={[0.18, 0.16, 12]} />
          </mesh>
        </group>
        <LoungeSofaSet3D position={[31.5, 0, -11.4]} rotationY={Math.PI} />
        <SteelVaultSafe3D position={[37.5, 0, -23.0]} rotationY={-Math.PI / 4} />
        <SkylineWindow3D position={[31.5, 2.05, -24.62]} rotationY={0} width={8.5} />
        <FramedPainting3D position={[39.6, 2.05, -17.2]} rotationY={-Math.PI / 2} />
        <PottedPlant3D position={[25.8, 0, -23.2]} />
        <PottedPlant3D position={[38.4, 0, -11.4]} />
      </group>

      {/* ================= 12. ROOM 7: ARCHIVE & BRANKAS (STAGE 5 UPGRADE · 4 Filing Cabinets + Giant Round Bank Vault Door!) ================= */}
      <group>
        <FilingCabinetRow3D position={[29.5, 0, -5.75]} rotationY={0} />
        <FilingCabinetRow3D position={[29.5, 0, 5.75]} rotationY={Math.PI} />
        <StorageCargoRack3D position={[32.8, 0, -3.9]} rotationY={0} />
        <StorageCargoRack3D position={[32.8, 0, 3.9]} rotationY={0} />
        {/* Massive Circular Bank-Vault Door on East Wall (task-archive-code) */}
        <BankVaultDoor3D position={[39.42, 0, 0]} rotationY={-Math.PI / 2} />
        {/* Center Evidence Inspection Table */}
        <mesh position={[28.4, 0.78, 0]} material={PH_MATS.creamMarble}>
          <boxGeometry args={[2.2, 0.1, 1.1]} />
        </mesh>
        <mesh position={[28.4, 0.38, 0]} material={PH_MATS.darkSteel}>
          <boxGeometry args={[1.9, 0.76, 0.86]} />
        </mesh>
      </group>

      {/* ================= 13. ROOM 8: MAIN WORKSPACE (STAGE 5 UPGRADE · 4 Dual-Monitor Desks + Glass Dividers + 2 Copiers + Dispenser) ================= */}
      <group>
        <ExecutiveWorkstation3D position={[32.1, 0, 14.8]} rotationY={0} />
        <ExecutiveWorkstation3D position={[32.1, 0, 20.8]} rotationY={0} />
        <ExecutiveWorkstation3D position={[36.4, 0, 14.8]} rotationY={0} />
        <ExecutiveWorkstation3D position={[36.4, 0, 20.8]} rotationY={0} />
        {/* Frosted Cubicle Glass Partition Strips */}
        <mesh position={[34.25, 1.12, 14.2]} material={PH_MATS.glassTint}>
          <boxGeometry args={[6.8, 0.62, 0.06]} />
        </mesh>
        <mesh position={[34.25, 1.12, 20.2]} material={PH_MATS.glassTint}>
          <boxGeometry args={[6.8, 0.62, 0.06]} />
        </mesh>
        <Photocopier3D position={[26.2, 0, 11.2]} rotationY={0} />
        <Photocopier3D position={[26.2, 0, 23.4]} rotationY={Math.PI} />
        {/* Blue Gallon Water Dispenser */}
        <group position={[38.8, 0, 17.8]}>
          <mesh position={[0, 0.55, 0]} material={PH_MATS.whiteAppliance}>
            <boxGeometry args={[0.52, 1.1, 0.52]} />
          </mesh>
          <mesh position={[0, 1.35, 0]} material={PH_MATS.waterGallon}>
            <cylinderGeometry args={[0.19, 0.19, 0.52, 14]} />
          </mesh>
        </group>
        <PottedPlant3D position={[38.4, 0, 11.2]} />
        <PottedPlant3D position={[38.4, 0, 23.2]} />
      </group>

      {/* ================= 14. ROOM 9: VIP PANTRY (SOUTH BRIDGE WEST · X: -18.8..0, Z: 14.5..25) ================= */}
      <group>
        <VipPantryKitchen3D position={[-13.2, 0, 23.7]} rotationY={Math.PI} />
        <group position={[-13.8, 2.15, 24.62]} rotation={[0, Math.PI, 0]}>
          <mesh material={PH_MATS.gold}>
            <boxGeometry args={[2.5, 1.05, 0.06]} />
          </mesh>
          <mesh position={[0, 0, 0.04]} material={PH_MATS.obsidian}>
            <planeGeometry args={[2.32, 0.88]} />
          </mesh>
          <mesh position={[0, 0.22, 0.05]} material={PH_MATS.warmGlow}>
            <planeGeometry args={[1.5, 0.08]} />
          </mesh>
          <mesh position={[0, -0.02, 0.05]} material={PH_MATS.creamMarble}>
            <planeGeometry args={[1.8, 0.05]} />
          </mesh>
          <mesh position={[0, -0.22, 0.05]} material={PH_MATS.creamMarble}>
            <planeGeometry args={[1.4, 0.05]} />
          </mesh>
        </group>

        <BistroDiningSet3D position={[-5.2, 0, 22.1]} />
        <BistroDiningSet3D position={[-5.2, 0, 16.6]} />
        <PottedPlant3D position={[-17.4, 0, 16.0]} />
        <PottedPlant3D position={[-1.4, 0, 23.6]} />
      </group>

      {/* ================= 15. ROOM 10: STORAGE BASEMENT (SOUTH BRIDGE EAST · X: 0..18.8, Z: 14.5..25) ================= */}
      <group>
        <StorageCargoRack3D position={[7.0, 0, 22.4]} rotationY={0} />
        <StorageCargoRack3D position={[14.0, 0, 22.4]} rotationY={0} />
        <WoodenCrateCluster3D position={[2.4, 0, 23.2]} rotationY={0.25} />
        <WoodenCrateCluster3D position={[15.8, 0, 16.2]} rotationY={-0.6} />

        {/* Red Industrial Hand-Truck */}
        <group position={[10.6, 0, 22.2]} rotation={[0.18, 0.4, 0]}>
          <mesh position={[0, 0.72, 0]} material={PH_MATS.ledRed}>
            <boxGeometry args={[0.52, 1.35, 0.06]} />
          </mesh>
          <mesh position={[0, 0.06, 0.24]} material={PH_MATS.darkSteel}>
            <boxGeometry args={[0.56, 0.06, 0.46]} />
          </mesh>
        </group>

        {/* Electrical Cargo Control Wall Panel */}
        <mesh position={[18.3, 1.4, 21.5]} material={PH_MATS.darkSteel}>
          <boxGeometry args={[0.35, 1.5, 1.3]} />
        </mesh>
        <mesh position={[18.1, 1.55, 21.5]} material={PH_MATS.ledAmber}>
          <boxGeometry args={[0.04, 0.25, 0.7]} />
        </mesh>
      </group>

      {/* ================= 16. 9 IMPOSTOR FLOOR VENTS (3 TRIANGULAR CLUSTERS) ================= */}
      {HUNT_VENTS.map((vent) => (
        <group key={vent.id} position={[vent.x, 0.025, vent.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={VENT_GRATE_MAT}>
            <planeGeometry args={[1.35, 1.05]} />
          </mesh>
          {[-0.3, -0.1, 0.1, 0.3].map((oz) => (
            <mesh key={oz} position={[0, 0.012, oz]} material={PH_MATS.obsidian}>
              <boxGeometry args={[1.1, 0.02, 0.06]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* ================= 17. 10 OBJECT-ATTACHED TASK BEACONS ================= */}
      {HUNT_TASK_STATIONS.map((task) => {
        const done = completedTaskIds.includes(task.id);
        return (
          <group key={task.id} position={[task.x, 0, task.z]}>
            <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.68, 0.84, 28]} />
              <meshBasicMaterial
                color={done ? '#22c55e' : '#f5b951'}
                transparent
                opacity={done ? 0.5 : 0.92}
                side={THREE.DoubleSide}
              />
            </mesh>
            {!done && (
              <mesh position={[0, 1.75, 0]}>
                <octahedronGeometry args={[0.16, 0]} />
                <meshBasicMaterial color="#facc15" />
              </mesh>
            )}
          </group>
        );
      })}

      {/* ================= 18. ACTIVE SABOTAGE REPAIR BEACON ================= */}
      {activeSabotage &&
        HUNT_SABOTAGE_STATIONS.filter((s) => s.type === activeSabotage.type).map((station) => (
          <group key={station.id} position={[station.x, 0, station.z]}>
            <mesh position={[0, 0.9, 0]}>
              <boxGeometry args={[0.8, 1.8, 0.55]} />
              <meshStandardMaterial color="#991b1b" emissive="#ef4444" emissiveIntensity={1.8} />
            </mesh>
            <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.72, 0.94, 28]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.95} side={THREE.DoubleSide} />
            </mesh>
            <Html position={[0, 2.15, 0]} center distanceFactor={10} zIndexRange={[8, 0]}>
              <div className="pointer-events-none px-2.5 py-0.5 rounded-full bg-red-950/95 border border-red-400 text-[9px] font-extrabold tracking-widest text-red-200 uppercase whitespace-nowrap animate-pulse">
                ⚠ PERBAIKI {station.label}
              </div>
            </Html>
          </group>
        ))}

      {/* ================= 19. FALLEN BODIES (Real OperativeCharacter Model + Depth-Tested Label) ================= */}
      {bodies.map((body, idx) => {
        const victim = players.find((p) => p.subjectId === body.victimId);
        const color = getCharacterColorPreset(victim?.colorId, body.victimId);
        const bodyTex = getNameplateTexture(
          `☠ ${victim?.nickname ?? body.victimId}`,
          '#ef4444',
          true
        );
        const fallYaw = ((idx * 1.7) % (Math.PI * 2)) + 0.4;
        return (
          <group key={body.id} position={[body.x, 0, body.z]}>
            <group position={[0, 0.2, 0]} rotation={[0, fallYaw, 0]}>
              <group position={[0, 0, -0.55]} rotation={[Math.PI / 2, 0, 0]}>
                <OperativeCharacter
                  accentColor={color.swatch}
                  colorId={color.id}
                  pose="standing"
                  isMoving={false}
                  isJumping={false}
                  isEliminated={false}
                  seedOffset={idx * 2.1}
                />
              </group>
            </group>
            <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.78, 24]} />
              <meshBasicMaterial color="#7f1d1d" transparent opacity={0.72} />
            </mesh>
            <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.76, 0.9, 28]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.92} side={THREE.DoubleSide} />
            </mesh>
            <sprite position={[0, 1.05, 0]} scale={[1.5, 0.36, 1]}>
              <spriteMaterial map={bodyTex} transparent depthTest depthWrite={false} fog />
            </sprite>
          </group>
        );
      })}
    </group>
  );
}

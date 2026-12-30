import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getCharacterColorPreset } from '../../config/characterColors';
import { LobbyPlayer } from '../../types/game';
import {
  HUNT_CORRIDORS,
  HUNT_EMERGENCY_BUTTON,
  HUNT_ROOMS,
  HUNT_SABOTAGE_STATIONS,
  HUNT_TASK_STATIONS,
  HUNT_VENTS,
  HUNT_WALLS,
} from './mapConfig';
import { HuntActiveSabotage, HuntBody } from './useHuntGame';
import { getOfficeTextures } from './officeTextures';

interface HuntMap3DProps {
  completedTaskIds: string[];
  bodies: HuntBody[];
  players: LobbyPlayer[];
  activeSabotage: HuntActiveSabotage | null;
}

const WALL_HEIGHT = 3.6;

// Shared lightweight materials (zero per-prop duplicate allocations!)
const WALL_BASEBOARD_MAT = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5, metalness: 0.25 });
const GLASS_WALL_MAT = new THREE.MeshStandardMaterial({
  color: '#bae6fd',
  roughness: 0.1,
  metalness: 0.25,
  transparent: true,
  opacity: 0.28,
});
const CEILING_MAT = new THREE.MeshStandardMaterial({
  color: '#64748b',
  roughness: 0.85,
  metalness: 0.1,
  side: THREE.DoubleSide,
});
const CEILING_LIGHT_MAT = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
const WOOD_TABLE_MAT = new THREE.MeshStandardMaterial({ color: '#9a6b43', roughness: 0.45, metalness: 0.15 });
const MAHOGANY_MAT = new THREE.MeshStandardMaterial({ color: '#6b3e26', roughness: 0.38, metalness: 0.18 });
const LEATHER_MAT = new THREE.MeshStandardMaterial({ color: '#5c3322', roughness: 0.55, metalness: 0.1 });
const DARK_METAL_MAT = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.55 });
const CHAIR_MAT = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.6, metalness: 0.2 });
const SERVER_RACK_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.6 });
const WHITE_CABINET_MAT = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4, metalness: 0.15 });
const CARDBOARD_MAT = new THREE.MeshStandardMaterial({ color: '#b48a5a', roughness: 0.85 });
const PLANT_POT_MAT = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 });
const PLANT_LEAF_MAT = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.75 });
const RED_PROP_MAT = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.3 });
const BLUE_GALLON_MAT = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  roughness: 0.2,
  transparent: true,
  opacity: 0.78,
});
const GREEN_BIN_MAT = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.5 });
const YELLOW_BIN_MAT = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.5 });
const BLUE_BIN_MAT = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.5 });
const GOLD_FRAME_MAT = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.3, metalness: 0.7 });
const TERMINAL_SCREEN_MAT = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#0ea5e9',
  emissiveIntensity: 1.35,
  roughness: 0.2,
});
const VENT_GRATE_MAT = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.35, metalness: 0.75 });
const HAZARD_STRIPE_MAT = new THREE.MeshBasicMaterial({ color: '#eab308' });
const EXIT_SIGN_MAT = new THREE.MeshBasicMaterial({ color: '#22c55e' });
const CABLE_RED_MAT = new THREE.MeshBasicMaterial({ color: '#ef4444' });
const CABLE_BLUE_MAT = new THREE.MeshBasicMaterial({ color: '#3b82f6' });

const MEETING_CHAIR_ANGLES = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);

/**
 * Detailed 3D "MAP: CIKUNIR TECH OFFICE"
 * Faithfully includes all 6 rooms, 360° ring corridor, 10 Meeting Room chairs + projector,
 * Server Room racks + tangled red/blue cables, Workshop drone + pegboard + curved CCTV monitors,
 * Pantry espresso machine + blue gallon water dispenser + 3 color-coded bins + dining tables,
 * Dead-End Ruang Owner + mahogany desk + safe + painting + sofa + plants,
 * Main Office dual-monitor cubicles + photocopier + filing cabinets,
 * plus hallway CCTV cameras, red fire extinguisher, green EXIT sign, hazard stripes, and 4 Vents!
 */
export function HuntMap3D({
  completedTaskIds,
  bodies,
  players,
  activeSabotage,
}: HuntMap3DProps) {
  const emergencyMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const textures = useMemo(() => getOfficeTextures(), []);

  const wallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: textures.officeWall,
        roughness: 0.68,
        metalness: 0.1,
      }),
    [textures]
  );

  const corridorFloorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: textures.corridorTile,
        roughness: 0.72,
        metalness: 0.12,
      }),
    [textures]
  );

  const floorMats = useMemo(() => {
    const map: Record<string, THREE.MeshStandardMaterial> = {};
    for (const room of HUNT_ROOMS) {
      const tex =
        room.id === 'pantry' || room.id === 'owner'
          ? textures.woodPlank
          : room.id === 'meeting' || room.id === 'office'
            ? textures.blueCarpet
            : textures.industrialGrid;
      map[room.id] = new THREE.MeshStandardMaterial({
        map: tex,
        color: room.id === 'owner' ? '#d4b89c' : '#ffffff',
        roughness: 0.78,
        metalness: 0.08,
      });
    }
    return map;
  }, [textures]);

  useFrame(({ clock }) => {
    if (emergencyMatRef.current) {
      emergencyMatRef.current.emissiveIntensity = 1.2 + Math.sin(clock.getElapsedTime() * 3.5) * 0.45;
    }
  });

  return (
    <group name="cikunir-tech-office-map">
      {/* ================= 6 ROOM FLOORS, CEILINGS & OVERHEAD LIGHTS ================= */}
      {HUNT_ROOMS.map((room) => {
        const w = room.maxX - room.minX;
        const d = room.maxZ - room.minZ;
        const cx = (room.minX + room.maxX) / 2;
        const cz = (room.minZ + room.maxZ) / 2;
        return (
          <group key={room.id}>
            <mesh position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]} material={floorMats[room.id]}>
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh position={[cx, WALL_HEIGHT, cz]} rotation={[Math.PI / 2, 0, 0]} material={CEILING_MAT}>
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh position={[cx, WALL_HEIGHT - 0.04, cz]} rotation={[Math.PI / 2, 0, 0]} material={CEILING_LIGHT_MAT}>
              <planeGeometry args={[Math.min(5.2, w * 0.42), Math.min(2.6, d * 0.25)]} />
            </mesh>
          </group>
        );
      })}

      {/* ================= 360° RING CORRIDORS ================= */}
      {HUNT_CORRIDORS.map((cor) => {
        const w = cor.maxX - cor.minX;
        const d = cor.maxZ - cor.minZ;
        const cx = (cor.minX + cor.maxX) / 2;
        const cz = (cor.minZ + cor.maxZ) / 2;
        return (
          <group key={cor.id}>
            <mesh position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]} material={corridorFloorMat}>
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh position={[cx, WALL_HEIGHT, cz]} rotation={[Math.PI / 2, 0, 0]} material={CEILING_MAT}>
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh position={[cx, WALL_HEIGHT - 0.04, cz]} rotation={[Math.PI / 2, 0, 0]} material={CEILING_LIGHT_MAT}>
              <planeGeometry args={[w > d ? w * 0.7 : 0.65, d > w ? d * 0.7 : 0.65]} />
            </mesh>
          </group>
        );
      })}

      {/* Overhead Room Doorway Signage Plaques for Easy First-Person Navigation */}
      {[
        { label: 'SERVER ROOM', pos: [-20.4, 3.05, -5.0] as [number, number, number] },
        { label: 'WORKSHOP & CCTV', pos: [-15.3, 3.05, 11.8] as [number, number, number] },
        { label: 'MEETING ROOM', pos: [-10.6, 3.05, -0.3] as [number, number, number] },
        { label: 'MEETING ROOM', pos: [10.6, 3.05, -0.3] as [number, number, number] },
        { label: 'PANTRY / KANTIN', pos: [-10.6, 3.05, 12.2] as [number, number, number] },
        { label: 'RUANG OWNER', pos: [15.4, 3.05, -11.7] as [number, number, number] },
        { label: 'MAIN OFFICE', pos: [15.4, 3.05, -0.2] as [number, number, number] },
      ].map((sign, i) => (
        <Html key={`sign-${i}`} position={sign.pos} center distanceFactor={11} zIndexRange={[4, 0]}>
          <div className="pointer-events-none px-2 py-0.5 rounded bg-slate-900/85 border border-sky-400/40 text-[8px] font-bold tracking-widest text-sky-200 uppercase whitespace-nowrap">
            {sign.label}
          </div>
        </Html>
      ))}

      {/* Yellow-Black Hazard Stripe Doorway Thresholds */}
      {[
        [-13.0, -9.5, 4.4, 0.3],
        [13.0, -9.5, 4.4, 0.3],
        [-13.0, 5.0, 4.4, 0.3],
        [13.0, 5.0, 4.4, 0.3],
      ].map(([x, z, w, d], i) => (
        <group key={`hazard-${i}`} position={[x, 0.015, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={HAZARD_STRIPE_MAT}>
            <planeGeometry args={[w, d]} />
          </mesh>
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={CHAIR_MAT}>
            <planeGeometry args={[w * 0.45, d * 0.45]} />
          </mesh>
        </group>
      ))}

      {/* ================= HALLWAY LANDMARKS: CCTV CAMERAS, FIRE EXTINGUISHER & GREEN EXIT SIGN ================= */}
      {/* Wall-Mounted CCTV Cameras facing hallways */}
      {[
        [-3.5, 3.05, -14.0, 0.3],
        [3.5, 3.05, -14.0, -0.3],
        [-10.8, 3.05, -5.0, -1.2],
        [10.8, 3.05, -5.0, 1.2],
      ].map(([cx, cy, cz, ry], i) => (
        <group key={`cctv-${i}`} position={[cx, cy, cz]} rotation={[0.25, ry, 0]}>
          <mesh material={WHITE_CABINET_MAT}>
            <boxGeometry args={[0.22, 0.16, 0.38]} />
          </mesh>
          <mesh position={[0, -0.02, 0.2]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      ))}

      {/* Red Fire Extinguisher (APAR) mounted in West-Mid Alcove (below Server Room) & East Hall bottom */}
      <group position={[-22.8, 0.9, -4.6]}>
        <mesh material={RED_PROP_MAT}>
          <cylinderGeometry args={[0.12, 0.12, 0.62, 12]} />
        </mesh>
        <mesh position={[0, 0.36, 0]} material={DARK_METAL_MAT}>
          <cylinderGeometry args={[0.04, 0.06, 0.12, 8]} />
        </mesh>
      </group>
      <group position={[11.1, 0.9, 9.6]}>
        <mesh material={RED_PROP_MAT}>
          <cylinderGeometry args={[0.12, 0.12, 0.62, 12]} />
        </mesh>
        <mesh position={[0, 0.36, 0]} material={DARK_METAL_MAT}>
          <cylinderGeometry args={[0.04, 0.06, 0.12, 8]} />
        </mesh>
      </group>

      {/* Glowing Green EXIT Sign in upper-right hallway */}
      <group position={[10.5, 3.0, -14.1]}>
        <mesh material={EXIT_SIGN_MAT}>
          <boxGeometry args={[1.1, 0.42, 0.08]} />
        </mesh>
        <Html position={[0, 0, 0.08]} center distanceFactor={9} zIndexRange={[5, 0]}>
          <span className="pointer-events-none text-[8px] font-extrabold tracking-widest text-white">
            EXIT →
          </span>
        </Html>
      </group>

      {/* ================= OFFICE WALLS & MEETING ROOM PANORAMIC GLASS ================= */}
      {HUNT_WALLS.map((wall) => {
        const w = wall.maxX - wall.minX;
        const d = wall.maxZ - wall.minZ;
        const h = wall.height ?? WALL_HEIGHT;
        const cx = (wall.minX + wall.maxX) / 2;
        const cz = (wall.minZ + wall.maxZ) / 2;
        return (
          <group key={wall.id} position={[cx, 0, cz]}>
            <mesh position={[0, h / 2, 0]} material={wall.isGlass ? GLASS_WALL_MAT : wallMat}>
              <boxGeometry args={[w, h, d]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={WALL_BASEBOARD_MAT}>
              <boxGeometry args={[w + 0.04, 0.4, d + 0.04]} />
            </mesh>
            {wall.isGlass && (
              <mesh position={[0, h - 0.15, 0]} material={WALL_BASEBOARD_MAT}>
                <boxGeometry args={[w + 0.04, 0.3, d + 0.04]} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* ================= 1. CENTRAL MEETING ROOM: WOOD TABLE, 10 CHAIRS & CEILING PROJECTOR ================= */}
      <group position={[HUNT_EMERGENCY_BUTTON.x, 0, HUNT_EMERGENCY_BUTTON.z]}>
        {/* Pedestal & Round Wood Table */}
        <mesh position={[0, 0.45, 0]} material={DARK_METAL_MAT}>
          <cylinderGeometry args={[0.9, 1.1, 0.9, 24]} />
        </mesh>
        <mesh position={[0, 0.92, 0]} material={WOOD_TABLE_MAT}>
          <cylinderGeometry args={[2.25, 2.2, 0.14, 32]} />
        </mesh>
        {/* Emergency Red Button */}
        <mesh position={[0, 1.01, 0]} material={WHITE_CABINET_MAT}>
          <boxGeometry args={[0.65, 0.1, 0.65]} />
        </mesh>
        <mesh position={[0, 1.1, 0]}>
          <cylinderGeometry args={[0.22, 0.24, 0.12, 20]} />
          <meshStandardMaterial
            ref={emergencyMatRef}
            color="#ef4444"
            emissive="#dc2626"
            emissiveIntensity={1.5}
            roughness={0.25}
          />
        </mesh>

        {/* 10 Dark Grey Rolling Office Chairs around the Conference Table */}
        {MEETING_CHAIR_ANGLES.map((ang, i) => (
          <group
            key={`mchair-${i}`}
            position={[Math.cos(ang) * 2.75, 0, Math.sin(ang) * 2.75]}
            rotation={[0, -ang + Math.PI / 2, 0]}
          >
            <mesh position={[0, 0.46, 0]} material={CHAIR_MAT}>
              <boxGeometry args={[0.52, 0.1, 0.52]} />
            </mesh>
            <mesh position={[0, 0.82, 0.24]} material={CHAIR_MAT}>
              <boxGeometry args={[0.5, 0.65, 0.08]} />
            </mesh>
            <mesh position={[0, 0.23, 0]} material={DARK_METAL_MAT}>
              <cylinderGeometry args={[0.05, 0.22, 0.46, 8]} />
            </mesh>
          </group>
        ))}

        {/* Ceiling-Mounted Projector */}
        <group position={[0, WALL_HEIGHT - 0.45, -3.2]}>
          <mesh position={[0, 0.22, 0]} material={DARK_METAL_MAT}>
            <cylinderGeometry args={[0.05, 0.05, 0.45, 8]} />
          </mesh>
          <mesh material={WHITE_CABINET_MAT}>
            <boxGeometry args={[0.55, 0.2, 0.45]} />
          </mesh>
          <mesh position={[0, 0, 0.24]}>
            <cylinderGeometry args={[0.07, 0.07, 0.04, 10]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        </group>

        <Html position={[0, 1.9, 0]} center distanceFactor={10} zIndexRange={[5, 0]}>
          <div className="pointer-events-none px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-400/70 text-[9px] font-bold tracking-widest text-red-200 uppercase whitespace-nowrap">
            EMERGENCY BUTTON
          </div>
        </Html>
      </group>

      {/* ================= 2. SERVER ROOM: 2 ROWS OF RACKS + RED/BLUE NETWORK CABLES ================= */}
      {[-23.4, -20.6, -17.8].map((rx, idx) => (
        <group key={`sr-row1-${idx}`} position={[rx, 0, -13.2]}>
          <mesh position={[0, 1.35, 0]} material={SERVER_RACK_MAT}>
            <boxGeometry args={[1.3, 2.7, 1.0]} />
          </mesh>
          <mesh position={[0, 1.9, 0.52]}>
            <boxGeometry args={[0.85, 0.09, 0.03]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[0, 1.45, 0.52]}>
            <boxGeometry args={[0.85, 0.09, 0.03]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>
        </group>
      ))}
      {[-23.4, -20.6, -17.8].map((rx, idx) => (
        <group key={`sr-row2-${idx}`} position={[rx, 0, -8.5]}>
          <mesh position={[0, 1.35, 0]} material={SERVER_RACK_MAT}>
            <boxGeometry args={[1.3, 2.7, 1.0]} />
          </mesh>
          <mesh position={[0, 1.85, 0.52]}>
            <boxGeometry args={[0.85, 0.09, 0.03]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          <mesh position={[0, 1.35, 0.52]}>
            <boxGeometry args={[0.85, 0.09, 0.03]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        </group>
      ))}
      {/* Tangled Red & Blue Network Cables on Server Room floor */}
      <mesh position={[-20.6, 0.02, -10.8]} rotation={[-Math.PI / 2, 0, 0.08]} material={CABLE_RED_MAT}>
        <planeGeometry args={[6.8, 0.14]} />
      </mesh>
      <mesh position={[-20.6, 0.02, -10.4]} rotation={[-Math.PI / 2, 0, -0.06]} material={CABLE_BLUE_MAT}>
        <planeGeometry args={[6.8, 0.14]} />
      </mesh>

      {/* ================= 3. WORKSHOP: DRONE BENCH, PEGBOARD, BOXES & CURVED CCTV MONITORS ================= */}
      <group position={[-21.5, 0, 10.2]}>
        {/* Wooden Workbench */}
        <mesh position={[0, 0.48, 0]} material={WOOD_TABLE_MAT}>
          <boxGeometry args={[3.2, 0.96, 1.5]} />
        </mesh>
        {/* Small White Quadcopter Drone on Workbench */}
        <group position={[-0.4, 1.02, 0]}>
          <mesh material={WHITE_CABINET_MAT}>
            <boxGeometry args={[0.45, 0.1, 0.35]} />
          </mesh>
          {[
            [-0.36, 0.05, -0.32],
            [0.36, 0.05, -0.32],
            [-0.36, 0.05, 0.32],
            [0.36, 0.05, 0.32],
          ].map(([rx, ry, rz], i) => (
            <mesh key={`prop-${i}`} position={[rx, ry, rz]} material={DARK_METAL_MAT}>
              <cylinderGeometry args={[0.16, 0.16, 0.02, 12]} />
            </mesh>
          ))}
        </group>
        {/* Green Circuit Board on Workbench */}
        <mesh position={[0.75, 0.98, 0.15]} material={GREEN_BIN_MAT}>
          <boxGeometry args={[0.45, 0.03, 0.32]} />
        </mesh>
        {/* Pegboard Tool Wall on West Wall */}
        <mesh position={[-4.1, 1.75, -1.2]} material={CARDBOARD_MAT}>
          <boxGeometry args={[0.12, 1.6, 3.2]} />
        </mesh>
        {/* Scattered Cardboard Boxes */}
        <mesh position={[-3.4, 0.35, 3.4]} material={CARDBOARD_MAT}>
          <boxGeometry args={[0.75, 0.7, 0.75]} />
        </mesh>
        <mesh position={[-2.6, 0.25, 3.8]} material={CARDBOARD_MAT}>
          <boxGeometry args={[0.55, 0.5, 0.55]} />
        </mesh>
        {/* Security Desk with 3 Curved Glowing CCTV Monitors */}
        <group position={[3.6, 0, -4.0]}>
          <mesh position={[0, 0.46, 0]} material={DARK_METAL_MAT}>
            <boxGeometry args={[2.6, 0.92, 1.1]} />
          </mesh>
          <mesh position={[0, 1.25, -0.15]} material={TERMINAL_SCREEN_MAT}>
            <boxGeometry args={[0.9, 0.55, 0.08]} />
          </mesh>
          <mesh position={[-0.95, 1.25, 0.08]} rotation={[0, 0.35, 0]} material={TERMINAL_SCREEN_MAT}>
            <boxGeometry args={[0.85, 0.55, 0.08]} />
          </mesh>
          <mesh position={[0.95, 1.25, 0.08]} rotation={[0, -0.35, 0]} material={TERMINAL_SCREEN_MAT}>
            <boxGeometry args={[0.85, 0.55, 0.08]} />
          </mesh>
        </group>
      </group>

      {/* ================= 4. PANTRY / KANTIN: ESPRESSO, BLUE GALLON, FRIDGE & 3 COLOR BINS ================= */}
      <group position={[0, 0, 9.8]}>
        {/* Kitchen Counter + Espresso Machine */}
        <mesh position={[-5.2, 0.48, -0.4]} material={WOOD_TABLE_MAT}>
          <boxGeometry args={[4.8, 0.96, 1.1]} />
        </mesh>
        <mesh position={[-6.4, 1.22, -0.4]} material={DARK_METAL_MAT}>
          <boxGeometry args={[0.7, 0.52, 0.55]} />
        </mesh>
        {/* 3 Color-Coded Recycling Bins (Blue, Yellow, Green) */}
        <mesh position={[1.4, 0.42, -0.4]} material={BLUE_BIN_MAT}>
          <boxGeometry args={[0.55, 0.84, 0.55]} />
        </mesh>
        <mesh position={[2.1, 0.42, -0.4]} material={YELLOW_BIN_MAT}>
          <boxGeometry args={[0.55, 0.84, 0.55]} />
        </mesh>
        <mesh position={[2.8, 0.42, -0.4]} material={GREEN_BIN_MAT}>
          <boxGeometry args={[0.55, 0.84, 0.55]} />
        </mesh>
        {/* Water Dispenser with Blue Gallon Jug */}
        <mesh position={[4.1, 0.52, -0.4]} material={WHITE_CABINET_MAT}>
          <boxGeometry args={[0.58, 1.04, 0.58]} />
        </mesh>
        <mesh position={[4.1, 1.34, -0.4]} material={BLUE_GALLON_MAT}>
          <cylinderGeometry args={[0.24, 0.24, 0.58, 14]} />
        </mesh>
        {/* White Fridge */}
        <mesh position={[5.8, 1.05, -0.35]} material={WHITE_CABINET_MAT}>
          <boxGeometry args={[1.25, 2.1, 1.1]} />
        </mesh>
        {/* 2 Cozy Wooden Dining Tables with Chairs */}
        {[-3.4, 3.4].map((tx, idx) => (
          <group key={`dtable-${idx}`} position={[tx, 0, 4.4]}>
            <mesh position={[0, 0.45, 0]} material={WOOD_TABLE_MAT}>
              <boxGeometry args={[2.3, 0.9, 1.4]} />
            </mesh>
            {[-0.65, 0.65].map((cx, j) => (
              <group key={`dchair-${j}`}>
                <mesh position={[cx, 0.42, -0.95]} material={CHAIR_MAT}>
                  <boxGeometry args={[0.45, 0.84, 0.42]} />
                </mesh>
                <mesh position={[cx, 0.42, 0.95]} material={CHAIR_MAT}>
                  <boxGeometry args={[0.45, 0.84, 0.42]} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* ================= 5. RUANG OWNER / DIREKSI (DEAD-END): MAHOGANY DESK, SAFE, PAINTING & SOFA ================= */}
      <group position={[20.8, 0, -12.0]}>
        {/* Red-Gold Executive Rug */}
        <mesh position={[0, 0.02, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.2, 4.4]} />
          <meshStandardMaterial color="#8c2d2d" roughness={0.85} />
        </mesh>
        {/* Grand Mahogany Executive Desk + Banker Lamp + Leather Chair */}
        <mesh position={[0, 0.48, -0.5]} material={MAHOGANY_MAT}>
          <boxGeometry args={[3.6, 0.96, 1.5]} />
        </mesh>
        {/* Warm Glowing Banker Desk Lamp */}
        <mesh position={[-1.15, 1.08, -0.5]} material={GOLD_FRAME_MAT}>
          <cylinderGeometry args={[0.08, 0.14, 0.24, 10]} />
        </mesh>
        <mesh position={[-1.15, 1.24, -0.5]}>
          <coneGeometry args={[0.22, 0.18, 12]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0, 0.72, -1.65]} material={LEATHER_MAT}>
          <boxGeometry args={[0.85, 1.25, 0.75]} />
        </mesh>
        {/* Heavy Grey Steel Combination Safe */}
        <group position={[-3.6, 0.78, -3.9]}>
          <mesh material={DARK_METAL_MAT}>
            <boxGeometry args={[1.45, 1.56, 1.2]} />
          </mesh>
          <mesh position={[0, 0.1, 0.62]} rotation={[Math.PI / 2, 0, 0]} material={GOLD_FRAME_MAT}>
            <cylinderGeometry args={[0.18, 0.18, 0.06, 14]} />
          </mesh>
        </group>
        {/* Framed Landscape Painting on North Wall */}
        <group position={[0, 2.05, -5.05]}>
          <mesh material={GOLD_FRAME_MAT}>
            <boxGeometry args={[2.5, 1.35, 0.08]} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[2.2, 1.08]} />
            <meshBasicMaterial color="#60a5fa" />
          </mesh>
        </group>
        {/* Brown Leather Visitor Sofa */}
        <mesh position={[3.6, 0.38, 1.4]} material={LEATHER_MAT}>
          <boxGeometry args={[1.2, 0.76, 3.0]} />
        </mesh>
        {/* Corner Potted Plants */}
        {[
          [-4.2, 4.2],
          [4.2, -4.2],
        ].map(([px, pz], i) => (
          <group key={`oplant-${i}`} position={[px, 0, pz]}>
            <mesh position={[0, 0.3, 0]} material={PLANT_POT_MAT}>
              <cylinderGeometry args={[0.3, 0.22, 0.6, 10]} />
            </mesh>
            <mesh position={[0, 0.92, 0]} material={PLANT_LEAF_MAT}>
              <dodecahedronGeometry args={[0.48, 0]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================= 6. MAIN OFFICE: DUAL-MONITOR CUBICLES, PHOTOCOPIER & FILING CABINETS ================= */}
      <group position={[20.8, 0, 6.2]}>
        {/* Commercial White Photocopier near top-left */}
        <mesh position={[-3.2, 0.68, -7.2]} material={WHITE_CABINET_MAT}>
          <boxGeometry args={[1.7, 1.36, 1.4]} />
        </mesh>
        {/* Tall Grey Filing Cabinets along North Wall */}
        {[0.5, 1.7, 2.9].map((fx, i) => (
          <mesh key={`fcab-${i}`} position={[fx, 0.95, -8.8]} material={DARK_METAL_MAT}>
            <boxGeometry args={[0.95, 1.9, 0.75]} />
          </mesh>
        ))}
        {/* 2 Rows of Partitioned Cubicles with Dual Monitors */}
        {[-2.2, 3.0].map((dz, idx) => (
          <group key={`cubicle-${idx}`} position={[1.2, 0, dz]}>
            <mesh position={[0, 0.45, 0]} material={WOOD_TABLE_MAT}>
              <boxGeometry args={[4.8, 0.9, 1.65]} />
            </mesh>
            <mesh position={[0, 1.15, 0]} material={DARK_METAL_MAT}>
              <boxGeometry args={[4.8, 0.65, 0.12]} />
            </mesh>
            {/* Dual Monitors + Keyboards + Office Chairs on each cubicle side */}
            {[-1.4, 1.4].map((mx, j) => (
              <group key={`mon-${j}`} position={[mx, 0, 0]}>
                <mesh position={[0, 1.18, 0.35]} material={TERMINAL_SCREEN_MAT}>
                  <boxGeometry args={[0.95, 0.45, 0.06]} />
                </mesh>
                <mesh position={[0, 1.18, -0.35]} material={TERMINAL_SCREEN_MAT}>
                  <boxGeometry args={[0.95, 0.45, 0.06]} />
                </mesh>
                <mesh position={[0, 0.92, 0.56]} material={CHAIR_MAT}>
                  <boxGeometry args={[0.52, 0.04, 0.2]} />
                </mesh>
                <mesh position={[0, 0.46, 1.15]} material={CHAIR_MAT}>
                  <boxGeometry args={[0.52, 0.92, 0.5]} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* ================= 4 IMPOSTOR FLOOR VENTS ================= */}
      {HUNT_VENTS.map((vent) => (
        <group key={vent.id} position={[vent.x, 0.02, vent.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={VENT_GRATE_MAT}>
            <planeGeometry args={[1.25, 1.25]} />
          </mesh>
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.62, 0.72, 4]} />
            <meshBasicMaterial color="#334155" side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* ================= 5 INTERACTIVE TASK TERMINALS ================= */}
      {HUNT_TASK_STATIONS.map((task) => {
        const isDone = completedTaskIds.includes(task.id);
        return (
          <group key={task.id} position={[task.x, 0, task.z]} rotation={[0, task.rotY, 0]}>
            <mesh position={[0, 0.7, 0]} material={DARK_METAL_MAT}>
              <boxGeometry args={[0.9, 1.4, 0.55]} />
            </mesh>
            <mesh position={[0, 1.15, 0.29]} material={TERMINAL_SCREEN_MAT}>
              <boxGeometry args={[0.68, 0.42, 0.05]} />
            </mesh>
            <mesh position={[0, 0.02, 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.45, 0.58, 24]} />
              <meshBasicMaterial
                color={isDone ? '#22c55e' : '#facc15'}
                transparent
                opacity={isDone ? 0.55 : 0.9}
                side={THREE.DoubleSide}
              />
            </mesh>
            <Html position={[0, 1.85, 0]} center distanceFactor={9.5} zIndexRange={[5, 0]}>
              <div
                className={`pointer-events-none px-2.5 py-0.5 rounded-full border text-[9px] font-bold tracking-wider uppercase whitespace-nowrap ${
                  isDone
                    ? 'bg-emerald-950/90 border-emerald-400/60 text-emerald-300'
                    : 'bg-amber-950/90 border-amber-400/75 text-amber-200'
                }`}
              >
                {isDone ? '✓ SELESAI' : `! TASK · ${task.title}`}
              </div>
            </Html>
          </group>
        );
      })}

      {/* ================= ACTIVE SABOTAGE REPAIR BEACON ================= */}
      {activeSabotage &&
        HUNT_SABOTAGE_STATIONS.filter((s) => s.type === activeSabotage.type).map((station) => (
          <group key={station.id} position={[station.x, 0, station.z]}>
            <mesh position={[0, 0.85, 0]}>
              <boxGeometry args={[0.8, 1.7, 0.5]} />
              <meshStandardMaterial color="#991b1b" emissive="#ef4444" emissiveIntensity={1.8} />
            </mesh>
            <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.65, 0.85, 28]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.9} side={THREE.DoubleSide} />
            </mesh>
            <Html position={[0, 2.0, 0]} center distanceFactor={9.5} zIndexRange={[8, 0]}>
              <div className="pointer-events-none px-2.5 py-0.5 rounded-full bg-red-950/95 border border-red-400 text-[9px] font-extrabold tracking-widest text-red-200 uppercase whitespace-nowrap animate-pulse">
                ⚠ PERBAIKI {station.label}
              </div>
            </Html>
          </group>
        ))}

      {/* ================= FALLEN BODIES (REPORTABLE) ================= */}
      {bodies.map((body) => {
        const victim = players.find((p) => p.subjectId === body.victimId);
        const color = getCharacterColorPreset(victim?.colorId, body.victimId);
        return (
          <group key={body.id} position={[body.x, 0, body.z]}>
            <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0.4]}>
              <capsuleGeometry args={[0.26, 0.62, 6, 12]} />
              <meshStandardMaterial color={color.hood} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.58, 0.72, 28]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.9} side={THREE.DoubleSide} />
            </mesh>
            <Html position={[0, 0.92, 0]} center distanceFactor={8.5} zIndexRange={[9, 0]}>
              <div className="pointer-events-none px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-400/75 text-[9px] font-bold tracking-wider text-red-200 uppercase whitespace-nowrap">
                ☠ {victim?.nickname ?? body.victimId}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

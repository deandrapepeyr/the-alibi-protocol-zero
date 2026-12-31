import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getCharacterColorPreset } from '../../config/characterColors';
import { OperativeCharacter } from '../../scene/OperativeCharacter';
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
import { getNameplateTexture, getOfficeTextures, getRoomSignTexture } from './officeTextures';
import { HuntActiveSabotage, HuntBody } from './useHuntGame';

interface HuntMap3DProps {
  completedTaskIds: string[];
  bodies: HuntBody[];
  players: LobbyPlayer[];
  activeSabotage: HuntActiveSabotage | null;
}

const WALL_HEIGHT = 3.6;

// Shared lightweight materials
const WALL_BASEBOARD_MAT = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5, metalness: 0.25 });
const CEILING_MAT = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide });
const CEILING_LIGHT_MAT = new THREE.MeshBasicMaterial({ color: '#f1f5f9' });
const CEILING_LIGHT_OFF_MAT = new THREE.MeshBasicMaterial({ color: '#111827' });
const WOOD_TABLE_MAT = new THREE.MeshStandardMaterial({ color: '#9a6b43', roughness: 0.45, metalness: 0.12 });
const MAHOGANY_MAT = new THREE.MeshStandardMaterial({ color: '#6b3e26', roughness: 0.38, metalness: 0.18 });
const LEATHER_MAT = new THREE.MeshStandardMaterial({ color: '#5c3322', roughness: 0.55, metalness: 0.1 });
const DARK_METAL_MAT = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.55 });
const CHROME_MAT = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.8 });
const CHAIR_MAT = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.58, metalness: 0.2 });
const MONITOR_BEZEL_MAT = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.45 });
const SERVER_BODY_MAT = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45, metalness: 0.55 });
const WHITE_CABINET_MAT = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4, metalness: 0.15 });
const CARDBOARD_MAT = new THREE.MeshStandardMaterial({ color: '#b48a5a', roughness: 0.85 });
const PLANT_POT_MAT = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 });
const PLANT_LEAF_MAT = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.75 });
const RED_PROP_MAT = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.3 });
const BLUE_GALLON_MAT = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.2, transparent: true, opacity: 0.8 });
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

/** Reusable realistic rolling office chair (seat + backrest + armrests + hydraulic stem + 5-star wheel base) */
function OfficeChair3D({
  position,
  rotationY = 0,
  mat = CHAIR_MAT,
}: {
  position: [number, number, number];
  rotationY?: number;
  mat?: THREE.Material;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Cushion Seat */}
      <mesh position={[0, 0.46, 0]} material={mat}>
        <boxGeometry args={[0.52, 0.08, 0.5]} />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, 0.82, 0.22]} material={mat}>
        <boxGeometry args={[0.48, 0.62, 0.08]} />
      </mesh>
      {/* Armrests */}
      <mesh position={[-0.27, 0.6, 0.02]} material={DARK_METAL_MAT}>
        <boxGeometry args={[0.05, 0.05, 0.36]} />
      </mesh>
      <mesh position={[0.27, 0.6, 0.02]} material={DARK_METAL_MAT}>
        <boxGeometry args={[0.05, 0.05, 0.36]} />
      </mesh>
      {/* Hydraulic Stem & Wheel Base */}
      <mesh position={[0, 0.25, 0]} material={CHROME_MAT}>
        <cylinderGeometry args={[0.035, 0.035, 0.38, 8]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={DARK_METAL_MAT}>
        <cylinderGeometry args={[0.26, 0.28, 0.06, 10]} />
      </mesh>
    </group>
  );
}

/** Reusable realistic PC Monitor with dark bezel, stand, keyboard & mouse */
function DesktopPC3D({
  position,
  rotationY = 0,
  screenMat,
  width = 0.78,
  height = 0.46,
}: {
  position: [number, number, number];
  rotationY?: number;
  screenMat: THREE.Material;
  width?: number;
  height?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Outer Dark Bezel */}
      <mesh position={[0, height / 2 + 0.14, 0]} material={MONITOR_BEZEL_MAT}>
        <boxGeometry args={[width + 0.06, height + 0.06, 0.05]} />
      </mesh>
      {/* Glowing Detailed Screen Panel */}
      <mesh position={[0, height / 2 + 0.14, 0.03]} material={screenMat}>
        <planeGeometry args={[width, height]} />
      </mesh>
      {/* Stand Neck & Base */}
      <mesh position={[0, 0.08, -0.02]} material={DARK_METAL_MAT}>
        <boxGeometry args={[0.08, 0.16, 0.05]} />
      </mesh>
      <mesh position={[0, 0.015, 0.02]} material={DARK_METAL_MAT}>
        <boxGeometry args={[0.28, 0.03, 0.18]} />
      </mesh>
      {/* Keyboard & Mouse in front of monitor */}
      <mesh position={[-0.06, 0.018, 0.28]} material={MONITOR_BEZEL_MAT}>
        <boxGeometry args={[0.42, 0.025, 0.15]} />
      </mesh>
      <mesh position={[0.25, 0.016, 0.28]} material={MONITOR_BEZEL_MAT}>
        <boxGeometry args={[0.07, 0.025, 0.11]} />
      </mesh>
    </group>
  );
}

/** 3D Wall-Mounted Room Signboard (occluded naturally by walls — NEVER bleeds through!) */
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
      <planeGeometry args={[2.1, 0.5]} />
    </mesh>
  );
}

/**
 * Detailed 3D "MAP: CIKUNIR TECH OFFICE"
 * Every room features realistic multi-part furniture (real tables with legs, rolling chairs,
 * detailed server racks with blades, realistic PC monitors with UI screens, pegboard with tools,
 * drone workbench, espresso/gallon/bins Pantry, luxury Owner room) + 3D wall signs (no bleed-through!).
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
    () => new THREE.MeshStandardMaterial({ map: textures.officeWall, roughness: 0.68, metalness: 0.1 }),
    [textures]
  );
  const corridorFloorMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: textures.corridorTile, roughness: 0.72, metalness: 0.12 }),
    [textures]
  );
  const serverFrontMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: textures.serverRackFront,
        emissiveMap: textures.serverRackFront,
        emissive: '#ffffff',
        emissiveIntensity: 0.35,
        roughness: 0.4,
        metalness: 0.5,
      }),
    [textures]
  );
  const cctvScreenMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: textures.cctvScreen,
      }),
    [textures]
  );
  const officeMonitorMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: textures.officeMonitorScreen,
      }),
    [textures]
  );
  const pegboardMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: textures.pegboardTools,
        roughness: 0.7,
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
            <mesh
              position={[cx, WALL_HEIGHT - 0.04, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={activeSabotage?.type === 'lights' ? CEILING_LIGHT_OFF_MAT : CEILING_LIGHT_MAT}
            >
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
            <mesh
              position={[cx, WALL_HEIGHT - 0.04, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={activeSabotage?.type === 'lights' ? CEILING_LIGHT_OFF_MAT : CEILING_LIGHT_MAT}
            >
              <planeGeometry args={[w > d ? w * 0.7 : 0.65, d > w ? d * 0.7 : 0.65]} />
            </mesh>
          </group>
        );
      })}

      {/* 3D Wall-Mounted Room Signboards above doorways (naturally occluded by walls!) */}
      <WallSignboard3D label="SERVER ROOM" position={[-20.4, 3.1, -4.85]} rotationY={0} />
      <WallSignboard3D label="WORKSHOP & CCTV" position={[-15.4, 3.1, 11.8]} rotationY={Math.PI / 2} />
      <WallSignboard3D label="MEETING ROOM" position={[-10.9, 3.1, -0.3]} rotationY={-Math.PI / 2} />
      <WallSignboard3D label="MEETING ROOM" position={[10.9, 3.1, -0.3]} rotationY={Math.PI / 2} />
      <WallSignboard3D label="PANTRY / KANTIN" position={[-10.9, 3.1, 12.2]} rotationY={-Math.PI / 2} />
      <WallSignboard3D label="PANTRY / KANTIN" position={[10.9, 3.1, 12.2]} rotationY={Math.PI / 2} />
      <WallSignboard3D label="RUANG OWNER" position={[15.4, 3.1, -11.7]} rotationY={-Math.PI / 2} />
      <WallSignboard3D label="MAIN OFFICE" position={[15.4, 3.1, -0.2]} rotationY={-Math.PI / 2} />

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

      {/* ================= HALLWAY LANDMARKS: CCTV CAMERAS, APAR & EXIT SIGN ================= */}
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

      {/* Red Fire Extinguishers (APAR) */}
      {[
        [-22.8, 0.9, -4.6],
        [11.1, 0.9, 9.6],
      ].map(([ax, ay, az], i) => (
        <group key={`apar-${i}`} position={[ax, ay, az]}>
          <mesh material={RED_PROP_MAT}>
            <cylinderGeometry args={[0.12, 0.12, 0.62, 12]} />
          </mesh>
          <mesh position={[0, 0.36, 0]} material={DARK_METAL_MAT}>
            <cylinderGeometry args={[0.04, 0.06, 0.12, 8]} />
          </mesh>
        </group>
      ))}

      {/* Glowing Green EXIT Sign in upper-right hallway */}
      <mesh position={[10.5, 3.0, -14.1]} material={EXIT_SIGN_MAT}>
        <boxGeometry args={[1.1, 0.42, 0.08]} />
      </mesh>

      {/* ================= OFFICE WALLS ================= */}
      {HUNT_WALLS.map((wall) => {
        const w = wall.maxX - wall.minX;
        const d = wall.maxZ - wall.minZ;
        const h = wall.height ?? WALL_HEIGHT;
        const cx = (wall.minX + wall.maxX) / 2;
        const cz = (wall.minZ + wall.maxZ) / 2;
        return (
          <group key={wall.id} position={[cx, 0, cz]}>
            <mesh position={[0, h / 2, 0]} material={wallMat}>
              <boxGeometry args={[w, h, d]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={WALL_BASEBOARD_MAT}>
              <boxGeometry args={[w + 0.04, 0.4, d + 0.04]} />
            </mesh>
          </group>
        );
      })}

      {/* ================= 1. CENTRAL MEETING ROOM: WOOD TABLE, 10 ROLLING CHAIRS & PROJECTOR ================= */}
      <group position={[HUNT_EMERGENCY_BUTTON.x, 0, HUNT_EMERGENCY_BUTTON.z]}>
        <mesh position={[0, 0.45, 0]} material={DARK_METAL_MAT}>
          <cylinderGeometry args={[0.75, 0.95, 0.9, 24]} />
        </mesh>
        <mesh position={[0, 0.92, 0]} material={WOOD_TABLE_MAT}>
          <cylinderGeometry args={[2.25, 2.2, 0.12, 32]} />
        </mesh>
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

        {/* 10 Realistic Rolling Office Chairs */}
        {MEETING_CHAIR_ANGLES.map((ang, i) => (
          <OfficeChair3D
            key={`mchair-${i}`}
            position={[Math.cos(ang) * 2.75, 0, Math.sin(ang) * 2.75]}
            rotationY={-ang + Math.PI / 2}
          />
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
      </group>

      {/* ================= 2. SERVER ROOM: 6 DETAILED INDIVIDUAL SERVER RACKS (WALKABLE BETWEEN!) ================= */}
      {[-13.2, -8.5].map((rz, rowIdx) =>
        [-23.4, -20.6, -17.8].map((rx, colIdx) => (
          <group key={`sr-${rowIdx}-${colIdx}`} position={[rx, 0, rz]}>
            {/* Metal Rack Cabinet Body */}
            <mesh position={[0, 1.35, 0]} material={SERVER_BODY_MAT}>
              <boxGeometry args={[1.3, 2.7, 1.0]} />
            </mesh>
            {/* Detailed Front Blade & LED Texture Panel (both front & back sides) */}
            <mesh position={[0, 1.35, 0.51]} material={serverFrontMat}>
              <planeGeometry args={[1.22, 2.58]} />
            </mesh>
            <mesh position={[0, 1.35, -0.51]} rotation={[0, Math.PI, 0]} material={serverFrontMat}>
              <planeGeometry args={[1.22, 2.58]} />
            </mesh>
          </group>
        ))
      )}
      {/* Tangled Red & Blue Network Cables on Server Room floor */}
      <mesh position={[-20.6, 0.02, -10.8]} rotation={[-Math.PI / 2, 0, 0.08]} material={CABLE_RED_MAT}>
        <planeGeometry args={[6.8, 0.12]} />
      </mesh>
      <mesh position={[-20.6, 0.02, -10.4]} rotation={[-Math.PI / 2, 0, -0.06]} material={CABLE_BLUE_MAT}>
        <planeGeometry args={[6.8, 0.12]} />
      </mesh>

      {/* ================= 3. WORKSHOP: REAL WORKBENCH WITH LEGS, DRONE, TOOL PEGBOARD & CCTV BAY + CHAIR ================= */}
      <group position={[-21.5, 0, 10.2]}>
        {/* Proper Workbench: Wooden Top + 4 Steel Legs + Lower Shelf */}
        <mesh position={[0, 0.92, 0]} material={WOOD_TABLE_MAT}>
          <boxGeometry args={[3.2, 0.1, 1.45]} />
        </mesh>
        <mesh position={[0, 0.3, 0]} material={DARK_METAL_MAT}>
          <boxGeometry args={[3.0, 0.06, 1.25]} />
        </mesh>
        {[
          [-1.48, 0.45, -0.62],
          [1.48, 0.45, -0.62],
          [-1.48, 0.45, 0.62],
          [1.48, 0.45, 0.62],
        ].map(([lx, ly, lz], i) => (
          <mesh key={`wbleg-${i}`} position={[lx, ly, lz]} material={DARK_METAL_MAT}>
            <boxGeometry args={[0.09, 0.9, 0.09]} />
          </mesh>
        ))}

        {/* Detailed White Quadcopter Drone with X-Arms & 4 Rotors */}
        <group position={[-0.45, 1.03, 0]}>
          <mesh material={WHITE_CABINET_MAT}>
            <boxGeometry args={[0.38, 0.1, 0.28]} />
          </mesh>
          <mesh rotation={[0, Math.PI / 4, 0]} material={DARK_METAL_MAT}>
            <boxGeometry args={[0.92, 0.04, 0.06]} />
          </mesh>
          <mesh rotation={[0, -Math.PI / 4, 0]} material={DARK_METAL_MAT}>
            <boxGeometry args={[0.92, 0.04, 0.06]} />
          </mesh>
          {[
            [-0.32, 0.06, -0.32],
            [0.32, 0.06, -0.32],
            [-0.32, 0.06, 0.32],
            [0.32, 0.06, 0.32],
          ].map(([rx, ry, rz], i) => (
            <mesh key={`prop-${i}`} position={[rx, ry, rz]} material={CHROME_MAT}>
              <cylinderGeometry args={[0.16, 0.16, 0.015, 14]} />
            </mesh>
          ))}
        </group>

        {/* Green Circuit Board + Soldering Iron on Workbench */}
        <mesh position={[0.75, 0.99, 0.15]} material={GREEN_BIN_MAT}>
          <boxGeometry args={[0.48, 0.03, 0.34]} />
        </mesh>
        <mesh position={[0.85, 1.02, -0.25]} rotation={[0, 0.4, 0]} material={RED_PROP_MAT}>
          <boxGeometry args={[0.34, 0.05, 0.07]} />
        </mesh>

        {/* Detailed Pegboard Tool Wall (Wrenches, Screwdrivers, Hammer, Pliers!) */}
        <mesh position={[-4.1, 1.75, -1.2]} rotation={[0, Math.PI / 2, 0]} material={pegboardMat}>
          <planeGeometry args={[3.2, 1.6]} />
        </mesh>

        {/* Cardboard Boxes */}
        <mesh position={[-3.4, 0.35, 3.4]} material={CARDBOARD_MAT}>
          <boxGeometry args={[0.75, 0.7, 0.75]} />
        </mesh>
        <mesh position={[-2.6, 0.25, 3.8]} material={CARDBOARD_MAT}>
          <boxGeometry args={[0.55, 0.5, 0.55]} />
        </mesh>

        {/* Security CCTV Desk (Real tabletop + legs + 3 Curved Monitors with live CAM grid + Rolling Chair!) */}
        <group position={[3.6, 0, -4.0]}>
          <mesh position={[0, 0.88, 0]} material={DARK_METAL_MAT}>
            <boxGeometry args={[2.7, 0.08, 1.05]} />
          </mesh>
          {[
            [-1.25, 0.44, -0.45],
            [1.25, 0.44, -0.45],
            [-1.25, 0.44, 0.45],
            [1.25, 0.44, 0.45],
          ].map(([lx, ly, lz], i) => (
            <mesh key={`cleg-${i}`} position={[lx, ly, lz]} material={CHROME_MAT}>
              <boxGeometry args={[0.07, 0.88, 0.07]} />
            </mesh>
          ))}
          <DesktopPC3D position={[0, 0.92, -0.15]} screenMat={cctvScreenMat} width={0.82} height={0.5} />
          <DesktopPC3D position={[-0.92, 0.92, 0.05]} rotationY={0.35} screenMat={cctvScreenMat} width={0.76} height={0.48} />
          <DesktopPC3D position={[0.92, 0.92, 0.05]} rotationY={-0.35} screenMat={cctvScreenMat} width={0.76} height={0.48} />
          {/* Rolling Office Chair in front of CCTV Security Desk! */}
          <OfficeChair3D position={[0, 0, 1.05]} rotationY={0} />
        </group>
      </group>

      {/* ================= 4. PANTRY / KANTIN: REAL TABLES WITH LEGS, REAL CHAIRS, FRIDGE & ESPRESSO ================= */}
      <group position={[0, 0, 9.8]}>
        {/* Kitchen Counter + Espresso Machine + Coffee Cups */}
        <mesh position={[-5.2, 0.48, -0.4]} material={WOOD_TABLE_MAT}>
          <boxGeometry args={[4.8, 0.92, 1.05]} />
        </mesh>
        <mesh position={[-5.2, 0.96, -0.4]} material={WHITE_CABINET_MAT}>
          <boxGeometry args={[4.86, 0.06, 1.1]} />
        </mesh>
        {/* Espresso Machine */}
        <mesh position={[-6.4, 1.24, -0.4]} material={DARK_METAL_MAT}>
          <boxGeometry args={[0.68, 0.52, 0.5]} />
        </mesh>
        <mesh position={[-6.4, 1.38, -0.14]} material={CHROME_MAT}>
          <boxGeometry args={[0.52, 0.14, 0.04]} />
        </mesh>
        {/* 3 Color-Coded Recycling Bins with Dark Open Lids */}
        {[
          { x: 1.4, mat: BLUE_BIN_MAT },
          { x: 2.1, mat: YELLOW_BIN_MAT },
          { x: 2.8, mat: GREEN_BIN_MAT },
        ].map((bin, i) => (
          <group key={`bin-${i}`} position={[bin.x, 0, -0.4]}>
            <mesh position={[0, 0.4, 0]} material={bin.mat}>
              <boxGeometry args={[0.54, 0.8, 0.52]} />
            </mesh>
            <mesh position={[0, 0.82, 0]} material={CHAIR_MAT}>
              <boxGeometry args={[0.58, 0.05, 0.56]} />
            </mesh>
          </group>
        ))}
        {/* Water Dispenser with Taps & Blue Gallon Jug */}
        <mesh position={[4.1, 0.52, -0.4]} material={WHITE_CABINET_MAT}>
          <boxGeometry args={[0.56, 1.04, 0.56]} />
        </mesh>
        <mesh position={[4.02, 0.82, -0.11]} material={RED_PROP_MAT}>
          <boxGeometry args={[0.06, 0.08, 0.05]} />
        </mesh>
        <mesh position={[4.18, 0.82, -0.11]} material={BLUE_BIN_MAT}>
          <boxGeometry args={[0.06, 0.08, 0.05]} />
        </mesh>
        <mesh position={[4.1, 1.34, -0.4]} material={BLUE_GALLON_MAT}>
          <cylinderGeometry args={[0.24, 0.24, 0.58, 14]} />
        </mesh>
        {/* White Double-Door Fridge with Metallic Handles */}
        <group position={[5.8, 0, -0.35]}>
          <mesh position={[0, 1.05, 0]} material={WHITE_CABINET_MAT}>
            <boxGeometry args={[1.22, 2.1, 1.05]} />
          </mesh>
          <mesh position={[0, 1.38, 0.53]} material={DARK_METAL_MAT}>
            <boxGeometry args={[1.2, 0.03, 0.02]} />
          </mesh>
          <mesh position={[-0.48, 1.65, 0.55]} material={CHROME_MAT}>
            <boxGeometry args={[0.04, 0.35, 0.05]} />
          </mesh>
          <mesh position={[-0.48, 1.05, 0.55]} material={CHROME_MAT}>
            <boxGeometry args={[0.04, 0.45, 0.05]} />
          </mesh>
        </group>

        {/* 2 Realistic Wooden Dining Tables (tabletop + 4 legs + 4 proper dining chairs!) */}
        {[-3.4, 3.4].map((tx, idx) => (
          <group key={`dtable-${idx}`} position={[tx, 0, 4.4]}>
            <mesh position={[0, 0.82, 0]} material={WOOD_TABLE_MAT}>
              <boxGeometry args={[2.2, 0.09, 1.35]} />
            </mesh>
            {[
              [-0.98, 0.41, -0.56],
              [0.98, 0.41, -0.56],
              [-0.98, 0.41, 0.56],
              [0.98, 0.41, 0.56],
            ].map(([lx, ly, lz], i) => (
              <mesh key={`dtleg-${i}`} position={[lx, ly, lz]} material={DARK_METAL_MAT}>
                <boxGeometry args={[0.07, 0.82, 0.07]} />
              </mesh>
            ))}
            {[-0.6, 0.6].map((cx, j) => (
              <group key={`dchair-${j}`}>
                <OfficeChair3D position={[cx, 0, -0.95]} rotationY={Math.PI} />
                <OfficeChair3D position={[cx, 0, 0.95]} rotationY={0} />
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* ================= 5. RUANG OWNER / DIREKSI: MAHOGANY DESK, LAMP, SAFE, PAINTING & SOFA ================= */}
      <group position={[20.8, 0, -12.0]}>
        <mesh position={[0, 0.02, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.2, 4.4]} />
          <meshStandardMaterial color="#8c2d2d" roughness={0.85} />
        </mesh>
        {/* Grand Mahogany Executive Desk + Desktop PC + Banker Lamp */}
        <mesh position={[0, 0.46, -0.5]} material={MAHOGANY_MAT}>
          <boxGeometry args={[3.5, 0.92, 1.45]} />
        </mesh>
        <DesktopPC3D position={[0.25, 0.92, -0.5]} rotationY={Math.PI} screenMat={officeMonitorMat} width={0.72} height={0.42} />
        <mesh position={[-1.15, 1.04, -0.5]} material={GOLD_FRAME_MAT}>
          <cylinderGeometry args={[0.08, 0.14, 0.24, 10]} />
        </mesh>
        <mesh position={[-1.15, 1.2, -0.5]}>
          <coneGeometry args={[0.22, 0.18, 12]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={1.6} />
        </mesh>
        <OfficeChair3D position={[0, 0, -1.65]} rotationY={Math.PI} mat={LEATHER_MAT} />
        {/* Heavy Grey Steel Combination Safe */}
        <group position={[-3.6, 0.78, -3.9]}>
          <mesh material={DARK_METAL_MAT}>
            <boxGeometry args={[1.45, 1.56, 1.2]} />
          </mesh>
          <mesh position={[0, 0.1, 0.62]} rotation={[Math.PI / 2, 0, 0]} material={GOLD_FRAME_MAT}>
            <cylinderGeometry args={[0.18, 0.18, 0.06, 14]} />
          </mesh>
        </group>
        {/* Framed Painting */}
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
        <group position={[3.6, 0, 1.4]}>
          <mesh position={[0, 0.3, 0]} material={LEATHER_MAT}>
            <boxGeometry args={[1.15, 0.45, 2.9]} />
          </mesh>
          <mesh position={[0.45, 0.68, 0]} material={LEATHER_MAT}>
            <boxGeometry args={[0.28, 0.65, 2.9]} />
          </mesh>
        </group>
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

      {/* ================= 6. MAIN OFFICE: REAL CUBICLE DESKS, DETAILED PCs, ROLLING CHAIRS & PHOTOCOPIER ================= */}
      <group position={[20.8, 0, 6.2]}>
        {/* Commercial White Photocopier with Dark Scanner Lid & Paper Trays */}
        <group position={[-3.2, 0, -7.2]}>
          <mesh position={[0, 0.56, 0]} material={WHITE_CABINET_MAT}>
            <boxGeometry args={[1.65, 1.12, 1.35]} />
          </mesh>
          <mesh position={[0, 1.18, 0]} material={DARK_METAL_MAT}>
            <boxGeometry args={[1.55, 0.12, 1.25]} />
          </mesh>
          <mesh position={[0.55, 1.15, 0.7]} material={TERMINAL_SCREEN_MAT}>
            <boxGeometry args={[0.35, 0.12, 0.08]} />
          </mesh>
        </group>

        {/* Tall Grey Filing Cabinets with Drawer Handles */}
        {[0.5, 1.7, 2.9].map((fx, i) => (
          <group key={`fcab-${i}`} position={[fx, 0, -8.8]}>
            <mesh position={[0, 0.95, 0]} material={DARK_METAL_MAT}>
              <boxGeometry args={[0.92, 1.9, 0.75]} />
            </mesh>
            {[0.4, 0.95, 1.5].map((hy, j) => (
              <mesh key={`fh-${j}`} position={[0, hy, 0.39]} material={CHROME_MAT}>
                <boxGeometry args={[0.35, 0.04, 0.04]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* 2 Rows of Realistic Partitioned Office Cubicles (legs + desktop PCs + rolling chairs on BOTH sides!) */}
        {[-2.2, 3.0].map((dz, idx) => (
          <group key={`cubicle-${idx}`} position={[1.2, 0, dz]}>
            {/* Desk Surface */}
            <mesh position={[0, 0.84, 0]} material={WOOD_TABLE_MAT}>
              <boxGeometry args={[4.75, 0.08, 1.65]} />
            </mesh>
            {/* Desk Metal Legs */}
            {[
              [-2.28, 0.42, -0.75],
              [2.28, 0.42, -0.75],
              [-2.28, 0.42, 0.75],
              [2.28, 0.42, 0.75],
              [0, 0.42, 0],
            ].map(([lx, ly, lz], i) => (
              <mesh key={`cubleg-${i}`} position={[lx, ly, lz]} material={DARK_METAL_MAT}>
                <boxGeometry args={[0.08, 0.84, 0.08]} />
              </mesh>
            ))}
            {/* Center Privacy Partition */}
            <mesh position={[0, 1.18, 0]} material={DARK_METAL_MAT}>
              <boxGeometry args={[4.75, 0.62, 0.08]} />
            </mesh>
            {/* Detailed Desktop PCs + Rolling Chairs on BOTH Front & Back sides */}
            {[-1.25, 1.25].map((mx, j) => (
              <group key={`ws-${j}`} position={[mx, 0, 0]}>
                <DesktopPC3D position={[0, 0.88, 0.25]} rotationY={0} screenMat={officeMonitorMat} />
                <OfficeChair3D position={[0, 0, 1.22]} rotationY={0} />
                <DesktopPC3D position={[0, 0.88, -0.25]} rotationY={Math.PI} screenMat={officeMonitorMat} />
                <OfficeChair3D position={[0, 0, -1.22]} rotationY={Math.PI} />
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* ================= FLOOR VENTS ================= */}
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

      {/* ================= 5 INTERACTIVE TASK BEACON RINGS (DIRECTLY ON REAL ROOM OBJECTS!) ================= */}
      {HUNT_TASK_STATIONS.map((task) => {
        const isDone = completedTaskIds.includes(task.id);
        return (
          <group key={task.id} position={[task.x, 0.025, task.z]}>
            {/* Glowing floor interaction ring wrapping the actual Server Rack / Drone Bench / Espresso / Safe / Copier */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.05, 1.24, 32]} />
              <meshBasicMaterial
                color={isDone ? '#22c55e' : '#facc15'}
                transparent
                opacity={isDone ? 0.4 : 0.85}
                side={THREE.DoubleSide}
              />
            </mesh>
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

      {/* ================= FALLEN BODIES (Real Fallen Operative Model + Report Ring + Depth-tested Sprite Label!) ================= */}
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
            {/* Real 3D Operative Character fallen flat on the floor with victim's exact suit color */}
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

            {/* Dark crimson floor stain beneath fallen body */}
            <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.78, 24]} />
              <meshBasicMaterial color="#7f1d1d" transparent opacity={0.72} />
            </mesh>

            {/* Reportable crimson outline ring */}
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

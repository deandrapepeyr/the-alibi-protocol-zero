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

interface HuntMap3DProps {
  completedTaskIds: string[];
  bodies: HuntBody[];
  players: LobbyPlayer[];
  activeSabotage: HuntActiveSabotage | null;
}

const WALL_HEIGHT = 3.6;

// Bright, clean modern tech-office palette matching "MAP: CIKUNIR TECH OFFICE"
const WALL_MAT = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  roughness: 0.65,
  metalness: 0.12,
});

const WALL_BASEBOARD_MAT = new THREE.MeshStandardMaterial({
  color: '#475569',
  roughness: 0.5,
  metalness: 0.25,
});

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

const CEILING_LIGHT_MAT = new THREE.MeshBasicMaterial({
  color: '#f8fafc',
});

const CORRIDOR_FLOOR_MAT = new THREE.MeshStandardMaterial({
  color: '#94a3b8',
  roughness: 0.72,
  metalness: 0.12,
});

const WOOD_TABLE_MAT = new THREE.MeshStandardMaterial({
  color: '#9a6b43',
  roughness: 0.45,
  metalness: 0.15,
});

const DARK_METAL_MAT = new THREE.MeshStandardMaterial({
  color: '#334155',
  roughness: 0.42,
  metalness: 0.55,
});

const SERVER_RACK_MAT = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  roughness: 0.4,
  metalness: 0.6,
});

const WHITE_CABINET_MAT = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  roughness: 0.4,
  metalness: 0.15,
});

const TERMINAL_SCREEN_MAT = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#0ea5e9',
  emissiveIntensity: 1.35,
  roughness: 0.2,
});

const VENT_GRATE_MAT = new THREE.MeshStandardMaterial({
  color: '#64748b',
  roughness: 0.35,
  metalness: 0.75,
});

const HAZARD_STRIPE_MAT = new THREE.MeshBasicMaterial({
  color: '#eab308',
});

/**
 * 3D CIKUNIR TECH OFFICE Map:
 * - Bright, clean modern tech-office interior (clearly visible on mobile & desktop!)
 * - 360° Ring Corridor surrounding the glass-walled Meeting Room
 * - Distinct landmarks in every room: Server Racks, Workshop + CCTV, Pantry Kitchen,
 *   Owner's Luxury Office + Safe + Rug, Main Office Cubicles, and 4 Floor Vents!
 */
export function HuntMap3D({
  completedTaskIds,
  bodies,
  players,
  activeSabotage,
}: HuntMap3DProps) {
  const emergencyMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const floorMats = useMemo(() => {
    const map: Record<string, THREE.MeshStandardMaterial> = {};
    for (const room of HUNT_ROOMS) {
      map[room.id] = new THREE.MeshStandardMaterial({
        color: room.floorColor,
        roughness: 0.75,
        metalness: 0.1,
      });
    }
    return map;
  }, []);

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
            <mesh
              position={[cx, 0, cz]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={floorMats[room.id]}
            >
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh
              position={[cx, WALL_HEIGHT, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={CEILING_MAT}
            >
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh
              position={[cx, WALL_HEIGHT - 0.04, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={CEILING_LIGHT_MAT}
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
            <mesh
              position={[cx, 0, cz]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={CORRIDOR_FLOOR_MAT}
            >
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh
              position={[cx, WALL_HEIGHT, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={CEILING_MAT}
            >
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh
              position={[cx, WALL_HEIGHT - 0.04, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={CEILING_LIGHT_MAT}
            >
              <planeGeometry args={[w > d ? w * 0.7 : 0.65, d > w ? d * 0.7 : 0.65]} />
            </mesh>
          </group>
        );
      })}

      {/* Yellow Corridor Threshold Stripes (matching Cikunir Tech Office style) */}
      {[
        [-13.0, -9.5, 4.4, 0.28],
        [13.0, -9.5, 4.4, 0.28],
        [-13.0, 5.0, 4.4, 0.28],
        [13.0, 5.0, 4.4, 0.28],
      ].map(([x, z, w, d], i) => (
        <mesh
          key={`hazard-${i}`}
          position={[x, 0.015, z]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={HAZARD_STRIPE_MAT}
        >
          <planeGeometry args={[w, d]} />
        </mesh>
      ))}

      {/* ================= OFFICE WALLS & MEETING ROOM GLASS ================= */}
      {HUNT_WALLS.map((wall) => {
        const w = wall.maxX - wall.minX;
        const d = wall.maxZ - wall.minZ;
        const h = wall.height ?? WALL_HEIGHT;
        const cx = (wall.minX + wall.maxX) / 2;
        const cz = (wall.minZ + wall.maxZ) / 2;
        return (
          <group key={wall.id} position={[cx, 0, cz]}>
            <mesh
              position={[0, h / 2, 0]}
              material={wall.isGlass ? GLASS_WALL_MAT : WALL_MAT}
            >
              <boxGeometry args={[w, h, d]} />
            </mesh>
            {/* Dark slate trim baseboard & top rail for crisp architectural depth */}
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

      {/* ================= 1. CENTRAL MEETING ROOM: WOOD TABLE + EMERGENCY BUTTON ================= */}
      <group position={[HUNT_EMERGENCY_BUTTON.x, 0, HUNT_EMERGENCY_BUTTON.z]}>
        <mesh position={[0, 0.45, 0]} material={DARK_METAL_MAT}>
          <cylinderGeometry args={[0.9, 1.1, 0.9, 24]} />
        </mesh>
        <mesh position={[0, 0.92, 0]} material={WOOD_TABLE_MAT}>
          <cylinderGeometry args={[2.25, 2.2, 0.14, 32]} />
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
        <Html position={[0, 1.9, 0]} center distanceFactor={10} zIndexRange={[5, 0]}>
          <div className="pointer-events-none px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-400/70 text-[9px] font-bold tracking-widest text-red-200 uppercase whitespace-nowrap">
            EMERGENCY BUTTON
          </div>
        </Html>
      </group>

      {/* ================= 2. SERVER ROOM RACKS (North-West) ================= */}
      {[-23.2, -20.5, -17.8].map((rx, idx) => (
        <group key={`sr-rack-${idx}`} position={[rx, 0, -12.5]}>
          <mesh position={[0, 1.35, 0]} material={SERVER_RACK_MAT}>
            <boxGeometry args={[1.35, 2.7, 1.1]} />
          </mesh>
          <mesh position={[0, 1.9, 0.57]}>
            <boxGeometry args={[0.9, 0.1, 0.03]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[0, 1.45, 0.57]}>
            <boxGeometry args={[0.9, 0.1, 0.03]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>
          <mesh position={[0, 1.0, 0.57]}>
            <boxGeometry args={[0.9, 0.1, 0.03]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      ))}

      {/* ================= 3. WORKSHOP BENCH & CCTV MONITORS (South-West) ================= */}
      <group position={[-21.5, 0, 10.0]}>
        {/* Wooden workbench */}
        <mesh position={[0, 0.48, 0]} material={WOOD_TABLE_MAT}>
          <boxGeometry args={[3.2, 0.95, 1.4]} />
        </mesh>
        {/* CCTV desk & glowing screens */}
        <mesh position={[3.6, 0.48, -3.5]} material={DARK_METAL_MAT}>
          <boxGeometry args={[2.4, 0.95, 1.0]} />
        </mesh>
        <mesh position={[3.6, 1.35, -3.6]} material={TERMINAL_SCREEN_MAT}>
          <boxGeometry args={[1.8, 0.65, 0.1]} />
        </mesh>
      </group>

      {/* ================= 4. PANTRY / KANTIN COUNTERS & DINING TABLES (South) ================= */}
      <group position={[0, 0, 10.0]}>
        {/* Kitchen counter */}
        <mesh position={[-4.2, 0.48, -0.5]} material={WOOD_TABLE_MAT}>
          <boxGeometry args={[4.5, 0.96, 1.1]} />
        </mesh>
        {/* Fridge */}
        <mesh position={[5.6, 1.05, -0.4]} material={WHITE_CABINET_MAT}>
          <boxGeometry args={[1.2, 2.1, 1.1]} />
        </mesh>
        {/* 2 Dining tables */}
        <mesh position={[-3.2, 0.45, 4.4]} material={WOOD_TABLE_MAT}>
          <boxGeometry args={[2.2, 0.9, 1.4]} />
        </mesh>
        <mesh position={[3.2, 0.45, 4.4]} material={WOOD_TABLE_MAT}>
          <boxGeometry args={[2.2, 0.9, 1.4]} />
        </mesh>
      </group>

      {/* ================= 5. RUANG OWNER / DIREKSI (North-East) ================= */}
      <group position={[20.8, 0, -12.0]}>
        {/* Red-Gold Executive Rug */}
        <mesh position={[0, 0.02, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.8, 4.2]} />
          <meshStandardMaterial color="#8c2d2d" roughness={0.85} />
        </mesh>
        {/* Executive Wood Desk */}
        <mesh position={[0, 0.48, -0.4]} material={WOOD_TABLE_MAT}>
          <boxGeometry args={[3.4, 0.95, 1.4]} />
        </mesh>
        {/* Heavy Steel Safe in corner */}
        <mesh position={[-3.6, 0.75, -3.8]} material={DARK_METAL_MAT}>
          <boxGeometry args={[1.4, 1.5, 1.2]} />
        </mesh>
      </group>

      {/* ================= 6. MAIN OFFICE CUBICLES & PHOTOCOPIER (South-East) ================= */}
      <group position={[20.8, 0, 6.0]}>
        {/* Photocopier near top-left of Main Office */}
        <mesh position={[-3.2, 0.65, -7.2]} material={WHITE_CABINET_MAT}>
          <boxGeometry args={[1.6, 1.3, 1.4]} />
        </mesh>
        {/* 2 Rows of Office Cubicle Desks */}
        {[-2.2, 3.2].map((dz, idx) => (
          <group key={`cubicle-${idx}`} position={[1.4, 0, dz]}>
            <mesh position={[0, 0.45, 0]} material={WOOD_TABLE_MAT}>
              <boxGeometry args={[4.4, 0.9, 1.6]} />
            </mesh>
            <mesh position={[0, 1.15, 0]} material={DARK_METAL_MAT}>
              <boxGeometry args={[4.4, 0.65, 0.12]} />
            </mesh>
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

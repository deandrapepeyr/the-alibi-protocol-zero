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
  HUNT_WALLS,
} from './mapConfig';
import { HuntActiveSabotage, HuntBody } from './useHuntGame';

interface HuntMap3DProps {
  completedTaskIds: string[];
  bodies: HuntBody[];
  players: LobbyPlayer[];
  activeSabotage: HuntActiveSabotage | null;
}

const WALL_HEIGHT = 3.8;

// Crisp, high-visibility sci-fi architectural palette (NEVER pitch black!)
const WALL_MAT = new THREE.MeshStandardMaterial({
  color: '#46526b',
  roughness: 0.62,
  metalness: 0.22,
});

const WALL_BASEBOARD_MAT = new THREE.MeshStandardMaterial({
  color: '#2b3346',
  roughness: 0.5,
  metalness: 0.35,
});

const GLASS_WALL_MAT = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  roughness: 0.12,
  metalness: 0.4,
  transparent: true,
  opacity: 0.28,
});

const CEILING_MAT = new THREE.MeshStandardMaterial({
  color: '#283145',
  roughness: 0.85,
  metalness: 0.15,
  side: THREE.DoubleSide,
});

const CEILING_LIGHT_MAT = new THREE.MeshBasicMaterial({
  color: '#e2ecff',
});

const CORRIDOR_FLOOR_MAT = new THREE.MeshStandardMaterial({
  color: '#313a4f',
  roughness: 0.72,
  metalness: 0.18,
});

const TABLE_MAT = new THREE.MeshStandardMaterial({
  color: '#222b3e',
  roughness: 0.28,
  metalness: 0.55,
});

const METAL_PROP_MAT = new THREE.MeshStandardMaterial({
  color: '#38445c',
  roughness: 0.42,
  metalness: 0.58,
});

const TERMINAL_SCREEN_MAT = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#0ea5e9',
  emissiveIntensity: 1.4,
  roughness: 0.2,
});

/**
 * Bright, spacious, high-contrast 3D Multi-Room First-Person Station Map (52m × 52m).
 * Every room has distinct color-coded flooring, ceiling light panels, wall trims,
 * and landmarks so players ALWAYS know where they are in First-Person POV!
 */
export function HuntMap3D({
  completedTaskIds,
  bodies,
  players,
  activeSabotage,
}: HuntMap3DProps) {
  const emergencyMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coreRingRef = useRef<THREE.Mesh>(null);

  const floorMats = useMemo(() => {
    const map: Record<string, THREE.MeshStandardMaterial> = {};
    for (const room of HUNT_ROOMS) {
      map[room.id] = new THREE.MeshStandardMaterial({
        color: room.floorColor,
        roughness: 0.74,
        metalness: 0.15,
      });
    }
    return map;
  }, []);

  const roomAccentMats = useMemo(() => {
    const map: Record<string, THREE.MeshBasicMaterial> = {};
    for (const room of HUNT_ROOMS) {
      map[room.id] = new THREE.MeshBasicMaterial({
        color: room.accentColor,
      });
    }
    return map;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (emergencyMatRef.current) {
      emergencyMatRef.current.emissiveIntensity = 1.2 + Math.sin(t * 3.5) * 0.45;
    }
    if (coreRingRef.current) {
      coreRingRef.current.rotation.y = t * 0.9;
    }
  });

  return (
    <group name="hunt-station-map">
      {/* ================= 6 ROOM FLOORS, CEILINGS & LIGHT PANELS ================= */}
      {HUNT_ROOMS.map((room) => {
        const w = room.maxX - room.minX;
        const d = room.maxZ - room.minZ;
        const cx = (room.minX + room.maxX) / 2;
        const cz = (room.minZ + room.maxZ) / 2;
        return (
          <group key={room.id}>
            {/* Bright Distinct Room Floor */}
            <mesh
              position={[cx, 0, cz]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={floorMats[room.id]}
            >
              <planeGeometry args={[w, d]} />
            </mesh>

            {/* Ceiling */}
            <mesh
              position={[cx, WALL_HEIGHT, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={CEILING_MAT}
            >
              <planeGeometry args={[w, d]} />
            </mesh>

            {/* Luminous Overhead Ceiling Light Panel */}
            <mesh
              position={[cx, WALL_HEIGHT - 0.04, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={CEILING_LIGHT_MAT}
            >
              <planeGeometry args={[Math.min(4.8, w * 0.36), Math.min(2.4, d * 0.24)]} />
            </mesh>

            {/* Bright Color-Coded Floor Accent Strips */}
            <mesh
              position={[cx, 0.015, room.minZ + 0.6]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={roomAccentMats[room.id]}
            >
              <planeGeometry args={[Math.max(2, w - 2.2), 0.12]} />
            </mesh>
            <mesh
              position={[cx, 0.015, room.maxZ - 0.6]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={roomAccentMats[room.id]}
            >
              <planeGeometry args={[Math.max(2, w - 2.2), 0.12]} />
            </mesh>
          </group>
        );
      })}

      {/* ================= CONNECTING CORRIDOR FLOORS & CEILINGS ================= */}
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
            {/* Corridor Guiding Light Strip on Ceiling */}
            <mesh
              position={[cx, WALL_HEIGHT - 0.04, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={CEILING_LIGHT_MAT}
            >
              <planeGeometry args={[w > d ? w * 0.65 : 0.45, d > w ? d * 0.65 : 0.45]} />
            </mesh>
          </group>
        );
      })}

      {/* ================= FULL-HEIGHT ARCHITECTURAL WALLS ================= */}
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
            {/* Crisp dark steel baseboard along bottom for strong floor/wall depth contrast */}
            {!wall.isGlass && (
              <mesh position={[0, 0.22, 0]} material={WALL_BASEBOARD_MAT}>
                <boxGeometry args={[w + 0.04, 0.44, d + 0.04]} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* ================= CENTRAL MEETING TABLE + EMERGENCY BUTTON ================= */}
      <group position={[HUNT_EMERGENCY_BUTTON.x, 0, HUNT_EMERGENCY_BUTTON.z]}>
        <mesh position={[0, 0.45, 0]} material={METAL_PROP_MAT}>
          <cylinderGeometry args={[0.7, 0.9, 0.9, 24]} />
        </mesh>
        <mesh position={[0, 0.92, 0]} material={TABLE_MAT}>
          <cylinderGeometry args={[2.0, 1.92, 0.12, 32]} />
        </mesh>
        <mesh position={[0, 0.985, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.0, 0.035, 10, 40]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
        <mesh position={[0, 1.02, 0]} material={METAL_PROP_MAT}>
          <boxGeometry args={[0.62, 0.1, 0.62]} />
        </mesh>
        <mesh position={[0, 1.11, 0]}>
          <cylinderGeometry args={[0.2, 0.22, 0.1, 20]} />
          <meshStandardMaterial
            ref={emergencyMatRef}
            color="#ef4444"
            emissive="#dc2626"
            emissiveIntensity={1.5}
            roughness={0.25}
          />
        </mesh>
        <Html position={[0, 1.85, 0]} center distanceFactor={10} zIndexRange={[5, 0]}>
          <div className="pointer-events-none px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-400/60 text-[9px] font-bold tracking-widest text-red-200 uppercase whitespace-nowrap">
            EMERGENCY MEETING
          </div>
        </Html>
      </group>

      {/* ================= POWER CORE REACTOR PILLAR (West Room) ================= */}
      <group position={[-19.5, 0, 0]}>
        <mesh position={[0, 1.9, 0]} material={METAL_PROP_MAT}>
          <cylinderGeometry args={[1.1, 1.28, 3.8, 22]} />
        </mesh>
        <mesh position={[0, 1.75, 0]}>
          <cylinderGeometry args={[1.16, 1.16, 0.85, 22]} />
          <meshStandardMaterial
            color="#fb923c"
            emissive="#f97316"
            emissiveIntensity={1.5}
            roughness={0.2}
          />
        </mesh>
        <mesh ref={coreRingRef} position={[0, 1.75, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.5, 0.05, 10, 32]} />
          <meshBasicMaterial color="#fdba74" />
        </mesh>
      </group>

      {/* ================= SERVER RACKS (North Room) ================= */}
      {[-6.5, -3.5, 3.5, 6.5].map((sx, idx) => (
        <group key={`rack-${idx}`} position={[sx, 0, -22.5]}>
          <mesh position={[0, 1.35, 0]} material={METAL_PROP_MAT}>
            <boxGeometry args={[1.2, 2.7, 0.85]} />
          </mesh>
          <mesh position={[0, 1.75, 0.44]}>
            <boxGeometry args={[0.82, 0.1, 0.03]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[0, 1.35, 0.44]}>
            <boxGeometry args={[0.82, 0.1, 0.03]} />
            <meshBasicMaterial color="#34d399" />
          </mesh>
        </group>
      ))}

      {/* ================= SECURITY MONITORS (East Room) ================= */}
      <group position={[23.2, 0, -5.2]}>
        <mesh position={[0, 0.5, 0]} material={METAL_PROP_MAT}>
          <boxGeometry args={[0.9, 1.0, 4.2]} />
        </mesh>
        <mesh position={[-0.25, 1.5, 0]}>
          <boxGeometry args={[0.1, 0.85, 3.4]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>
      </group>

      {/* ================= VIP LOUNGE SOFAS (South-West Room) ================= */}
      <group position={[-12, 0, 18.5]}>
        <mesh position={[0, 0.35, 0]} material={METAL_PROP_MAT}>
          <boxGeometry args={[4.4, 0.7, 1.3]} />
        </mesh>
        <mesh position={[0, 0.75, -0.5]} material={WALL_BASEBOARD_MAT}>
          <boxGeometry args={[4.4, 0.6, 0.3]} />
        </mesh>
      </group>

      {/* ================= 5 INTERACTIVE TASK TERMINALS ================= */}
      {HUNT_TASK_STATIONS.map((task) => {
        const isDone = completedTaskIds.includes(task.id);
        return (
          <group key={task.id} position={[task.x, 0, task.z]} rotation={[0, task.rotY, 0]}>
            <mesh position={[0, 0.7, 0]} material={METAL_PROP_MAT}>
              <boxGeometry args={[0.9, 1.4, 0.55]} />
            </mesh>
            <mesh position={[0, 1.15, 0.29]} material={TERMINAL_SCREEN_MAT}>
              <boxGeometry args={[0.68, 0.42, 0.05]} />
            </mesh>
            <mesh position={[0, 0.02, 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.45, 0.56, 24]} />
              <meshBasicMaterial
                color={isDone ? '#34d399' : '#fbbf24'}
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
                    : 'bg-amber-950/90 border-amber-400/70 text-amber-200'
                }`}
              >
                {isDone ? '✓ SELESAI' : `TASK · ${task.title}`}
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
              <meshStandardMaterial
                color="#991b1b"
                emissive="#ef4444"
                emissiveIntensity={1.8}
              />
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

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  HUNT_EMERGENCY_BUTTON,
  HUNT_ROOMS,
  HUNT_SABOTAGE_STATIONS,
  HUNT_TASK_STATIONS,
  HUNT_WALLS,
} from './mapConfig';
import { HuntActiveSabotage, HuntBody } from './useHuntGame';
import { getCharacterColorPreset } from '../../config/characterColors';
import { LobbyPlayer } from '../../types/game';

interface HuntMap3DProps {
  completedTaskIds: string[];
  bodies: HuntBody[];
  players: LobbyPlayer[];
  activeSabotage: HuntActiveSabotage | null;
}

const WALL_HEIGHT = 2.65;

const WALL_MAT = new THREE.MeshStandardMaterial({
  color: '#171c28',
  roughness: 0.62,
  metalness: 0.28,
});

const GLASS_WALL_MAT = new THREE.MeshStandardMaterial({
  color: '#122038',
  roughness: 0.15,
  metalness: 0.55,
  transparent: true,
  opacity: 0.35,
});

const TRIM_TOP_MAT = new THREE.MeshStandardMaterial({
  color: '#2b3347',
  roughness: 0.38,
  metalness: 0.65,
});

const TABLE_MAT = new THREE.MeshStandardMaterial({
  color: '#111622',
  roughness: 0.22,
  metalness: 0.65,
});

const METAL_PROP_MAT = new THREE.MeshStandardMaterial({
  color: '#1e2536',
  roughness: 0.36,
  metalness: 0.72,
});

const TERMINAL_SCREEN_MAT = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#0ea5e9',
  emissiveIntensity: 1.5,
  roughness: 0.2,
});

/**
 * Lightweight, high-contrast 3D Multi-Room Station Map for Protocol Hunt.
 * Uses shared materials and emissive accents (zero excessive dynamic pointLights)
 * so it runs smoothly at 60 FPS on both mobile & desktop.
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
        roughness: 0.78,
        metalness: 0.18,
      });
    }
    return map;
  }, []);

  const roomAccentMats = useMemo(() => {
    const map: Record<string, THREE.MeshBasicMaterial> = {};
    for (const room of HUNT_ROOMS) {
      map[room.id] = new THREE.MeshBasicMaterial({
        color: room.accentColor,
        transparent: true,
        opacity: 0.65,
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
      {/* Room Floors & Glowing Perimeter Floor Strips */}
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
            {/* Subtle neon floor border marking room identity */}
            <mesh
              position={[cx, 0.012, room.minZ + 0.35]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={roomAccentMats[room.id]}
            >
              <planeGeometry args={[Math.max(1.2, w - 1.4), 0.06]} />
            </mesh>
            <mesh
              position={[cx, 0.012, room.maxZ - 0.35]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={roomAccentMats[room.id]}
            >
              <planeGeometry args={[Math.max(1.2, w - 1.4), 0.06]} />
            </mesh>
          </group>
        );
      })}

      {/* Architectural Walls (low height 2.65m so third-person elevated camera sees clearly inside rooms) */}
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
            <mesh position={[0, h + 0.04, 0]} material={TRIM_TOP_MAT}>
              <boxGeometry args={[w + 0.04, 0.08, d + 0.04]} />
            </mesh>
          </group>
        );
      })}

      {/* ================= CENTRAL MEETING TABLE + EMERGENCY BUTTON ================= */}
      <group position={[HUNT_EMERGENCY_BUTTON.x, 0, HUNT_EMERGENCY_BUTTON.z]}>
        {/* Pedestal */}
        <mesh position={[0, 0.44, 0]} material={METAL_PROP_MAT}>
          <cylinderGeometry args={[0.55, 0.72, 0.88, 24]} />
        </mesh>
        {/* Circular Obsidian Table Top */}
        <mesh position={[0, 0.9, 0]} material={TABLE_MAT}>
          <cylinderGeometry args={[1.55, 1.5, 0.1, 32]} />
        </mesh>
        {/* Gold Table Rim */}
        <mesh position={[0, 0.955, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.55, 0.025, 10, 40]} />
          <meshBasicMaterial color="#f5b951" />
        </mesh>
        {/* Emergency Red Button Housing */}
        <mesh position={[0, 0.98, 0]} material={METAL_PROP_MAT}>
          <boxGeometry args={[0.48, 0.08, 0.48]} />
        </mesh>
        <mesh position={[0, 1.05, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.09, 20]} />
          <meshStandardMaterial
            ref={emergencyMatRef}
            color="#ef4444"
            emissive="#dc2626"
            emissiveIntensity={1.5}
            roughness={0.25}
          />
        </mesh>
        <Html position={[0, 1.65, 0]} center distanceFactor={9} zIndexRange={[5, 0]}>
          <div className="pointer-events-none px-2 py-0.5 rounded-full bg-red-950/85 border border-red-400/50 text-[8px] font-bold tracking-widest text-red-200 uppercase whitespace-nowrap">
            EMERGENCY MEETING
          </div>
        </Html>
      </group>

      {/* ================= POWER CORE REACTOR PILLAR (West Room) ================= */}
      <group position={[-9.2, 0, 0]}>
        <mesh position={[0, 1.25, 0]} material={METAL_PROP_MAT}>
          <cylinderGeometry args={[0.78, 0.9, 2.5, 20]} />
        </mesh>
        <mesh position={[0, 1.25, 0]}>
          <cylinderGeometry args={[0.82, 0.82, 0.55, 20]} />
          <meshStandardMaterial
            color="#fb923c"
            emissive="#f97316"
            emissiveIntensity={1.4}
            roughness={0.2}
          />
        </mesh>
        <mesh ref={coreRingRef} position={[0, 1.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.05, 0.035, 10, 32]} />
          <meshBasicMaterial color="#fdba74" />
        </mesh>
      </group>

      {/* ================= SERVER RACKS (North Room) ================= */}
      {[-3.2, -1.8, 1.8, 3.2].map((sx, idx) => (
        <group key={`rack-${idx}`} position={[sx, 0, -11.6]}>
          <mesh position={[0, 1.15, 0]} material={METAL_PROP_MAT}>
            <boxGeometry args={[0.85, 2.3, 0.65]} />
          </mesh>
          <mesh position={[0, 1.4, 0.34]}>
            <boxGeometry args={[0.58, 0.08, 0.02]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[0, 1.1, 0.34]}>
            <boxGeometry args={[0.58, 0.08, 0.02]} />
            <meshBasicMaterial color="#34d399" />
          </mesh>
        </group>
      ))}

      {/* ================= SECURITY MONITORS (East Room) ================= */}
      <group position={[11.8, 0, -2.5]}>
        <mesh position={[0, 0.45, 0]} material={METAL_PROP_MAT}>
          <boxGeometry args={[0.7, 0.9, 2.6]} />
        </mesh>
        <mesh position={[-0.2, 1.25, 0]}>
          <boxGeometry args={[0.08, 0.62, 2.1]} />
          <meshBasicMaterial color="#10b981" />
        </mesh>
      </group>

      {/* ================= 5 INTERACTIVE TASK TERMINALS ================= */}
      {HUNT_TASK_STATIONS.map((task) => {
        const isDone = completedTaskIds.includes(task.id);
        return (
          <group key={task.id} position={[task.x, 0, task.z]} rotation={[0, task.rotY, 0]}>
            {/* Pedestal Console */}
            <mesh position={[0, 0.62, 0]} material={METAL_PROP_MAT}>
              <boxGeometry args={[0.68, 1.24, 0.46]} />
            </mesh>
            {/* Glowing Screen */}
            <mesh position={[0, 1.05, 0.24]} material={TERMINAL_SCREEN_MAT}>
              <boxGeometry args={[0.52, 0.34, 0.04]} />
            </mesh>
            {/* Floor Interaction Ring (green when done, amber when pending) */}
            <mesh position={[0, 0.02, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.38, 0.46, 24]} />
              <meshBasicMaterial
                color={isDone ? '#34d399' : '#fbbf24'}
                transparent
                opacity={isDone ? 0.5 : 0.85}
                side={THREE.DoubleSide}
              />
            </mesh>
            <Html position={[0, 1.68, 0]} center distanceFactor={8.5} zIndexRange={[5, 0]}>
              <div
                className={`pointer-events-none px-2 py-0.5 rounded-full border text-[8px] font-bold tracking-wider uppercase whitespace-nowrap ${
                  isDone
                    ? 'bg-emerald-950/85 border-emerald-400/50 text-emerald-300'
                    : 'bg-amber-950/90 border-amber-400/60 text-amber-200'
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
            <mesh position={[0, 0.75, 0]}>
              <boxGeometry args={[0.6, 1.5, 0.4]} />
              <meshStandardMaterial
                color="#7f1d1d"
                emissive="#ef4444"
                emissiveIntensity={1.6}
              />
            </mesh>
            <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.55, 0.72, 28]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.9} side={THREE.DoubleSide} />
            </mesh>
            <Html position={[0, 1.85, 0]} center distanceFactor={8} zIndexRange={[8, 0]}>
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
            {/* Fallen cloak silhouette */}
            <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0.4]}>
              <capsuleGeometry args={[0.24, 0.55, 6, 12]} />
              <meshStandardMaterial color={color.hood} roughness={0.6} />
            </mesh>
            {/* Crimson danger ring */}
            <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.52, 0.65, 28]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.85} side={THREE.DoubleSide} />
            </mesh>
            <Html position={[0, 0.85, 0]} center distanceFactor={7.5} zIndexRange={[9, 0]}>
              <div className="pointer-events-none px-2 py-0.5 rounded-full bg-red-950/90 border border-red-400/70 text-[8px] font-bold tracking-wider text-red-200 uppercase whitespace-nowrap">
                ☠ {victim?.nickname ?? body.victimId}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

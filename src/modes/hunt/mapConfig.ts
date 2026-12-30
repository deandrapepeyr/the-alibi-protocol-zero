import * as THREE from 'three';
import {
  HuntRoomDef,
  HuntRoomId,
  HuntSabotageStation,
  HuntTaskStation,
  HuntWallAabb,
} from './types';

/**
 * Spacious 52m × 52m 6-Room Interconnected Station ("PROTOCOL HUNT")
 * with dedicated hallways, blind corners, and loop escape routes for Impostors:
 *
 *                   [ SERVER ROOM ]
 *                  (-10..10, -25..-14)
 *                         | |
 * [ POWER CORE ] == [ MEETING HALL ] == [ SECURITY HUB ]
 * (-25..-14,-10..10)  (-8..8,-8..8)      (14..25,-10..10)
 *        |              /       \               |
 *   [ VIP LOUNGE ] ====+         +==== [ SKY OBSERVATORY ]
 *  (-22..-2, 13..24)                    (2..22, 13..24)
 */
export const HUNT_ROOMS: HuntRoomDef[] = [
  {
    id: 'meeting',
    name: 'Meeting Hall',
    shortName: 'MEETING',
    minX: -8,
    maxX: 8,
    minZ: -8,
    maxZ: 8,
    accentColor: '#fbbf24',
    floorColor: '#363f54',
  },
  {
    id: 'server',
    name: 'Server Room',
    shortName: 'SERVER',
    minX: -10,
    maxX: 10,
    minZ: -25,
    maxZ: -14,
    accentColor: '#38bdf8',
    floorColor: '#2a3d56',
  },
  {
    id: 'power',
    name: 'Power Core',
    shortName: 'POWER',
    minX: -25,
    maxX: -14,
    minZ: -10,
    maxZ: 10,
    accentColor: '#fb923c',
    floorColor: '#45352d',
  },
  {
    id: 'security',
    name: 'Security Hub',
    shortName: 'SECURITY',
    minX: 14,
    maxX: 25,
    minZ: -10,
    maxZ: 10,
    accentColor: '#34d399',
    floorColor: '#28423d',
  },
  {
    id: 'lounge',
    name: 'VIP Lounge',
    shortName: 'LOUNGE',
    minX: -22,
    maxX: -2,
    minZ: 13,
    maxZ: 24,
    accentColor: '#c084fc',
    floorColor: '#3c304d',
  },
  {
    id: 'observatory',
    name: 'Sky Observatory',
    shortName: 'SKY DECK',
    minX: 2,
    maxX: 22,
    minZ: 13,
    maxZ: 24,
    accentColor: '#60a5fa',
    floorColor: '#2b3b57',
  },
];

/** Connecting Corridor Floor Strips rendered between rooms */
export const HUNT_CORRIDORS: ReadonlyArray<{
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  color: string;
}> = [
  // North Corridor (Meeting <-> Server)
  { id: 'cor-n', minX: -2.6, maxX: 2.6, minZ: -14, maxZ: -8, color: '#2f384a' },
  // West Corridor (Meeting <-> Power)
  { id: 'cor-w', minX: -14, maxX: -8, minZ: -2.6, maxZ: 2.6, color: '#2f384a' },
  // East Corridor (Meeting <-> Security)
  { id: 'cor-e', minX: 8, maxX: 14, minZ: -2.6, maxZ: 2.6, color: '#2f384a' },
  // South-West Corridor (Meeting <-> Lounge)
  { id: 'cor-sw', minX: -7.2, maxX: -2.8, minZ: 8, maxZ: 13, color: '#2f384a' },
  // South-East Corridor (Meeting <-> Observatory)
  { id: 'cor-se', minX: 2.8, maxX: 7.2, minZ: 8, maxZ: 13, color: '#2f384a' },
  // Outer West Loop (Power <-> Lounge)
  { id: 'cor-wl', minX: -20.5, maxX: -15.5, minZ: 10, maxZ: 13, color: '#2f384a' },
  // Outer East Loop (Security <-> Observatory)
  { id: 'cor-eo', minX: 15.5, maxX: 20.5, minZ: 10, maxZ: 13, color: '#2f384a' },
  // Bottom Bridge (Lounge <-> Observatory)
  { id: 'cor-lo', minX: -2, maxX: 2, minZ: 16.5, maxZ: 21.0, color: '#2f384a' },
];

const W = 0.35; // Wall half-thickness (0.7m solid architectural walls)

/**
 * Full-height architectural walls & corridor tunnels with wide 4.4m–5.2m openings
 * so First-Person exploration feels spacious, enclosed, and suspenseful!
 */
export const HUNT_WALLS: HuntWallAabb[] = [
  // ================= MEETING HALL (-8..8, -8..8) =================
  // North wall (doorway -2.6..2.6)
  { id: 'mh-n-l', minX: -8 - W, maxX: -2.6, minZ: -8 - W, maxZ: -8 + W },
  { id: 'mh-n-r', minX: 2.6, maxX: 8 + W, minZ: -8 - W, maxZ: -8 + W },
  // West wall (doorway -2.6..2.6)
  { id: 'mh-w-t', minX: -8 - W, maxX: -8 + W, minZ: -8, maxZ: -2.6 },
  { id: 'mh-w-b', minX: -8 - W, maxX: -8 + W, minZ: 2.6, maxZ: 8 },
  // East wall (doorway -2.6..2.6)
  { id: 'mh-e-t', minX: 8 - W, maxX: 8 + W, minZ: -8, maxZ: -2.6 },
  { id: 'mh-e-b', minX: 8 - W, maxX: 8 + W, minZ: 2.6, maxZ: 8 },
  // South wall (2 doorways: -7.2..-2.8 and 2.8..7.2)
  { id: 'mh-s-l', minX: -8 - W, maxX: -7.2, minZ: 8 - W, maxZ: 8 + W },
  { id: 'mh-s-m', minX: -2.8, maxX: 2.8, minZ: 8 - W, maxZ: 8 + W },
  { id: 'mh-s-r', minX: 7.2, maxX: 8 + W, minZ: 8 - W, maxZ: 8 + W },

  // ================= CORRIDOR WALLS =================
  // North Corridor (-2.6..2.6, -14..-8)
  { id: 'cn-l', minX: -2.6 - W, maxX: -2.6 + W, minZ: -14, maxZ: -8 },
  { id: 'cn-r', minX: 2.6 - W, maxX: 2.6 + W, minZ: -14, maxZ: -8 },
  // West Corridor (-14..-8, -2.6..2.6)
  { id: 'cw-t', minX: -14, maxX: -8, minZ: -2.6 - W, maxZ: -2.6 + W },
  { id: 'cw-b', minX: -14, maxX: -8, minZ: 2.6 - W, maxZ: 2.6 + W },
  // East Corridor (8..14, -2.6..2.6)
  { id: 'ce-t', minX: 8, maxX: 14, minZ: -2.6 - W, maxZ: -2.6 + W },
  { id: 'ce-b', minX: 8, maxX: 14, minZ: 2.6 - W, maxZ: 2.6 + W },
  // SW Corridor (-7.2..-2.8, 8..13)
  { id: 'csw-l', minX: -7.2 - W, maxX: -7.2 + W, minZ: 8, maxZ: 13 },
  { id: 'csw-r', minX: -2.8 - W, maxX: -2.8 + W, minZ: 8, maxZ: 13 },
  // SE Corridor (2.8..7.2, 8..13)
  { id: 'cse-l', minX: 2.8 - W, maxX: 2.8 + W, minZ: 8, maxZ: 13 },
  { id: 'cse-r', minX: 7.2 - W, maxX: 7.2 + W, minZ: 8, maxZ: 13 },
  // Outer West Loop (-20.5..-15.5, 10..13)
  { id: 'cwl-l', minX: -20.5 - W, maxX: -20.5 + W, minZ: 10, maxZ: 13 },
  { id: 'cwl-r', minX: -15.5 - W, maxX: -15.5 + W, minZ: 10, maxZ: 13 },
  // Outer East Loop (15.5..20.5, 10..13)
  { id: 'ceo-l', minX: 15.5 - W, maxX: 15.5 + W, minZ: 10, maxZ: 13 },
  { id: 'ceo-r', minX: 20.5 - W, maxX: 20.5 + W, minZ: 10, maxZ: 13 },
  // Bottom Bridge (-2..2, 16.5..21.0)
  { id: 'clo-t', minX: -2, maxX: 2, minZ: 16.5 - W, maxZ: 16.5 + W },
  { id: 'clo-b', minX: -2, maxX: 2, minZ: 21.0 - W, maxZ: 21.0 + W },

  // ================= SERVER ROOM (-10..10, -25..-14) =================
  { id: 'sr-n', minX: -10 - W, maxX: 10 + W, minZ: -25 - W, maxZ: -25 + W },
  { id: 'sr-w', minX: -10 - W, maxX: -10 + W, minZ: -25, maxZ: -14 },
  { id: 'sr-e', minX: 10 - W, maxX: 10 + W, minZ: -25, maxZ: -14 },
  { id: 'sr-s-l', minX: -10 - W, maxX: -2.6, minZ: -14 - W, maxZ: -14 + W },
  { id: 'sr-s-r', minX: 2.6, maxX: 10 + W, minZ: -14 - W, maxZ: -14 + W },

  // ================= POWER CORE (-25..-14, -10..10) =================
  { id: 'pc-w', minX: -25 - W, maxX: -25 + W, minZ: -10 - W, maxZ: 10 + W },
  { id: 'pc-n', minX: -25, maxX: -14 + W, minZ: -10 - W, maxZ: -10 + W },
  { id: 'pc-e-t', minX: -14 - W, maxX: -14 + W, minZ: -10, maxZ: -2.6 },
  { id: 'pc-e-b', minX: -14 - W, maxX: -14 + W, minZ: 2.6, maxZ: 10 },
  { id: 'pc-s-l', minX: -25, maxX: -20.5, minZ: 10 - W, maxZ: 10 + W },
  { id: 'pc-s-r', minX: -15.5, maxX: -14 + W, minZ: 10 - W, maxZ: 10 + W },

  // ================= SECURITY HUB (14..25, -10..10) =================
  { id: 'sh-e', minX: 25 - W, maxX: 25 + W, minZ: -10 - W, maxZ: 10 + W },
  { id: 'sh-n', minX: 14 - W, maxX: 25, minZ: -10 - W, maxZ: -10 + W },
  { id: 'sh-w-t', minX: 14 - W, maxX: 14 + W, minZ: -10, maxZ: -2.6 },
  { id: 'sh-w-b', minX: 14 - W, maxX: 14 + W, minZ: 2.6, maxZ: 10 },
  { id: 'sh-s-l', minX: 14 - W, maxX: 15.5, minZ: 10 - W, maxZ: 10 + W },
  { id: 'sh-s-r', minX: 20.5, maxX: 25, minZ: 10 - W, maxZ: 10 + W },

  // ================= VIP LOUNGE (-22..-2, 13..24) =================
  { id: 'vl-w', minX: -22 - W, maxX: -22 + W, minZ: 13 - W, maxZ: 24 + W },
  { id: 'vl-s', minX: -22 - W, maxX: -2 + W, minZ: 24 - W, maxZ: 24 + W },
  { id: 'vl-n-1', minX: -22, maxX: -20.5, minZ: 13 - W, maxZ: 13 + W },
  { id: 'vl-n-2', minX: -15.5, maxX: -7.2, minZ: 13 - W, maxZ: 13 + W },
  { id: 'vl-n-3', minX: -2.8, maxX: -2 + W, minZ: 13 - W, maxZ: 13 + W },
  { id: 'vl-e-t', minX: -2 - W, maxX: -2 + W, minZ: 13, maxZ: 16.5 },
  { id: 'vl-e-b', minX: -2 - W, maxX: -2 + W, minZ: 21.0, maxZ: 24 },

  // ================= SKY OBSERVATORY (2..22, 13..24) =================
  { id: 'so-e', minX: 22 - W, maxX: 22 + W, minZ: 13 - W, maxZ: 24 + W },
  { id: 'so-s', minX: 2 - W, maxX: 22 + W, minZ: 24 - W, maxZ: 24 + W, isGlass: true },
  { id: 'so-n-1', minX: 2 - W, maxX: 2.8, minZ: 13 - W, maxZ: 13 + W },
  { id: 'so-n-2', minX: 7.2, maxX: 15.5, minZ: 13 - W, maxZ: 13 + W },
  { id: 'so-n-3', minX: 20.5, maxX: 22, minZ: 13 - W, maxZ: 13 + W },
  { id: 'so-w-t', minX: 2 - W, maxX: 2 + W, minZ: 13, maxZ: 16.5 },
  { id: 'so-w-b', minX: 2 - W, maxX: 2 + W, minZ: 21.0, maxZ: 24 },
];

/** Circular obstacles (Central Meeting Table & Power Core Reactor Pillar) */
export const HUNT_CIRCLE_COLLIDERS: ReadonlyArray<{
  id: string;
  x: number;
  z: number;
  radius: number;
}> = [
  { id: 'meeting-table', x: 0, z: 0, radius: 2.1 },
  { id: 'power-core-pillar', x: -19.5, z: 0, radius: 1.55 },
];

/** Emergency Meeting Button position (center of Meeting Hall) */
export const HUNT_EMERGENCY_BUTTON = {
  x: 0,
  z: 0,
  interactRadius: 3.3,
};

/** 5 Interactive Task Stations spread deeply inside the 5 outer rooms */
export const HUNT_TASK_STATIONS: HuntTaskStation[] = [
  {
    id: 'task-server-download',
    roomId: 'server',
    title: 'Sinkronisasi Data Server',
    type: 'download',
    x: 0,
    z: -23.6,
    rotY: 0,
  },
  {
    id: 'task-power-calibrate',
    roomId: 'power',
    title: 'Kalibrasi Inti Daya',
    type: 'calibrate',
    x: -23.6,
    z: -5.5,
    rotY: Math.PI / 2,
  },
  {
    id: 'task-security-keypad',
    roomId: 'security',
    title: 'Dekripsi Kode Keamanan',
    type: 'keypad',
    x: 23.6,
    z: 0,
    rotY: -Math.PI / 2,
  },
  {
    id: 'task-lounge-keycard',
    roomId: 'lounge',
    title: 'Scan Kartu Akses VIP',
    type: 'keycard',
    x: -19.8,
    z: 22.6,
    rotY: Math.PI,
  },
  {
    id: 'task-obs-wires',
    roomId: 'observatory',
    title: 'Sambung Panel Kabel',
    type: 'wires',
    x: 19.8,
    z: 22.6,
    rotY: Math.PI,
  },
];

/** 2 Sabotage Repair Points */
export const HUNT_SABOTAGE_STATIONS: HuntSabotageStation[] = [
  {
    id: 'sab-lights',
    type: 'lights',
    roomId: 'power',
    label: 'Panel Listrik',
    x: -23.6,
    z: 6.2,
  },
  {
    id: 'sab-reactor',
    type: 'reactor',
    roomId: 'server',
    label: 'Pendingin Server',
    x: 7.5,
    z: -23.6,
  },
];

export const HUNT_MAP_BOUNDS = {
  minX: -26,
  maxX: 26,
  minZ: -26,
  maxZ: 25,
};

export function getHuntSpawnPoint(index: number, total: number): [number, number] {
  const count = Math.max(1, total);
  const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
  const r = 3.5;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
}

export function getRoomAtPosition(x: number, z: number): HuntRoomDef {
  for (const room of HUNT_ROOMS) {
    if (x >= room.minX && x <= room.maxX && z >= room.minZ && z <= room.maxZ) {
      return room;
    }
  }
  // If standing inside a corridor, return nearest room label
  let best = HUNT_ROOMS[0];
  let bestDist = Infinity;
  for (const room of HUNT_ROOMS) {
    const cx = (room.minX + room.maxX) / 2;
    const cz = (room.minZ + room.maxZ) / 2;
    const d = Math.hypot(x - cx, z - cz);
    if (d < bestDist) {
      bestDist = d;
      best = room;
    }
  }
  return best;
}

export function getRoomById(id: HuntRoomId): HuntRoomDef {
  return HUNT_ROOMS.find((r) => r.id === id) ?? HUNT_ROOMS[0];
}

/** Smooth Circle-vs-AABB push-out so characters slide smoothly along walls in First-Person */
function resolveCircleAabb(
  x: number,
  z: number,
  radius: number,
  box: HuntWallAabb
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

export function resolveHuntCollision(
  x: number,
  z: number,
  playerRadius = 0.48
): [number, number] {
  let nx = THREE.MathUtils.clamp(x, HUNT_MAP_BOUNDS.minX + 0.8, HUNT_MAP_BOUNDS.maxX - 0.8);
  let nz = THREE.MathUtils.clamp(z, HUNT_MAP_BOUNDS.minZ + 0.8, HUNT_MAP_BOUNDS.maxZ - 0.8);

  for (let pass = 0; pass < 2; pass++) {
    for (const wall of HUNT_WALLS) {
      [nx, nz] = resolveCircleAabb(nx, nz, playerRadius, wall);
    }
    for (const c of HUNT_CIRCLE_COLLIDERS) {
      const dx = nx - c.x;
      const dz = nz - c.z;
      const minDist = c.radius + playerRadius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        nx = c.x + (dx / dist) * minDist;
        nz = c.z + (dz / dist) * minDist;
      }
    }
  }

  return [nx, nz];
}

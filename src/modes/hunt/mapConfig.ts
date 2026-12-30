import * as THREE from 'three';
import {
  HuntRoomDef,
  HuntRoomId,
  HuntSabotageStation,
  HuntTaskStation,
  HuntWallAabb,
} from './types';

/**
 * 6-Room Interconnected Midnight Penthouse Station ("PROTOCOL HUNT"):
 *
 *                 [ SERVER ROOM ]
 *                (-5..5, -13..-5)
 *                       | |
 * [ POWER CORE ] -- [ MEETING HALL ] -- [ SECURITY HUB ]
 * (-13..-5,-5..5)     (-5..5,-5..5)      (5..13,-5..5)
 *                    /             \
 *           [ VIP LOUNGE ]     [ OBSERVATORY ]
 *          (-11..-0.5,5..13)   (0.5..11,5..13)
 */
export const HUNT_ROOMS: HuntRoomDef[] = [
  {
    id: 'meeting',
    name: 'Meeting Hall',
    shortName: 'MEETING',
    minX: -5,
    maxX: 5,
    minZ: -5,
    maxZ: 5,
    accentColor: '#f5b951',
    floorColor: '#121622',
  },
  {
    id: 'server',
    name: 'Server Room',
    shortName: 'SERVER',
    minX: -5,
    maxX: 5,
    minZ: -13,
    maxZ: -5,
    accentColor: '#38bdf8',
    floorColor: '#0e1624',
  },
  {
    id: 'power',
    name: 'Power Core',
    shortName: 'POWER',
    minX: -13,
    maxX: -5,
    minZ: -5,
    maxZ: 5,
    accentColor: '#fb923c',
    floorColor: '#171316',
  },
  {
    id: 'security',
    name: 'Security Hub',
    shortName: 'SECURITY',
    minX: 5,
    maxX: 13,
    minZ: -5,
    maxZ: 5,
    accentColor: '#34d399',
    floorColor: '#0f181a',
  },
  {
    id: 'lounge',
    name: 'VIP Lounge',
    shortName: 'LOUNGE',
    minX: -11,
    maxX: -0.4,
    minZ: 5,
    maxZ: 13,
    accentColor: '#c084fc',
    floorColor: '#161222',
  },
  {
    id: 'observatory',
    name: 'Sky Observatory',
    shortName: 'SKY DECK',
    minX: 0.4,
    maxX: 11,
    minZ: 5,
    maxZ: 13,
    accentColor: '#60a5fa',
    floorColor: '#0e1526',
  },
];

const W = 0.28; // Wall half-thickness (total 0.56m)

/**
 * Architectural walls with wide 3.0m doorways between connected rooms
 * so players & mobile joystick users glide smoothly without getting snagged.
 */
export const HUNT_WALLS: HuntWallAabb[] = [
  // ---- Outer Perimeter: Server Room (North) ----
  { id: 'n-server-top', minX: -5 - W, maxX: 5 + W, minZ: -13 - W, maxZ: -13 + W },
  { id: 'n-server-left', minX: -5 - W, maxX: -5 + W, minZ: -13, maxZ: -5 },
  { id: 'n-server-right', minX: 5 - W, maxX: 5 + W, minZ: -13, maxZ: -5 },

  // ---- Divider: Meeting Hall <-> Server Room (doorway x: -1.6..1.6) ----
  { id: 'div-n-left', minX: -5, maxX: -1.6, minZ: -5 - W, maxZ: -5 + W },
  { id: 'div-n-right', minX: 1.6, maxX: 5, minZ: -5 - W, maxZ: -5 + W },

  // ---- Outer Perimeter: Power Core (West) ----
  { id: 'w-power-left', minX: -13 - W, maxX: -13 + W, minZ: -5 - W, maxZ: 5 + W },
  { id: 'w-power-top', minX: -13, maxX: -5, minZ: -5 - W, maxZ: -5 + W },
  // Bottom of Power Core connects to VIP Lounge (doorway x: -9.8..-7.0)
  { id: 'w-power-bot-l', minX: -13, maxX: -9.8, minZ: 5 - W, maxZ: 5 + W },
  { id: 'w-power-bot-r', minX: -7.0, maxX: -5, minZ: 5 - W, maxZ: 5 + W },

  // ---- Divider: Meeting Hall <-> Power Core (doorway z: -1.6..1.6) ----
  { id: 'div-w-top', minX: -5 - W, maxX: -5 + W, minZ: -5, maxZ: -1.6 },
  { id: 'div-w-bot', minX: -5 - W, maxX: -5 + W, minZ: 1.6, maxZ: 5 },

  // ---- Outer Perimeter: Security Hub (East) ----
  { id: 'e-sec-right', minX: 13 - W, maxX: 13 + W, minZ: -5 - W, maxZ: 5 + W },
  { id: 'e-sec-top', minX: 5, maxX: 13, minZ: -5 - W, maxZ: -5 + W },
  // Bottom of Security Hub connects to Sky Observatory (doorway x: 7.0..9.8)
  { id: 'e-sec-bot-l', minX: 5, maxX: 7.0, minZ: 5 - W, maxZ: 5 + W },
  { id: 'e-sec-bot-r', minX: 9.8, maxX: 13, minZ: 5 - W, maxZ: 5 + W },

  // ---- Divider: Meeting Hall <-> Security Hub (doorway z: -1.6..1.6) ----
  { id: 'div-e-top', minX: 5 - W, maxX: 5 + W, minZ: -5, maxZ: -1.6 },
  { id: 'div-e-bot', minX: 5 - W, maxX: 5 + W, minZ: 1.6, maxZ: 5 },

  // ---- Divider: Meeting Hall <-> South Rooms (2 doorways: -4.2..-1.6 and 1.6..4.2) ----
  { id: 'div-s-left', minX: -5, maxX: -4.2, minZ: 5 - W, maxZ: 5 + W },
  { id: 'div-s-mid', minX: -1.6, maxX: 1.6, minZ: 5 - W, maxZ: 5 + W },
  { id: 'div-s-right', minX: 4.2, maxX: 5, minZ: 5 - W, maxZ: 5 + W },

  // ---- Divider: VIP Lounge <-> Sky Observatory (doorway z: 8.0..10.6 so bottom loop is connected!) ----
  { id: 'div-lo-top', minX: -0.4, maxX: 0.4, minZ: 5, maxZ: 8.0 },
  { id: 'div-lo-bot', minX: -0.4, maxX: 0.4, minZ: 10.6, maxZ: 13 },

  // ---- Outer Perimeter: VIP Lounge & Sky Observatory (South) ----
  { id: 's-lounge-left', minX: -11 - W, maxX: -11 + W, minZ: 5, maxZ: 13 + W },
  { id: 's-lounge-bot', minX: -11 - W, maxX: 0.4, minZ: 13 - W, maxZ: 13 + W },
  { id: 's-obs-right', minX: 11 - W, maxX: 11 + W, minZ: 5, maxZ: 13 + W },
  { id: 's-obs-bot', minX: -0.4, maxX: 11 + W, minZ: 13 - W, maxZ: 13 + W, isGlass: true },
];

/** Circular obstacles (e.g., Central Meeting Table & Power Core Reactor Pillar) */
export const HUNT_CIRCLE_COLLIDERS: ReadonlyArray<{
  id: string;
  x: number;
  z: number;
  radius: number;
}> = [
  { id: 'meeting-table', x: 0, z: 0, radius: 1.65 },
  { id: 'power-core-pillar', x: -9.2, z: 0, radius: 1.05 },
];

/** Emergency Meeting Button position (center of Meeting Hall) */
export const HUNT_EMERGENCY_BUTTON = {
  x: 0,
  z: 0,
  interactRadius: 2.6,
};

/** 5 Interactive Task Stations spread across the outer rooms (ready for Tahap 2 mini-games) */
export const HUNT_TASK_STATIONS: HuntTaskStation[] = [
  {
    id: 'task-server-download',
    roomId: 'server',
    title: 'Sinkronisasi Data Server',
    type: 'download',
    x: 0,
    z: -11.9,
    rotY: 0,
  },
  {
    id: 'task-power-calibrate',
    roomId: 'power',
    title: 'Kalibrasi Inti Daya',
    type: 'calibrate',
    x: -11.9,
    z: -2.2,
    rotY: Math.PI / 2,
  },
  {
    id: 'task-security-keypad',
    roomId: 'security',
    title: 'Dekripsi Kode Keamanan',
    type: 'keypad',
    x: 11.9,
    z: 0,
    rotY: -Math.PI / 2,
  },
  {
    id: 'task-lounge-keycard',
    roomId: 'lounge',
    title: 'Scan Kartu Akses VIP',
    type: 'keycard',
    x: -9.8,
    z: 11.8,
    rotY: Math.PI,
  },
  {
    id: 'task-obs-wires',
    roomId: 'observatory',
    title: 'Sambung Panel Kabel',
    type: 'wires',
    x: 9.8,
    z: 11.8,
    rotY: Math.PI,
  },
];

/** 2 Sabotage Repair Points (ready for Tahap 4) */
export const HUNT_SABOTAGE_STATIONS: HuntSabotageStation[] = [
  {
    id: 'sab-lights',
    type: 'lights',
    roomId: 'power',
    label: 'Panel Listrik',
    x: -11.9,
    z: 2.4,
  },
  {
    id: 'sab-reactor',
    type: 'reactor',
    roomId: 'server',
    label: 'Pendingin Server',
    x: 3.8,
    z: -11.9,
  },
];

export const HUNT_MAP_BOUNDS = {
  minX: -13.5,
  maxX: 13.5,
  minZ: -13.5,
  maxZ: 13.5,
};

export function getHuntSpawnPoint(index: number, total: number): [number, number] {
  const count = Math.max(1, total);
  const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
  const r = 2.65;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
}

export function getRoomAtPosition(x: number, z: number): HuntRoomDef {
  for (const room of HUNT_ROOMS) {
    if (x >= room.minX && x <= room.maxX && z >= room.minZ && z <= room.maxZ) {
      return room;
    }
  }
  return HUNT_ROOMS[0];
}

export function getRoomById(id: HuntRoomId): HuntRoomDef {
  return HUNT_ROOMS.find((r) => r.id === id) ?? HUNT_ROOMS[0];
}

/** Smooth Circle-vs-AABB push-out so characters slide along walls without snagging */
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

/** Resolves all wall & circular prop collisions in 2 passes for rock-solid corner sliding */
export function resolveHuntCollision(
  x: number,
  z: number,
  playerRadius = 0.42
): [number, number] {
  let nx = THREE.MathUtils.clamp(x, HUNT_MAP_BOUNDS.minX + 0.6, HUNT_MAP_BOUNDS.maxX - 0.6);
  let nz = THREE.MathUtils.clamp(z, HUNT_MAP_BOUNDS.minZ + 0.6, HUNT_MAP_BOUNDS.maxZ - 0.6);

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

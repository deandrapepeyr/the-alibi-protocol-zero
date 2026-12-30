import * as THREE from 'three';
import {
  HuntRoomDef,
  HuntRoomId,
  HuntSabotageStation,
  HuntTaskStation,
  HuntVent,
  HuntWallAabb,
} from './types';

/**
 * MAP: CIKUNIR TECH OFFICE (54m × 38m)
 * Full 360° Ring Corridor surrounding the Central Glass Meeting Room,
 * connecting all 6 office rooms with wide doorways & Impostor Vents:
 *
 *  [ SERVER ROOM ] === [ NORTH CORRIDOR ] === [ RUANG OWNER ]
 *       |                     |                      |
 *  [ WEST CORRIDOR ] == [ MEETING ROOM ] == [ EAST CORRIDOR ]
 *       |                     |                      |
 *  [  WORKSHOP  ] ==== [ PANTRY/KANTIN ] === [  MAIN OFFICE ]
 */
export const HUNT_ROOMS: HuntRoomDef[] = [
  {
    id: 'meeting',
    name: 'Meeting Room',
    shortName: 'MEETING',
    minX: -9.5,
    maxX: 9.5,
    minZ: -8.5,
    maxZ: 6.5,
    accentColor: '#38bdf8',
    floorColor: '#5c728a',
  },
  {
    id: 'server',
    name: 'Server Room',
    shortName: 'SERVER',
    minX: -26,
    maxX: -15.5,
    minZ: -17.5,
    maxZ: -4.5,
    accentColor: '#38bdf8',
    floorColor: '#3e4756',
  },
  {
    id: 'workshop',
    name: 'Workshop & CCTV',
    shortName: 'WORKSHOP',
    minX: -26,
    maxX: -15.5,
    minZ: 3.5,
    maxZ: 16.5,
    accentColor: '#fb923c',
    floorColor: '#6b7280',
  },
  {
    id: 'pantry',
    name: 'Pantry / Kantin',
    shortName: 'PANTRY',
    minX: -10.5,
    maxX: 10.5,
    minZ: 8.5,
    maxZ: 16.5,
    accentColor: '#f59e0b',
    floorColor: '#a6825c',
  },
  {
    id: 'owner',
    name: 'Ruang Owner',
    shortName: 'OWNER',
    minX: 15.5,
    maxX: 26,
    minZ: -17.5,
    maxZ: -6.5,
    accentColor: '#fbbf24',
    floorColor: '#926b49',
  },
  {
    id: 'office',
    name: 'Main Office',
    shortName: 'OFFICE',
    minX: 15.5,
    maxX: 26,
    minZ: -3.5,
    maxZ: 16.5,
    accentColor: '#60a5fa',
    floorColor: '#667c94',
  },
];

/** Continuous 360° Ring Corridor floors surrounding Meeting Room */
export const HUNT_CORRIDORS: ReadonlyArray<{
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  color: string;
}> = [
  // North Main Corridor (connects West & East wings)
  { id: 'cor-north', minX: -15.5, maxX: 15.5, minZ: -14.5, maxZ: -9.5, color: '#9aa6b5' },
  // West Main Corridor (full vertical run from North Corridor down to Pantry & Workshop)
  { id: 'cor-west', minX: -15.5, maxX: -10.5, minZ: -9.5, maxZ: 16.5, color: '#9aa6b5' },
  // East Main Corridor (full vertical run from North Corridor down to Pantry & Main Office)
  { id: 'cor-east', minX: 10.5, maxX: 15.5, minZ: -9.5, maxZ: 16.5, color: '#9aa6b5' },
  // West-Side Connector alcove between Server & Workshop
  { id: 'cor-west-mid', minX: -22.5, maxX: -15.5, minZ: -4.5, maxZ: 3.5, color: '#8f9cab' },
  // East-Side Connector between Owner & Main Office
  { id: 'cor-east-mid', minX: 15.5, maxX: 22.5, minZ: -6.5, maxZ: -3.5, color: '#8f9cab' },
];

const W = 0.3; // Wall half-thickness (0.6m crisp office walls)

/**
 * Exact Cikunir Tech Office walls with wide 3.8m–4.6m doorways so players roam freely
 * in a complete 360° loop around Meeting Room!
 */
export const HUNT_WALLS: HuntWallAabb[] = [
  // ================= OUTER PERIMETER =================
  // North corridor outer wall
  { id: 'out-n-cor', minX: -15.5, maxX: 15.5, minZ: -14.5 - W, maxZ: -14.5 + W },
  // Server Room outer walls (-26..-15.5, -17.5..-4.5)
  { id: 'out-sr-n', minX: -26 - W, maxX: -15.5 + W, minZ: -17.5 - W, maxZ: -17.5 + W },
  { id: 'out-sr-w', minX: -26 - W, maxX: -26 + W, minZ: -17.5, maxZ: -4.5 + W },
  { id: 'out-sr-e-top', minX: -15.5 - W, maxX: -15.5 + W, minZ: -17.5, maxZ: -14.5 },
  // West alcove outer wall (-22.5, -4.5..3.5)
  { id: 'out-wm-w', minX: -22.5 - W, maxX: -22.5 + W, minZ: -4.5, maxZ: 3.5 },
  // Workshop outer walls (-26..-15.5, 3.5..16.5)
  { id: 'out-ws-w', minX: -26 - W, maxX: -26 + W, minZ: 3.5 - W, maxZ: 16.5 + W },
  { id: 'out-ws-s', minX: -26 - W, maxX: -15.5 + W, minZ: 16.5 - W, maxZ: 16.5 + W },
  // South bottom wall (West Corridor + Pantry + East Corridor: -15.5..15.5, z=16.5)
  { id: 'out-s-main', minX: -15.5, maxX: 15.5, minZ: 16.5 - W, maxZ: 16.5 + W },
  // Ruang Owner outer walls (15.5..26, -17.5..-6.5)
  { id: 'out-ow-n', minX: 15.5 - W, maxX: 26 + W, minZ: -17.5 - W, maxZ: -17.5 + W },
  { id: 'out-ow-e', minX: 26 - W, maxX: 26 + W, minZ: -17.5, maxZ: -6.5 + W },
  { id: 'out-ow-w-top', minX: 15.5 - W, maxX: 15.5 + W, minZ: -17.5, maxZ: -14.5 },
  // East alcove outer wall (22.5, -6.5..-3.5)
  { id: 'out-em-e', minX: 22.5 - W, maxX: 22.5 + W, minZ: -6.5, maxZ: -3.5 },
  // Main Office outer walls (15.5..26, -3.5..16.5)
  { id: 'out-of-e', minX: 26 - W, maxX: 26 + W, minZ: -3.5 - W, maxZ: 16.5 + W },
  { id: 'out-of-s', minX: 15.5 - W, maxX: 26 + W, minZ: 16.5 - W, maxZ: 16.5 + W },

  // ================= CENTRAL MEETING ROOM (-9.5..9.5, -8.5..6.5) =================
  // North panoramic glass wall (transparent so corridor sees inside Meeting Room!)
  { id: 'mr-n-glass', minX: -9.5, maxX: 9.5, minZ: -8.5 - W, maxZ: -8.5 + W, isGlass: true },
  // South panoramic glass wall (faces Pantry wall)
  { id: 'mr-s-wall', minX: -10.5, maxX: 10.5, minZ: 6.5 - W, maxZ: 8.5 + W },
  // West wall of Meeting Room (wide doorway z: -2.5..1.8)
  { id: 'mr-w-t', minX: -10.5, maxX: -9.5 + W, minZ: -9.5, maxZ: -2.5 },
  { id: 'mr-w-b', minX: -10.5, maxX: -9.5 + W, minZ: 1.8, maxZ: 6.5 },
  // East wall of Meeting Room (wide doorway z: -2.5..1.8)
  { id: 'mr-e-t', minX: 9.5 - W, maxX: 10.5, minZ: -9.5, maxZ: -2.5 },
  { id: 'mr-e-b', minX: 9.5 - W, maxX: 10.5, minZ: 1.8, maxZ: 6.5 },

  // ================= SERVER ROOM DIVIDERS =================
  // East divider facing North/West corridor (wide doorway z: -13.8..-9.8)
  { id: 'sr-e-bot', minX: -15.5 - W, maxX: -15.5 + W, minZ: -9.8, maxZ: -4.5 },
  // South divider into West Mid Alcove (wide doorway x: -20.5..-16.8)
  { id: 'sr-s-l', minX: -26, maxX: -20.5, minZ: -4.5 - W, maxZ: -4.5 + W },
  { id: 'sr-s-r', minX: -16.8, maxX: -15.5, minZ: -4.5 - W, maxZ: -4.5 + W },

  // ================= WORKSHOP DIVIDERS =================
  // North divider facing West Mid Alcove (wide doorway x: -20.5..-16.8)
  { id: 'ws-n-l', minX: -26, maxX: -20.5, minZ: 3.5 - W, maxZ: 3.5 + W },
  { id: 'ws-n-r', minX: -16.8, maxX: -15.5, minZ: 3.5 - W, maxZ: 3.5 + W },
  // East divider facing West Corridor (wide doorway z: 8.2..12.6)
  { id: 'ws-e-t', minX: -15.5 - W, maxX: -15.5 + W, minZ: 3.5, maxZ: 8.2 },
  { id: 'ws-e-b', minX: -15.5 - W, maxX: -15.5 + W, minZ: 12.6, maxZ: 16.5 },

  // ================= PANTRY / KANTIN DIVIDERS (-10.5..10.5, 8.5..16.5) =================
  // West doorway into West Corridor (wide doorway z: 10.2..14.6)
  { id: 'pt-w-t', minX: -10.5 - W, maxX: -10.5 + W, minZ: 8.5, maxZ: 10.2 },
  { id: 'pt-w-b', minX: -10.5 - W, maxX: -10.5 + W, minZ: 14.6, maxZ: 16.5 },
  // East doorway into East Corridor (wide doorway z: 10.2..14.6)
  { id: 'pt-e-t', minX: 10.5 - W, maxX: 10.5 + W, minZ: 8.5, maxZ: 10.2 },
  { id: 'pt-e-b', minX: 10.5 - W, maxX: 10.5 + W, minZ: 14.6, maxZ: 16.5 },

  // ================= RUANG OWNER DIVIDERS (15.5..26, -17.5..-6.5) =================
  // West divider facing North/East Corridor (wide doorway z: -13.8..-9.8)
  { id: 'ow-w-bot', minX: 15.5 - W, maxX: 15.5 + W, minZ: -9.8, maxZ: -6.5 },
  // South divider into East Mid Alcove (wide doorway x: 17.0..21.0)
  { id: 'ow-s-l', minX: 15.5, maxX: 17.0, minZ: -6.5 - W, maxZ: -6.5 + W },
  { id: 'ow-s-r', minX: 21.0, maxX: 26, minZ: -6.5 - W, maxZ: -6.5 + W },

  // ================= MAIN OFFICE DIVIDERS (15.5..26, -3.5..16.5) =================
  // North divider into East Mid Alcove (wide doorway x: 17.0..21.0)
  { id: 'of-n-l', minX: 15.5, maxX: 17.0, minZ: -3.5 - W, maxZ: -3.5 + W },
  { id: 'of-n-r', minX: 21.0, maxX: 26, minZ: -3.5 - W, maxZ: -3.5 + W },
  // West divider facing East Corridor (wide doorway z: 4.5..9.5)
  { id: 'of-w-t', minX: 15.5 - W, maxX: 15.5 + W, minZ: -3.5, maxZ: 4.5 },
  { id: 'of-w-b', minX: 15.5 - W, maxX: 15.5 + W, minZ: 9.5, maxZ: 16.5 },
];

/** Circular obstacles (Central Meeting Table) */
export const HUNT_CIRCLE_COLLIDERS: ReadonlyArray<{
  id: string;
  x: number;
  z: number;
  radius: number;
}> = [{ id: 'meeting-table', x: 0, z: -1.0, radius: 2.35 }];

/** Emergency Meeting Button position (center of Meeting Room) */
export const HUNT_EMERGENCY_BUTTON = {
  x: 0,
  z: -1.0,
  interactRadius: 3.6,
};

/** 5 Interactive Task Stations placed cleanly in each outer room */
export const HUNT_TASK_STATIONS: HuntTaskStation[] = [
  {
    id: 'task-server-download',
    roomId: 'server',
    title: 'Sinkronisasi Data Server',
    type: 'download',
    x: -24.2,
    z: -15.6,
    rotY: 0,
  },
  {
    id: 'task-workshop-calibrate',
    roomId: 'workshop',
    title: 'Kalibrasi Drone Workshop',
    type: 'calibrate',
    x: -24.2,
    z: 14.5,
    rotY: Math.PI / 2,
  },
  {
    id: 'task-pantry-keycard',
    roomId: 'pantry',
    title: 'Scan Kartu Mesin Kopi',
    type: 'keycard',
    x: 0,
    z: 10.2,
    rotY: 0,
  },
  {
    id: 'task-owner-keypad',
    roomId: 'owner',
    title: 'Dekripsi Brankas Direksi',
    type: 'keypad',
    x: 24.2,
    z: -15.5,
    rotY: -Math.PI / 2,
  },
  {
    id: 'task-office-wires',
    roomId: 'office',
    title: 'Sambung Kabel Kubikel',
    type: 'wires',
    x: 24.2,
    z: 14.2,
    rotY: -Math.PI / 2,
  },
];

/** 2 Sabotage Repair Points */
export const HUNT_SABOTAGE_STATIONS: HuntSabotageStation[] = [
  {
    id: 'sab-lights',
    type: 'lights',
    roomId: 'workshop',
    label: 'Panel Listrik Workshop',
    x: -17.2,
    z: 15.0,
  },
  {
    id: 'sab-reactor',
    type: 'reactor',
    roomId: 'server',
    label: 'Pendingin Server Room',
    x: -17.2,
    z: -15.8,
  },
];

/** 4 Connected Floor Vents (Impostor-only rapid stealth travel across Cikunir Tech Office!) */
export const HUNT_VENTS: HuntVent[] = [
  {
    id: 'vent-nw',
    label: 'Vent Server',
    x: -20.5,
    z: -1.5,
    targetVentId: 'vent-sw',
  },
  {
    id: 'vent-sw',
    label: 'Vent Workshop',
    x: -13.0,
    z: 14.2,
    targetVentId: 'vent-se',
  },
  {
    id: 'vent-se',
    label: 'Vent Pantry Timur',
    x: 13.0,
    z: 14.2,
    targetVentId: 'vent-ne',
  },
  {
    id: 'vent-ne',
    label: 'Vent Ruang Owner',
    x: 13.0,
    z: -12.0,
    targetVentId: 'vent-nw',
  },
];

export const HUNT_MAP_BOUNDS = {
  minX: -27,
  maxX: 27,
  minZ: -19,
  maxZ: 18,
};

export function getHuntSpawnPoint(index: number, total: number): [number, number] {
  const count = Math.max(1, total);
  const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
  const r = 3.8;
  return [Math.cos(angle) * r, -1.0 + Math.sin(angle) * r];
}

export function getRoomAtPosition(x: number, z: number): HuntRoomDef {
  for (const room of HUNT_ROOMS) {
    if (x >= room.minX && x <= room.maxX && z >= room.minZ && z <= room.maxZ) {
      return room;
    }
  }
  return {
    id: 'meeting',
    name: 'Koridor Utama',
    shortName: 'KORIDOR',
    minX: -15.5,
    maxX: 15.5,
    minZ: -14.5,
    maxZ: 16.5,
    accentColor: '#cbd5e1',
    floorColor: '#9aa6b5',
  };
}

export function getRoomById(id: HuntRoomId): HuntRoomDef {
  return HUNT_ROOMS.find((r) => r.id === id) ?? HUNT_ROOMS[0];
}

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

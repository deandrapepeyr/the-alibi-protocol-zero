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

/** Continuous 360° Ring Corridor floors surrounding Meeting Room (zero dead ends in hallway) */
export const HUNT_CORRIDORS: ReadonlyArray<{
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  color: string;
}> = [
  // North Hall (top straight corridor connecting left and right wings)
  { id: 'cor-north', minX: -15.5, maxX: 15.5, minZ: -14.5, maxZ: -9.5, color: '#9aa6b5' },
  // West Hall (vertical corridor on the left separating Server & Workshop from center)
  { id: 'cor-west', minX: -15.5, maxX: -10.5, minZ: -9.5, maxZ: 16.5, color: '#9aa6b5' },
  // East Hall (vertical corridor on the right separating Ruang Owner & Main Office from center)
  { id: 'cor-east', minX: 10.5, maxX: 15.5, minZ: -9.5, maxZ: 16.5, color: '#9aa6b5' },
];

const W = 0.3; // Wall half-thickness (0.6m crisp office walls)

/**
 * Strict Blueprint Rules — Wall, Door & Corridor Connectivity:
 * - Outer Corridor Loop: continuous 360° loop around Meeting Room (North, West, East, Pantry South Bridge)
 * - Meeting Room: 2 doors (West & East only; North/South glass only)
 * - Server Room: 1 door (East wall -> West Hall; connected to Workshop via Vent only)
 * - Workshop: 2 doors (North-East -> West Hall, East/South-East -> Pantry side)
 * - Pantry / Kantin: 2 wide doors (West -> West Hall, East -> East Hall)
 * - Ruang Owner / Direksi: 1 door ONLY (South-West corner -> East/North Hall intersection, Dead End)
 * - Main Office: 2 doors (North-West -> East Hall, South-West -> East Hall near Pantry)
 */
export const HUNT_WALLS: HuntWallAabb[] = [
  // ================= OUTER PERIMETER =================
  // North Hall outer wall
  { id: 'out-n-cor', minX: -15.5, maxX: 15.5, minZ: -14.5 - W, maxZ: -14.5 + W },
  // Server Room outer walls (-26..-15.5, -17.5..-4.5)
  { id: 'out-sr-n', minX: -26 - W, maxX: -15.5 + W, minZ: -17.5 - W, maxZ: -17.5 + W },
  { id: 'out-sr-w', minX: -26 - W, maxX: -26 + W, minZ: -17.5, maxZ: -4.5 + W },
  { id: 'out-sr-e-top', minX: -15.5 - W, maxX: -15.5 + W, minZ: -17.5, maxZ: -14.5 },
  // Solid West Hall outer gap between Server Room (-4.5) and Workshop (3.5)
  { id: 'out-wh-mid', minX: -15.5 - W, maxX: -15.5 + W, minZ: -4.5, maxZ: 3.5 },
  // Workshop outer walls (-26..-15.5, 3.5..16.5)
  { id: 'out-ws-w', minX: -26 - W, maxX: -26 + W, minZ: 3.5 - W, maxZ: 16.5 + W },
  { id: 'out-ws-s', minX: -26 - W, maxX: -15.5 + W, minZ: 16.5 - W, maxZ: 16.5 + W },
  // South bottom wall (West Hall + Pantry + East Hall: -15.5..15.5, z=16.5)
  { id: 'out-s-main', minX: -15.5, maxX: 15.5, minZ: 16.5 - W, maxZ: 16.5 + W },
  // Ruang Owner outer walls (15.5..26, -17.5..-6.5 — single dead-end doorway!)
  { id: 'out-ow-n', minX: 15.5 - W, maxX: 26 + W, minZ: -17.5 - W, maxZ: -17.5 + W },
  { id: 'out-ow-e', minX: 26 - W, maxX: 26 + W, minZ: -17.5, maxZ: -6.5 + W },
  { id: 'out-ow-w-top', minX: 15.5 - W, maxX: 15.5 + W, minZ: -17.5, maxZ: -10.4 },
  // Solid East Hall outer gap between Ruang Owner (-6.5) and Main Office (-3.5)
  { id: 'out-eh-mid', minX: 15.5 - W, maxX: 15.5 + W, minZ: -6.5, maxZ: -3.5 },
  // Main Office outer walls (15.5..26, -3.5..16.5)
  { id: 'out-of-e', minX: 26 - W, maxX: 26 + W, minZ: -3.5 - W, maxZ: 16.5 + W },
  { id: 'out-of-s', minX: 15.5 - W, maxX: 26 + W, minZ: 16.5 - W, maxZ: 16.5 + W },

  // ================= CENTRAL MEETING ROOM (2 Doors: West & East; North/South Glass Only) =================
  { id: 'mr-n-glass', minX: -9.5, maxX: 9.5, minZ: -8.5 - W, maxZ: -8.5 + W, isGlass: true },
  { id: 'mr-s-wall', minX: -10.5, maxX: 10.5, minZ: 6.5 - W, maxZ: 8.5 + W },
  // West sliding doorway (z: -2.5..1.8)
  { id: 'mr-w-t', minX: -10.5, maxX: -9.5 + W, minZ: -9.5, maxZ: -2.5 },
  { id: 'mr-w-b', minX: -10.5, maxX: -9.5 + W, minZ: 1.8, maxZ: 6.5 },
  // East sliding doorway (z: -2.5..1.8)
  { id: 'mr-e-t', minX: 9.5 - W, maxX: 10.5, minZ: -9.5, maxZ: -2.5 },
  { id: 'mr-e-b', minX: 9.5 - W, maxX: 10.5, minZ: 1.8, maxZ: 6.5 },

  // ================= SERVER ROOM (1 Door: East -> West Hall; Solid South Wall) =================
  // East doorway z: -13.8..-9.8
  { id: 'sr-e-bot', minX: -15.5 - W, maxX: -15.5 + W, minZ: -9.8, maxZ: -4.5 },
  // Solid South wall (no walking doorway to Workshop — Vent only!)
  { id: 'sr-s-solid', minX: -26, maxX: -15.5, minZ: -4.5 - W, maxZ: -4.5 + W },

  // ================= WORKSHOP (2 Doors: North-East -> West Hall & South-East -> Pantry side) =================
  // Solid North wall
  { id: 'ws-n-solid', minX: -26, maxX: -15.5, minZ: 3.5 - W, maxZ: 3.5 + W },
  // Door 1 (North-East: z 4.6..7.6) & Door 2 (South-East near Pantry: z 11.8..15.0)
  { id: 'ws-e-top', minX: -15.5 - W, maxX: -15.5 + W, minZ: 3.5, maxZ: 4.6 },
  { id: 'ws-e-mid', minX: -15.5 - W, maxX: -15.5 + W, minZ: 7.6, maxZ: 11.8 },
  { id: 'ws-e-bot', minX: -15.5 - W, maxX: -15.5 + W, minZ: 15.0, maxZ: 16.5 },

  // ================= PANTRY / KANTIN (2 Wide Doors: West & East South Bridge) =================
  { id: 'pt-w-t', minX: -10.5 - W, maxX: -10.5 + W, minZ: 8.5, maxZ: 10.2 },
  { id: 'pt-w-b', minX: -10.5 - W, maxX: -10.5 + W, minZ: 14.6, maxZ: 16.5 },
  { id: 'pt-e-t', minX: 10.5 - W, maxX: 10.5 + W, minZ: 8.5, maxZ: 10.2 },
  { id: 'pt-e-b', minX: 10.5 - W, maxX: 10.5 + W, minZ: 14.6, maxZ: 16.5 },

  // ================= RUANG OWNER / DIREKSI (1 Door ONLY: South-West Corner -> East/North Hall) =================
  // Single South-West doorway: z -10.4..-7.2
  { id: 'ow-w-bot', minX: 15.5 - W, maxX: 15.5 + W, minZ: -7.2, maxZ: -6.5 },
  // Solid South wall (Dead End!)
  { id: 'ow-s-solid', minX: 15.5, maxX: 26, minZ: -6.5 - W, maxZ: -6.5 + W },

  // ================= MAIN OFFICE (2 Doors: North-West -> East Hall & South-West -> Pantry side) =================
  // Solid North wall
  { id: 'of-n-solid', minX: 15.5, maxX: 26, minZ: -3.5 - W, maxZ: -3.5 + W },
  // Door 1 (North-West: z -2.2..1.2) & Door 2 (South-West near Pantry: z 11.4..14.8)
  { id: 'of-w-top', minX: 15.5 - W, maxX: 15.5 + W, minZ: -3.5, maxZ: -2.2 },
  { id: 'of-w-mid', minX: 15.5 - W, maxX: 15.5 + W, minZ: 1.2, maxZ: 11.4 },
  { id: 'of-w-bot', minX: 15.5 - W, maxX: 15.5 + W, minZ: 14.8, maxZ: 16.5 },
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

/**
 * 3 Strictly Paired Underground Vents (Impostor-only stealth travel):
 * (1) Server Room <-> Workshop
 * (2) Workshop <-> Ruang Owner (cross-map secret shortcut!)
 * (3) Pantry / Kantin <-> Main Office
 */
export const HUNT_VENTS: HuntVent[] = [
  // Pair 1: Server Room <-> Workshop
  {
    id: 'vent-server',
    label: 'Vent Server → Workshop',
    x: -20.6,
    z: -6.0,
    targetVentId: 'vent-workshop-n',
  },
  {
    id: 'vent-workshop-n',
    label: 'Vent Workshop → Server',
    x: -20.6,
    z: 5.0,
    targetVentId: 'vent-server',
  },
  // Pair 2: Workshop <-> Ruang Owner (cross-map shortcut!)
  {
    id: 'vent-workshop-s',
    label: 'Vent Workshop → Ruang Owner',
    x: -17.4,
    z: 14.8,
    targetVentId: 'vent-owner',
  },
  {
    id: 'vent-owner',
    label: 'Vent Ruang Owner → Workshop',
    x: 24.0,
    z: -8.0,
    targetVentId: 'vent-workshop-s',
  },
  // Pair 3: Pantry / Kantin <-> Main Office
  {
    id: 'vent-pantry',
    label: 'Vent Pantry → Main Office',
    x: 8.6,
    z: 15.0,
    targetVentId: 'vent-office',
  },
  {
    id: 'vent-office',
    label: 'Vent Main Office → Pantry',
    x: 17.4,
    z: 14.8,
    targetVentId: 'vent-pantry',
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

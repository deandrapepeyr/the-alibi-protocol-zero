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
 * EXACT LAYOUT MATCH OF "MAP: CIKUNIR TECH OFFICE":
 *
 *  [ SERVER ROOM ]    ==== [ NORTH HALL ] ====    [ RUANG OWNER ]
 *        |            |                      |           |
 *  [ WEST ALCOVE ] ---+-[W] [ MEETING ROOM ] [E]-+       | (double door)
 *                     |  |   (solid walls,   |   |       |
 *                     |  |   W & E doors)    |   +--- [ MAIN OFFICE ]
 *  [ WORKSHOP ] ------+-[W]                  [E]-+
 *                     +--- [ PANTRY / KANTIN ] --+
 */
export const HUNT_ROOMS: HuntRoomDef[] = [
  {
    id: 'meeting',
    name: 'Meeting Room',
    shortName: 'MEETING',
    minX: -9.5,
    maxX: 9.5,
    minZ: -8.0,
    maxZ: 6.5,
    accentColor: '#38bdf8',
    floorColor: '#5c728a',
  },
  {
    id: 'server',
    name: 'Server Room',
    shortName: 'SERVER',
    minX: -26,
    maxX: -15.8,
    minZ: -17.5,
    maxZ: -5.2,
    accentColor: '#38bdf8',
    floorColor: '#3e4756',
  },
  {
    id: 'workshop',
    name: 'Workshop & CCTV',
    shortName: 'WORKSHOP',
    minX: -26,
    maxX: -15.8,
    minZ: 2.5,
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
    minX: 15.8,
    maxX: 26,
    minZ: -17.5,
    maxZ: -7.5,
    accentColor: '#fbbf24',
    floorColor: '#926b49',
  },
  {
    id: 'office',
    name: 'Main Office',
    shortName: 'OFFICE',
    minX: 15.8,
    maxX: 26,
    minZ: -5.2,
    maxZ: 15.0,
    accentColor: '#60a5fa',
    floorColor: '#667c94',
  },
];

/** Exact Corridors matching the uploaded Cikunir Tech Office image */
export const HUNT_CORRIDORS: ReadonlyArray<{
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  color: string;
}> = [
  // North Hall (top straight hallway connecting West Hall & East Hall, plus Ruang Owner West entrance)
  { id: 'cor-north', minX: -15.8, maxX: 15.8, minZ: -14.5, maxZ: -9.5, color: '#9aa6b5' },
  // West Hall (vertical corridor between Server/Workshop wing and Meeting Room down to Pantry)
  { id: 'cor-west', minX: -15.8, maxX: -10.5, minZ: -9.5, maxZ: 16.5, color: '#9aa6b5' },
  // East Hall (vertical corridor between Meeting Room and Main Office down to Pantry)
  { id: 'cor-east', minX: 10.5, maxX: 15.8, minZ: -9.5, maxZ: 16.5, color: '#9aa6b5' },
  // West-Mid Alcove directly below Server Room leading right (->) into West Hall
  { id: 'cor-server-exit', minX: -24.5, maxX: -15.8, minZ: -5.2, maxZ: 0.2, color: '#9aa6b5' },
  // Short Double-Door Connector between Ruang Owner (South) and Main Office (North)
  { id: 'cor-owner-office', minX: 18.8, maxX: 22.8, minZ: -7.5, maxZ: -5.2, color: '#9aa6b5' },
];

const W = 0.3; // Wall half-thickness

/**
 * Exact Wall & Doorway Map matching the uploaded "MAP: CIKUNIR TECH OFFICE" image:
 * - Meeting Room: SOLID curved-style North & South walls (NO transparent glass to hallway!),
 *   2 doorways on West & East into West Hall & East Hall.
 * - Server Room: 1 doorway on SOUTH wall -> West-Mid Alcove -> East into West Hall.
 * - Workshop: 1 doorway on EAST-BOTTOM wall -> West Hall (opposite Pantry West door).
 * - Pantry / Kantin: 2 wide doors on West & East connecting West Hall <-> East Hall.
 * - Ruang Owner: West doorway -> North/East Hall corner + South double-door -> Main Office.
 * - Main Office: West doorway -> East Hall (mid-upper, near photocopier) + North double-door -> Ruang Owner.
 */
export const HUNT_WALLS: HuntWallAabb[] = [
  // ================= OUTER PERIMETER =================
  // North Hall top wall
  { id: 'out-n-cor', minX: -15.8, maxX: 15.8, minZ: -14.5 - W, maxZ: -14.5 + W },
  // Server Room outer walls (-26..-15.8, -17.5..-5.2)
  { id: 'out-sr-n', minX: -26 - W, maxX: -15.8 + W, minZ: -17.5 - W, maxZ: -17.5 + W },
  { id: 'out-sr-w', minX: -26 - W, maxX: -26 + W, minZ: -17.5, maxZ: -5.2 + W },
  // Solid East wall of Server Room (NO direct door into North Hall — matches image!)
  { id: 'out-sr-e-solid', minX: -15.8 - W, maxX: -15.8 + W, minZ: -17.5, maxZ: -5.2 },
  // West-Mid Alcove outer left & bottom walls (-24.5..-15.8, -5.2..0.2)
  { id: 'out-alc-w', minX: -24.5 - W, maxX: -24.5 + W, minZ: -5.2, maxZ: 0.2 + W },
  { id: 'out-alc-s', minX: -24.5 - W, maxX: -15.8 + W, minZ: 0.2 - W, maxZ: 0.2 + W },
  // Gap between West-Mid Alcove (z=0.2) and Workshop (z=2.5)
  { id: 'out-wh-gap', minX: -15.8 - W, maxX: -15.8 + W, minZ: 0.2, maxZ: 2.5 },
  // Workshop outer walls (-26..-15.8, 2.5..16.5)
  { id: 'out-ws-n', minX: -26 - W, maxX: -15.8 + W, minZ: 2.5 - W, maxZ: 2.5 + W },
  { id: 'out-ws-w', minX: -26 - W, maxX: -26 + W, minZ: 2.5, maxZ: 16.5 + W },
  { id: 'out-ws-s', minX: -26 - W, maxX: -15.8 + W, minZ: 16.5 - W, maxZ: 16.5 + W },
  // South bottom perimeter wall (West Hall + Pantry + East Hall)
  { id: 'out-s-main', minX: -15.8, maxX: 15.8, minZ: 16.5 - W, maxZ: 16.5 + W },
  // Ruang Owner outer walls (15.8..26, -17.5..-7.5)
  { id: 'out-ow-n', minX: 15.8 - W, maxX: 26 + W, minZ: -17.5 - W, maxZ: -17.5 + W },
  { id: 'out-ow-e', minX: 26 - W, maxX: 26 + W, minZ: -17.5, maxZ: -7.5 + W },
  { id: 'out-ow-w-top', minX: 15.8 - W, maxX: 15.8 + W, minZ: -17.5, maxZ: -13.6 },
  // Connector corridor side walls between Ruang Owner (-7.5) and Main Office (-5.2)
  { id: 'con-oo-l', minX: 18.8 - W, maxX: 18.8 + W, minZ: -7.5, maxZ: -5.2 },
  { id: 'con-oo-r', minX: 22.8 - W, maxX: 22.8 + W, minZ: -7.5, maxZ: -5.2 },
  // East Hall outer wall between Ruang Owner (-7.5) and Main Office (-5.2)
  { id: 'out-eh-gap', minX: 15.8 - W, maxX: 15.8 + W, minZ: -7.5, maxZ: -5.2 },
  // Main Office outer walls (15.8..26, -5.2..15.0)
  { id: 'out-of-e', minX: 26 - W, maxX: 26 + W, minZ: -5.2 - W, maxZ: 15.0 + W },
  { id: 'out-of-s', minX: 15.8 - W, maxX: 26 + W, minZ: 15.0 - W, maxZ: 15.0 + W },
  { id: 'out-eh-bot-e', minX: 15.8 - W, maxX: 15.8 + W, minZ: 15.0, maxZ: 16.5 },

  // ================= CENTRAL MEETING ROOM (SOLID North & South walls — NO see-through glass!) =================
  { id: 'mr-n-solid', minX: -10.5, maxX: 10.5, minZ: -9.5, maxZ: -8.0 + W },
  { id: 'mr-s-solid', minX: -10.5, maxX: 10.5, minZ: 6.5 - W, maxZ: 8.5 + W },
  // West wall of Meeting Room (Doorway z: -2.4..1.8)
  { id: 'mr-w-t', minX: -10.5, maxX: -9.5 + W, minZ: -8.0, maxZ: -2.4 },
  { id: 'mr-w-b', minX: -10.5, maxX: -9.5 + W, minZ: 1.8, maxZ: 6.5 },
  // East wall of Meeting Room (Doorway z: -2.4..1.8)
  { id: 'mr-e-t', minX: 9.5 - W, maxX: 10.5, minZ: -8.0, maxZ: -2.4 },
  { id: 'mr-e-b', minX: 9.5 - W, maxX: 10.5, minZ: 1.8, maxZ: 6.5 },

  // ================= SERVER ROOM SOUTH DOORWAY (into West-Mid Alcove) =================
  // Doorway x: -22.2..-18.6 (matches image!)
  { id: 'sr-s-l', minX: -26, maxX: -22.2, minZ: -5.2 - W, maxZ: -5.2 + W },
  { id: 'sr-s-r', minX: -18.6, maxX: -15.8, minZ: -5.2 - W, maxZ: -5.2 + W },

  // ================= WORKSHOP EAST DOORWAY (bottom-right of Workshop -> West Hall) =================
  // Doorway z: 9.8..13.8 (opposite Pantry West door!)
  { id: 'ws-e-top', minX: -15.8 - W, maxX: -15.8 + W, minZ: 2.5, maxZ: 9.8 },
  { id: 'ws-e-bot', minX: -15.8 - W, maxX: -15.8 + W, minZ: 13.8, maxZ: 16.5 },

  // ================= PANTRY / KANTIN (West & East Wide Doorways) =================
  { id: 'pt-w-t', minX: -10.5 - W, maxX: -10.5 + W, minZ: 8.5, maxZ: 10.0 },
  { id: 'pt-w-b', minX: -10.5 - W, maxX: -10.5 + W, minZ: 14.4, maxZ: 16.5 },
  { id: 'pt-e-t', minX: 10.5 - W, maxX: 10.5 + W, minZ: 8.5, maxZ: 10.0 },
  { id: 'pt-e-b', minX: 10.5 - W, maxX: 10.5 + W, minZ: 14.4, maxZ: 16.5 },

  // ================= RUANG OWNER / DIREKSI (West door to North Hall + South double-door to Main Office) =================
  // West doorway z: -13.6..-9.8
  { id: 'ow-w-bot', minX: 15.8 - W, maxX: 15.8 + W, minZ: -9.8, maxZ: -7.5 },
  // South wall with double-door opening x: 18.8..22.8
  { id: 'ow-s-l', minX: 15.8, maxX: 18.8, minZ: -7.5 - W, maxZ: -7.5 + W },
  { id: 'ow-s-r', minX: 22.8, maxX: 26, minZ: -7.5 - W, maxZ: -7.5 + W },

  // ================= MAIN OFFICE (North double-door to Ruang Owner + West door to East Hall) =================
  // North wall with double-door opening x: 18.8..22.8
  { id: 'of-n-l', minX: 15.8, maxX: 18.8, minZ: -5.2 - W, maxZ: -5.2 + W },
  { id: 'of-n-r', minX: 22.8, maxX: 26, minZ: -5.2 - W, maxZ: -5.2 + W },
  // West doorway facing East Hall (mid-upper, near photocopier, z: -2.4..2.0)
  { id: 'of-w-top', minX: 15.8 - W, maxX: 15.8 + W, minZ: -5.2, maxZ: -2.4 },
  { id: 'of-w-bot', minX: 15.8 - W, maxX: 15.8 + W, minZ: 2.0, maxZ: 15.0 },
];

/** Circular obstacle: Central Meeting Table (radius matches tabletop 2.15 so seated players at r=2.66 never get pushed behind chairs!) */
export const HUNT_CIRCLE_COLLIDERS: ReadonlyArray<{
  id: string;
  x: number;
  z: number;
  radius: number;
}> = [{ id: 'meeting-table', x: 0, z: -0.8, radius: 2.12 }];

/** Solid Furniture / Prop Colliders so players CANNOT walk through desks, racks, counters, or cubicles! */
export const HUNT_PROP_COLLIDERS: HuntWallAabb[] = [
  // Server Room: 6 INDIVIDUAL server rack colliders so players can walk freely BETWEEN every rack!
  { id: 'prop-sr-1a', minX: -24.05, maxX: -22.75, minZ: -13.7, maxZ: -12.7 },
  { id: 'prop-sr-1b', minX: -21.25, maxX: -19.95, minZ: -13.7, maxZ: -12.7 },
  { id: 'prop-sr-1c', minX: -18.45, maxX: -17.15, minZ: -13.7, maxZ: -12.7 },
  { id: 'prop-sr-2a', minX: -24.05, maxX: -22.75, minZ: -9.0, maxZ: -8.0 },
  { id: 'prop-sr-2b', minX: -21.25, maxX: -19.95, minZ: -9.0, maxZ: -8.0 },
  { id: 'prop-sr-2c', minX: -18.45, maxX: -17.15, minZ: -9.0, maxZ: -8.0 },

  // Workshop: wooden drone workbench, boxes & curved CCTV security desk
  { id: 'prop-ws-bench', minX: -23.15, maxX: -19.85, minZ: 9.45, maxZ: 10.95 },
  { id: 'prop-ws-cctv', minX: -19.25, maxX: -16.55, minZ: 5.65, maxZ: 6.75 },
  { id: 'prop-ws-boxes', minX: -25.25, maxX: -23.85, minZ: 13.2, maxZ: 14.4 },

  // Pantry / Kantin: kitchen counter, bins, dispenser, fridge & 2 dining tables
  { id: 'prop-pt-counter', minX: -7.6, maxX: -2.8, minZ: 8.85, maxZ: 9.95 },
  { id: 'prop-pt-bins-fridge', minX: 1.1, maxX: 6.45, minZ: 8.85, maxZ: 10.0 },
  { id: 'prop-pt-table-l', minX: -4.55, maxX: -2.25, minZ: 13.5, maxZ: 14.9 },
  { id: 'prop-pt-table-r', minX: 2.25, maxX: 4.55, minZ: 13.5, maxZ: 14.9 },

  // Ruang Owner / Direksi: mahogany executive desk, steel safe & brown leather sofa
  { id: 'prop-ow-desk', minX: 19.0, maxX: 22.6, minZ: -13.25, maxZ: -11.75 },
  { id: 'prop-ow-safe', minX: 16.45, maxX: 17.95, minZ: -16.55, maxZ: -15.25 },
  { id: 'prop-ow-sofa', minX: 23.8, maxX: 25.0, minZ: -12.1, maxZ: -9.1 },

  // Main Office: photocopier, filing cabinets & 2 rows of dual-monitor cubicles
  { id: 'prop-of-copier', minX: 16.75, maxX: 18.45, minZ: -1.7, maxZ: -0.3 },
  { id: 'prop-of-cabinets', minX: 20.8, maxX: 24.3, minZ: -3.05, maxZ: -2.15 },
  { id: 'prop-of-cubicle-1', minX: 19.6, maxX: 24.4, minZ: 3.15, maxZ: 4.85 },
  { id: 'prop-of-cubicle-2', minX: 19.6, maxX: 24.4, minZ: 8.35, maxZ: 10.05 },
];

/** Emergency Meeting Button position (center of Meeting Room) */
export const HUNT_EMERGENCY_BUTTON = {
  x: 0,
  z: -0.8,
  interactRadius: 3.6,
};

/**
 * 5 Interactive Task Stations attached DIRECTLY to real room objects (no generic kiosks!):
 * 1. Server Room -> Center Server Rack
 * 2. Workshop -> Drone Workbench
 * 3. Pantry -> Espresso Machine on Kitchen Counter
 * 4. Ruang Owner -> Heavy Steel Combination Safe
 * 5. Main Office -> Commercial Photocopier Machine
 */
export const HUNT_TASK_STATIONS: HuntTaskStation[] = [
  {
    id: 'task-server-download',
    roomId: 'server',
    title: 'Sinkronisasi Rak Server',
    type: 'download',
    x: -20.6,
    z: -12.3,
    rotY: 0,
  },
  {
    id: 'task-workshop-calibrate',
    roomId: 'workshop',
    title: 'Kalibrasi Drone',
    type: 'calibrate',
    x: -21.5,
    z: 10.2,
    rotY: 0,
  },
  {
    id: 'task-pantry-keycard',
    roomId: 'pantry',
    title: 'Seduh Mesin Espresso',
    type: 'keycard',
    x: -6.4,
    z: 9.8,
    rotY: 0,
  },
  {
    id: 'task-owner-keypad',
    roomId: 'owner',
    title: 'Buka Brankas Direksi',
    type: 'keypad',
    x: 17.2,
    z: -15.3,
    rotY: 0,
  },
  {
    id: 'task-office-wires',
    roomId: 'office',
    title: 'Kabel Mesin Fotokopi',
    type: 'wires',
    x: 17.6,
    z: -0.9,
    rotY: 0,
  },
];

/** 2 Sabotage Repair Points */
export const HUNT_SABOTAGE_STATIONS: HuntSabotageStation[] = [
  {
    id: 'sab-lights',
    type: 'lights',
    roomId: 'workshop',
    label: 'Panel Listrik Workshop',
    x: -17.5,
    z: 15.0,
  },
  {
    id: 'sab-reactor',
    type: 'reactor',
    roomId: 'server',
    label: 'Pendingin Server Room',
    x: -17.5,
    z: -15.8,
  },
];

/**
 * 3 Paired Underground Vents matching the exact floor vent positions in the image:
 * (1) West-Mid Alcove (below Server) <-> North Hall Left
 * (2) West Hall Bottom (left of Pantry) <-> East Hall Bottom (right of Pantry)
 * (3) North Hall Right (near Owner) <-> West-Mid Alcove (shortcut loop)
 */
export const HUNT_VENTS: HuntVent[] = [
  {
    id: 'vent-alcove',
    label: 'Vent Server Alcove → North Hall Kiri',
    x: -22.2,
    z: -2.4,
    targetVentId: 'vent-north-l',
  },
  {
    id: 'vent-north-l',
    label: 'Vent North Hall Kiri → Server Alcove',
    x: -7.2,
    z: -12.0,
    targetVentId: 'vent-alcove',
  },
  {
    id: 'vent-west-bot',
    label: 'Vent Pantry Kiri → Pantry Kanan',
    x: -13.2,
    z: 14.5,
    targetVentId: 'vent-east-bot',
  },
  {
    id: 'vent-east-bot',
    label: 'Vent Pantry Kanan → Pantry Kiri',
    x: 13.2,
    z: 14.5,
    targetVentId: 'vent-west-bot',
  },
  {
    id: 'vent-north-r',
    label: 'Vent North Hall Kanan → Main Office',
    x: 7.2,
    z: -12.0,
    targetVentId: 'vent-office',
  },
  {
    id: 'vent-office',
    label: 'Vent Main Office → North Hall Kanan',
    x: 18.0,
    z: 13.2,
    targetVentId: 'vent-north-r',
  },
];

export const HUNT_MAP_BOUNDS = {
  minX: -27,
  maxX: 27,
  minZ: -19,
  maxZ: 18,
};

export const HUNT_MEETING_CENTER = { x: 0, z: -0.8 } as const;

/**
 * Maps each player cleanly onto one of the 10 real Meeting Room chairs
 * (MEETING_CHAIR_ANGLES at r = 2.75 around (0, -0.8)), slightly forward on the seat cushion (r = 2.66)
 * so every player sits naturally on their chair facing the center table just like Alibi mode!
 */
export function getHuntSpawnPoint(index: number, total: number): [number, number] {
  const count = Math.max(1, total);
  const chairIndex = Math.round((index / count) * 10) % 10;
  const angle = (chairIndex / 10) * Math.PI * 2;
  const seatRadius = 2.66;
  return [
    HUNT_MEETING_CENTER.x + Math.cos(angle) * seatRadius,
    HUNT_MEETING_CENTER.z + Math.sin(angle) * seatRadius,
  ];
}

export function getHuntSeatFacingRotY(x: number, z: number): number {
  return Math.atan2(HUNT_MEETING_CENTER.x - x, HUNT_MEETING_CENTER.z - z);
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
    minX: -15.8,
    maxX: 15.8,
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
    for (const prop of HUNT_PROP_COLLIDERS) {
      [nx, nz] = resolveCircleAabb(nx, nz, playerRadius, prop);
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

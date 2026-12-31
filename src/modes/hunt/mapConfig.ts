import {
  HuntRoomDef,
  HuntSabotageStation,
  HuntTaskStation,
  HuntVent,
  HuntWallAabb,
} from './types';

/**
 * MAP 1: MIDNIGHT PENTHOUSE TOWER — 2D TOP-DOWN AMONG US EDITION (11 ROOMS · 12 PLAYERS)
 * Coordinate space: 160 × 90 (exact 16:9 match to `/maps/penthouse-tower-2d.jpg`, 1344×756).
 *
 * EXACT 1:1 MATCH TO THE ARTWORK:
 * - Circular GRAND MEETING HALL in the center with ONLY 2 DOORS (West & East)
 * - 11 Rooms: Grand Meeting Hall, Server Vault, Power Generator, CCTV Security,
 *   Sky Lounge, Helipad Access, Ruang CEO, Archive & Brankas, Main Workspace,
 *   VIP Pantry, Storage Basement
 * - 9 Exact Metal Floor Vents (3 triangular clusters) directly on the drawn vent grates!
 */

export const HUNT_MAP_IMAGE_URL = '/maps/penthouse-tower-2d.jpg';

export const HUNT_MAP_BOUNDS = {
  minX: 0,
  maxX: 160,
  minZ: 0,
  maxZ: 90,
};

export const HUNT_MEETING_CENTER = { x: 80.0, z: 47.4 } as const;

export const HUNT_MEETING_ELLIPSE = {
  cx: 80.0,
  cz: 48.2,
  rx: 18.8,
  rz: 14.0,
} as const;

export const HUNT_TABLE_ELLIPSE = {
  cx: 80.0,
  cz: 47.4,
  rx: 8.1,
  rz: 5.5,
} as const;

export const HUNT_EMERGENCY_BUTTON = {
  x: 80.0,
  z: 47.4,
  interactRadius: 12.2,
};

/** 11 Rooms mapped 1:1 to `/maps/penthouse-tower-2d.jpg` */
export const HUNT_ROOMS: HuntRoomDef[] = [
  {
    id: 'meeting',
    name: 'Grand Meeting Hall',
    shortName: 'MEETING',
    minX: 61.0,
    maxX: 99.0,
    minZ: 34.0,
    maxZ: 62.5,
    accentColor: '#f5b951',
    floorColor: '#2a4166',
  },
  {
    id: 'sky_lounge',
    name: 'Sky Lounge',
    shortName: 'LOUNGE',
    minX: 48.8,
    maxX: 84.8,
    minZ: 13.5,
    maxZ: 28.6,
    accentColor: '#e879f9',
    floorColor: '#3f4552',
  },
  {
    id: 'helipad',
    name: 'Helipad Access',
    shortName: 'HELIPAD',
    minX: 85.8,
    maxX: 111.2,
    minZ: 13.5,
    maxZ: 28.6,
    accentColor: '#38bdf8',
    floorColor: '#3b4654',
  },
  {
    id: 'server',
    name: 'Server Vault',
    shortName: 'SERVER',
    minX: 11.4,
    maxX: 38.0,
    minZ: 21.5,
    maxZ: 37.2,
    accentColor: '#38bdf8',
    floorColor: '#374252',
  },
  {
    id: 'generator',
    name: 'Power Generator',
    shortName: 'POWER',
    minX: 9.2,
    maxX: 38.0,
    minZ: 40.5,
    maxZ: 55.2,
    accentColor: '#eab308',
    floorColor: '#4a5360',
  },
  {
    id: 'security',
    name: 'CCTV Security',
    shortName: 'CCTV',
    minX: 11.4,
    maxX: 38.0,
    minZ: 58.2,
    maxZ: 73.5,
    accentColor: '#22d3ee',
    floorColor: '#404b59',
  },
  {
    id: 'ceo',
    name: 'Ruang CEO',
    shortName: 'CEO',
    minX: 121.8,
    maxX: 148.2,
    minZ: 21.5,
    maxZ: 37.2,
    accentColor: '#fbbf24',
    floorColor: '#8d5d38',
  },
  {
    id: 'archive',
    name: 'Archive & Brankas',
    shortName: 'ARCHIVE',
    minX: 121.8,
    maxX: 150.4,
    minZ: 40.5,
    maxZ: 55.2,
    accentColor: '#a78bfa',
    floorColor: '#4c5766',
  },
  {
    id: 'workspace',
    name: 'Main Workspace',
    shortName: 'OFFICE',
    minX: 121.8,
    maxX: 148.2,
    minZ: 58.2,
    maxZ: 73.5,
    accentColor: '#60a5fa',
    floorColor: '#3b4554',
  },
  {
    id: 'pantry',
    name: 'VIP Pantry',
    shortName: 'PANTRY',
    minX: 48.8,
    maxX: 79.4,
    minZ: 67.5,
    maxZ: 84.5,
    accentColor: '#f59e0b',
    floorColor: '#4a4e58',
  },
  {
    id: 'storage',
    name: 'Storage Basement',
    shortName: 'STORAGE',
    minX: 80.6,
    maxX: 111.2,
    minZ: 67.5,
    maxZ: 84.5,
    accentColor: '#fb923c',
    floorColor: '#57606b',
  },
];

/** Exact Walkable Corridors & Doorway Bridges (West & East vertical halls + ONLY 2 Meeting Hall doors!) */
export const HUNT_CORRIDORS: ReadonlyArray<{
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  color: string;
}> = [
  // West & East main vertical hallways
  { id: 'cor-west', minX: 40.2, maxX: 47.4, minZ: 18.2, maxZ: 79.5, color: '#6b7788' },
  { id: 'cor-east', minX: 112.6, maxX: 119.8, minZ: 18.2, maxZ: 79.5, color: '#6b7788' },
  // ONLY 2 Grand Meeting Hall Bridges (West & East — ZERO North/South doors!)
  { id: 'cor-meet-w', minX: 46.8, maxX: 62.5, minZ: 45.2, maxZ: 51.0, color: '#6b7788' },
  { id: 'cor-meet-e', minX: 97.5, maxX: 113.2, minZ: 45.2, maxZ: 51.0, color: '#6b7788' },
  // Doorway connectors between vertical halls & wing rooms
  { id: 'door-server', minX: 37.2, maxX: 41.0, minZ: 25.5, maxZ: 31.8, color: '#6b7788' },
  { id: 'door-gen', minX: 37.2, maxX: 41.0, minZ: 45.2, maxZ: 51.0, color: '#6b7788' },
  { id: 'door-sec', minX: 37.2, maxX: 41.0, minZ: 63.2, maxZ: 69.2, color: '#6b7788' },
  { id: 'door-ceo', minX: 119.0, maxX: 122.8, minZ: 25.5, maxZ: 31.8, color: '#6b7788' },
  { id: 'door-arc', minX: 119.0, maxX: 122.8, minZ: 45.2, maxZ: 51.0, color: '#6b7788' },
  { id: 'door-wrk', minX: 119.0, maxX: 122.8, minZ: 63.2, maxZ: 69.2, color: '#6b7788' },
  // Top wing doorways (West Hall <-> Sky Lounge <-> Helipad Access <-> East Hall)
  { id: 'door-lounge-w', minX: 46.8, maxX: 50.0, minZ: 18.8, maxZ: 24.8, color: '#6b7788' },
  { id: 'door-lounge-heli', minX: 83.8, maxX: 86.8, minZ: 21.8, maxZ: 27.6, color: '#6b7788' },
  { id: 'door-heli-e', minX: 110.0, maxX: 113.2, minZ: 18.8, maxZ: 24.8, color: '#6b7788' },
  // Bottom wing doorways (West Hall <-> VIP Pantry <-> Storage Basement <-> East Hall)
  { id: 'door-pantry-w', minX: 46.8, maxX: 50.0, minZ: 72.2, maxZ: 78.2, color: '#6b7788' },
  { id: 'door-pantry-sto', minX: 78.6, maxX: 81.4, minZ: 73.5, maxZ: 80.5, color: '#6b7788' },
  { id: 'door-sto-e', minX: 110.0, maxX: 113.2, minZ: 72.2, maxZ: 78.2, color: '#6b7788' },
];

/** Exact Walkable Interior Rectangles (keeps players off outer wall borders & deep furniture) */
const WALKABLE_RECTS: ReadonlyArray<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [
  ...HUNT_CORRIDORS,
  // Room interior walkable areas (trimmed neatly inside walls/counters)
  { minX: 49.4, maxX: 84.4, minZ: 18.2, maxZ: 27.8 }, // Sky Lounge
  { minX: 86.2, maxX: 110.6, minZ: 18.0, maxZ: 27.8 }, // Helipad Access
  { minX: 12.2, maxX: 37.6, minZ: 25.0, maxZ: 36.4 }, // Server Vault
  { minX: 10.6, maxX: 37.6, minZ: 44.6, maxZ: 54.0 }, // Power Generator
  { minX: 12.8, maxX: 37.6, minZ: 62.6, maxZ: 72.6 }, // CCTV Security
  { minX: 122.4, maxX: 147.2, minZ: 25.4, maxZ: 36.4 }, // Ruang CEO
  { minX: 122.4, maxX: 149.2, minZ: 45.2, maxZ: 54.2 }, // Archive & Brankas
  { minX: 122.4, maxX: 147.2, minZ: 60.4, maxZ: 72.6 }, // Main Workspace
  { minX: 49.4, maxX: 78.8, minZ: 72.6, maxZ: 83.6 }, // VIP Pantry
  { minX: 81.2, maxX: 110.6, minZ: 70.6, maxZ: 83.6 }, // Storage Basement
];

/**
 * Exact 2D Line-of-Sight Shadow Wall Segments `[x1, z1, x2, z2]` for real Among Us Fog-of-War!
 * Gaps are left at every single doorway so players can peer through open doorways!
 */
export const HUNT_SHADOW_SEGMENTS: ReadonlyArray<[number, number, number, number]> = [
  // West Hall Left Wall (split around Server, Power, CCTV doors)
  [39.8, 17.5, 39.8, 25.5],
  [39.8, 31.8, 39.8, 45.2],
  [39.8, 51.0, 39.8, 63.2],
  [39.8, 69.2, 39.8, 80.5],

  // West Hall Right Wall (split around Sky Lounge, Meeting West, VIP Pantry doors)
  [48.0, 17.5, 48.0, 18.8],
  [48.0, 24.8, 48.0, 45.2],
  [48.0, 51.0, 48.0, 72.2],
  [48.0, 78.2, 48.0, 80.5],

  // East Hall Left Wall (split around Helipad, Meeting East, Storage doors)
  [112.0, 17.5, 112.0, 18.8],
  [112.0, 24.8, 112.0, 45.2],
  [112.0, 51.0, 112.0, 72.2],
  [112.0, 78.2, 112.0, 80.5],

  // East Hall Right Wall (split around CEO, Archive, Workspace doors)
  [120.2, 17.5, 120.2, 25.5],
  [120.2, 31.8, 120.2, 45.2],
  [120.2, 51.0, 120.2, 63.2],
  [120.2, 69.2, 120.2, 80.5],

  // Solid North & South Void Walls separating Grand Meeting Hall from Top/Bottom wings
  [48.0, 29.0, 112.0, 29.0],
  [48.0, 44.8, 61.5, 44.8],
  [98.5, 44.8, 112.0, 44.8],
  [48.0, 51.4, 61.5, 51.4],
  [98.5, 51.4, 112.0, 51.4],
  [48.0, 67.2, 112.0, 67.2],

  // Grand Meeting Hall curved North & South solid walls (NO North/South doors!)
  [61.5, 44.8, 68.0, 36.2],
  [68.0, 36.2, 80.0, 33.8],
  [80.0, 33.8, 92.0, 36.2],
  [92.0, 36.2, 98.5, 44.8],
  [61.5, 51.4, 68.0, 60.2],
  [68.0, 60.2, 80.0, 62.6],
  [80.0, 62.6, 92.0, 60.2],
  [92.0, 60.2, 98.5, 51.4],

  // Wing Room Dividers
  [10.0, 38.5, 39.8, 38.5],
  [10.0, 56.5, 39.8, 56.5],
  [120.2, 38.5, 150.0, 38.5],
  [120.2, 56.5, 150.0, 56.5],
  [85.3, 13.5, 85.3, 21.8],
  [80.0, 67.2, 80.0, 73.5],
  [80.0, 80.5, 80.0, 84.8],
];

// Kept for backward compatibility with SVG mini-map typing
export const HUNT_WALLS: HuntWallAabb[] = [];

/** 10 Exact Object-Attached Task Stations matching the artwork stations! */
export const HUNT_TASK_STATIONS: HuntTaskStation[] = [
  {
    id: 'task-server-sync',
    roomId: 'server',
    title: 'Sinkronisasi Data Server Vault',
    type: 'download',
    x: 24.5,
    z: 30.8,
    rotY: 0,
  },
  {
    id: 'task-generator-wires',
    roomId: 'generator',
    title: 'Sambung Kabel Power Generator',
    type: 'wires',
    x: 20.5,
    z: 49.5,
    rotY: 0,
  },
  {
    id: 'task-security-radar',
    roomId: 'security',
    title: 'Kalibrasi Radar CCTV Security',
    type: 'calibrate',
    x: 21.5,
    z: 66.8,
    rotY: 0,
  },
  {
    id: 'task-lounge-card',
    roomId: 'sky_lounge',
    title: 'Scan Kartu Akses Sky Lounge',
    type: 'keycard',
    x: 62.5,
    z: 21.8,
    rotY: 0,
  },
  {
    id: 'task-helipad-beacon',
    roomId: 'helipad',
    title: 'Kalibrasi Beacon Helipad',
    type: 'calibrate',
    x: 96.5,
    z: 19.5,
    rotY: 0,
  },
  {
    id: 'task-ceo-safe',
    roomId: 'ceo',
    title: 'Verifikasi Brankas Ruang CEO',
    type: 'keypad',
    x: 138.0,
    z: 27.5,
    rotY: 0,
  },
  {
    id: 'task-archive-code',
    roomId: 'archive',
    title: 'Dekripsi Brankas Archive',
    type: 'keypad',
    x: 142.0,
    z: 46.8,
    rotY: 0,
  },
  {
    id: 'task-workspace-upload',
    roomId: 'workspace',
    title: 'Upload Laporan Main Workspace',
    type: 'download',
    x: 135.5,
    z: 66.5,
    rotY: 0,
  },
  {
    id: 'task-pantry-espresso',
    roomId: 'pantry',
    title: 'Seduh Mesin Espresso VIP',
    type: 'keycard',
    x: 56.5,
    z: 74.0,
    rotY: 0,
  },
  {
    id: 'task-storage-panel',
    roomId: 'storage',
    title: 'Perbaiki Panel Storage Basement',
    type: 'wires',
    x: 96.0,
    z: 77.5,
    rotY: 0,
  },
];

export const HUNT_SABOTAGE_STATIONS: HuntSabotageStation[] = [
  {
    id: 'sab-lights',
    type: 'lights',
    roomId: 'generator',
    label: 'Panel Listrik Power Generator',
    x: 16.5,
    z: 45.2,
  },
  {
    id: 'sab-reactor',
    type: 'reactor',
    roomId: 'server',
    label: 'Terminal Pendingin Server Vault',
    x: 17.5,
    z: 27.5,
  },
];

/** 9 Exact Floor Vents placed directly on top of the drawn metal vent grates in the artwork! */
export const HUNT_VENTS: HuntVent[] = [
  // Cluster A (West Tech Triangle): Server Vault -> West Hall -> CCTV Security -> Server Vault
  {
    id: 'vent-server',
    label: 'Server Vault',
    x: 34.8,
    z: 34.5,
    targetVentId: 'vent-west-hall',
  },
  {
    id: 'vent-west-hall',
    label: 'Koridor Barat',
    x: 44.0,
    z: 48.2,
    targetVentId: 'vent-security',
  },
  {
    id: 'vent-security',
    label: 'CCTV Security',
    x: 34.8,
    z: 70.8,
    targetVentId: 'vent-server',
  },

  // Cluster B (North-South Triangle): Sky Lounge -> Helipad Access -> Storage Basement -> Sky Lounge
  {
    id: 'vent-lounge',
    label: 'Sky Lounge',
    x: 79.8,
    z: 25.4,
    targetVentId: 'vent-helipad',
  },
  {
    id: 'vent-helipad',
    label: 'Helipad Access',
    x: 99.0,
    z: 25.4,
    targetVentId: 'vent-storage',
  },
  {
    id: 'vent-storage',
    label: 'Storage Basement',
    x: 88.0,
    z: 71.8,
    targetVentId: 'vent-lounge',
  },

  // Cluster C (East Executive Triangle): Ruang CEO -> East Hall -> Main Workspace -> Ruang CEO
  {
    id: 'vent-ceo',
    label: 'Ruang CEO',
    x: 124.8,
    z: 34.5,
    targetVentId: 'vent-east-hall',
  },
  {
    id: 'vent-east-hall',
    label: 'Koridor Timur',
    x: 115.8,
    z: 48.2,
    targetVentId: 'vent-workspace',
  },
  {
    id: 'vent-workspace',
    label: 'Main Workspace',
    x: 124.8,
    z: 61.2,
    targetVentId: 'vent-ceo',
  },
];

/** Maps up to 12 players cleanly onto the 12 chairs drawn around the Grand Meeting Hall table! */
export function getHuntSpawnPoint(index: number, total: number): [number, number] {
  const count = Math.max(1, total);
  const chairIndex = Math.round((index / count) * 12) % 12;
  const angle = (chairIndex / 12) * Math.PI * 2 - Math.PI / 2;
  return [
    HUNT_MEETING_CENTER.x + Math.cos(angle) * 10.6,
    HUNT_MEETING_CENTER.z + Math.sin(angle) * 7.4,
  ];
}

export function getHuntSeatFacingRotY(x: number, z: number): number {
  return Math.atan2(HUNT_MEETING_CENTER.x - x, HUNT_MEETING_CENTER.z - z);
}

export function getRoomAtPosition(x: number, z: number): HuntRoomDef {
  const dx = (x - HUNT_MEETING_ELLIPSE.cx) / HUNT_MEETING_ELLIPSE.rx;
  const dz = (z - HUNT_MEETING_ELLIPSE.cz) / HUNT_MEETING_ELLIPSE.rz;
  if (dx * dx + dz * dz <= 1.05) {
    return HUNT_ROOMS[0];
  }
  for (const room of HUNT_ROOMS) {
    if (room.id === 'meeting') continue;
    if (x >= room.minX && x <= room.maxX && z >= room.minZ && z <= room.maxZ) {
      return room;
    }
  }
  return {
    id: 'meeting',
    name: 'Koridor Tower',
    shortName: 'KORIDOR',
    minX: 40,
    maxX: 120,
    minZ: 18,
    maxZ: 80,
    accentColor: '#94a3b8',
    floorColor: '#6b7788',
  };
}

/** Exact walkable-zone containment check (mathematically impossible to clip into walls or void!) */
export function isPointWalkable2D(x: number, z: number): boolean {
  // Reject center Meeting Table obstacle
  const tdx = (x - HUNT_TABLE_ELLIPSE.cx) / HUNT_TABLE_ELLIPSE.rx;
  const tdz = (z - HUNT_TABLE_ELLIPSE.cz) / HUNT_TABLE_ELLIPSE.rz;
  if (tdx * tdx + tdz * tdz < 1.0) return false;

  // Accept circular Grand Meeting Hall floor
  const mdx = (x - HUNT_MEETING_ELLIPSE.cx) / HUNT_MEETING_ELLIPSE.rx;
  const mdz = (z - HUNT_MEETING_ELLIPSE.cz) / HUNT_MEETING_ELLIPSE.rz;
  if (mdx * mdx + mdz * mdz <= 1.0) return true;

  // Accept any walkable corridor, doorway bridge, or room floor
  for (const r of WALKABLE_RECTS) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return true;
    }
  }
  return false;
}

/** Smooth 2D sliding movement solver that keeps players strictly inside walkable floors & doorways */
export function resolveHuntMove2D(
  curX: number,
  curZ: number,
  nextX: number,
  nextZ: number
): [number, number] {
  if (isPointWalkable2D(nextX, nextZ)) return [nextX, nextZ];
  if (isPointWalkable2D(nextX, curZ)) return [nextX, curZ];
  if (isPointWalkable2D(curX, nextZ)) return [curX, nextZ];
  return [curX, curZ];
}

// Legacy alias kept for compatibility
export function resolveHuntCollision(
  nextX: number,
  nextZ: number,
  _playerRadius?: number
): [number, number] {
  return [nextX, nextZ];
}

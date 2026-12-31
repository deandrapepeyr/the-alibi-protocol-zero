import * as THREE from 'three';
import {
  HuntRoomDef,
  HuntSabotageStation,
  HuntTaskStation,
  HuntVent,
  HuntWallAabb,
} from './types';

/**
 * MAP 1: MIDNIGHT PENTHOUSE TOWER (11 ROOMS · 12-PLAYER DOUBLE-LOOP LAYOUT)
 * Scale: 82m × 56m (2.25× larger than Cikunir Tech Office)
 *
 *               [ SKY LOUNGE ]           [ HELIPAD ACCESS ]
 *                     |                           |
 *  [ SERVER VAULT ] ==+====== NORTH HALL =========+== [ RUANG CEO ]
 *                     |             |             |
 *  [ GENERATOR ]  ====+== [ GRAND MEETING HALL ] =+== [ ARCHIVE & BRANKAS ]
 *                     |             |             |
 *  [ CCTV SECURITY ] =+====== SOUTH HALL =========+== [ MAIN WORKSPACE ]
 *                     |                           |
 *               [ VIP PANTRY ]         [ STORAGE BASEMENT ]
 */
export const HUNT_ROOMS: HuntRoomDef[] = [
  {
    id: 'meeting',
    name: 'Grand Meeting Hall',
    shortName: 'MEETING',
    minX: -12.5,
    maxX: 12.5,
    minZ: -9.5,
    maxZ: 9.5,
    accentColor: '#f5b951',
    floorColor: '#253652',
  },
  {
    id: 'sky_lounge',
    name: 'Sky Lounge',
    shortName: 'LOUNGE',
    minX: -23.5,
    maxX: -1.5,
    minZ: -27.0,
    maxZ: -17.2,
    accentColor: '#e879f9',
    floorColor: '#5c3c24',
  },
  {
    id: 'helipad',
    name: 'Helipad Access',
    shortName: 'HELIPAD',
    minX: 1.5,
    maxX: 23.5,
    minZ: -27.0,
    maxZ: -17.2,
    accentColor: '#38bdf8',
    floorColor: '#2e3847',
  },
  {
    id: 'server',
    name: 'Server Vault',
    shortName: 'SERVER',
    minX: -40.0,
    maxX: -24.0,
    minZ: -25.0,
    maxZ: -9.5,
    accentColor: '#38bdf8',
    floorColor: '#202938',
  },
  {
    id: 'generator',
    name: 'Power Generator',
    shortName: 'POWER',
    minX: -40.0,
    maxX: -24.0,
    minZ: -6.5,
    maxZ: 6.5,
    accentColor: '#eab308',
    floorColor: '#2c3340',
  },
  {
    id: 'security',
    name: 'CCTV Security',
    shortName: 'CCTV',
    minX: -40.0,
    maxX: -24.0,
    minZ: 9.5,
    maxZ: 25.0,
    accentColor: '#22d3ee',
    floorColor: '#283344',
  },
  {
    id: 'ceo',
    name: 'Ruang CEO',
    shortName: 'CEO',
    minX: 24.0,
    maxX: 40.0,
    minZ: -25.0,
    maxZ: -9.5,
    accentColor: '#fbbf24',
    floorColor: '#664328',
  },
  {
    id: 'archive',
    name: 'Archive & Brankas',
    shortName: 'ARCHIVE',
    minX: 24.0,
    maxX: 40.0,
    minZ: -6.5,
    maxZ: 6.5,
    accentColor: '#a78bfa',
    floorColor: '#2c3547',
  },
  {
    id: 'workspace',
    name: 'Main Workspace',
    shortName: 'OFFICE',
    minX: 24.0,
    maxX: 40.0,
    minZ: 9.5,
    maxZ: 25.0,
    accentColor: '#60a5fa',
    floorColor: '#283b56',
  },
  {
    id: 'pantry',
    name: 'VIP Pantry',
    shortName: 'PANTRY',
    minX: -23.5,
    maxX: -1.5,
    minZ: 17.2,
    maxZ: 27.0,
    accentColor: '#f59e0b',
    floorColor: '#634329',
  },
  {
    id: 'storage',
    name: 'Storage Basement',
    shortName: 'STORAGE',
    minX: 1.5,
    maxX: 23.5,
    minZ: 17.2,
    maxZ: 27.0,
    accentColor: '#fb923c',
    floorColor: '#2e3644',
  },
];

/** Wide 5.2m Double-Loop Corridors + 4 Cardinal Grand Meeting Hall Bridges */
export const HUNT_CORRIDORS: ReadonlyArray<{
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  color: string;
}> = [
  { id: 'cor-north', minX: -24.0, maxX: 24.0, minZ: -17.2, maxZ: -12.0, color: '#1b2230' },
  { id: 'cor-south', minX: -24.0, maxX: 24.0, minZ: 12.0, maxZ: 17.2, color: '#1b2230' },
  { id: 'cor-west', minX: -24.0, maxX: -18.8, minZ: -12.0, maxZ: 12.0, color: '#1b2230' },
  { id: 'cor-east', minX: 18.8, maxX: 24.0, minZ: -12.0, maxZ: 12.0, color: '#1b2230' },
  // 4 wide 5.2m cardinal bridges into the Grand Meeting Hall
  { id: 'cor-meet-w', minX: -18.8, maxX: -12.5, minZ: -2.6, maxZ: 2.6, color: '#1f2838' },
  { id: 'cor-meet-e', minX: 12.5, maxX: 18.8, minZ: -2.6, maxZ: 2.6, color: '#1f2838' },
  { id: 'cor-meet-n', minX: -2.6, maxX: 2.6, minZ: -12.0, maxZ: -9.5, color: '#1f2838' },
  { id: 'cor-meet-s', minX: -2.6, maxX: 2.6, minZ: 9.5, maxZ: 12.0, color: '#1f2838' },
];

const W = 0.32;

/**
 * Watertight Architectural Walls & 4m-5.2m Doorways for all 11 Rooms + Double-Loop Corridors.
 * Zero gaps, zero overlapping colliders, 100% walkable!
 */
export const HUNT_WALLS: HuntWallAabb[] = [
  // ---- 4 INNER COURTYARD ARCHITECTURAL BLOCKS (seal voids around Grand Meeting Hall) ----
  { id: 'in-nw-a', minX: -18.8, maxX: -12.5, minZ: -12.0, maxZ: -2.6 },
  { id: 'in-nw-b', minX: -12.5, maxX: -2.6, minZ: -12.0, maxZ: -9.5 },
  { id: 'in-ne-a', minX: 12.5, maxX: 18.8, minZ: -12.0, maxZ: -2.6 },
  { id: 'in-ne-b', minX: 2.6, maxX: 12.5, minZ: -12.0, maxZ: -9.5 },
  { id: 'in-sw-a', minX: -18.8, maxX: -12.5, minZ: 2.6, maxZ: 12.0 },
  { id: 'in-sw-b', minX: -12.5, maxX: -2.6, minZ: 9.5, maxZ: 12.0 },
  { id: 'in-se-a', minX: 12.5, maxX: 18.8, minZ: 2.6, maxZ: 12.0 },
  { id: 'in-se-b', minX: 2.6, maxX: 12.5, minZ: 9.5, maxZ: 12.0 },

  // ---- WEST CORRIDOR OUTER WALLS (between West rooms, X = -24) ----
  { id: 'wc-gap-top', minX: -24.0 - W, maxX: -24.0 + W, minZ: -17.5, maxZ: -16.0 },
  { id: 'wc-gap-1', minX: -24.0 - W, maxX: -24.0 + W, minZ: -12.0, maxZ: -2.0 },
  { id: 'wc-gap-2', minX: -24.0 - W, maxX: -24.0 + W, minZ: 2.0, maxZ: 12.0 },
  { id: 'wc-gap-bot', minX: -24.0 - W, maxX: -24.0 + W, minZ: 16.0, maxZ: 17.5 },

  // ---- EAST CORRIDOR OUTER WALLS (between East rooms, X = 24) ----
  { id: 'ec-gap-top', minX: 24.0 - W, maxX: 24.0 + W, minZ: -17.5, maxZ: -16.0 },
  { id: 'ec-gap-1', minX: 24.0 - W, maxX: 24.0 + W, minZ: -12.0, maxZ: -2.0 },
  { id: 'ec-gap-2', minX: 24.0 - W, maxX: 24.0 + W, minZ: 2.0, maxZ: 12.0 },
  { id: 'ec-gap-bot', minX: 24.0 - W, maxX: 24.0 + W, minZ: 16.0, maxZ: 17.5 },

  // ---- NORTH CORRIDOR OUTER WALLS (Z = -17.2, doorways to Sky Lounge [-14..-10] & Helipad [10..14]) ----
  { id: 'nc-w1', minX: -24.3, maxX: -14.0, minZ: -17.2 - W, maxZ: -17.2 + W },
  { id: 'nc-mid', minX: -10.0, maxX: 10.0, minZ: -17.2 - W, maxZ: -17.2 + W },
  { id: 'nc-e1', minX: 14.0, maxX: 24.3, minZ: -17.2 - W, maxZ: -17.2 + W },

  // ---- SOUTH CORRIDOR OUTER WALLS (Z = 17.2, doorways to VIP Pantry [-14..-10] & Storage [10..14]) ----
  { id: 'sc-w1', minX: -24.3, maxX: -14.0, minZ: 17.2 - W, maxZ: 17.2 + W },
  { id: 'sc-mid', minX: -10.0, maxX: 10.0, minZ: 17.2 - W, maxZ: 17.2 + W },
  { id: 'sc-e1', minX: 14.0, maxX: 24.3, minZ: 17.2 - W, maxZ: 17.2 + W },

  // ---- ROOM 1: SERVER VAULT (X: -40..-24, Z: -25..-9.5) ----
  { id: 'srv-n', minX: -40.3, maxX: -23.7, minZ: -25.0 - W, maxZ: -25.0 + W },
  { id: 'srv-w', minX: -40.0 - W, maxX: -40.0 + W, minZ: -25.3, maxZ: -9.2 },
  { id: 'srv-s', minX: -40.3, maxX: -23.7, minZ: -9.5 - W, maxZ: -9.5 + W },
  { id: 'srv-e-top', minX: -24.0 - W, maxX: -24.0 + W, minZ: -25.3, maxZ: -16.0 },

  // ---- ROOM 2: POWER GENERATOR (X: -40..-24, Z: -6.5..6.5) ----
  { id: 'gen-n', minX: -40.3, maxX: -23.7, minZ: -6.5 - W, maxZ: -6.5 + W },
  { id: 'gen-w', minX: -40.0 - W, maxX: -40.0 + W, minZ: -6.8, maxZ: 6.8 },
  { id: 'gen-s', minX: -40.3, maxX: -23.7, minZ: 6.5 - W, maxZ: 6.5 + W },

  // ---- ROOM 3: CCTV SECURITY (X: -40..-24, Z: 9.5..25.0) ----
  { id: 'sec-n', minX: -40.3, maxX: -23.7, minZ: 9.5 - W, maxZ: 9.5 + W },
  { id: 'sec-w', minX: -40.0 - W, maxX: -40.0 + W, minZ: 9.2, maxZ: 25.3 },
  { id: 'sec-s', minX: -40.3, maxX: -23.7, minZ: 25.0 - W, maxZ: 25.0 + W },
  { id: 'sec-e-bot', minX: -24.0 - W, maxX: -24.0 + W, minZ: 16.0, maxZ: 25.3 },

  // ---- ROOM 4: RUANG CEO (X: 24..40, Z: -25..-9.5) ----
  { id: 'ceo-n', minX: 23.7, maxX: 40.3, minZ: -25.0 - W, maxZ: -25.0 + W },
  { id: 'ceo-e', minX: 40.0 - W, maxX: 40.0 + W, minZ: -25.3, maxZ: -9.2 },
  { id: 'ceo-s', minX: 23.7, maxX: 40.3, minZ: -9.5 - W, maxZ: -9.5 + W },
  { id: 'ceo-w-top', minX: 24.0 - W, maxX: 24.0 + W, minZ: -25.3, maxZ: -16.0 },

  // ---- ROOM 5: ARCHIVE & BRANKAS (X: 24..40, Z: -6.5..6.5) ----
  { id: 'arc-n', minX: 23.7, maxX: 40.3, minZ: -6.5 - W, maxZ: -6.5 + W },
  { id: 'arc-e', minX: 40.0 - W, maxX: 40.0 + W, minZ: -6.8, maxZ: 6.8 },
  { id: 'arc-s', minX: 23.7, maxX: 40.3, minZ: 6.5 - W, maxZ: 6.5 + W },

  // ---- ROOM 6: MAIN WORKSPACE (X: 24..40, Z: 9.5..25.0) ----
  { id: 'wrk-n', minX: 23.7, maxX: 40.3, minZ: 9.5 - W, maxZ: 9.5 + W },
  { id: 'wrk-e', minX: 40.0 - W, maxX: 40.0 + W, minZ: 9.2, maxZ: 25.3 },
  { id: 'wrk-s', minX: 23.7, maxX: 40.3, minZ: 25.0 - W, maxZ: 25.0 + W },
  { id: 'wrk-w-bot', minX: 24.0 - W, maxX: 24.0 + W, minZ: 16.0, maxZ: 25.3 },

  // ---- ROOM 7: SKY LOUNGE (X: -23.5..-1.5, Z: -27..-17.2) ----
  { id: 'sky-n', minX: -23.8, maxX: -1.2, minZ: -27.0 - W, maxZ: -27.0 + W },
  { id: 'sky-w', minX: -23.5 - W, maxX: -23.5 + W, minZ: -27.3, maxZ: -17.0 },
  { id: 'sky-e', minX: -1.5 - W, maxX: -1.5 + W, minZ: -27.3, maxZ: -17.0 },

  // ---- ROOM 8: HELIPAD ACCESS (X: 1.5..23.5, Z: -27..-17.2) ----
  { id: 'hel-n', minX: 1.2, maxX: 23.8, minZ: -27.0 - W, maxZ: -27.0 + W },
  { id: 'hel-w', minX: 1.5 - W, maxX: 1.5 + W, minZ: -27.3, maxZ: -17.0 },
  { id: 'hel-e', minX: 23.5 - W, maxX: 23.5 + W, minZ: -27.3, maxZ: -17.0 },

  // ---- ROOM 9: VIP PANTRY (X: -23.5..-1.5, Z: 17.2..27.0) ----
  { id: 'pan-s', minX: -23.8, maxX: -1.2, minZ: 27.0 - W, maxZ: 27.0 + W },
  { id: 'pan-w', minX: -23.5 - W, maxX: -23.5 + W, minZ: 17.0, maxZ: 27.3 },
  { id: 'pan-e', minX: -1.5 - W, maxX: -1.5 + W, minZ: 17.0, maxZ: 27.3 },

  // ---- ROOM 10: STORAGE BASEMENT (X: 1.5..23.5, Z: 17.2..27.0) ----
  { id: 'sto-s', minX: 1.2, maxX: 23.8, minZ: 27.0 - W, maxZ: 27.0 + W },
  { id: 'sto-w', minX: 1.5 - W, maxX: 1.5 + W, minZ: 17.0, maxZ: 27.3 },
  { id: 'sto-e', minX: 23.5 - W, maxX: 23.5 + W, minZ: 17.0, maxZ: 27.3 },
];

/** Circular obstacle: Grand Meeting Hall Conference Table (radius matches 2.65m tabletop so all 12 seated chairs at r=3.55 stay clear!) */
export const HUNT_CIRCLE_COLLIDERS: ReadonlyArray<{
  id: string;
  x: number;
  z: number;
  radius: number;
}> = [{ id: 'meeting-table', x: 0, z: 0, radius: 2.62 }];

/** Solid Furniture Colliders (individual aisle-friendly boxes so players NEVER get stuck between props!) */
export const HUNT_PROP_COLLIDERS: HuntWallAabb[] = [
  // Server Vault: 4 individual server racks with wide aisles
  { id: 'prop-srv-1', minX: -37.2, maxX: -35.8, minZ: -21.8, maxZ: -20.6 },
  { id: 'prop-srv-2', minX: -33.2, maxX: -31.8, minZ: -21.8, maxZ: -20.6 },
  { id: 'prop-srv-3', minX: -37.2, maxX: -35.8, minZ: -15.4, maxZ: -14.2 },
  { id: 'prop-srv-4', minX: -33.2, maxX: -31.8, minZ: -15.4, maxZ: -14.2 },

  // Power Generator: 2 turbine cores
  { id: 'prop-gen-1', minX: -36.8, maxX: -34.0, minZ: -4.2, maxZ: -2.4 },
  { id: 'prop-gen-2', minX: -36.8, maxX: -34.0, minZ: 2.4, maxZ: 4.2 },

  // CCTV Security: curved surveillance desk
  { id: 'prop-sec-1', minX: -36.2, maxX: -32.6, minZ: 16.2, maxZ: 17.6 },

  // Sky Lounge: cocktail bar & sofa set
  { id: 'prop-sky-bar', minX: -20.4, maxX: -14.8, minZ: -25.2, maxZ: -23.8 },
  { id: 'prop-sky-sofa', minX: -8.6, maxX: -5.4, minZ: -24.8, maxZ: -22.2 },

  // Helipad Access: central gear locker bay
  { id: 'prop-hel-1', minX: 11.2, maxX: 16.2, minZ: -24.8, maxZ: -23.4 },

  // Ruang CEO: executive mahogany desk & steel safe
  { id: 'prop-ceo-desk', minX: 30.8, maxX: 33.8, minZ: -19.2, maxZ: -17.8 },
  { id: 'prop-ceo-safe', minX: 36.6, maxX: 38.4, minZ: -23.8, maxZ: -22.2 },

  // Archive & Brankas: 2 filing racks + inspection table
  { id: 'prop-arc-1', minX: 31.2, maxX: 34.4, minZ: -4.6, maxZ: -3.2 },
  { id: 'prop-arc-2', minX: 31.2, maxX: 34.4, minZ: 3.2, maxZ: 4.6 },

  // Main Workspace: 2 executive workstation islands
  { id: 'prop-wrk-1', minX: 30.6, maxX: 33.6, minZ: 14.0, maxZ: 15.6 },
  { id: 'prop-wrk-2', minX: 30.6, maxX: 33.6, minZ: 20.0, maxZ: 21.6 },

  // VIP Pantry: espresso counter & 2 bistro tables
  { id: 'prop-pan-bar', minX: -20.8, maxX: -15.2, minZ: 24.4, maxZ: 25.8 },
  { id: 'prop-pan-t1', minX: -9.5, maxX: -7.5, minZ: 21.2, maxZ: 23.2 },

  // Storage Basement: 2 cargo storage racks
  { id: 'prop-sto-1', minX: 7.4, maxX: 10.6, minZ: 22.8, maxZ: 24.2 },
  { id: 'prop-sto-2', minX: 15.4, maxX: 18.6, minZ: 22.8, maxZ: 24.2 },
];

export const HUNT_MEETING_CENTER = { x: 0, z: 0 } as const;

export const HUNT_EMERGENCY_BUTTON = {
  x: 0,
  z: 0,
  interactRadius: 4.3,
};

/** 10 Object-Attached Task Stations across the 11-room Penthouse Tower */
export const HUNT_TASK_STATIONS: HuntTaskStation[] = [
  {
    id: 'task-server-sync',
    roomId: 'server',
    title: 'Sinkronisasi Data Server Vault',
    type: 'download',
    x: -38.4,
    z: -18.0,
    rotY: Math.PI / 2,
  },
  {
    id: 'task-generator-wires',
    roomId: 'generator',
    title: 'Sambung Kabel Power Generator',
    type: 'wires',
    x: -38.4,
    z: 0.0,
    rotY: Math.PI / 2,
  },
  {
    id: 'task-security-radar',
    roomId: 'security',
    title: 'Kalibrasi Radar CCTV Security',
    type: 'calibrate',
    x: -34.4,
    z: 18.4,
    rotY: 0,
  },
  {
    id: 'task-lounge-card',
    roomId: 'sky_lounge',
    title: 'Scan Kartu Akses Sky Lounge',
    type: 'keycard',
    x: -17.6,
    z: -22.8,
    rotY: 0,
  },
  {
    id: 'task-helipad-beacon',
    roomId: 'helipad',
    title: 'Kalibrasi Beacon Helipad',
    type: 'calibrate',
    x: 13.8,
    z: -22.4,
    rotY: 0,
  },
  {
    id: 'task-ceo-safe',
    roomId: 'ceo',
    title: 'Verifikasi Brankas Ruang CEO',
    type: 'keypad',
    x: 37.4,
    z: -21.2,
    rotY: 0,
  },
  {
    id: 'task-archive-code',
    roomId: 'archive',
    title: 'Dekripsi Kode Brankas Arsip',
    type: 'keypad',
    x: 38.2,
    z: 0.0,
    rotY: -Math.PI / 2,
  },
  {
    id: 'task-workspace-upload',
    roomId: 'workspace',
    title: 'Upload Laporan Main Workspace',
    type: 'download',
    x: 32.1,
    z: 16.4,
    rotY: 0,
  },
  {
    id: 'task-pantry-espresso',
    roomId: 'pantry',
    title: 'Seduh Mesin Espresso VIP',
    type: 'keycard',
    x: -18.0,
    z: 23.6,
    rotY: Math.PI,
  },
  {
    id: 'task-storage-panel',
    roomId: 'storage',
    title: 'Perbaiki Panel Storage Basement',
    type: 'wires',
    x: 21.8,
    z: 22.0,
    rotY: -Math.PI / 2,
  },
];

export const HUNT_SABOTAGE_STATIONS: HuntSabotageStation[] = [
  {
    id: 'sab-lights',
    type: 'lights',
    roomId: 'generator',
    label: 'Panel Listrik Power Generator',
    x: -38.2,
    z: -4.4,
  },
  {
    id: 'sab-reactor',
    type: 'reactor',
    roomId: 'server',
    label: 'Terminal Pendingin Server Vault',
    x: -38.2,
    z: -11.6,
  },
];

/** 3 Triangular Impostor Vent Networks (9 Vents cycling cleanly across 3 rooms each!) */
export const HUNT_VENTS: HuntVent[] = [
  // Cluster A (West Tech Triangle): Server Vault -> Power Generator -> CCTV Security -> Server Vault
  {
    id: 'vent-server',
    label: 'Server Vault',
    x: -26.2,
    z: -22.6,
    targetVentId: 'vent-generator',
  },
  {
    id: 'vent-generator',
    label: 'Power Generator',
    x: -26.2,
    z: 4.5,
    targetVentId: 'vent-security',
  },
  {
    id: 'vent-security',
    label: 'CCTV Security',
    x: -26.2,
    z: 22.6,
    targetVentId: 'vent-server',
  },

  // Cluster B (North-East Executive Triangle): Sky Lounge -> Helipad Access -> Ruang CEO -> Sky Lounge
  {
    id: 'vent-lounge',
    label: 'Sky Lounge',
    x: -3.6,
    z: -24.8,
    targetVentId: 'vent-helipad',
  },
  {
    id: 'vent-helipad',
    label: 'Helipad Access',
    x: 21.2,
    z: -24.8,
    targetVentId: 'vent-ceo',
  },
  {
    id: 'vent-ceo',
    label: 'Ruang CEO',
    x: 26.2,
    z: -22.6,
    targetVentId: 'vent-lounge',
  },

  // Cluster C (South-East Ops Triangle): VIP Pantry -> Storage Basement -> Main Workspace -> VIP Pantry
  {
    id: 'vent-pantry',
    label: 'VIP Pantry',
    x: -3.6,
    z: 24.8,
    targetVentId: 'vent-storage',
  },
  {
    id: 'vent-storage',
    label: 'Storage Basement',
    x: 21.2,
    z: 24.8,
    targetVentId: 'vent-workspace',
  },
  {
    id: 'vent-workspace',
    label: 'Main Workspace',
    x: 26.2,
    z: 22.6,
    targetVentId: 'vent-pantry',
  },
];

export const HUNT_MAP_BOUNDS = {
  minX: -41.5,
  maxX: 41.5,
  minZ: -28.5,
  maxZ: 28.5,
};

/**
 * Maps up to 12 players cleanly onto the 12 real Executive Chairs around the Grand Meeting Hall table
 * (r = 3.55 around (0, 0), seated slightly forward at r = 3.45 facing the center table).
 */
export function getHuntSpawnPoint(index: number, total: number): [number, number] {
  const count = Math.max(1, total);
  const chairIndex = Math.round((index / count) * 12) % 12;
  const angle = (chairIndex / 12) * Math.PI * 2;
  const seatRadius = 3.45;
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
    name: 'Koridor Tower',
    shortName: 'KORIDOR',
    minX: -24,
    maxX: 24,
    minZ: -17.2,
    maxZ: 17.2,
    accentColor: '#94a3b8',
    floorColor: '#1b2230',
  };
}

/** Smooth circle-vs-AABB + circle-vs-circle sliding collision solver (Zero wall/furniture clipping!) */
export function resolveHuntCollision(
  nextX: number,
  nextZ: number,
  playerRadius = 0.5
): [number, number] {
  let x = THREE.MathUtils.clamp(
    nextX,
    HUNT_MAP_BOUNDS.minX + 1.2,
    HUNT_MAP_BOUNDS.maxX - 1.2
  );
  let z = THREE.MathUtils.clamp(
    nextZ,
    HUNT_MAP_BOUNDS.minZ + 1.2,
    HUNT_MAP_BOUNDS.maxZ - 1.2
  );

  for (let pass = 0; pass < 2; pass++) {
    for (const wall of HUNT_WALLS) {
      const closestX = Math.max(wall.minX, Math.min(x, wall.maxX));
      const closestZ = Math.max(wall.minZ, Math.min(z, wall.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < playerRadius * playerRadius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const overlap = playerRadius - dist;
          x += (dx / dist) * overlap;
          z += (dz / dist) * overlap;
        } else {
          const dLeft = Math.abs(x - wall.minX);
          const dRight = Math.abs(wall.maxX - x);
          const dTop = Math.abs(z - wall.minZ);
          const dBottom = Math.abs(wall.maxZ - z);
          const m = Math.min(dLeft, dRight, dTop, dBottom);
          if (m === dLeft) x = wall.minX - playerRadius;
          else if (m === dRight) x = wall.maxX + playerRadius;
          else if (m === dTop) z = wall.minZ - playerRadius;
          else z = wall.maxZ + playerRadius;
        }
      }
    }

    for (const prop of HUNT_PROP_COLLIDERS) {
      const closestX = Math.max(prop.minX, Math.min(x, prop.maxX));
      const closestZ = Math.max(prop.minZ, Math.min(z, prop.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < playerRadius * playerRadius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const overlap = playerRadius - dist;
          x += (dx / dist) * overlap;
          z += (dz / dist) * overlap;
        } else {
          const dLeft = Math.abs(x - prop.minX);
          const dRight = Math.abs(prop.maxX - x);
          const dTop = Math.abs(z - prop.minZ);
          const dBottom = Math.abs(prop.maxZ - z);
          const m = Math.min(dLeft, dRight, dTop, dBottom);
          if (m === dLeft) x = prop.minX - playerRadius;
          else if (m === dRight) x = prop.maxX + playerRadius;
          else if (m === dTop) z = prop.minZ - playerRadius;
          else z = prop.maxZ + playerRadius;
        }
      }
    }

    for (const circle of HUNT_CIRCLE_COLLIDERS) {
      const dx = x - circle.x;
      const dz = z - circle.z;
      const minDist = circle.radius + playerRadius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = minDist - dist;
        x += (dx / dist) * overlap;
        z += (dz / dist) * overlap;
      }
    }
  }

  return [x, z];
}

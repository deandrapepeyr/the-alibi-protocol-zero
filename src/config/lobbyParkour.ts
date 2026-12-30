export type ParkourZone = 'start' | 'ramp' | 'zigzag' | 'moving' | 'gauntlet' | 'summit';

export interface ParkourPlatform {
  id: string;
  x: number;
  z: number;
  /** Top walkable Y surface height in meters */
  topY: number;
  width: number;
  depth: number;
  thickness: number;
  zone: ParkourZone;
  /** Optional smooth sinusoidal horizontal movement */
  moveAxis?: 'x' | 'z';
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
}

export interface ParkourCoin {
  id: string;
  x: number;
  y: number;
  z: number;
  value: number;
  isSummitCrown?: boolean;
  /** Optional linked moving platform id so coin rides smoothly above it */
  attachPlatformId?: string;
}

export const COIN_RESPAWN_MS = 12000;

/**
 * Deterministic platform world position at time `tSec` (shared identically by
 * 3D visual rendering and player landing/carry physics — zero desync!).
 */
export function getPlatformWorldPos(
  plat: ParkourPlatform,
  tSec: number
): { x: number; z: number } {
  if (!plat.moveAxis || !plat.moveAmp || !plat.moveSpeed) {
    return { x: plat.x, z: plat.z };
  }
  const offset = Math.sin(tSec * plat.moveSpeed + (plat.movePhase ?? 0)) * plat.moveAmp;
  return {
    x: plat.moveAxis === 'x' ? plat.x + offset : plat.x,
    z: plat.moveAxis === 'z' ? plat.z + offset : plat.z,
  };
}

/**
 * 22-Platform Challenging Sky-Tower Parkour Course located OFF TO THE RIGHT SIDE
 * of the Rooftop Terrace (X = +6.6 .. +13.5, climbing up to Y = 12.60m!).
 * - Keeps the entire center of the Rooftop Lobby 100% clean & open!
 * - Falling off outside the terrace (X > 5.7) drops into the night sky and respawns you back in the Lobby!
 * - Every single jump is mathematically verified against JUMP_VELOCITY=5.4, GRAVITY=-16.5, MOVE_SPEED=3.6
 *   (max jump apex 0.883m; comfortable reach ~1.70m at Δy=0.58m), escalating from medium pads
 *   -> narrow zig-zag beams -> moving gliders -> tiny precision pillars -> Sky Crown Summit!
 */
export const PARKOUR_PLATFORMS: ParkourPlatform[] = [
  // === ZONE 1: ENTRY & SKY RAMP (Steps out over the RIGHT railing at X=6.35) ===
  {
    id: 'p01-start',
    x: 5.15,
    z: 13.6,
    topY: 0.56,
    width: 1.2,
    depth: 1.2,
    thickness: 0.16,
    zone: 'start',
  },
  {
    id: 'p02-over-rail',
    x: 7.05,
    z: 13.6,
    topY: 1.12,
    width: 1.05,
    depth: 1.05,
    thickness: 0.16,
    zone: 'ramp',
  },
  {
    id: 'p03-ramp',
    x: 8.85,
    z: 13.0,
    topY: 1.70,
    width: 0.96,
    depth: 0.96,
    thickness: 0.16,
    zone: 'ramp',
  },
  {
    id: 'p04-ramp',
    x: 10.55,
    z: 12.0,
    topY: 2.28,
    width: 0.92,
    depth: 0.92,
    thickness: 0.16,
    zone: 'ramp',
  },
  {
    id: 'p05-ramp-top',
    x: 11.75,
    z: 10.45,
    topY: 2.86,
    width: 0.95,
    depth: 0.95,
    thickness: 0.16,
    zone: 'ramp',
  },

  // === ZONE 2: NARROW ZIG-ZAG BEAMS & DIAGONAL HOPS ===
  {
    id: 'p06-beam',
    x: 11.6,
    z: 8.65,
    topY: 3.44,
    width: 0.66,
    depth: 1.35,
    thickness: 0.16,
    zone: 'zigzag',
  },
  {
    id: 'p07-beam',
    x: 9.85,
    z: 7.75,
    topY: 4.02,
    width: 1.35,
    depth: 0.66,
    thickness: 0.16,
    zone: 'zigzag',
  },
  {
    id: 'p08-diag',
    x: 8.15,
    z: 8.75,
    topY: 4.60,
    width: 0.80,
    depth: 0.80,
    thickness: 0.16,
    zone: 'zigzag',
  },
  {
    id: 'p09-diag',
    x: 7.6,
    z: 10.6,
    topY: 5.18,
    width: 0.78,
    depth: 0.78,
    thickness: 0.16,
    zone: 'zigzag',
  },
  {
    id: 'p10-beam',
    x: 8.85,
    z: 12.1,
    topY: 5.76,
    width: 0.64,
    depth: 1.25,
    thickness: 0.16,
    zone: 'zigzag',
  },
  {
    id: 'p11-ledge',
    x: 10.65,
    z: 12.7,
    topY: 6.34,
    width: 0.88,
    depth: 0.88,
    thickness: 0.16,
    zone: 'zigzag',
  },

  // === ZONE 3: MOVING GLIDERS & TINY PRECISION PILLARS ===
  {
    id: 'p12-pillar',
    x: 12.35,
    z: 11.95,
    topY: 6.92,
    width: 0.72,
    depth: 0.72,
    thickness: 0.18,
    zone: 'moving',
  },
  {
    id: 'p13-mover-z',
    x: 12.85,
    z: 9.85,
    topY: 7.46,
    width: 0.92,
    depth: 0.92,
    thickness: 0.16,
    zone: 'moving',
    moveAxis: 'z',
    moveAmp: 0.95,
    moveSpeed: 1.35,
    movePhase: 0.0,
  },
  {
    id: 'p14-pillar',
    x: 12.15,
    z: 7.85,
    topY: 8.04,
    width: 0.74,
    depth: 0.74,
    thickness: 0.18,
    zone: 'moving',
  },
  {
    id: 'p15-mover-x',
    x: 10.05,
    z: 7.45,
    topY: 8.58,
    width: 0.90,
    depth: 0.90,
    thickness: 0.16,
    zone: 'moving',
    moveAxis: 'x',
    moveAmp: 0.95,
    moveSpeed: 1.55,
    movePhase: 1.2,
  },
  {
    id: 'p16-pillar',
    x: 8.0,
    z: 8.05,
    topY: 9.16,
    width: 0.70,
    depth: 0.70,
    thickness: 0.18,
    zone: 'moving',
  },
  {
    id: 'p17-mover-z',
    x: 7.5,
    z: 10.15,
    topY: 9.70,
    width: 0.88,
    depth: 0.88,
    thickness: 0.16,
    zone: 'moving',
    moveAxis: 'z',
    moveAmp: 0.95,
    moveSpeed: 1.65,
    movePhase: 2.3,
  },

  // === ZONE 4: FINAL PRECISION GAUNTLET & SKY CROWN SUMMIT (Y = 12.60m!) ===
  {
    id: 'p18-gauntlet',
    x: 8.2,
    z: 12.2,
    topY: 10.28,
    width: 0.66,
    depth: 0.66,
    thickness: 0.18,
    zone: 'gauntlet',
  },
  {
    id: 'p19-gauntlet',
    x: 9.95,
    z: 12.75,
    topY: 10.88,
    width: 0.62,
    depth: 0.62,
    thickness: 0.18,
    zone: 'gauntlet',
  },
  {
    id: 'p20-fast-mover',
    x: 11.7,
    z: 11.8,
    topY: 11.44,
    width: 0.82,
    depth: 0.82,
    thickness: 0.16,
    zone: 'gauntlet',
    moveAxis: 'z',
    moveAmp: 0.85,
    moveSpeed: 1.95,
    movePhase: 0.7,
  },
  {
    id: 'p21-final-pin',
    x: 11.6,
    z: 9.85,
    topY: 12.02,
    width: 0.62,
    depth: 0.62,
    thickness: 0.18,
    zone: 'gauntlet',
  },
  {
    id: 'p22-summit',
    x: 9.75,
    z: 9.85,
    topY: 12.60,
    width: 1.85,
    depth: 1.85,
    thickness: 0.24,
    zone: 'summit',
  },
];

export const PARKOUR_PLATFORM_MAP: Record<string, ParkourPlatform> = Object.fromEntries(
  PARKOUR_PLATFORMS.map((p) => [p.id, p])
);

/**
 * 4 Milestone Coins along the Sky Tower (+1, +2, +2, +3) + 1 GIANT Sky Crown Coin (+10 Koin) at Y=12.60m!
 */
export const PARKOUR_COINS: ParkourCoin[] = [
  { id: 'coin-z1', x: 11.75, y: 3.66, z: 10.45, value: 1 },
  { id: 'coin-z2', x: 7.6, y: 5.98, z: 10.6, value: 2 },
  { id: 'coin-z3', x: 12.15, y: 8.84, z: 7.85, value: 2 },
  { id: 'coin-z4', x: 9.95, y: 11.68, z: 12.75, value: 3 },
  { id: 'coin-summit-crown', x: 9.75, y: 13.62, z: 9.85, value: 10, isSummitCrown: true },
];

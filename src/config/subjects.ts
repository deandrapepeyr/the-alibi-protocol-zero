import { ChatMessage, SubjectConfig, SubjectId } from '../types/game';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const TABLE_HEIGHT = 0.78;
export const TABLE_RADIUS = 1.75;
export const SEAT_RADIUS = 2.48;
export const INDICATOR_RADIUS = 1.56;

export const SUBJECT_IDS: SubjectId[] = [
  'SUBJECT-A',
  'SUBJECT-B',
  'SUBJECT-C',
  'SUBJECT-D',
  'SUBJECT-E',
  'SUBJECT-F',
  'SUBJECT-G',
  'SUBJECT-H',
  'SUBJECT-I',
  'SUBJECT-J',
  'SUBJECT-K',
  'SUBJECT-L',
];

export interface TableLayoutMetrics {
  tableRadius: number;
  seatRadius: number;
  indicatorRadius: number;
  eyeRadius: number;
}

/**
 * Scales the circular penthouse table & chair ring smoothly for 5 to 12 players
 * so chairs never overlap and always stay comfortably inside the 12x12 lounge.
 */
export function getTableMetrics(seatCount: number): TableLayoutMetrics {
  const clamped = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, seatCount));
  if (clamped <= 5) {
    return {
      tableRadius: 1.75,
      seatRadius: 2.48,
      indicatorRadius: 1.56,
      eyeRadius: 2.66,
    };
  }
  if (clamped <= 8) {
    return {
      tableRadius: 2.15,
      seatRadius: 2.88,
      indicatorRadius: 1.95,
      eyeRadius: 3.06,
    };
  }
  return {
    tableRadius: 2.58,
    seatRadius: 3.32,
    indicatorRadius: 2.38,
    eyeRadius: 3.5,
  };
}

/**
 * Builds evenly-spaced chair & tabletop LED coordinates for `seatCount` seats (5..12).
 * Seat 0 (SUBJECT-A) is always at +Z facing the panoramic city window (-Z).
 */
export function buildSubjectConfigs(seatCount: number): SubjectConfig[] {
  const count = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, seatCount));
  const { seatRadius, indicatorRadius } = getTableMetrics(count);

  return SUBJECT_IDS.slice(0, count).map((id, index) => {
    const angleRad = (index * Math.PI * 2) / count;
    const sin = Math.sin(angleRad);
    const cos = Math.cos(angleRad);

    return {
      id,
      seatIndex: index,
      angleRad,
      seatPosition: [sin * seatRadius, 0, cos * seatRadius],
      indicatorPosition: [sin * indicatorRadius, TABLE_HEIGHT + 0.045, cos * indicatorRadius],
      accentColor: id === 'SUBJECT-C' ? '#e2a94c' : '#c98a2b',
      isPlayer: id === 'SUBJECT-A',
      isAnomalyTarget: id === 'SUBJECT-C',
    };
  });
}

export const SUBJECT_CONFIGS: SubjectConfig[] = buildSubjectConfigs(MAX_PLAYERS);

export function getSubjectConfig(
  id: SubjectId,
  configs: SubjectConfig[] = SUBJECT_CONFIGS
): SubjectConfig {
  return configs.find((s) => s.id === id) ?? configs[0];
}

export function getSaboteurCount(playerCount: number): number {
  if (playerCount >= 10) return 3;
  if (playerCount >= 7) return 2;
  return 1;
}

export function getTurnDurationSeconds(playerCount: number): number {
  if (playerCount >= 10) return 15;
  if (playerCount >= 7) return 20;
  return 25;
}

export const INTRO_SUBTITLE =
  'Satu di antara kalian memegang kata berbeda. Uji alibi mereka sebelum malam berakhir.';

export const INTRO_DURATION_SECONDS = 10.5;

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [];

export const AMBIENT_SCRIPTED_LINES: Array<{ sender: SubjectId; text: string }> = [];

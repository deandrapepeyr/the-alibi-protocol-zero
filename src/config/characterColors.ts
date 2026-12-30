import { SubjectId } from '../types/game';

export type CharacterColorId =
  | 'crimson'
  | 'cobalt'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'cyan'
  | 'rose'
  | 'orange'
  | 'lime'
  | 'teal'
  | 'indigo'
  | 'coral'
  | 'yellow'
  | 'obsidian'
  | 'frost'
  | 'bronze';

export interface CharacterColorPreset {
  id: CharacterColorId;
  name: string;
  /** Bright UI swatch & floor-ring accent hex */
  swatch: string;
  /** Main hood & scarf fabric tint */
  hood: string;
  /** Billowing twin cape fabric tint */
  cape: string;
  /** Bright edge trim (hood brim, tunic V-trim, right mantle) */
  trim: string;
  /** Inner chest gambeson tint */
  chest: string;
  /** Dark complementary back coat tint */
  coatBack: string;
  /** Glowing emissive eye color */
  eyes: string;
}

/**
 * 16 distinct, high-contrast Sabotager suit palettes (supports up to 12 players
 * with 4+ spare colors always available).
 */
export const CHARACTER_COLORS: CharacterColorPreset[] = [
  {
    id: 'crimson',
    name: 'Crimson',
    swatch: '#e11d48',
    hood: '#9e1b30',
    cape: '#8e1629',
    trim: '#c22540',
    chest: '#85182a',
    coatBack: '#542024',
    eyes: '#ff222c',
  },
  {
    id: 'cobalt',
    name: 'Cobalt',
    swatch: '#3b82f6',
    hood: '#1d4ed8',
    cape: '#1e40af',
    trim: '#3b82f6',
    chest: '#1d3fa0',
    coatBack: '#1c264a',
    eyes: '#38bdf8',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    swatch: '#10b981',
    hood: '#047857',
    cape: '#065f46',
    trim: '#10b981',
    chest: '#065f46',
    coatBack: '#15382e',
    eyes: '#34d399',
  },
  {
    id: 'amber',
    name: 'Amber',
    swatch: '#f59e0b',
    hood: '#b45309',
    cape: '#92400e',
    trim: '#d97706',
    chest: '#8f3f0e',
    coatBack: '#472a16',
    eyes: '#fde047',
  },
  {
    id: 'violet',
    name: 'Violet',
    swatch: '#8b5cf6',
    hood: '#6d28d9',
    cape: '#5b21b6',
    trim: '#8b5cf6',
    chest: '#5521a8',
    coatBack: '#311d4d',
    eyes: '#d8b4fe',
  },
  {
    id: 'cyan',
    name: 'Cyan',
    swatch: '#06b6d4',
    hood: '#0e7490',
    cape: '#155e75',
    trim: '#06b6d4',
    chest: '#14586e',
    coatBack: '#173440',
    eyes: '#67e8f9',
  },
  {
    id: 'rose',
    name: 'Magenta',
    swatch: '#ec4899',
    hood: '#be185d',
    cape: '#9d174d',
    trim: '#ec4899',
    chest: '#99154b',
    coatBack: '#4a1b34',
    eyes: '#f9a8d4',
  },
  {
    id: 'orange',
    name: 'Orange',
    swatch: '#f97316',
    hood: '#c2410c',
    cape: '#9a3412',
    trim: '#f97316',
    chest: '#9c3614',
    coatBack: '#4d2214',
    eyes: '#fdba74',
  },
  {
    id: 'lime',
    name: 'Lime',
    swatch: '#84cc16',
    hood: '#4d7c0f',
    cape: '#3f6212',
    trim: '#84cc16',
    chest: '#3d5e12',
    coatBack: '#263614',
    eyes: '#bef264',
  },
  {
    id: 'teal',
    name: 'Teal',
    swatch: '#14b8a6',
    hood: '#0f766e',
    cape: '#115e59',
    trim: '#14b8a6',
    chest: '#0f5752',
    coatBack: '#153636',
    eyes: '#5eead4',
  },
  {
    id: 'indigo',
    name: 'Indigo',
    swatch: '#6366f1',
    hood: '#4338ca',
    cape: '#3730a3',
    trim: '#6366f1',
    chest: '#342d99',
    coatBack: '#211f4d',
    eyes: '#a5b4fc',
  },
  {
    id: 'coral',
    name: 'Coral',
    swatch: '#fb7185',
    hood: '#be3a52',
    cape: '#a12f44',
    trim: '#f45b74',
    chest: '#992d40',
    coatBack: '#4f222c',
    eyes: '#fda4af',
  },
  {
    id: 'yellow',
    name: 'Gold',
    swatch: '#eab308',
    hood: '#a16207',
    cape: '#854d0e',
    trim: '#eab308',
    chest: '#7d490d',
    coatBack: '#422c14',
    eyes: '#fef08a',
  },
  {
    id: 'obsidian',
    name: 'Shadow',
    swatch: '#71717a',
    hood: '#2c2d35',
    cape: '#22232a',
    trim: '#4b4d59',
    chest: '#24252c',
    coatBack: '#191a20',
    eyes: '#ff2424',
  },
  {
    id: 'frost',
    name: 'Frost',
    swatch: '#e2e8f0',
    hood: '#b8c4d4',
    cape: '#94a3b8',
    trim: '#dce5f0',
    chest: '#9aa8ba',
    coatBack: '#475569',
    eyes: '#38bdf8',
  },
  {
    id: 'bronze',
    name: 'Copper',
    swatch: '#b47448',
    hood: '#7c4a2a',
    cape: '#653b20',
    trim: '#a4643b',
    chest: '#633a20',
    coatBack: '#3b2416',
    eyes: '#fbbf24',
  },
];

export const CHARACTER_COLOR_MAP: Record<CharacterColorId, CharacterColorPreset> =
  Object.fromEntries(CHARACTER_COLORS.map((c) => [c.id, c])) as Record<
    CharacterColorId,
    CharacterColorPreset
  >;

export const DEFAULT_SLOT_COLORS: Record<SubjectId, CharacterColorId> = {
  'SUBJECT-A': 'crimson',
  'SUBJECT-B': 'cobalt',
  'SUBJECT-C': 'emerald',
  'SUBJECT-D': 'amber',
  'SUBJECT-E': 'violet',
  'SUBJECT-F': 'cyan',
  'SUBJECT-G': 'orange',
  'SUBJECT-H': 'rose',
  'SUBJECT-I': 'lime',
  'SUBJECT-J': 'teal',
  'SUBJECT-K': 'indigo',
  'SUBJECT-L': 'frost',
};

export const SAVED_COLOR_STORAGE_KEY = 'alibi_saved_color_v1';

export function isValidCharacterColorId(val: unknown): val is CharacterColorId {
  return typeof val === 'string' && val in CHARACTER_COLOR_MAP;
}

export function loadSavedCharacterColor(): CharacterColorId {
  try {
    const raw = localStorage.getItem(SAVED_COLOR_STORAGE_KEY);
    if (isValidCharacterColorId(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'crimson';
}

export function saveCharacterColor(colorId: CharacterColorId): void {
  try {
    localStorage.setItem(SAVED_COLOR_STORAGE_KEY, colorId);
  } catch {
    // ignore storage errors
  }
}

export function getCharacterColorPreset(
  colorId?: CharacterColorId | null,
  fallbackSubjectId?: SubjectId
): CharacterColorPreset {
  if (colorId && CHARACTER_COLOR_MAP[colorId]) {
    return CHARACTER_COLOR_MAP[colorId];
  }
  const fallbackId = fallbackSubjectId ? DEFAULT_SLOT_COLORS[fallbackSubjectId] : 'crimson';
  return CHARACTER_COLOR_MAP[fallbackId] ?? CHARACTER_COLORS[0];
}

export function pickFirstAvailableColor(
  usedColors: Iterable<CharacterColorId>,
  preferred?: CharacterColorId
): CharacterColorId {
  const used = new Set(usedColors);
  if (preferred && !used.has(preferred)) return preferred;
  const available = CHARACTER_COLORS.find((c) => !used.has(c.id));
  return available ? available.id : preferred ?? 'crimson';
}

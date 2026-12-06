import type { LevelId } from './ai';
import type { Frequency } from './cutscenes';
import type { ArenaId } from './roster';

export interface Settings {
  music: number;
  sfx: number;
  reduce: boolean;
  frequency: Frequency;
  arena: ArenaId;
  level: LevelId;
  human: 'w' | 'b';
  timed: boolean;
  flip: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  music: 0.7,
  sfx: 0.8,
  reduce: false,
  frequency: 'normal',
  arena: 'shrine',
  level: 'storm',
  human: 'w',
  timed: false,
  flip: true,
};

const KEY = 'chessanime-settings';
const SETTINGS_V = 2;
const GAL = 'chessanime-gallery';

function storage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function loadSettings(): Settings {
  const raw = storage()?.getItem(KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<Settings> & { v?: number };
    const settings: Settings = {
      ...DEFAULT_SETTINGS,
      ...parsed,
      reduce: parsed.v === SETTINGS_V && typeof parsed.reduce === 'boolean' ? parsed.reduce : false,
    };
    if (parsed.v !== SETTINGS_V) saveSettings(settings);
    return settings;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  storage()?.setItem(KEY, JSON.stringify({ ...settings, v: SETTINGS_V }));
}

export function loadGallery(): string[] {
  const raw = storage()?.getItem(GAL);
  if (!raw) return [];
  try {
    const ids = JSON.parse(raw) as unknown;
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveGallery(ids: string[]): void {
  storage()?.setItem(GAL, JSON.stringify(ids));
}

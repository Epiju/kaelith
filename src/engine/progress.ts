import type { PlayState } from './puzzle.ts';

const KEY = 'kaelith:v1';

export interface IslandSave {
  entries: string[];
  revealed: number[];
  doneAt?: string;
}

export interface Save {
  islands: Record<string, IslandSave>;
  finaleSeen?: boolean;
  /** story pages already shown once: 'prologue', 'opening', 'howto', and each island's chapter card */
  seen?: string[];
  /** badges earned, with the date they were */
  badges?: Record<string, string>;
  stats?: Stats;
}

/** Little counters for the badges. */
export interface Stats {
  words: number;
  wrong: number;
  hints: number;
  /** Diddy petted on the title screen */
  pets: number;
  bestCombo: number;
  /** a word was found between midnight and five in the morning */
  night?: boolean;
  /** chapter 11 read to its last page */
  finale?: boolean;
}

export const NO_STATS: Stats = { words: 0, wrong: 0, hints: 0, pets: 0, bestCombo: 0 };

export function withStats(save: Save, f: (s: Stats) => Partial<Stats>): Save {
  const st = { ...NO_STATS, ...save.stats };
  return { ...save, stats: { ...st, ...f(st) } };
}

export function markSeen(save: Save, key: string): Save {
  return save.seen?.includes(key) ? save : { ...save, seen: [...(save.seen ?? []), key] };
}

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Save;
      if (s && typeof s === 'object' && s.islands) return s;
    }
  } catch {
    /* private mode or corrupted: start fresh */
  }
  return { islands: {} };
}

export function writeSave(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* storage full or unavailable: the game still works for this visit */
  }
}

export function withIsland(save: Save, id: string, st: PlayState, done: boolean): Save {
  const prev = save.islands[id];
  return {
    ...save,
    islands: {
      ...save.islands,
      [id]: {
        entries: st.entries,
        revealed: st.revealed,
        doneAt: done ? (prev?.doneAt ?? new Date().toString()) : undefined,
      },
    },
  };
}

/** A new voyage: the islands and the story start again, the souvenirs (badges, the opening) are kept. */
export function resetSave(prev?: Save): Save {
  const kept: Save = {
    islands: {},
    seen: prev?.seen?.filter((k) => k === 'opening' || k === 'howto'),
    badges: prev?.badges,
    stats: prev?.stats,
  };
  writeSave(kept);
  return kept;
}

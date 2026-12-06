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
  /** story pages already shown once: 'prologue', and each island's chapter card */
  seen?: string[];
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

export function resetSave(): Save {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  return { islands: {} };
}

import { backupRead, backupWrite } from './backup.ts';
import { solvedWords, type PlayState, type Puzzle } from './puzzle.ts';
import { gridSig } from './regrid.ts';

export const SAVE_KEY = 'kaelith:v1';

export interface IslandSave {
  entries: string[];
  revealed: number[];
  usedClue?: boolean;
  /** Words discovered across attempts at an unfinished grid. A finished island unlocks all of them. */
  found?: string[];
  /** Discovery order differs from crossword numbering, especially after a restart. */
  lastFound?: string;
  doneAt?: string;
  /** the fingerprint of the grid this was played on (see regrid.ts): a changed grid does not inherit old letters */
  grid?: string;
  /** the most stars this island was finished with: a grid started over keeps them */
  best?: number;
}

export interface Save {
  islands: Record<string, IslandSave>;
  /** The secret crossword has its own progress, outside the six-island voyage. */
  bonus?: IslandSave;
  /** Numeric bookmarks retain their original meaning (0–13 for the story, 14 for Julien's letter). */
  finalePage?: number | 'delivery';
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
  /** At least one round completed here without a clue or a revealed letter. */
  unassisted?: boolean;
  /** a word was found between midnight and five in the morning */
  night?: boolean;
  /** chapter 11 read to its last page */
  finale?: boolean;
  /** the title logo poked */
  pokes?: number;
  /** little secrets touched in the scenes */
  secrets?: number;
}

export const NO_STATS: Stats = {
  words: 0,
  wrong: 0,
  hints: 0,
  pets: 0,
  bestCombo: 0,
};

export function withStats(save: Save, f: (s: Stats) => Partial<Stats>): Save {
  const st = { ...NO_STATS, ...save.stats };
  return { ...save, stats: { ...st, ...f(st) } };
}

export function markSeen(save: Save, key: string): Save {
  return save.seen?.includes(key) ? save : { ...save, seen: [...(save.seen ?? []), key] };
}

/** A save from an older build, or one hurt in storage: every island keeps the shape the game reads. */
function mend(s: Save): Save {
  const repair = (x: IslandSave): IslandSave => ({
    ...x,
    found: Array.isArray(x.found) ? x.found.filter((id) => typeof id === 'string') : undefined,
    lastFound: typeof x.lastFound === 'string' ? x.lastFound : undefined,
    entries: Array.isArray(x.entries) ? x.entries.map((e) => (typeof e === 'string' ? e : '')) : [],
    revealed: Array.isArray(x.revealed) ? x.revealed.filter((n) => Number.isInteger(n)) : [],
  });
  const islands: Record<string, IslandSave> = {};
  for (const [id, x] of Object.entries(s.islands)) {
    if (x && typeof x === 'object') islands[id] = repair(x);
  }
  if (s.bonus) return { ...s, islands, bonus: repair(s.bonus) };
  return { ...s, islands };
}

/** The serialized value doubles as a version, including for pre-existing saves. */
export function readSnapshot(): string | null {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

export function loadSave(raw = readSnapshot()): Save {
  try {
    if (raw) {
      const s = JSON.parse(raw) as Save;
      if (s && typeof s === 'object' && s.islands && typeof s.islands === 'object') return mend(s);
    }
  } catch {
    /* private mode or corrupted: start fresh */
  }
  return { islands: {} };
}

export function writeSave(save: Save): string | null {
  const raw = JSON.stringify(save);
  let snapshot: string | null;
  try {
    localStorage.setItem(SAVE_KEY, raw);
    snapshot = raw;
  } catch {
    /* storage full or unavailable: the game still works for this visit */
    snapshot = readSnapshot();
  }
  void backupWrite(SAVE_KEY, raw);
  return snapshot;
}

/**
 * Before the game starts: if the browser lost the save but the IndexedDB copy kept it, bring it back.
 * Resolves once done, so the game opens on the voyage as it was.
 */
export async function restoreSave(): Promise<void> {
  let has = false;
  try {
    has = !!localStorage.getItem(SAVE_KEY);
  } catch {
    return;
  }
  if (has) return;
  const copy = await backupRead(SAVE_KEY);
  if (!copy) return;
  try {
    const s = JSON.parse(copy) as Save;
    if (s && typeof s === 'object' && s.islands) localStorage.setItem(SAVE_KEY, copy);
  } catch {
    /* a broken copy: start fresh */
  }
}

/** Stars for a finished grid: three without help, two with a little, one with more. */
const starsOf = (hints: number) => (hints === 0 ? 3 : hints <= 2 ? 2 : 1);

/**
 * The island as played now. Once finished, it stays finished (a grid started over does not lock the islands after
 * it) and keeps its best stars.
 */
export function withIsland(save: Save, id: string, st: PlayState, done: boolean, puzzle?: Puzzle): Save {
  return {
    ...(done && !st.usedClue && !st.revealed.length ? withStats(save, () => ({ unassisted: true })) : save),
    islands: { ...save.islands, [id]: saveGrid(save.islands[id], st, done, puzzle) },
  };
}

export function saveGrid(prev: IslandSave | undefined, st: PlayState, done: boolean, puzzle?: Puzzle): IslandSave {
  // Older saves have only the entries. Recover their discoveries before a restart clears them.
  const wasSolved = prev && puzzle ? solvedWords(puzzle, prev.entries) : [];
  const known = prev?.found ?? wasSolved;
  const lastFound = st.solved.filter(key => !wasSolved.includes(key)).at(-1) ?? prev?.lastFound ?? known.at(-1);
  const before = prev?.best ?? (prev?.doneAt ? starsOf(prev.revealed.length) : 0);
  const best = done ? Math.max(before, starsOf(st.revealed.length)) : before;
  return {
    entries: st.entries,
    revealed: st.revealed,
    usedClue: st.usedClue,
    lastFound,
    ...(!done && !prev?.doneAt ? { found: [...new Set([...known, ...st.solved])] } : {}),
    doneAt: done ? (prev?.doneAt ?? new Date().toString()) : prev?.doneAt,
    ...(puzzle ? { grid: gridSig(puzzle) } : {}),
    ...(best ? { best } : {}),
  };
}

/**
 * Everything, as on the first day: the voyage, the souvenirs, the settings. An empty save goes into both stores first,
 * and the IndexedDB copy is waited for: otherwise the next launch would bring the old voyage back from it. Then every
 * other `kaelith:` key goes (comfort, sound, voices, the home-screen flag), here and in the session. The offline copy
 * of the game itself is not the player's data and stays. Only this browser's copy of the book is cleared.
 */
export async function wipeAll(): Promise<void> {
  const raw = JSON.stringify({ islands: {} } satisfies Save);
  try {
    localStorage.setItem(SAVE_KEY, raw);
  } catch {
    /* unavailable: nothing to clear here */
  }
  await backupWrite(SAVE_KEY, raw);
  for (const store of [() => localStorage, () => sessionStorage]) {
    try {
      const st = store();
      const keys: string[] = [];
      for (let i = 0; i < st.length; i++) {
        const k = st.key(i);
        if (k?.startsWith('kaelith:') && k !== SAVE_KEY) keys.push(k);
      }
      for (const k of keys) st.removeItem(k);
    } catch {
      /* ignore */
    }
  }
}

/** A new voyage: the islands and the story start again, the souvenirs (badges, the opening) are kept. */
export function resetSave(prev?: Save): Save {
  const kept: Save = {
    islands: {},
    seen: prev?.seen?.filter((k) => k === 'opening' || k === 'howto'),
    badges: prev?.badges,
    stats: prev?.stats,
  };
  return kept;
}

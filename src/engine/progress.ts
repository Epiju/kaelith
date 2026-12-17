import { backupRead, backupWrite } from './backup.ts';
import { solvedWords, type PlayState, type Puzzle } from './puzzle.ts';
import { fitsGrid, gridSig } from './regrid.ts';

export const SAVE_KEY = 'kaelith:v1';

export interface IslandSave {
  entries: string[];
  revealed: number[];
  usedClue?: boolean;
  assisted?: string[];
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

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

const isText = (v: unknown): v is string => typeof v === 'string';
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const isLetter = (v: unknown): v is string => isText(v) && /^[A-Z]?$/.test(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(isText);

/** Keep usable parts of a damaged save if neither store has a clean copy. */
function parseSave(raw: string | null): { save: Save; intact: boolean; fallbackFor?: string | null } | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!record(data) || !record(data.islands)) return null;
  let intact = true;
  // Older builds omit some fields. A present but malformed value needs repair.
  function optional<T>(value: unknown, valid: (v: unknown) => v is T): T | undefined {
    if (valid(value)) return value;
    if (value !== undefined) intact = false;
    return undefined;
  }
  const repair = (value: unknown): IslandSave | undefined => {
    if (!record(value)) {
      intact = false;
      return;
    }
    const { entries, revealed } = value;
    if (!Array.isArray(entries) || !entries.every(isLetter)) intact = false;
    if (revealed !== undefined && (!Array.isArray(revealed) || !revealed.every(isCount))) intact = false;
    return {
      entries: Array.isArray(entries) ? entries.map(e => isLetter(e) ? e : '') : [],
      revealed: Array.isArray(revealed) ? revealed.filter(isCount) : [],
      found: optional(value.found, strings),
      assisted: optional(value.assisted, strings),
      lastFound: optional(value.lastFound, isText),
      grid: optional(value.grid, isText),
      doneAt: optional(value.doneAt, isText),
      best: optional(value.best, (v): v is number => isCount(v) && v >= 1 && v <= 3),
      usedClue: optional(value.usedClue, (v): v is boolean => typeof v === 'boolean'),
    };
  };
  const save: Save = { islands: {} };
  for (const [id, value] of Object.entries(data.islands)) {
    const island = repair(value);
    if (island) save.islands[id] = island;
  }
  if (data.bonus !== undefined) save.bonus = repair(data.bonus);
  save.seen = optional(data.seen, strings);
  if (record(data.badges) && strings(Object.values(data.badges))) save.badges = data.badges as Save['badges'];
  else if (data.badges !== undefined) intact = false;
  if (record(data.stats)) {
    const stats = { ...NO_STATS };
    for (const key of ['words', 'wrong', 'hints', 'pets', 'bestCombo', 'pokes', 'secrets'] as const) {
      const n = optional(data.stats[key], isCount);
      if (n !== undefined) stats[key] = n;
    }
    for (const key of ['unassisted', 'night', 'finale'] as const) {
      const flag = optional(data.stats[key], (v): v is boolean => typeof v === 'boolean');
      if (flag !== undefined) stats[key] = flag;
    }
    save.stats = stats;
  } else if (data.stats !== undefined) intact = false;
  if (data.finalePage === 'delivery' || isCount(data.finalePage))
    save.finalePage = data.finalePage;
  else if (data.finalePage !== undefined) intact = false;
  const fallbackFor = data.fallbackFor === null || isText(data.fallbackFor) ? data.fallbackFor : undefined;
  return { save, intact, fallbackFor };
}

/** A failed local write is still usable until another tab replaces that exact primary. */
let pending: { base: string | null; raw: string } | undefined;

function readPrimary(): string | null {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

export function readSnapshot(): string | null {
  const primary = readPrimary();
  if (pending && pending.base === primary) return pending.raw;
  pending = undefined;
  return primary;
}

export function loadSave(raw = readSnapshot()): Save {
  return parseSave(raw)?.save ?? { islands: {} };
}

// Keep the normal backup identical to localStorage. Only a failed primary write
// carries its old value, so an unrelated backup can never override a valid reset.
function storePrimary(save: Save): { raw: string; backup: string } {
  const raw = JSON.stringify(save);
  const base = readPrimary();
  try {
    localStorage.setItem(SAVE_KEY, raw);
    pending = undefined;
    return { raw, backup: raw };
  } catch {
    pending = { base, raw };
    return { raw, backup: JSON.stringify({ ...save, fallbackFor: base }) };
  }
}

export function writeSave(save: Save): string {
  const { raw, backup } = storePrimary(save);
  void backupWrite(SAVE_KEY, backup);
  return raw;
}

/** Validate dimensions even when the fingerprint survived a partial write. */
function usable(raw: string | null, islands: { id: string; puzzle: Puzzle }[], bonus: Puzzle) {
  const parsed = parseSave(raw);
  if (!parsed?.intact) return null;
  const { save } = parsed;
  for (const { id, puzzle } of islands) {
    const grid = save.islands[id];
    if (grid && !fitsGrid(puzzle, grid)) return null;
  }
  if (save.bonus && !fitsGrid(bonus, save.bonus)) return null;
  return parsed;
}

/** Check both stores before rendering, including when the primary is readable but stale. */
export async function restoreSave(islands: { id: string; puzzle: Puzzle }[], bonus: Puzzle): Promise<void> {
  const before = readPrimary();
  const backup = usable(await backupRead(SAVE_KEY), islands, bonus);
  if (readPrimary() !== before) return;
  const primary = usable(before, islands, bonus);
  const source = backup?.fallbackFor === before ? backup : primary ?? backup;
  if (!source) return;

  // A solved board cannot be finished again without a restart. Repair just its
  // completion date, keeping newer edits, stars and bookmarks on this device.
  let repaired = false;
  function recoverCompletion(puzzle: Puzzle, grid?: IslandSave, copy?: IslandSave) {
    if (!grid || grid.doneAt || solvedWords(puzzle, grid.entries).length !== puzzle.words.length) return;
    grid.doneAt = copy?.doneAt || new Date().toString();
    repaired = true;
  }
  const { save } = source;
  for (const { id, puzzle } of islands) recoverCompletion(puzzle, save.islands[id], backup?.save.islands[id]);
  recoverCompletion(bonus, save.bonus, backup?.save.bonus);
  if (repaired) {
    await backupWrite(SAVE_KEY, storePrimary(save).backup);
    return;
  }
  if (source === primary || !backup) return;
  const { raw } = storePrimary(save);
  if (!pending && backup.fallbackFor !== undefined) await backupWrite(SAVE_KEY, raw);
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
    assisted: st.assisted,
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
  // A wipe must never embed the old voyage in fallback metadata.
  pending = undefined;
  const empty = JSON.stringify({ islands: {} });
  try {
    localStorage.setItem(SAVE_KEY, empty);
  } catch {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* storage unavailable */ }
  }
  await backupWrite(SAVE_KEY, empty);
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

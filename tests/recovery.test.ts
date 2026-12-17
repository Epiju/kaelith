import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ISLANDS } from '../src/data.ts';
import { MINI } from '../src/game/mini.ts';
import { gridSig } from '../src/engine/regrid.ts';
import { backupRead, backupWrite } from '../src/engine/backup.ts';
import { loadSave, restoreSave, SAVE_KEY, wipeAll, writeSave } from '../src/engine/progress.ts';

vi.mock('../src/engine/backup.ts', () => ({ backupRead: vi.fn(), backupWrite: vi.fn() }));
const restore = () => restoreSave(ISLANDS, MINI.puzzle);
const puzzle = ISLANDS[0]!.puzzle;
const entries = puzzle.cells.map(c => c?.solution ?? '');
const grid = { entries, revealed: [], grid: gridSig(puzzle) };
const backup = JSON.stringify({ islands: { brume: { ...grid, doneAt: 'yesterday' } }, seen: ['opening'] });
let primary: string | null;

beforeEach(() => {
  primary = null;
  vi.mocked(backupRead).mockReset().mockResolvedValue(backup);
  vi.stubGlobal('localStorage', {
    getItem: () => primary,
    setItem: (key: string, value: string) => { if (key === SAVE_KEY) primary = value; },
  });
});
afterEach(() => vi.unstubAllGlobals());

it.each([
  null, '', '{', 'null', '{}', '{"islands":[]}', '{"islands":{"brume":42}}',
  '{"islands":{"brume":{"entries":[false]}}}', '{"islands":{},"seen":{}}',
  '{"islands":{},"stats":{"words":true}}', '{"islands":{},"bonus":{"entries":["abc"]}}',
])(
  'restores a missing or invalid primary (%s)', async raw => {
    primary = raw;
    await restore();
    expect(JSON.parse(primary!)).toEqual(JSON.parse(backup));
  },
);

const partial = entries.map((v, i) => i === entries.findIndex(Boolean) ? '' : v);
it.each(['{"islands":{}}', JSON.stringify({ islands: { brume: { entries: partial } } })])(
  'respects resets and legacy saves (%s)', async raw => {
    primary = raw;
    await restore();
    expect(primary).toBe(raw);
  },
);

it('recovers only the lost completion date from the backup and keeps newer local progress', async () => {
  const save = { islands: { brume: { ...grid, best: 2 } }, seen: ['opening', 'howto'] };
  primary = JSON.stringify(save);
  await restore();
  expect(JSON.parse(primary)).toEqual({
    ...save, islands: { brume: { ...save.islands.brume, doneAt: 'yesterday' } },
  });
  expect(backupWrite).toHaveBeenLastCalledWith(SAVE_KEY, primary);
});

it('recognizes solved legacy boards even without a backup, without inventing unassisted stats', async () => {
  vi.mocked(backupRead).mockResolvedValue(null);
  primary = JSON.stringify({ islands: { brume: { entries } } });
  await restore();
  expect(loadSave().islands.brume?.doneAt).toBeTruthy();
  expect(loadSave().stats).toBeUndefined();
});

it('never promotes a full but incorrect grid to finished', async () => {
  const wrong = entries.map((v, i) => i === entries.findIndex(Boolean) ? (v === 'X' ? 'Z' : 'X') : v);
  primary = JSON.stringify({ islands: { brume: { ...grid, entries: wrong } } });
  await restore();
  expect(loadSave().islands.brume?.doneAt).toBeUndefined();
});

it('preserves usable islands if the backup is broken too', async () => {
  const raw = '{"islands":{"brume":{"entries":["R",false]},"tapis":null},"seen":true}';
  primary = raw;
  vi.mocked(backupRead).mockResolvedValue('{"islands":[]}');
  await restore();
  expect(primary).toBe(raw);
  expect(loadSave()).toMatchObject({ islands: { brume: { entries: ['R', ''], revealed: [] } } });
  expect(loadSave().seen).toBeUndefined();
});

it('does not overwrite another tab while waiting for IndexedDB', async () => {
  primary = '{';
  const pending = restore();
  const newer = '{"islands":{},"seen":["howto"]}';
  primary = newer;
  await pending;
  expect(primary).toBe(newer);
});

it.each([
  { ...grid, entries: [] },
  { ...grid, entries: entries.slice(1) },
  { ...grid, entries: entries.map((e, i) => puzzle.cells[i] ? e : 'X') },
  { ...grid, revealed: [entries.length] },
  { ...grid, revealed: [entries.indexOf('')] },
  { ...grid, revealed: [entries.findIndex(Boolean)], entries: entries.map(() => '') },
])('checks actual grid shape even with a matching fingerprint (%#)', async broken => {
  primary = JSON.stringify({ islands: { brume: broken } });
  await restore();
  expect(loadSave().islands.brume?.entries).toEqual(entries);
});

it('recovers a damaged bonus but never promotes a damaged backup', async () => {
  const damaged = JSON.stringify({ islands: {}, bonus: { entries: [], grid: gridSig(MINI.puzzle) } });
  primary = damaged;
  await restore();
  expect(loadSave().islands.brume?.entries).toEqual(entries);
  primary = null;
  vi.mocked(backupRead).mockResolvedValue(damaged);
  await restore();
  expect(primary).toBeNull();
});

it('a quota fallback cannot replace a different save or reset', async () => {
  primary = '{"islands":{}}';
  const fallbackFor = JSON.stringify({ islands: {}, seen: ['opening'] });
  vi.mocked(backupRead).mockResolvedValue(JSON.stringify({ ...JSON.parse(backup), fallbackFor }));
  await restore();
  expect(primary).toBe('{"islands":{}}');
});

it('wiping with a full local store discards even the pending voyage and fallback metadata', async () => {
  primary = backup;
  vi.stubGlobal('localStorage', {
    getItem: () => primary,
    setItem: () => { throw new Error('Full'); },
    removeItem: (key: string) => { if (key === SAVE_KEY) primary = null; },
  });
  writeSave({ islands: {}, seen: ['howto'] });
  expect(loadSave().seen).toEqual(['howto']);
  await wipeAll();
  expect(primary).toBeNull();
  expect(loadSave()).toEqual({ islands: {} });
  expect(backupWrite).toHaveBeenLastCalledWith(SAVE_KEY, '{"islands":{}}');
});

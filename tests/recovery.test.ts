import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { backupRead } from '../src/engine/backup.ts';
import { loadSave, restoreSave, SAVE_KEY } from '../src/engine/progress.ts';

vi.mock('../src/engine/backup.ts', () => ({ backupRead: vi.fn(), backupWrite: vi.fn() }));
const backup = JSON.stringify({ islands: { brume: { entries: ['R'], revealed: [] } }, seen: ['opening'] });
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
    await restoreSave();
    expect(primary).toBe(backup);
  },
);

it.each(['{"islands":{}}', '{"islands":{"brume":{"entries":["A"]}}}'])(
  'respects resets and legacy saves (%s)', async raw => {
    primary = raw;
    await restoreSave();
    expect(backupRead).not.toHaveBeenCalled();
    expect(primary).toBe(raw);
  },
);

it('preserves usable islands if the backup is broken too', async () => {
  const raw = '{"islands":{"brume":{"entries":["R",false]},"tapis":null},"seen":true}';
  primary = raw;
  vi.mocked(backupRead).mockResolvedValue('{"islands":[]}');
  await restoreSave();
  expect(primary).toBe(raw);
  expect(loadSave()).toMatchObject({ islands: { brume: { entries: ['R', ''], revealed: [] } } });
  expect(loadSave().seen).toBeUndefined();
});

it('does not overwrite another tab while waiting for IndexedDB', async () => {
  primary = '{';
  const pending = restoreSave();
  const newer = '{"islands":{},"seen":["howto"]}';
  primary = newer;
  await pending;
  expect(primary).toBe(newer);
});

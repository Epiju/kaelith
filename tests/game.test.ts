import { describe, it, expect } from 'vitest';
import { BADGES, freshBadges, islandStars, starsFor, totalStars, MAX_STARS } from '../src/game/badges.ts';
import { resetSave, withStats, type Save } from '../src/engine/progress.ts';

const isl = (revealed: number, done = true) => ({ entries: [], revealed: Array.from({ length: revealed }, (_, i) => i), doneAt: done ? 'x' : undefined });

describe('stars', () => {
  it('gives three without help, two with a little, one with more', () => {
    expect([0, 1, 2, 3, 9].map(starsFor)).toEqual([3, 2, 2, 1, 1]);
  });
  it('counts nothing until an island is finished', () => {
    const s: Save = { islands: { tapis: isl(0, false), perles: isl(1) } };
    expect(islandStars(s, 'tapis')).toBe(0);
    expect(islandStars(s, 'perles')).toBe(2);
    expect(totalStars(s)).toBe(2);
  });
});

describe('badges', () => {
  it('has twelve, with unique ids', () => {
    expect(BADGES).toHaveLength(12);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(12);
  });
  it('awards from the save, and only once', () => {
    let s: Save = withStats({ islands: {} }, () => ({ words: 1, bestCombo: 3 }));
    expect(freshBadges(s).map((b) => b.id)).toEqual(['first', 'fairy']);
    s = { ...s, badges: { first: 'd', fairy: 'd' } };
    expect(freshBadges(s)).toEqual([]);
  });
  it('gives the constellation for all nine stars', () => {
    const s: Save = { islands: { tapis: isl(0), perles: isl(0), grimoire: isl(0) } };
    expect(totalStars(s)).toBe(MAX_STARS);
    expect(freshBadges(s).map((b) => b.id)).toEqual(['nowand', 'tapis', 'perles', 'grimoire', 'stars']);
  });
  it('keeps the souvenirs when the voyage starts again', () => {
    const s: Save = { islands: { tapis: isl(0) }, seen: ['opening', 'prologue', 'tapis'], badges: { tapis: 'd' }, stats: withStats({ islands: {} }, () => ({ pets: 4 })).stats };
    const r = resetSave(s);
    expect(r.islands).toEqual({});
    expect(r.seen).toEqual(['opening']);
    expect(r.badges).toEqual({ tapis: 'd' });
    expect(r.stats?.pets).toBe(4);
  });
});

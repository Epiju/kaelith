import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { BADGES } from '../src/game/badges.ts';
import { BOOK } from '../src/data.ts';
import content from '../content/islands.json';
import puzzles from '../src/data/puzzles.json';

it('documents the secret badges and does not advertise a trial version', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  expect(BADGES.filter(b => b.secret)).toHaveLength(6);
  expect(readme).toContain('six of them secret');
  expect(readme).not.toContain('version d’essai');
});

it('omits the old trial flag from source, generated grids and the book', () => {
  for (const data of [content, puzzles, BOOK]) expect(data).not.toHaveProperty('placeholder');
});

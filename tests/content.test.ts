import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { validateContent, MAX_FRAGMENT } from '../scripts/validateContent.ts';
import { MINI } from '../src/game/mini.ts';
import { BADGES } from '../src/game/badges.ts';
import { BOOK, ISLANDS } from '../src/data.ts';
import { normalizeAnswer } from '../src/engine/normalize.ts';
import { gridSig } from '../src/engine/regrid.ts';
import { CHRISTMAS, FINALE, OUTROS, PROLOGUE, SPELLS } from '../src/story/text.ts';
import content from '../content/islands.json';
import puzzles from '../src/data/puzzles.json';

it('keeps Julien’s Christmas letter in order through the signature', () => {
  expect(CHRISTMAS).toEqual({
    greeting: 'Alice,',
    lines: [
      'Tu as écrit notre histoire mieux que je n’aurais su la raconter.',
      'Pour ce chapitre, je n’ai pas cherché de grand sortilège : seulement des mots cachés sur six îles, pour que tu les retrouves un à un.',
      'Le grimoire n’a pas de fin. J’ai bien l’intention d’y écrire avec toi encore très longtemps.',
      'Joyeux Noël.',
      'Je t’aime.',
    ],
    signature: 'Julien',
  });
});

it('carries the borrowed page, umbrella and walk home through the fourteen-page tapestry', () => {
  expect(PROLOGUE.lines.join(' ')).toContain('pages blanches');
  expect(OUTROS.grimoire.beats.at(-1)?.text).toContain('tendit la plume à Jorren');
  expect(FINALE).toHaveLength(14);
  expect(FINALE[0]!.text).toContain('goutte d’encre');
  expect(SPELLS.tapis.sprite).toBe('umbrella');
  expect(FINALE[4]!.text).toContain('parapluie des Six Charbons');
  expect(FINALE[7]!.text).toContain('Tu croyais vraiment que je te raccompagnais pour que tu rentres plus vite ?');
  expect(FINALE.at(-1)?.text).toContain('cinq branches');
  expect(FINALE.at(-1)?.text).toMatch(/\[\[ensemble\]\]\.$/);
});

it('documents the secret badges and does not advertise a trial version', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  expect(BADGES.filter(b => b.secret)).toHaveLength(6);
  expect(readme).toContain('six of them secret');
  expect(readme).not.toContain('version d’essai');
});

it('omits the old trial flag from source, generated grids and the book', () => {
  for (const data of [content, puzzles, BOOK]) expect(data).not.toHaveProperty('placeholder');
});

// Editorial ratings only. Keep the eight trickiest answers reachable through easier crossings.
const voyage = [
  { id: 'brume', grid: 'jfvofk', medium: ['Levain', 'Vent', 'Opale'], hard: [] },
  { id: 'tapis', grid: '1i2odc4', medium: ['Latté', 'Bosse', 'Porte', 'Moi aussi'], hard: ['Soixante'] },
  { id: 'perles', grid: '16fazhd', medium: ['Taverne', 'Nacelle', 'Ombre', 'Rire', 'Cadeau'], hard: ['Lanterne'] },
  { id: 'grimoire', grid: '723rz', medium: ['Soir', 'Hiver', 'Port', 'Navire', 'Printemps'], hard: ['Froid', 'Ensemble'] },
  { id: 'chardons', grid: '1l185pi', medium: ['Épices', 'Nord', 'Pluie', 'Bardes', 'Licorne'], hard: ['Vingt', 'Rôle', 'Conte'] },
  { id: 'enfers', grid: '1uzda1d', medium: ['Kimono', 'Balcon', 'Serviette', 'Épaule'], hard: ['Vapeur'] },
];

it('keeps the six grids compatible with saves from before the clue revisions', () => {
  expect(ISLANDS.map(({ id, puzzle }) => [id, gridSig(puzzle)])).toEqual(voyage.map(v => [v.id, v.grid]));
});

it('validates the entire voyage before layout', () => {
  const bonus = { id: MINI.id, words: MINI.puzzle.words, requiresFragments: false };
  expect(() => validateContent([...content.islands, bonus])).not.toThrow();
});

it('flags repeated wording across islands despite case, punctuation and accents', () => {
  const word = { answer: 'Mer', clue: 'Où va-t-il ?', fragment: 'Un matin.' };
  expect(() => validateContent([
    { id: 'a', words: [word] },
    { id: 'b', words: [{ ...word, answer: 'Bois', clue: 'OU va  t il…' }] },
  ])).toThrow(/Duplicate clue.*Mer.*Bois/);
});

it('checks whole French answers and the caption reading limit', () => {
  const check = (answer: string, clue: string, fragment = 'Un matin.') =>
    () => validateContent([{ id: 'a', words: [{ answer, clue, fragment }] }]);
  expect(check('Cœur', 'Au COEUR du bois')).toThrow(/Answer in clue/);
  expect(check('Moi aussi', 'Moi, aussi !')).toThrow(/Answer in clue/);
  expect(check('Mer', 'Un mercredi', 'a'.repeat(MAX_FRAGMENT))).not.toThrow();
  expect(check('Mer', 'Un mercredi', 'a'.repeat(MAX_FRAGMENT + 1))).toThrow(/Fragment too long/);
  expect(check('Mer', 'Un mercredi', '   ')).toThrow(/Missing fragment/);
});

for (const { id, medium, hard } of voyage) {
  const puzzle = ISLANDS.find(i => i.id === id)!.puzzle;
  it(`${id} matches the validated source`, () => {
    const source = content.islands.find(i => i.id === id)!.words;
    expect(puzzle.words).toHaveLength(source.length);
    for (const [index, { answer, clue, hint, fragment }] of source.entries()) {
      const word = puzzle.wordById.get(`${id}-${index + 1}`);
      expect(word).toMatchObject({ display: answer, answer: normalizeAnswer(answer), clue, hint, fragment });
    }
  });

  it(`${id} supports its difficulty curve with easier crossings and free hints`, () => {
    const rated = [...medium, ...hard];
    const easy = puzzle.words.filter(w => !rated.includes(w.display));
    expect(easy.length + rated.length).toBe(puzzle.words.length);
    expect(easy.length).toBeGreaterThanOrEqual(5);
    for (const answer of hard) {
      const word = puzzle.words.find(w => w.display === answer)!;
      const easier = puzzle.words.filter(w => !hard.includes(w.display) && w.cells.some(c => word.cells.includes(c)));
      expect(easier.length, answer).toBeGreaterThanOrEqual(2);
      expect(easier.some(w => easy.includes(w)), answer).toBe(true);
      expect(word.hint.trim(), answer).not.toBe('');
    }
  });
}

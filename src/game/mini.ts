import { buildPuzzle } from '../engine/puzzle.ts';
import { decode } from '../engine/codec.ts';
import type { Dir } from '../engine/layout.ts';

// A separate chart. Keep the same light spoiler protection as the six main crosswords.
const lines: [string, number, number, Dir, string, string][] = [
  ['JRsWEgpYAQ==', 1, 0, 'across', 'Le seul sort que Diddy lance avec son nez.', 'À tes souhaits !'],
  ['JgYGGRBEGA==', 4, 2, 'across', 'Sous le tapis des Six Charbons, il en restait deux miettes et beaucoup de sentiments.', 'Un petit gâteau sec. Enfin, deux miettes de petit gâteau sec.'],
  ['Kg4DHxE=', 0, 0, 'down', 'Premier exploit de Jorren. Meilleur en soupe qu’en bouquet.', 'Un légume blanc à col violet.'],
  ['NAAcCRZCAg==', 0, 4, 'down', 'Suspect à écailles pris pour une chaussette à la taverne flottante.', 'Il a des nageoires et n’a pas du tout apprécié la comparaison.'],
  ['NwoFDg==', 1, 8, 'down', 'Nombre de fois où notre détective a vérifié sous le tapis.', 'Autant que d’enfers à Beppu.'],
];

const words = lines.map(([encoded, row, col, dir, clue, hint], i) => {
  const display = decode(encoded);
  return { id: 'm' + i, display, row, col, dir, clue, hint, enumeration: `(${display.length})` };
});

export const MINI = {
  id: 'miettes',
  name: 'Les deux miettes',
  progressLabel: 'Grille secrète',
  puzzle: buildPuzzle({
    id: 'miettes', width: 9, height: 7, words,
    placements: words.map(({ id, row, col, dir, display }) => ({ id, row, col, dir, answer: display.toUpperCase() })),
  }),
} as const;

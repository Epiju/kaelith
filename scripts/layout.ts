/**
 * Turns content/islands.json into src/data/puzzles.json.
 * Run: npm run layout            (all islands)
 *      npm run layout -- perles  (one island, others kept)
 * Prints each grid so it can be checked by eye.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { generateLayout, renderAscii } from '../src/engine/layout.ts';
import { normalizeAnswer, enumeration } from '../src/engine/normalize.ts';
import { encode } from '../src/engine/codec.ts';

interface ContentWord {
  answer: string;
  clue: string;
  /** a line of the story, shown when the word is found (it often names the answer, so it is scrambled too) */
  fragment?: string;
  /** an easier, funnier second clue, told by Diddy: the first, free rung of the hints */
  hint?: string;
}
interface ContentIsland {
  id: string;
  name: string;
  progressLabel: string;
  seed?: number;
  words: ContentWord[];
}
interface Content {
  title: string;
  chapter: string;
  chapterName: string;
  placeholder?: boolean;
  islands: ContentIsland[];
}

const root = new URL('..', import.meta.url);
const content = JSON.parse(readFileSync(new URL('content/islands.json', root), 'utf8')) as Content;
const outPath = new URL('src/data/puzzles.json', root);
const only = process.argv[2];
const previous = existsSync(outPath) ? JSON.parse(readFileSync(outPath, 'utf8')) : null;

const islands = content.islands.map((isl) => {
  const old = previous?.islands?.find((x: { id: string }) => x.id === isl.id);
  if (only && only !== isl.id && old) return old;

  const words = isl.words.map((w, i) => ({
    id: `${isl.id}-${i + 1}`,
    answer: normalizeAnswer(w.answer),
    display: w.answer,
    clue: w.clue,
    fragment: w.fragment ?? '',
    hint: w.hint ?? '',
    enumeration: enumeration(w.answer),
  }));
  const dupes = words.filter((w, i) => words.findIndex((x) => x.answer === w.answer) !== i);
  if (dupes.length) throw new Error(`Mot en double dans ${isl.id} : ${dupes.map((d) => d.display).join(', ')}`);

  // the seed picks among many possible grids; when one fails, the next seeds are tried in order
  const base = isl.seed ?? 25;
  let layout: ReturnType<typeof generateLayout> | undefined;
  let seed = base;
  for (; seed < base + 40 && !layout; seed++) {
    try {
      layout = generateLayout(words, { maxCols: 9, maxRows: 11, seed });
    } catch (e) {
      if (seed === base + 39) throw e;
    }
  }
  if (!layout) throw new Error(`Aucune grille pour ${isl.id}`);
  seed--;
  const note = seed === base ? '' : `, seed ${seed} : à recopier dans "seed" pour la garder`;
  console.log(`\n${isl.name}  (${layout.width}×${layout.height}, ${layout.crossings} croisements${note})\n`);
  console.log(renderAscii(layout));

  return {
    id: isl.id,
    name: isl.name,
    progressLabel: isl.progressLabel,
    puzzle: {
      id: isl.id,
      width: layout.width,
      height: layout.height,
      placements: layout.placements.map((p) => ({ ...p, answer: encode(p.answer) })),
      words: words.map((w) => ({
        id: w.id,
        display: encode(w.display),
        clue: w.clue,
        fragment: encode(w.fragment),
        hint: encode(w.hint),
        enumeration: w.enumeration,
      })),
    },
  };
});

writeFileSync(
  outPath,
  JSON.stringify(
    {
      title: content.title,
      chapter: content.chapter,
      chapterName: content.chapterName,
      placeholder: !!content.placeholder,
      islands,
    },
    null,
    1,
  ) + '\n',
);
console.log(`\n→ ${outPath.pathname}`);

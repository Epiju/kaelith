/**
 * Turns content/islands.json into src/data/puzzles.json.
 * Run: npm run layout            (all islands)
 *      npm run layout -- perles  (one island, others kept)
 * Prints each grid so it can be checked by eye.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { generateLayout, lightlyCrossed, renderAscii } from '../src/engine/layout.ts';
import { normalizeAnswer, enumeration } from '../src/engine/normalize.ts';
import { validateContent } from './validateContent.ts';
import { encode } from '../src/engine/codec.ts';

interface ContentWord {
  answer: string;
  clue: string;
  /** a line of the story, shown when the word is found (it often names the answer, so it is scrambled too) */
  fragment?: string;
  /** an easier, funnier second clue, told by Diddy (the free « Indice » button) */
  hint?: string;
  /** a word of the story (rather than an everyday word): the grid tries hardest to cross it twice */
  story?: boolean;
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
  islands: ContentIsland[];
}

const root = new URL('..', import.meta.url);
const content = JSON.parse(readFileSync(new URL('content/islands.json', root), 'utf8')) as Content;
validateContent(content.islands);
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
    story: !!w.story,
  }));
  const dupes = words.filter((w, i) => words.findIndex((x) => x.answer === w.answer) !== i);
  if (dupes.length) throw new Error(`Mot en double dans ${isl.id} : ${dupes.map((d) => d.display).join(', ')}`);

  // the seed picks among many possible grids; when one fails, the next seeds are tried in order
  const base = isl.seed ?? 25;
  let layout: ReturnType<typeof generateLayout> | undefined;
  let seed = base;
  for (; seed < base + 40 && !layout; seed++) {
    try {
      layout = generateLayout(words, { maxCols: 11, maxRows: 9, seed });
    } catch (e) {
      if (seed === base + 39) throw e;
    }
  }
  if (!layout) throw new Error(`Aucune grille pour ${isl.id}`);
  seed--;
  const note = seed === base ? '' : `, seed ${seed} : à recopier dans "seed" pour la garder`;
  console.log(`\n${isl.name}  (${layout.width}×${layout.height}, ${layout.crossings} croisements${note})\n`);
  console.log(renderAscii(layout));
  // a word crossed only once can only be found from its own clue: worth knowing when writing its clue
  const once = lightlyCrossed(layout).map((id) => words.find((w) => w.id === id)!.display);
  if (once.length) console.log(`\nCroisés une seule fois : ${once.join(', ')}`);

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
      islands,
    },
    null,
    1,
  ) + '\n',
);
console.log(`\n→ ${outPath.pathname}`);

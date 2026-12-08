/**
 * What a found word says. Alone, a little praise; then, words found in a row with no help and no mistake build a
 * combo, and each step up has its own short in-joke from the story. A line never comes back twice in a row.
 */

/** a word found on its own */
const PRAISE = ['Bravo !', 'Brodé !', 'Joli point !', 'Bien vu !', 'Ça brille !', 'Pile poil !'];

/** the combo's steps: ×2, ×3, ×4, ×5, then ×6 and more */
const STEPS: string[][] = [
  ['Wouf !', 'Atchoum doré !', 'Ça file !'],
  ['Latté doré !', 'Croquettes !', 'Ça brode !'],
  ['Coup critique !', 'La bosse grandit !', 'Mana au max !'],
  ['Vingt naturel !!', 'Sort réussi !', 'Kawaii Wizard !'],
  ['Légendaire !', 'Pas un navet !', 'Diddy décolle !'],
];

const recent: string[] = [];

/** Picks from a list, never one of the last lines said (when the list allows it). */
function pick(list: string[], rand: () => number): string {
  const fresh = list.filter((l) => !recent.includes(l));
  const from = fresh.length ? fresh : list;
  const line = from[Math.floor(rand() * from.length)]!;
  recent.push(line);
  if (recent.length > 3) recent.shift();
  return line;
}

/** The words to show for a word found with this combo (1 = alone). */
export function comboLine(combo: number, rand: () => number = Math.random): { combo: number; line: string } {
  if (combo < 2) return { combo: 1, line: pick(PRAISE, rand) };
  return { combo, line: pick(STEPS[Math.min(STEPS.length, combo - 1) - 1]!, rand) };
}

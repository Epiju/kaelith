/**
 * Travel codes, the old-school way: at the end of each island, two words to write down. Typed on another phone or
 * computer, they bring the voyage back to where it was: the islands finished so far, with their stars.
 *
 * The two words are a number: how many islands are done (in order) and the stars of each, base 3.
 * The words are gentle things that are not in the crosswords, so a code never gives an answer away.
 */
import type { Save } from '../engine/progress.ts';
import { initialState, type Puzzle } from '../engine/puzzle.ts';
import { gridSig } from '../engine/regrid.ts';
import { islandStars } from './badges.ts';

export const CODE_WORDS = [
  'FLOCON', 'NEIGE', 'SAPIN', 'NUAGE', 'FLAMME', 'HIBOU', 'RENARD', 'BRIOCHE', 'BOUGIE', 'CANNELLE', 'CERISE', 'CITRON',
  'COLIBRI', 'GALET', 'GIVRE', 'LAVANDE', 'LUCIOLE', 'MOUFLE', 'MURE', 'NOISETTE', 'ORAGE', 'PAPILLON', 'PIVOINE', 'PRUNE',
  'RUISSEAU', 'SUCRE', 'TISANE', 'TRUFFE', 'VELOURS', 'VIOLETTE', 'CHOUETTE', 'ECUREUIL', 'FOUGERE', 'MANDARINE', 'COQUILLE', 'ORTIE',
] as const;
const N = CODE_WORDS.length;

/** How many islands are finished, in order from the first. */
export function islandsDone(save: Save, islands: { id: string }[]) {
  let k = 0;
  while (k < islands.length && save.islands[islands[k]!.id]?.doneAt) k++;
  return k;
}

/** The number for k islands done with these stars (1 to 3 each): every k has its own range. */
function toNumber(stars: number[]) {
  let base = 0;
  for (let k = 1; k < stars.length; k++) base += 3 ** k;
  return base + stars.reduce((n, s, i) => n + (Math.min(3, Math.max(1, s)) - 1) * 3 ** i, 0);
}
function fromNumber(n: number, max: number): number[] | null {
  for (let k = 1; k <= max; k++) {
    const size = 3 ** k;
    if (n < size) return Array.from({ length: k }, (_, i) => (Math.floor(n / 3 ** i) % 3) + 1);
    n -= size;
  }
  return null;
}

/** The code for the voyage so far, or null before the first island is finished. */
export function travelCode(save: Save, islands: { id: string }[]): string | null {
  const k = islandsDone(save, islands);
  if (!k) return null;
  const n = toNumber(islands.slice(0, k).map((isl) => islandStars(save, isl.id)));
  return `${CODE_WORDS[Math.floor(n / N)]!} · ${CODE_WORDS[n % N]!}`;
}

/** Reads a code as typed: any case, accents, spaces, dots or dashes. */
export function readCode(text: string, islandCount: number): number[] | null {
  const words = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(Boolean);
  if (words.length !== 2) return null;
  // Keep the original slot numbers for codes issued before the clue and bonus updates.
  const [a, b] = words.map((w) => w === 'MIEL' ? 0 : w === 'BISCUIT' ? 7 : CODE_WORDS.findIndex((word) => word === w));
  if (a! < 0 || b! < 0) return null;
  return fromNumber(a! * N + b!, islandCount);
}

/**
 * The voyage brought back by a code: the islands it covers are finished (their grids filled in), with as many hints
 * taken as their stars say. It only ever adds: an island this device already finished with more stars stays as it
 * is, islands beyond the code are left as they were, badges and souvenirs are kept.
 */
export function applyCode(save: Save, islands: { id: string; puzzle: Puzzle }[], stars: number[]): Save {
  const next: Save = { ...save, islands: { ...save.islands }, seen: [...new Set([...(save.seen ?? []), 'prologue', 'howto'])] };
  const when = new Date().toString();
  stars.forEach((st, i) => {
    const isl = islands[i]!;
    if (!next.seen!.includes(isl.id)) next.seen!.push(isl.id);
    const pz = isl.puzzle;
    const entries = pz.cells.map((c) => c?.solution ?? '');
    const lettered = pz.cells.flatMap((c, k) => (c ? [k] : []));
    // stars from hints: three for none, two for one, one for three
    const revealed = lettered.slice(0, st === 3 ? 0 : st === 2 ? 1 : 3);
    // already finished here with as many stars or more: keep this device's own (the code only ever adds)
    const mine = save.islands[isl.id];
    if (mine?.doneAt && islandStars(save, isl.id) >= st) return;
    const state = initialState(pz, { entries, revealed });
    next.islands[isl.id] = { entries: state.entries, revealed, doneAt: mine?.doneAt ?? when, grid: gridSig(pz), best: st };
  });
  return next;
}

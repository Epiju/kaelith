import { normalizeAnswer } from '../src/engine/normalize.ts';

// The caption stays for at most 14 seconds, allowing 1.5 seconds plus 16 characters per second.
export const MAX_FRAGMENT = 200;

interface Word {
  answer: string;
  clue: string;
  fragment?: string;
}

function tokens(text: string) {
  return (text.normalize('NFC').match(/\p{L}+|\p{N}+/gu) ?? [])
    .map(token => normalizeAnswer(token) || token).join(' ');
}

/** Run once across islands, including when regenerating only one grid. */
export function validateContent(islands: { id: string; words: Word[]; requiresFragments?: boolean }[]) {
  const seen = new Map<string, string>();
  for (const island of islands) {
    for (const { answer, clue, fragment } of island.words) {
      const where = island.id + ' / ' + answer;
      const wording = tokens(clue);
      const other = seen.get(wording);
      if (!wording) throw new Error('Missing clue: ' + where);
      if (other) throw new Error('Duplicate clue: ' + other + ' and ' + where);
      seen.set(wording, where);
      if ((' ' + wording + ' ').includes(' ' + tokens(answer) + ' '))
        throw new Error('Answer in clue: ' + where);
      if (island.requiresFragments !== false && !fragment?.trim()) throw new Error('Missing fragment: ' + where);
      if (fragment && fragment.length > MAX_FRAGMENT) throw new Error('Fragment too long: ' + where);
    }
  }
}

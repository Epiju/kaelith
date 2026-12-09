/**
 * Which recorded line goes with a line of text. The voices are rendered in advance (scripts/voices.ts) and named
 * after their speaker and their words, so the game finds a line's recording from the text it is about to show:
 * a line that was rewritten simply has no recording yet, and the heroes babble it instead.
 * No browser API here: the script and the game share it.
 */
export type Speaker = 'jorren' | 'ashael' | 'diddy';

/** The words as they are said: no gold markers, no quotation marks, the same apostrophes and spaces everywhere. */
export function spokenText(text: string): string {
  return text
    .normalize('NFC')
    .replace(/\[\[|\]\]/g, '')
    .replace(/[«»“”"]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/…/g, '...')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A short name for a speaker's line: FNV-1a over speaker and words, in base 36. */
export function lineKey(who: Speaker, text: string): string {
  let h = 0x811c9dc5;
  for (const ch of `${who}|${spokenText(text)}`) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${who[0]}${h.toString(36)}`;
}

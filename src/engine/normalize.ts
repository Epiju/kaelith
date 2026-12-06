/**
 * French crossword convention: accents and cedillas are ignored in the grid,
 * ligatures are split (Œ → OE), spaces, hyphens and apostrophes disappear.
 * "Latté doré" → "LATTEDORE", "cœur" → "COEUR".
 */
export function normalizeAnswer(raw: string): string {
  return raw
    .replace(/œ/gi, (m) => (m === 'œ' ? 'oe' : 'OE'))
    .replace(/æ/gi, (m) => (m === 'æ' ? 'ae' : 'AE'))
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

/** One typed key → one grid letter, or null if it is not a letter. */
export function normalizeKey(key: string): string | null {
  if (key.length !== 1) return null;
  const n = normalizeAnswer(key);
  return n.length === 1 ? n : null;
}

/** Word lengths as printed after a clue: "Latté doré" → "(5, 4)", "Arc-en-ciel" → "(3-2-4)". */
export function enumeration(raw: string): string {
  const parts = raw.trim().split(/(\s+|-|’|')/);
  let out = '';
  for (const p of parts) {
    if (/^\s+$/.test(p)) out += ', ';
    else if (p === '-') out += '-';
    else if (p === '’' || p === "'") out += '’';
    else if (p) out += String(normalizeAnswer(p).length);
  }
  return `(${out})`;
}

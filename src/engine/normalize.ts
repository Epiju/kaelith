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

/**
 * Where an answer of several words breaks, for the grid: after which letter (counted from 0 in the grid's letters) a
 * space or a hyphen comes. "Moi aussi" → [{ at: 2, kind: 'space' }]; apostrophes do not break ("aujourd'hui").
 */
export function wordBreaks(raw: string): { at: number; kind: 'space' | 'hyphen' }[] {
  const out: { at: number; kind: 'space' | 'hyphen' }[] = [];
  let n = 0;
  const parts = raw.trim().split(/(\s+|-)/);
  parts.forEach((p, k) => {
    if (/^\s+$/.test(p) || p === '-') {
      if (n > 0 && k < parts.length - 1) out.push({ at: n - 1, kind: p === '-' ? 'hyphen' : 'space' });
    } else n += normalizeAnswer(p).length;
  });
  return out;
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

/**
 * Answers ship lightly scrambled so they can't be read straight from the site's source.
 * Not security, just no accidental spoilers.
 */
const KEY = 'douze-lunes';

function xor(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i++) out += String.fromCharCode(s.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length));
  return out;
}

export function encode(s: string): string {
  return btoa(xor(unescape(encodeURIComponent(s))));
}

export function decode(s: string): string {
  return decodeURIComponent(escape(xor(atob(s))));
}

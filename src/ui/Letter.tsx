import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { sayInTurn, type Speaker } from '../audio/voice.ts';
import type { Letter } from '../story/text.ts';

/** A handwritten parchment; its lines appear one after the other, as if being read. */
export function LetterPaper({ letter, start = 0.7, step = 1.3, ps, voice }: { letter: Letter; start?: number; step?: number; ps?: ComponentChildren; voice?: Speaker }) {
  // a voice for the greeting, the first line and the signature, as they appear: the rest is for reading
  useEffect(() => {
    if (!voice) return;
    return sayInTurn([
      [voice, letter.greeting, start],
      [voice, letter.lines[0] ?? '', start + 0.3],
      [voice, letter.signature, start + 0.3 + letter.lines.length * step],
    ]);
  }, [letter]);
  return (
    <div class="missive">
      <p style={{ animationDelay: `${start - 0.3}s` }}>{letter.greeting}</p>
      {letter.lines.map((line, i) => (
        <p key={i} style={{ animationDelay: `${start + i * step}s` }}>
          {line}
        </p>
      ))}
      <p class="missive-sign" style={{ animationDelay: `${start + letter.lines.length * step}s` }}>
        {letter.signature}
      </p>
      {ps && (
        <p class="missive-ps" style={{ animationDelay: `${start + (letter.lines.length + 1.2) * step}s` }}>
          {ps}
        </p>
      )}
    </div>
  );
}

/** Seconds until the last line of a letter has appeared. */
export const letterDuration = (letter: Letter, start = 0.7, step = 1.3) => start + letter.lines.length * step + 0.6;

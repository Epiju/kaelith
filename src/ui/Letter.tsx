import type { ComponentChildren } from 'preact';
import type { Letter } from '../story/text.ts';

/** A handwritten parchment; its lines appear one after the other, as if being read. */
export function LetterPaper({ letter, start = 0.7, step = 1.3, ps }: { letter: Letter; start?: number; step?: number; ps?: ComponentChildren }) {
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

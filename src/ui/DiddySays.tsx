import { StitchG } from '../art/Stitched.tsx';

/** Where the bubble's tail points, in pixels from the puzzle screen's top-left, and which way the bubble opens. */
export interface SayAt {
  x: number;
  y: number;
  /** left / right: beside Diddy's head in the scene, its tail at his mouth; below: under the hint button */
  side: 'left' | 'right' | 'below';
  /** room for the bubble on its side, in pixels */
  room: number;
}

/**
 * Diddy's easier clue, said in a bubble: from his mouth in the living scene when he is in sight, or from the
 * button (with his little face) when the scene is hidden. A tap on it puts it away; the clue bar keeps the line.
 */
export function DiddySays({ text, at, leaving, onClose }: { text: string; at: SayAt; leaving: boolean; onClose: () => void }) {
  const width = Math.max(150, Math.min(at.side === 'below' ? 300 : 260, at.room));
  // under the button, the bubble keeps inside the screen, its tail still under the button
  let style: Record<string, string> = { maxWidth: `${width}px` };
  if (at.side === 'below') {
    const left = Math.min(Math.max(12, at.x + 40 - width), at.room + 12 - width);
    style = { width: `${width}px`, left: `${left - at.x}px`, '--tail': `${at.x - left - 7}px` };
  }
  return (
    <div class={`diddy-say ${at.side} ${leaving ? 'leaving' : ''}`} style={{ left: `${at.x}px`, top: `${at.y}px` }}>
      <button type="button" class="diddy-bubble" style={style} onClick={onClose} aria-label={`Diddy : ${text} (toucher pour fermer)`}>
        {at.side === 'below' && (
          <svg class="diddy-face" viewBox="0 0 20 10" width="30" height="15" aria-hidden="true">
            <StitchG name="makihead" s={1} />
          </svg>
        )}
        <span aria-hidden="true">{text}</span>
      </button>
    </div>
  );
}

import { StitchG } from '../art/Stitched.tsx';

/** Where the bubble's tail points, in pixels from the puzzle screen's top-left, and which way the bubble opens. */
export interface SayAt {
  x: number;
  y: number;
  /** left / right: beside Diddy's head in the scene, its tail at his mouth; above / below: over or under the hint button */
  side: 'left' | 'right' | 'above' | 'below';
  /** room for the bubble on its side, in pixels */
  room: number;
  /** beside Diddy: the scene's bottom edge, which the bubble does not cross (it would cover the grid) */
  floor?: number;
}

/**
 * Diddy's easier clue, said in a bubble: from his mouth in the living scene when he is in sight, or from the
 * button (with his little face) when the scene is hidden. A tap on it puts it away; the clue bar keeps the line.
 */
export function DiddySays({ text, at, leaving, onClose }: { text: string; at: SayAt; leaving: boolean; onClose: () => void }) {
  const byButton = at.side === 'below' || at.side === 'above';
  const width = Math.max(150, Math.min(byButton ? 300 : 260, at.room));
  // by the button, the bubble keeps inside the screen, its tail still on the button
  let style: Record<string, string> = { maxWidth: `${width}px` };
  // beside Diddy, the bubble rises from his mouth; near the bottom of the scene it rises from higher up
  if (!byButton && at.floor !== undefined) style.bottom = `${-Math.min(18, Math.max(0, at.floor - 4 - at.y))}px`;
  if (byButton) {
    const left = Math.min(Math.max(12, at.x + 40 - width), at.room + 12 - width);
    style = {
      width: `${width}px`,
      left: `${left - at.x}px`,
      '--tail': `${at.x - left - 7}px`,
    };
  }
  return (
    <div class={`diddy-say ${at.side} ${leaving ? 'leaving' : ''}`} style={{ left: `${at.x}px`, top: `${at.y}px` }}>
      <button type="button" class="diddy-bubble" style={style} onClick={onClose} aria-label={`Diddy : ${text} (toucher pour fermer)`}>
        {byButton && (
          <svg class="diddy-face" viewBox="0 0 20 10" width="30" height="15" aria-hidden="true">
            <StitchG name="makihead" s={1} />
          </svg>
        )}
        <span aria-hidden="true">{text}</span>
      </button>
    </div>
  );
}

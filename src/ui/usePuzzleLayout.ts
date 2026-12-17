import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Puzzle } from '../engine/puzzle.ts';
import { DESK, LAND, useMedia, WIDE } from './useMedia.ts';
import { useComfort, type KeyboardMode } from './prefs.ts';

export function usePuzzleLayout(pz: Puzzle, mode: KeyboardMode, cursor: number, wobble: number) {
  const zoom = useComfort('zoom');
  // fit the grid (and the picture, when there is room) inside the stage
  const stage = useRef<HTMLDivElement>(null);
  const wide = useMedia(WIDE);
  const autoDesk = useMedia(DESK);
  const physical = mode === 'auto' ? autoDesk : mode === 'physical';
  const desk = wide && physical;
  const land = useMedia(LAND);
  const [fit, setFit] = useState({ cell: 36, pic: 0, top: 60 });
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      // leave room for the stage padding and the board frame
      const W = el.clientWidth - 40;
      const H = el.clientHeight - 36;
      const gap = 10;
      // a living scene takes what the grid leaves, generously; the embroidered pictures stay small
      // on a computer the scene has its own side of the window: the grid takes the whole panel
      // (sideways on a phone, the grid has the whole left half, the scene stays behind the title)
      const side = matchMedia(WIDE).matches || matchMedia(LAND).matches;
      const most = Math.min(side ? 54 : 40, W / pz.width);
      if (side || zoom) {
        setFit({
          cell: zoom ? (side ? 62 : 44) : Math.max(22, Math.floor(Math.min(most, H / pz.height))),
          pic: 0,
          top: el.offsetTop,
        });
        return;
      }
      // on a phone held upright, the scene keeps about a third of the room above the grid, always in sight;
      // the squares take the rest (never under 24 px), and a very tall screen gives the squares what is left over
      let cell = Math.floor(Math.max(Math.min(24, most), Math.min(most, (H - gap - H * 0.32) / pz.height)));
      let pic = H - gap - cell * pz.height;
      if (pic > 280) {
        cell = Math.floor(Math.min(most, (H - gap - 280) / pz.height));
        pic = Math.min(280, H - gap - cell * pz.height);
      }
      if (pic < 56) {
        pic = 0;
        cell = Math.floor(Math.min(most, H / pz.height));
      }
      setFit({
        cell: Math.max(cell, 22),
        pic: Math.floor(pic),
        top: el.offsetTop,
      });
    };
    measure();
    // A taller fragment resizes the stage and its neighbouring observed canvas.
    // Apply that second resize outside the current observer delivery.
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [pz, wide, physical, land, zoom]);

  // Pan only the enlarged grid. Leave the clue and keyboard anchored.
  useLayoutEffect(() => {
    if (!zoom) return;
    stage.current?.querySelector('.cursor')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [zoom, cursor, fit, wobble]);

  return { stage, wide, physical, desk, land, fit, zoom };
}

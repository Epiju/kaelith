import { useEffect, useRef, useState } from 'preact/hooks';
import type { StateUpdater } from 'preact/hooks';
import type { PlayState, Puzzle } from '../engine/puzzle.ts';
import { lineLength, say as speak, stopVoice } from '../audio/voice.ts';

export interface StoryMoment {
  id: string;
  combo: number;
  line: string;
  last: boolean;
  leaving?: 'fade' | 'immediate';
}

export function useStoryMoments(
  pz: Puzzle,
  paused: boolean,
  setSt: (update: StateUpdater<PlayState>) => void,
  setFinale: (active: boolean) => void,
) {
  const closedAt = useRef(0);
  // a found word's line of the story: the caption of the framed scene on a computer; on a phone, told in the clue
  // card for a few seconds (nothing on the scene, the grid or the buttons), until a tap, a key or the time is up
  const [moments, setMoments] = useState<StoryMoment[]>([]);
  const moment = moments[0];
  const dismissMoment = (leaving: 'fade' | 'immediate') => {
    setMoments((queue) => {
      const [head, ...rest] = queue;
      if (!head || head.leaving === 'immediate' || head.leaving === leaving) return queue;
      return [{ ...head, leaving }, ...rest];
    });
  };
  const closeMoment = () => dismissMoment('fade');

  // A crossing can finish two words. Give each its own reading time, including
  // the last one, and cancel the active timer on restart or navigation.
  useEffect(() => {
    if (!moment || paused) return;
    if (moment.leaving) {
      const t = setTimeout(() => {
        closedAt.current = Date.now();
        setMoments((queue) => queue.slice(1));
        // After reading this word, even a matching key belongs to the next clue.
        const cells = pz.wordById.get(moment.id)!.cells;
        setSt((s) => (s.tail?.length && cells.includes(s.tail[0]!) ? { ...s, tail: undefined } : s));
        if (moment.last) setFinale(true);
      }, 380);
      return () => clearTimeout(t);
    }
    const frag = pz.wordById.get(moment.id)!.fragment;
    void speak('ashael', frag);
    const seconds = Math.min(14, Math.max(4.5, frag.length / 16 + 1.5, lineLength('ashael', frag) / 1000 + 0.6));
    const t = setTimeout(closeMoment, seconds * 1000);
    return () => {
      clearTimeout(t);
      stopVoice('ashael');
    };
  }, [moment, paused, pz, setSt, setFinale]);

  const enqueue = (added: StoryMoment[]) => setMoments(queue => [...queue, ...added]);
  const clearMoments = () => setMoments([]);
  return { moment, closedAt, closeMoment, dismissMoment, enqueue, clearMoments };
}

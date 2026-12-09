/**
 * The opening film, cut on the tavern ballad. In the tavern at the end of the world, someone tells a story: her
 * chapters pass by, one place every two bars, then the far lands. Back in the tavern, Diddy trots in, then Jorren,
 * then Ashaël; they stop by the fire and wave; the title sews itself above them. Then the menu takes over, in the
 * same tavern.
 *
 * One canvas draws every shot with the living scenes themselves; shots dissolve into each other stitch by stitch.
 */
import { useEffect, useRef } from 'preact/hooks';
import type { AnimName, Who } from '../art/actor.ts';
import { TAVERN_BAR_S, TAVERN_INTRO_S } from '../audio/music.ts';
import { say as speak, stopVoice } from '../audio/voice.ts';
import { BEPPU } from '../scenes/beppu.ts';
import { BRUME } from '../scenes/brume.ts';
import { CHARDONS } from '../scenes/chardons.ts';
import { GRIMOIRE } from '../scenes/grimoire.ts';
import type { LivingScene } from '../scenes/kit.ts';
import { frame } from '../scenes/LivingView.tsx';
import { PERLES } from '../scenes/perles.ts';
import { TAPIS } from '../scenes/tapis.ts';
import { heroes, SPOTS, TAVERNE } from '../scenes/taverne.ts';

const I = TAVERN_INTRO_S;
const B = TAVERN_BAR_S;

interface Shot {
  scene: LivingScene;
  from: number;
  to: number;
  progress: number;
  /** a slow drift across the scene, in stitches over the whole shot */
  pan: number;
  caption?: string;
  walkOn?: boolean;
}

export const SHOTS: Shot[] = [
  { scene: TAVERNE, from: 0, to: I, progress: 1, pan: 10, caption: 'Ce soir, à la taverne du bout du monde, quelqu’un raconte une histoire…' },
  { scene: BRUME, from: I, to: I + 2 * B, progress: 0.1, pan: -6, caption: 'Celle de deux sorciers qui soignaient tout le monde, sauf eux-mêmes.' },
  { scene: TAPIS, from: I + 2 * B, to: I + 4 * B, progress: 0.75, pan: 6, caption: 'Des lattés dorés, et un tapis qui cachait tout ce qu’ils n’osaient pas se dire.' },
  { scene: PERLES, from: I + 4 * B, to: I + 6 * B, progress: 1, pan: -6, caption: 'Un royaume de thé, de perles et de lanternes.' },
  { scene: GRIMOIRE, from: I + 6 * B, to: I + 8 * B, progress: 1, pan: 6, caption: 'Un hiver, un printemps, et un grimoire sans fin.' },
  { scene: CHARDONS, from: I + 8 * B, to: I + 10 * B, progress: 1, pan: -6, caption: 'Puis des terres où son histoire ne les avait pas encore menés…' },
  { scene: BEPPU, from: I + 10 * B, to: I + 12 * B, progress: 1, pan: 6, caption: '…jusqu’à ce soir de Noël.' },
  { scene: TAVERNE, from: I + 12 * B, to: I + 16 * B, progress: 1, pan: 0, walkOn: true },
];
export const FILM_END = I + 16 * B;
/** when the three of them start walking in */
export const WALK_START = I + 12 * B;
/** when the title starts sewing itself, during the walk-on */
export const FILM_LOGO = I + 12 * B + 2.4;

const FADE = 0.55;
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** the walk-on: they come in by the door, a little quicker than on a stroll */
const PACE = 1.3;
const WALK: { who: Who; from: number; delay: number; speed: number }[] = [
  { who: 'did', from: 18, delay: 0.4, speed: 13 * PACE },
  { who: 'jor', from: 18, delay: 1.0, speed: 9 * PACE },
  { who: 'ash', from: 18, delay: 2.6, speed: 9 * PACE },
];
export const WAVE_AT = 6.3;

/** Where each of them is, and doing what, at a time u (seconds) into the walk-on. */
export function walkOn(u: number) {
  return WALK.map(({ who, from, delay, speed }) => {
    const to = SPOTS[who].x;
    const dur = (to - from) / speed;
    const v = u - delay;
    if (v < 0) return null;
    if (v < dur) return { who, x: from + speed * v, anim: 'walk' as AnimName, t: v * PACE };
    // Diddy sneezes once Ashaël has wished us a merry Christmas
    if (who === 'did') return { who, x: to, anim: (u > WAVE_AT + 1 && u < WAVE_AT + 2.95 ? 'sneeze' : 'idle') as AnimName, t: u > WAVE_AT + 1 ? u - WAVE_AT - 1 : v - dur };
    return { who, x: to, anim: (u > WAVE_AT ? 'wave' : 'idle') as AnimName, t: u > WAVE_AT ? u - WAVE_AT : v - dur };
  }).filter((c): c is NonNullable<typeof c> => !!c);
}

function drawShot(ctx: CanvasRenderingContext2D, shot: Shot, T: number, cw: number, ch: number) {
  const { s, x0, y0 } = frame(shot.scene, cw, ch, 'focus');
  const u = (T - shot.from) / (shot.to - shot.from);
  const max = Math.max(0, shot.scene.W - cw / s);
  // the drift moves a whole stitch at a time, like everything else
  const x = Math.max(0, Math.min(max, Math.round(x0 + shot.pan * (u - 0.5))));
  ctx.save();
  ctx.translate(-x * s, -y0 * s);
  const t = 40 + (T - shot.from);
  shot.scene.draw(ctx, t, s, { taps: [], progress: shot.progress });
  if (shot.walkOn) heroes(ctx, s, walkOn(T - shot.from));
  ctx.restore();
}

/** The film itself: a canvas that fills its box. `clock` gives the film's time in seconds. */
export function IntroFilm({
  clock,
  onEnd,
  onCaption,
  onTime,
}: {
  clock: () => number;
  onEnd: () => void;
  onCaption: (line?: string) => void;
  /** called on every frame with the film's time */
  onTime?: (T: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const ended = useRef(false);
  useEffect(() => {
    const c = cvs.current!;
    const ctx = c.getContext('2d')!;
    let size = { w: 0, h: 0 };
    const resize = () => {
      const r = box.current!.getBoundingClientRect();
      const dpr = Math.min(3, devicePixelRatio || 1);
      size = { w: r.width, h: r.height };
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(box.current!);
    resize();
    let raf = 0;
    let last = -1;
    let shown = -1;
    const paint = (now: number) => {
      raf = requestAnimationFrame(paint);
      const T = clock();
      onTime?.(T);
      if (T >= FILM_END && !ended.current) {
        ended.current = true;
        onEnd();
      }
      if (now - last < 1000 / 15 - 2 || !size.w) return;
      last = now;
      const k = Math.max(0, SHOTS.findIndex((x) => T >= x.from && T < x.to));
      const shot = SHOTS[T >= FILM_END ? SHOTS.length - 1 : k]!;
      if (k !== shown) {
        shown = k;
        const line = SHOTS[k]?.caption;
        onCaption(line);
        // Jorren tells the story, at the tavern
        if (line && T < FILM_END) void speak('jorren', line);
      }
      const dpr = c.width / size.w;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      const into = T - shot.from;
      const prev = SHOTS[k - 1];
      if (prev && into < FADE) {
        // the new place is stitched over the old one, a few stitches at a time
        drawShot(ctx, prev, prev.to - 0.01, size.w, size.h);
        const p = into / FADE;
        const cell = Math.max(8, Math.round(size.w / 60));
        ctx.save();
        ctx.beginPath();
        for (let j = 0; j * cell < size.h; j++)
          for (let i = 0; i * cell < size.w; i++) if ((BAYER4[(j % 4) * 4 + (i % 4)]! + 0.5) / 16 < p) ctx.rect(i * cell, j * cell, cell, cell);
        ctx.clip();
        drawShot(ctx, shot, T, size.w, size.h);
        ctx.restore();
      } else drawShot(ctx, shot, T, size.w, size.h);
      // the very start rises out of the dark
      if (T < 1.2) {
        ctx.fillStyle = `rgb(13 15 28 / ${1 - T / 1.2})`;
        ctx.fillRect(0, 0, size.w, size.h);
      }
    };
    raf = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      stopVoice();
    };
  }, []);
  return (
    <div class="film" ref={box} role="img" aria-label="Le film d’ouverture : les lieux de l’histoire, puis Ashaël, Jorren et Diddy qui entrent dans la taverne">
      <canvas ref={cvs} />
    </div>
  );
}

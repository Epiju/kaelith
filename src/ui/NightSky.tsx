import { useEffect, useMemo, useState } from 'preact/hooks';
import { seeded } from '../art/shapes.ts';
import { stitchMarkup, SPRITES } from '../art/sprites.ts';

/**
 * Christmas night over Kaelith, sewn on dark cloth: twinkling stars, a shooting star now and then,
 * slow clouds and falling snow. It sits behind the title and the menu.
 */
export function NightSky({ snow = true }: { snow?: boolean }) {
  const sky = useMemo(() => {
    const rnd = seeded(29);
    let out = '';
    for (let i = 0; i < 46; i++) {
      const x = Math.round(rnd() * 396);
      const y = Math.round(rnd() * 780);
      const big = i % 6 === 0;
      const d = (rnd() * 4).toFixed(2);
      const dur = (2.4 + rnd() * 3).toFixed(2);
      const rows = big ? SPRITES.star : i % 3 ? SPRITES.mote : SPRITES.spark;
      const s = big ? 1.7 : 3;
      out += `<g class="tw" style="--d:-${d}s;--t:${dur}s" transform="translate(${x},${y})">${stitchMarkup(rows, s)}</g>`;
    }
    return out;
  }, []);
  const cloud = useMemo(() => stitchMarkup(SPRITES.cloud, 4), []);

  // the phone's status bar takes the colour of the night while it is shown
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const was = meta?.getAttribute('content');
    meta?.setAttribute('content', '#141938');
    return () => void (was && meta?.setAttribute('content', was));
  }, []);

  return (
    <div class="night" aria-hidden="true">
      <svg class="night-stars" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
        <g dangerouslySetInnerHTML={{ __html: sky }} />
        <g class="shoot">
          <path d="M0 0L-46 18" />
        </g>
      </svg>
      <svg class="cloud c1" viewBox="0 0 56 20" dangerouslySetInnerHTML={{ __html: cloud }} />
      <svg class="cloud c2" viewBox="0 0 56 20" dangerouslySetInnerHTML={{ __html: cloud }} />
      {snow && <Snowfall />}
    </div>
  );
}

function Snowfall() {
  const flakes = useMemo(() => {
    const rnd = seeded(7);
    return Array.from({ length: 18 }, () => ({
      left: `${(rnd() * 100).toFixed(1)}%`,
      dur: `${(9 + rnd() * 9).toFixed(1)}s`,
      delay: `-${(rnd() * 18).toFixed(1)}s`,
      sway: `${(14 + rnd() * 26).toFixed(0)}px`,
      size: 6 + Math.round(rnd() * 5),
    }));
  }, []);
  const flake = useMemo(() => stitchMarkup(SPRITES.snow, 2), []);
  return (
    <div class="snowfall">
      {flakes.map((f, i) => (
        <span key={i} class="flake" style={{ left: f.left, '--dur': f.dur, '--delay': f.delay, '--sway': f.sway }}>
          <svg width={f.size} height={f.size} viewBox="0 0 10 10" dangerouslySetInnerHTML={{ __html: flake }} />
        </span>
      ))}
    </div>
  );
}

export function christmasDay(date: Date) {
  return date.getMonth() === 11 && [24, 25].includes(date.getDate());
}

/** The map follows local midnight, even if left open over Christmas. */
export function ChristmasSnow() {
  const [snow, setSnow] = useState(() => christmasDay(new Date()));
  useEffect(() => {
    let timer: number;
    const refresh = () => {
      clearTimeout(timer);
      const now = new Date();
      setSnow(christmasDay(now));
      timer = window.setTimeout(refresh, new Date(now).setHours(24, 0, 0, 0) - now.getTime());
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return snow ? <div class="christmas-snow" aria-hidden="true"><Snowfall /></div> : null;
}

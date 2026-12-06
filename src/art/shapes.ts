/**
 * Larger embroidered pieces, drawn by rule rather than by hand: islands, the Christmas fir, the moon.
 * They return stitch rows, in the same thread letters as the sprites.
 */

/** A seeded random, so the same piece is sewn the same way every time. */
export function seeded(seed: number) {
  let s = (seed * 16807) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** An island seen from above: a noisy disc of stitches with a darker rim and a sandy edge. */
export function islandRows(r: number, seed: number, fill: string, rim: string, sand: string) {
  const rows: string[] = [];
  const size = r * 2 + 1;
  for (let y = 0; y < size; y++) {
    let row = '';
    for (let x = 0; x < size; x++) {
      const dx = x - r;
      const dy = (y - r) * 1.15;
      const a = Math.atan2(dy, dx);
      const edge = r * (0.8 + 0.12 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 5 + seed * 2));
      const d = Math.hypot(dx, dy);
      row += d > edge ? '.' : d > edge - 1.2 ? sand : d > edge - 2.3 ? rim : fill;
    }
    rows.push(row);
  }
  return rows;
}

/** An island floating in the night: snow on top, a fringe of grass, and a rocky root that tapers to a point. */
export function floatingIsland(w: number, depth: number, seed = 3) {
  const rnd = seeded(seed);
  const cx = (w - 1) / 2;
  const rows: string[] = [];
  const cap = [0.82, 0.95, 1, 1, 0.98];
  for (let y = 0; y < cap.length + depth; y++) {
    let half: number;
    if (y < cap.length) half = cx * cap[y]!;
    else {
      const u = (y - cap.length) / depth;
      half = cx * 0.96 * (1 - u ** 0.75) + (rnd() - 0.5) * 1.6;
    }
    let row = '';
    for (let x = 0; x < w; x++) {
      const dx = Math.abs(x - cx);
      if (dx > half) {
        // a few roots and icicles hang below the rim
        row += y >= cap.length && y < cap.length + 4 && dx < half + 1.2 && rnd() < 0.18 ? (y % 2 ? 'F' : 'i') : '.';
        continue;
      }
      const edge = half - dx;
      if (y < 2) row += rnd() < 0.08 ? 'i' : 'w';
      else if (y === 2) row += rnd() < 0.35 ? 'w' : edge < 1.5 ? 'F' : 'f';
      else if (y < cap.length) row += edge < 1.5 ? 'F' : rnd() < 0.2 ? 'F' : 'f';
      else row += edge < 1.4 ? 'n' : rnd() < 0.09 ? 'M' : rnd() < 0.12 ? 'n' : rnd() < 0.08 ? 'a' : 'c';
    }
    rows.push(row);
  }
  return rows.map((r) => r.replace(/\.+$/, ''));
}

/**
 * The Christmas fir of Kaelith, in three tiers, with a star on top. The lights come back as a separate layer
 * in two sets, so they can twinkle in turn.
 */
export function bigFir(seed = 5) {
  const rnd = seeded(seed);
  const W = 25;
  const cx = 12;
  const tree: string[] = [];
  const lightsA: string[] = [];
  const lightsB: string[] = [];
  const star = ['............Y............', '...........YyY...........', '.........YYywyYY.........', '...........YyY...........', '..........Y...Y..........'];
  for (const r of star) {
    tree.push(r);
    lightsA.push('.'.repeat(W));
    lightsB.push('.'.repeat(W));
  }
  const tiers = [
    { from: 1, to: 6, h: 7 },
    { from: 3, to: 9, h: 8 },
    { from: 5, to: 12, h: 9 },
  ];
  let k = 0;
  for (const t of tiers) {
    for (let y = 0; y < t.h; y++) {
      const half = Math.round(t.from + ((t.to - t.from) * y) / (t.h - 1));
      let row = '';
      let la = '';
      let lb = '';
      for (let x = 0; x < W; x++) {
        const dx = Math.abs(x - cx);
        if (dx > half) {
          row += '.';
          la += '.';
          lb += '.';
          continue;
        }
        // a garland of lights winds round the tree on a diagonal
        const garland = (x + y * 2 + k) % 7 === 0 && dx < half;
        const ornament = !garland && dx < half - 1 && rnd() < 0.07;
        row += garland ? 'F' : ornament ? 'rEXB'[Math.floor(rnd() * 4)]! : dx === half ? 'F' : x < cx && rnd() < 0.25 ? 'F' : 'f';
        la += garland && (x + y) % 2 === 0 ? 'y' : '.';
        lb += garland && (x + y) % 2 === 1 ? 'y' : '.';
      }
      tree.push(row);
      lightsA.push(la);
      lightsB.push(lb);
    }
    k += 3;
  }
  for (const r of ['..........nnnnn..........', '..........nnnnn..........', '.........nnnnnnn.........']) {
    tree.push(r);
    lightsA.push('.'.repeat(W));
    lightsB.push('.'.repeat(W));
  }
  return { tree, lightsA, lightsB };
}

/** A crescent moon, stitched in pale light with a cooler shadow. */
export function moonRows(r: number) {
  const rows: string[] = [];
  for (let y = -r; y <= r; y++) {
    let row = '';
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      const bite = Math.hypot(x - r * 0.55, y + r * 0.3);
      if (d > r + 0.3 || bite < r * 0.82) row += '.';
      else if (d > r - 0.9) row += 'i';
      else row += (x * 7 + y * 3) % 11 === 0 ? 'i' : 'w';
    }
    rows.push(row);
  }
  return rows;
}

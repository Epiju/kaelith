import { useMemo } from 'preact/hooks';
import { currentWord, type PlayState, type Puzzle } from '../engine/puzzle.ts';
import { Confetti } from './Confetti.tsx';

interface BoardProps {
  pz: Puzzle;
  st: PlayState;
  gold: number | null;
  cellSize: number;
  gentle: boolean;
  frayed: number[];
  popped: string[];
  stamp: { i: number; n: number } | null;
  burst: { n: number; word: string; combo: number } | null;
  wobble: number;
  onPick: (index: number) => void;
}

export function PuzzleBoard({ pz, st, gold, cellSize, gentle, frayed, popped, stamp, burst, wobble, onPick }: BoardProps) {
  const word = currentWord(pz, st);
  // where an answer of several words breaks ("Moi aussi"): a seam of stitches on the edge between its two words
  const seams = useMemo(() => {
    const m = new Map<number, string[]>();
    for (const w of pz.words)
      for (const b of w.breaks) {
        const i = w.cells[b.at];
        if (i === undefined) continue;
        m.set(i, [...(m.get(i) ?? []), `${w.dir === 'across' ? 'r' : 'b'} ${b.kind}`]);
      }
    return m;
  }, [pz]);
  const activeCells = useMemo(() => new Set(word.cells), [word]);
  const solvedCells = useMemo(() => {
    const s = new Set<number>();
    for (const id of st.solved) for (const i of pz.wordById.get(id)!.cells) s.add(i);
    return s;
  }, [pz, st.solved]);
  const poppedCells = useMemo(() => {
    const s = new Map<number, number>();
    for (const id of popped) pz.wordById.get(id)!.cells.forEach((i, k) => s.set(i, k));
    return s;
  }, [pz, popped]);
  const burstAt = useMemo(() => {
    if (!burst) return null;
    const cells = pz.wordById.get(burst.word)!.cells;
    const mid = cells[Math.floor(cells.length / 2)]!;
    return {
      x: ((mid % pz.width) + 0.5) * cellSize,
      y: (Math.floor(mid / pz.width) + 0.5) * cellSize,
    };
  }, [pz, burst, cellSize]);
  const wrongCells = useMemo(() => new Set(st.wrong ? pz.wordById.get(st.wrong)!.cells : []), [pz, st.wrong]);

  return (
    <div
      key={`b${wobble}`}
      class={wobble ? 'board wobble' : 'board'}
      role="grid"
      aria-label="Grille de mots croisés"
      style={{
        '--cell': `${cellSize}px`,
        gridTemplateColumns: `repeat(${pz.width}, var(--cell))`,
        gridAutoRows: 'var(--cell)',
      }}
    >
      {burst && burstAt && <Confetti key={burst.n} x={burstAt.x} y={burstAt.y} n={16 + Math.min(4, burst.combo - 1) * 8} />}
      {/* one row of cells per line of the grid (the rows themselves take no room) */}
      {Array.from({ length: pz.height }, (_, r) => (
        <div key={`r${r}`} role="row" class="grid-row">
          {pz.cells.slice(r * pz.width, (r + 1) * pz.width).map((cell, c) => {
            const i = r * pz.width + c;
            if (!cell) return <div key={i} class="void" aria-hidden="true" />;
            const cls = ['cell'];
            if (solvedCells.has(i)) cls.push('solved');
            if (activeCells.has(i)) cls.push('active');
            if (i === st.cursor) cls.push('cursor');
            if (poppedCells.has(i)) cls.push('pop');
            if (wrongCells.has(i)) cls.push('wrong');
            if (st.revealed.includes(i)) cls.push('revealed');
            if (i === gold) cls.push('gold');
            if (st.entries[i] && st.entries[i] !== cell.solution && (gentle || frayed.includes(i))) cls.push('frayed');
            const wave = poppedCells.get(i);
            return (
              <button
                key={i}
                type="button"
                role="gridcell"
                tabIndex={i === st.cursor ? 0 : -1}
                data-i={i}
                class={cls.join(' ')}
                style={wave !== undefined ? { '--k': wave } : undefined}
                aria-label={`${cell.number ?? ''}${st.entries[i] ?? ''}${cell.number || st.entries[i] ? ', ' : ''}ligne ${cell.row + 1}, colonne ${cell.col + 1}${i === gold ? ', fil d’or' : ''}`}
                onClick={() => onPick(i)}
              >
                {cell.number && <span class="num">{cell.number}</span>}
                {seams.get(i)?.map((k) => <span key={k} class={`seam ${k}`} aria-hidden="true" />)}
                <span key={stamp?.i === i ? stamp.n : 0} class={stamp?.i === i ? 'letter stamp' : 'letter'}>
                  {st.entries[i]}
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

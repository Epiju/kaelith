import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Island } from '../data.ts';
import {
  backspace,
  currentWord,
  gotoWord,
  initialState,
  isComplete,
  revealLetter,
  selectCell,
  toggleDir,
  typeLetter,
  type PlayState,
} from '../engine/puzzle.ts';
import { normalizeKey } from '../engine/normalize.ts';
import type { IslandSave } from '../engine/progress.ts';
import { ProgressPicture } from './pictures.tsx';
import { Stitched } from '../art/Stitched.tsx';

const ROWS = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'];

const HINT: Record<Island['id'], { label: string; title: string }> = {
  tapis: { label: 'Atchoum', title: 'Diddy éternue une lettre' },
  perles: { label: 'Une perle', title: 'Une perle contre une lettre' },
  grimoire: { label: 'Une note', title: 'Une note d’Ashaël dans la marge' },
};

const DONE_TEXT: Record<Island['id'], string> = {
  tapis: 'Le tapis a cédé. Tout ce qu’il cachait est enfin à vos pieds.',
  perles: 'Toutes les lanternes brillent au-dessus du port.',
  grimoire: 'La dernière page attend. Le grimoire veut vous raconter quelque chose.',
};

interface Props {
  island: Island;
  saved?: IslandSave;
  onSave: (st: PlayState, done: boolean) => void;
  onBack: () => void;
  onNext: () => void;
  nextLabel: string;
}

export function PuzzleScreen({ island, saved, onSave, onBack, onNext, nextLabel }: Props) {
  const pz = island.puzzle;
  const [st, setSt] = useState<PlayState>(() => initialState(pz, saved));
  const [popped, setPopped] = useState<string[]>([]);
  const done = isComplete(pz, st);
  const [showDone, setShowDone] = useState(false);
  const word = currentWord(pz, st);

  // save on every change; remember newly solved words for the pop animation
  const prevSolved = useRef(st.solved);
  useEffect(() => {
    onSave(st, done);
    const fresh = st.solved.filter((id) => !prevSolved.current.includes(id));
    prevSolved.current = st.solved;
    if (fresh.length) {
      setPopped(fresh);
      const t = setTimeout(() => setPopped([]), 700);
      if (done) {
        const d = setTimeout(() => setShowDone(true), 900);
        return () => (clearTimeout(t), clearTimeout(d));
      }
      return () => clearTimeout(t);
    }
  }, [st]);

  const act = (f: (s: PlayState) => PlayState) => setSt((s) => f(s));
  const type = (ch: string) => act((s) => typeLetter(pz, s, ch));

  // physical keyboard on a computer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Backspace') act((s) => backspace(pz, s));
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const horiz = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? pz.width : -pz.width;
        act((s) => {
          if ((horiz ? 'across' : 'down') !== s.dir) {
            const t = toggleDir(pz, s);
            if (t !== s) return t;
          }
          let i = s.cursor + step;
          while (i >= 0 && i < pz.cells.length && !pz.cells[i]) {
            if (horiz && Math.floor(i / pz.width) !== Math.floor(s.cursor / pz.width)) return s;
            i += step;
          }
          if (horiz && Math.floor(i / pz.width) !== Math.floor(s.cursor / pz.width)) return s;
          return pz.cells[i] ? selectCell(pz, s, i) : s;
        });
      } else if (e.key === 'Tab') {
        e.preventDefault();
        act((s) => gotoWord(pz, s, e.shiftKey ? -1 : 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        act((s) => toggleDir(pz, s));
      } else {
        const ch = normalizeKey(e.key);
        if (ch) type(ch);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pz]);

  // fit the grid (and the picture, when there is room) inside the stage
  const stage = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ cell: 36, pic: 0 });
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      // leave room for the stage padding and the board frame
      const W = el.clientWidth - 40;
      const H = el.clientHeight - 36;
      const gap = 10;
      let pic = Math.min(132, (W * 116) / 360, H - pz.height * 34 - gap);
      if (pic < 64) pic = 0;
      const cell = Math.floor(Math.min(50, W / pz.width, (H - (pic ? pic + gap : 0)) / pz.height));
      setFit({ cell: Math.max(cell, 22), pic: Math.floor(pic) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pz]);

  const activeCells = useMemo(() => new Set(word.cells), [word]);
  const solvedCells = useMemo(() => {
    const s = new Set<number>();
    for (const id of st.solved) for (const i of pz.wordById.get(id)!.cells) s.add(i);
    return s;
  }, [st.solved]);
  const poppedCells = useMemo(() => {
    const s = new Set<number>();
    for (const id of popped) for (const i of pz.wordById.get(id)!.cells) s.add(i);
    return s;
  }, [popped]);
  const wrongCells = useMemo(() => new Set(st.wrong ? pz.wordById.get(st.wrong)!.cells : []), [st.wrong]);

  return (
    <main class={`screen puzzle theme-${island.id}`}>
      <header class="bar">
        <button type="button" class="icon-btn" aria-label="Retour à l’archipel" onClick={onBack}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M14 4l-7 7 7 7" />
          </svg>
        </button>
        <div class="bar-title">
          <h1>{island.name}</h1>
          <p>
            {island.progressLabel} : {st.solved.length} sur {pz.words.length}
          </p>
        </div>
        <button type="button" class="hint-btn" title={HINT[island.id].title} onClick={() => act((s) => revealLetter(pz, s))} disabled={done}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 1v4M8 11v4M1 8h4M11 8h4M3 3l2.2 2.2M10.8 10.8L13 13M13 3l-2.2 2.2M5.2 10.8L3 13" />
          </svg>
          {HINT[island.id].label}
        </button>
      </header>

      <div class="stage" ref={stage}>
        {fit.pic > 0 && (
          <div class="pic-wrap" style={{ height: `${fit.pic}px` }}>
            <ProgressPicture theme={island.id} solved={st.solved.length} total={pz.words.length} />
          </div>
        )}
        <div
          class="board"
          role="grid"
          aria-label="Grille de mots croisés"
          style={{ '--cell': `${fit.cell}px`, gridTemplateColumns: `repeat(${pz.width}, var(--cell))`, gridAutoRows: 'var(--cell)' }}
        >
          {pz.cells.map((cell, i) => {
            if (!cell) return <div key={i} class="void" aria-hidden="true" />;
            const cls = ['cell'];
            if (solvedCells.has(i)) cls.push('solved');
            if (activeCells.has(i)) cls.push('active');
            if (i === st.cursor) cls.push('cursor');
            if (poppedCells.has(i)) cls.push('pop');
            if (wrongCells.has(i)) cls.push('wrong');
            if (st.revealed.includes(i)) cls.push('revealed');
            return (
              <button
                key={i}
                type="button"
                role="gridcell"
                class={cls.join(' ')}
                aria-label={`Case ${cell.row + 1}, ${cell.col + 1}${st.entries[i] ? `, ${st.entries[i]}` : ''}`}
                onClick={() => act((s) => selectCell(pz, s, i))}
              >
                {cell.number && <span class="num">{cell.number}</span>}
                <span class="letter">{st.entries[i]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div class="clue">
        <button type="button" class="icon-btn" aria-label="Définition précédente" onClick={() => act((s) => gotoWord(pz, s, -1))}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M13 4l-6 6 6 6" />
          </svg>
        </button>
        <button type="button" class="clue-text" onClick={() => act((s) => toggleDir(pz, s))} aria-label="Changer de sens">
          <span class="clue-label">
            {word.number} {word.dir === 'across' ? 'horizontal' : 'vertical'}
          </span>
          <span class="clue-body">
            {word.clue} <span class="enum">{word.enumeration}</span>
          </span>
        </button>
        <button type="button" class="icon-btn" aria-label="Définition suivante" onClick={() => act((s) => gotoWord(pz, s, 1))}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M7 4l6 6-6 6" />
          </svg>
        </button>
      </div>

      <div class="keyboard" role="group" aria-label="Clavier">
        {ROWS.map((row, r) => (
          <div class="krow" key={row}>
            {r === 2 && (
              <button type="button" class="key wide" aria-label="Changer de sens" onClick={() => act((s) => toggleDir(pz, s))}>
                <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                  {st.dir === 'across' ? <path d="M3 11h15M14 7l4 4-4 4" /> : <path d="M11 3v15M7 14l4 4 4-4" />}
                </svg>
              </button>
            )}
            {[...row].map((k) => (
              <button type="button" class="key" key={k} onClick={() => type(k)}>
                {k}
              </button>
            ))}
            {r === 2 && (
              <button type="button" class="key wide" aria-label="Effacer" onClick={() => act((s) => backspace(pz, s))}>
                <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden="true">
                  <path d="M8 4h13v14H8l-6-7z M11 8l6 6 M17 8l-6 6" />
                </svg>
              </button>
            )}
          </div>
        ))}
      </div>

      {showDone && (
        <div class="done" role="dialog" aria-modal="true" aria-labelledby="done-title">
          <div class="done-card">
            <div class="done-art">
              <Stitched name="ashael" s={4} />
              <Stitched name="heart" s={4} />
              <Stitched name="jorren" s={4} />
            </div>
            <h2 id="done-title">Île terminée</h2>
            <p>{DONE_TEXT[island.id]}</p>
            <div class="done-actions">
              <button type="button" class="btn" onClick={onNext}>
                {nextLabel}
              </button>
              <button type="button" class="btn ghost" onClick={() => setShowDone(false)}>
                Revoir la grille
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

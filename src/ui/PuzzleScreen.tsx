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
import { ChapterCard, IslandOutro } from './StoryCards.tsx';
import { sfx } from '../audio/sound.ts';
import { StitchG } from '../art/Stitched.tsx';
import { starsFor } from '../game/badges.ts';

const ROWS = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'];

const HINT: Record<Island['id'], { label: string; title: string }> = {
  tapis: { label: 'Atchoum', title: 'Diddy éternue une lettre' },
  perles: { label: 'Une perle', title: 'Une perle contre une lettre' },
  grimoire: { label: 'Une note', title: 'Une note d’Ashaël dans la marge' },
};

export type PlayEvent = { type: 'word'; combo: number } | { type: 'wrong' } | { type: 'hint' };

const PRAISE = ['Bravo !', 'Brodé !', 'Joli point !', 'Magique !', 'Pile poil !', 'Bien vu !', 'Ça brille !', 'Wouf !'];

interface Props {
  island: Island;
  onEvent?: (e: PlayEvent) => void;
  saved?: IslandSave;
  onSave: (st: PlayState, done: boolean) => void;
  onBack: () => void;
  onNext: () => void;
  nextLabel: string;
  /** the chapter card has been shown before */
  seenIntro: boolean;
  onIntroSeen: () => void;
}

/** A found word: its line of the story, and the island's picture taking one step forward. */
function Moment({ island, wordId, solved, leaving, combo, onClose }: { island: Island; wordId: string; solved: number; leaving: boolean; combo: number; onClose: () => void }) {
  const w = island.puzzle.wordById.get(wordId)!;
  const [praise] = useState(() => PRAISE[Math.floor(Math.random() * PRAISE.length)]!);
  const [n, setN] = useState(solved - 1);
  useEffect(() => {
    const t = setTimeout(() => setN(solved), 450);
    return () => clearTimeout(t);
  }, []);
  return (
    <button type="button" class={leaving ? 'moment leaving' : 'moment'} onClick={onClose} aria-live="polite">
      <span class="praise" aria-hidden="true">
        {praise}
        {combo >= 2 && <span class="combo">Combo ×{combo}</span>}
      </span>
      <ProgressPicture theme={island.id} solved={n} total={island.puzzle.words.length} />
      <span class="moment-word">{w.display}</span>
      {w.fragment && <span class="moment-text">{w.fragment}</span>}
    </button>
  );
}

/** Stitches fly out of a word just found. */
function Confetti({ x, y }: { x: number; y: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
        const r = 50 + Math.random() * 60;
        return { dx: Math.cos(a) * r, dy: Math.sin(a) * r - 30, c: ['#F2B21B', '#0E7C7B', '#9E1F1A', '#E98A86', '#2C6FB7', '#FFE38A'][i % 6]!, rot: Math.random() * 360 };
      }),
    [],
  );
  return (
    <span class="confetti" style={{ left: `${x}px`, top: `${y}px` }} aria-hidden="true">
      {bits.map((b, i) => (
        <i key={i} style={{ '--dx': `${b.dx}px`, '--dy': `${b.dy}px`, '--c': b.c, '--rot': `${b.rot}deg` }} />
      ))}
    </span>
  );
}

export function PuzzleScreen({ island, saved, onSave, onBack, onNext, nextLabel, seenIntro, onIntroSeen, onEvent }: Props) {
  const pz = island.puzzle;
  const [st, setSt] = useState<PlayState>(() => initialState(pz, saved));
  const [popped, setPopped] = useState<string[]>([]);
  const done = isComplete(pz, st);
  const [showDone, setShowDone] = useState(false);
  const [showCard, setShowCard] = useState(!seenIntro && !done);
  const [moment, setMoment] = useState<{ id: string; leaving: boolean; combo: number } | null>(null);
  const word = currentWord(pz, st);
  // words found in a row with no hint and no wrong word in between
  const combo = useRef(0);
  const [burst, setBurst] = useState<{ n: number; word: string } | null>(null);
  const [stamp, setStamp] = useState<{ i: number; n: number } | null>(null);
  const stars = starsFor(st.revealed.length);
  const [lostStar, setLostStar] = useState<number | null>(null);

  const closeMoment = () => {
    setMoment((m) => (m ? { ...m, leaving: true } : m));
    setTimeout(() => setMoment((m) => (m?.leaving ? null : m)), 380);
  };

  // save on every change; a newly solved word pops, sparkles, and brings its line of the story
  const prevSolved = useRef(st.solved);
  useEffect(() => {
    onSave(st, done);
    const fresh = st.solved.filter((id) => !prevSolved.current.includes(id));
    prevSolved.current = st.solved;
    if (!fresh.length) return;
    setPopped(fresh);
    combo.current++;
    for (let k = 0; k < fresh.length; k++) onEvent?.({ type: 'word', combo: combo.current });
    setBurst({ n: Date.now(), word: fresh[fresh.length - 1]! });
    if (done) sfx.island();
    else sfx.word(combo.current);
    const timers = [setTimeout(() => setPopped([]), 800)];
    if (done) {
      setMoment(null);
      timers.push(setTimeout(() => setShowDone(true), 1000));
    } else {
      setMoment({ id: fresh[fresh.length - 1]!, leaving: false, combo: combo.current });
      timers.push(setTimeout(closeMoment, 5600));
    }
    return () => timers.forEach(clearTimeout);
  }, [st]);

  useEffect(() => {
    if (!st.wrong) return;
    sfx.wrong();
    combo.current = 0;
    onEvent?.({ type: 'wrong' });
  }, [st.wrong]);

  // the letter just typed is stamped into its cell
  const prevEntries = useRef(st.entries);
  useEffect(() => {
    const i = st.entries.findIndex((e, k) => e && e !== prevEntries.current[k]);
    prevEntries.current = st.entries;
    if (i >= 0) setStamp((s) => ({ i, n: (s?.n ?? 0) + 1 }));
  }, [st.entries]);

  // a hint can cost a star: it fades out of the bar
  const prevStars = useRef(stars);
  useEffect(() => {
    if (stars < prevStars.current) {
      setLostStar(stars);
      const t = setTimeout(() => sfx.starLost(), 650);
      prevStars.current = stars;
      return () => clearTimeout(t);
    }
    prevStars.current = stars;
  }, [stars]);

  const hint = () => {
    if (done) return;
    sfx.hint(island.id);
    combo.current = 0;
    onEvent?.({ type: 'hint' });
    act((s) => revealLetter(pz, s));
  };

  const act = (f: (s: PlayState) => PlayState) => setSt((s) => f(s));
  const type = (ch: string) => (sfx.key(), act((s) => typeLetter(pz, s, ch)));
  const erase = () => (sfx.back(), act((s) => backspace(pz, s)));

  // physical keyboard on a computer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Backspace') erase();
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
    const s = new Map<number, number>();
    for (const id of popped) pz.wordById.get(id)!.cells.forEach((i, k) => s.set(i, k));
    return s;
  }, [popped]);
  const burstAt = useMemo(() => {
    if (!burst) return null;
    const cells = pz.wordById.get(burst.word)!.cells;
    const mid = cells[Math.floor(cells.length / 2)]!;
    return { x: ((mid % pz.width) + 0.5) * fit.cell, y: (Math.floor(mid / pz.width) + 0.5) * fit.cell };
  }, [burst, fit.cell]);
  const wrongCells = useMemo(() => new Set(st.wrong ? pz.wordById.get(st.wrong)!.cells : []), [st.wrong]);

  return (
    <main class={`screen puzzle theme-${island.id}`}>
      <header class="bar">
        <button type="button" class="icon-btn" aria-label="Retour à l’archipel" onClick={onBack}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M14 4l-7 7 7 7" />
          </svg>
        </button>
        <button type="button" class="bar-title" onClick={() => setShowCard(true)} aria-label={`${island.name}, relire le début du chapitre`}>
          <h1>{island.name}</h1>
          <p>
            <span class="bar-stars" aria-label={`${stars} étoiles sur 3`}>
              {[0, 1, 2].map((k) => (
                <svg key={k === lostStar ? `lost${st.revealed.length}` : k} class={k === lostStar ? 'bar-star lost' : 'bar-star'} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <StitchG name={k < stars ? 'star' : 'starOff'} s={2} />
                </svg>
              ))}
            </span>
            {island.progressLabel} : {st.solved.length} sur {pz.words.length}
          </p>
        </button>
        <button type="button" class="hint-btn" title={HINT[island.id].title} onClick={hint} disabled={done}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 1v4M8 11v4M1 8h4M11 8h4M3 3l2.2 2.2M10.8 10.8L13 13M13 3l-2.2 2.2M5.2 10.8L3 13" />
          </svg>
          {HINT[island.id].label}
        </button>
      </header>

      <div class="stage" ref={stage}>
        {moment && <Moment key={moment.id} island={island} wordId={moment.id} solved={st.solved.length} leaving={moment.leaving} combo={moment.combo} onClose={closeMoment} />}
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
          {burst && burstAt && <Confetti key={burst.n} x={burstAt.x} y={burstAt.y} />}
          {pz.cells.map((cell, i) => {
            if (!cell) return <div key={i} class="void" aria-hidden="true" />;
            const cls = ['cell'];
            if (solvedCells.has(i)) cls.push('solved');
            if (activeCells.has(i)) cls.push('active');
            if (i === st.cursor) cls.push('cursor');
            if (poppedCells.has(i)) cls.push('pop');
            if (wrongCells.has(i)) cls.push('wrong');
            if (st.revealed.includes(i)) cls.push('revealed');
            const wave = poppedCells.get(i);
            return (
              <button
                key={i}
                type="button"
                role="gridcell"
                class={cls.join(' ')}
                style={wave !== undefined ? { '--k': wave } : undefined}
                aria-label={`Case ${cell.row + 1}, ${cell.col + 1}${st.entries[i] ? `, ${st.entries[i]}` : ''}`}
                onClick={() => act((s) => selectCell(pz, s, i))}
              >
                {cell.number && <span class="num">{cell.number}</span>}
                <span key={stamp?.i === i ? stamp.n : 0} class={stamp?.i === i ? 'letter stamp' : 'letter'}>
                  {st.entries[i]}
                </span>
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
              <button type="button" class="key wide" aria-label="Effacer" onClick={erase}>
                <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden="true">
                  <path d="M8 4h13v14H8l-6-7z M11 8l6 6 M17 8l-6 6" />
                </svg>
              </button>
            )}
          </div>
        ))}
      </div>

      {showDone && <IslandOutro island={island} stars={stars} nextLabel={nextLabel} onNext={onNext} onReview={() => setShowDone(false)} />}
      {showCard && (
        <ChapterCard
          island={island}
          onClose={() => {
            setShowCard(false);
            onIntroSeen();
          }}
        />
      )}
    </main>
  );
}

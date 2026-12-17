import { useEffect, useState } from 'preact/hooks';
import { Patch } from '../art/Patch.tsx';
import type { SpriteName } from '../art/sprites.ts';
import { StitchG } from '../art/Stitched.tsx';
import { sfx } from '../audio/sound.ts';
import { useKeyRows } from './prefs.ts';
import { SPELLING_TIP } from './PuzzlePanel.tsx';
import { usePageKeys } from './usePageKeys.ts';

/**
 * How to play, shown with a little grid that plays itself: a magic wand points, taps and types,
 * one idea per step. MAGIE across, FIL down, crossing on the I.
 */

const COLS = 5;
const ROWS = 3;
const CELL = 40;
const GX = 50;
const GY = 46;
const SOLUTION: Record<number, string> = { 3: 'F', 5: 'M', 6: 'A', 7: 'G', 8: 'I', 9: 'E', 13: 'L' };
const ACROSS = [5, 6, 7, 8, 9];
const DOWN = [3, 8, 13];
const NUMBERS: Record<number, number> = { 3: 1, 5: 2 };
const CLUES = {
  across: { label: '2 horizontal', text: 'Sort de la baguette d’Ashaël', enumeration: '(5)' },
  down: { label: '1 vertical', text: 'Passe dans le chas de l’aiguille', enumeration: '(3)' },
};

type Target = { cell: number } | { key: string } | 'hint' | 'none';

interface Frame {
  dur: number;
  entries?: Record<number, string>;
  word?: 'across' | 'down' | null;
  /** the clue shown, when it is not the highlighted word's */
  clue?: 'across' | 'down';
  cursor?: number | null;
  solved?: number[];
  revealed?: number[];
  point?: Target;
  press?: boolean;
  stars?: number;
  sneeze?: boolean;
  badges?: number;
  stamp?: string;
  sound?: () => void;
}

const typed = (n: number) => Object.fromEntries(ACROSS.slice(0, n).map((i) => [i, SOLUTION[i]!]));
const FULL = typed(5);

const STEPS: { title: string; text: string; frames: Frame[] }[] = [
  {
    title: 'Choisis une case',
    text: 'Touche une case de la grille : son mot s’allume, et sa définition s’affiche juste en dessous.',
    frames: [
      { dur: 0.9, point: 'none', word: null },
      { dur: 0.7, point: { cell: 5 }, word: null },
      { dur: 0.3, point: { cell: 5 }, press: true, word: 'across', cursor: 5, sound: sfx.tap },
      { dur: 2.4, point: { cell: 5 }, word: 'across', cursor: 5 },
    ],
  },
  {
    title: 'Écris ta réponse',
    text: `Tape les lettres sur le clavier. ${SPELLING_TIP} Un mot juste fait avancer l’histoire.`,
    frames: [
      { dur: 0.6, word: 'across', cursor: 5, point: { key: 'M' } },
      ...['M', 'A', 'G', 'I', 'E'].flatMap((k, n): Frame[] => [
        { dur: 0.22, word: 'across', cursor: ACROSS[n], entries: typed(n), point: { key: k }, press: true, sound: sfx.key },
        { dur: 0.32, word: 'across', cursor: ACROSS[Math.min(n + 1, 4)], entries: typed(n + 1), point: { key: ['A', 'G', 'I', 'E', 'E'][n]! } },
      ]),
      { dur: 2.6, word: null, clue: 'across', cursor: null, entries: FULL, solved: ACROSS, stamp: 'Brodé !', point: 'none', sound: () => sfx.word() },
    ],
  },
  {
    title: 'Change de sens',
    text: 'Touche encore la même case, ou la flèche du clavier, pour passer de l’horizontal au vertical.',
    frames: [
      { dur: 0.8, entries: FULL, solved: ACROSS, word: 'across', cursor: 8, point: { cell: 8 } },
      { dur: 0.3, entries: FULL, solved: ACROSS, word: 'across', cursor: 8, point: { cell: 8 }, press: true, sound: sfx.tap },
      { dur: 2.6, entries: FULL, solved: ACROSS, word: 'down', cursor: 8, point: { cell: 8 } },
    ],
  },
  {
    title: 'Un coup de pouce ?',
    text: '« Indice » te donne une autre définition gratuitement. « Lettre » indique le coût en étoiles avant de révéler une lettre au hasard. Les deux interrompent ton combo.',
    frames: [
      { dur: 0.8, entries: FULL, solved: ACROSS, word: 'down', cursor: 3, point: 'hint', stars: 3 },
      { dur: 0.3, entries: FULL, solved: ACROSS, word: 'down', cursor: 3, point: 'hint', press: true, stars: 3 },
      { dur: 0.6, entries: FULL, solved: ACROSS, word: 'down', cursor: 3, point: 'hint', sneeze: true, stars: 3, sound: sfx.sneeze },
      { dur: 2.4, entries: { ...FULL, 3: 'F' }, solved: ACROSS, revealed: [3], word: 'down', cursor: 13, point: 'none', stars: 2, sound: sfx.starLost },
    ],
  },
  {
    title: 'Étoiles et souvenirs',
    text: 'Sans lettre révélée, tu gagnes trois étoiles. Avec une ou deux lettres, tu en gagnes deux. À partir de trois lettres, tu en gardes une.',
    frames: [
      { dur: 0.5, stars: 0, badges: 0 },
      { dur: 0.45, stars: 1, badges: 0, sound: () => sfx.star(0) },
      { dur: 0.45, stars: 2, badges: 0, sound: () => sfx.star(1) },
      { dur: 0.7, stars: 3, badges: 0, sound: () => sfx.star(2) },
      { dur: 0.35, stars: 3, badges: 1, sound: () => sfx.pop(1) },
      { dur: 0.35, stars: 3, badges: 2, sound: () => sfx.pop(1.2) },
      { dur: 2.4, stars: 3, badges: 3, sound: () => sfx.pop(1.4) },
    ],
  },
];

const cellXY = (i: number) => [GX + (i % COLS) * CELL, GY + Math.floor(i / COLS) * CELL] as const;
const KW = 27;
const KH = 24;
const KY = 212;
function keyXY(k: string, rows: string[]) {
  const r = rows.findIndex((row) => row.includes(k));
  const c = rows[r]!.indexOf(k);
  const x0 = (300 - rows[r]!.length * KW) / 2;
  return [x0 + c * KW, KY + r * (KH + 3)] as const;
}
function pointAt(t: Target, rows: string[]): [number, number] {
  if (t === 'none') return [262, 150];
  if (t === 'hint') return [252, 22];
  if ('cell' in t) {
    const [x, y] = cellXY(t.cell);
    return [x + CELL * 0.62, y + CELL * 0.62];
  }
  const [x, y] = keyXY(t.key, rows);
  return [x + KW * 0.6, y + KH * 0.6];
}

function Demo({ step }: { step: number }) {
  const rows = useKeyRows();
  const frames = STEPS[step]!.frames;
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [step]);
  useEffect(() => {
    const f = frames[i];
    if (!f) return;
    f.sound?.();
    const t = setTimeout(() => setI((n) => (n + 1) % frames.length), f.dur * 1000);
    return () => clearTimeout(t);
  }, [i, step]);
  const f = frames[Math.min(i, frames.length - 1)]!;
  const entries = f.entries ?? {};
  const word = f.word === 'across' ? ACROSS : f.word === 'down' ? DOWN : [];
  const [px, py] = pointAt(f.point ?? 'none', rows);
  const clue = f.clue ? CLUES[f.clue] : f.word ? CLUES[f.word] : null;

  if (step === 4) {
    const icons: SpriteName[] = ['needle', 'wand', 'crystal'];
    return (
      <svg class="demo" viewBox="0 0 300 290" role="img" aria-label="Trois étoiles et trois badges brodés">
        {[0, 1, 2].map((k) => (
          <g key={k} transform={`translate(${46 + k * 76},${40 + (k === 1 ? -14 : 0)})`}>
            <g class={(f.stars ?? 0) > k ? 'demo-star lit' : 'demo-star'}>
              <StitchG name={(f.stars ?? 0) > k ? 'star' : 'starOff'} s={8} />
            </g>
          </g>
        ))}
        {icons.map((ic, k) =>
          (f.badges ?? 0) > k ? (
            <g key={ic} transform={`translate(${42 + k * 80},170)`}>
              <g class="demo-badge">
                <Patch icon={ic} earned />
              </g>
            </g>
          ) : (
            <g key={ic} transform={`translate(${42 + k * 80},170)`} opacity="0.35">
              <Patch icon={ic} earned={false} />
            </g>
          ),
        )}
      </svg>
    );
  }

  return (
    <svg class="demo" viewBox="0 0 300 290" role="img" aria-label={STEPS[step]!.title}>
      {/* the bar: stars and the hint button */}
      {f.stars !== undefined &&
        [0, 1, 2].map((k) => (
          <g key={k} class={k < f.stars! ? 'demo-mini-star' : 'demo-mini-star off'} transform={`translate(${12 + k * 22},10)`}>
            <StitchG name={k < f.stars! ? 'star' : 'starOff'} s={2.6} />
          </g>
        ))}
      <g class={`demo-hint ${f.point === 'hint' && f.press ? 'pressed' : ''}`} transform="translate(206,8)">
        <rect width="84" height="28" rx="14" />
        <text x="42" y="18.5" text-anchor="middle">
          Lettre
        </text>
      </g>
      {f.sneeze && (
        <g transform="translate(150,2)">
          <g class="demo-sneeze">
            <StitchG name="makihead" s={2.2} />
          </g>
        </g>
      )}

      {/* the grid */}
      {Object.keys(SOLUTION).map((k) => {
        const idx = Number(k);
        const [x, y] = cellXY(idx);
        const cls = ['demo-cell'];
        if (word.includes(idx)) cls.push('active');
        if (f.cursor === idx) cls.push('cursor');
        if (f.solved?.includes(idx)) cls.push('solved');
        const solvedK = f.solved?.indexOf(idx) ?? -1;
        return (
          <g key={idx} class={cls.join(' ')} style={{ '--k': Math.max(0, solvedK) }}>
            <rect x={x + 1} y={y + 1} width={CELL - 2} height={CELL - 2} rx="5" />
            {NUMBERS[idx] && (
              <text x={x + 5} y={y + 12} class="demo-num">
                {NUMBERS[idx]}
              </text>
            )}
            {entries[idx] && (
              <text key={entries[idx]} x={x + CELL / 2} y={y + CELL / 2 + 8} text-anchor="middle" class={`demo-letter ${f.revealed?.includes(idx) ? 'revealed' : ''}`}>
                {entries[idx]}
              </text>
            )}
          </g>
        );
      })}
      {f.stamp && (
        <g transform="translate(150,30)">
          <g class="demo-stamp">
            <rect x="-44" y="-16" width="88" height="30" rx="6" />
            <text y="5" text-anchor="middle">
              {f.stamp}
            </text>
          </g>
        </g>
      )}

      {/* the clue */}
      <g class="demo-clue" transform="translate(10,170)">
        <rect width="280" height="34" rx="10" />
        {clue ? (
          <text x="12" y="21.5">
            <tspan class="demo-clue-label">{clue.label}</tspan>
            <tspan dx="8">{clue.text}</tspan>
            <tspan dx="4" class="demo-clue-label">
              {clue.enumeration}
            </tspan>
          </text>
        ) : (
          <text x="140" y="21.5" text-anchor="middle" class="demo-clue-label">
            …
          </text>
        )}
      </g>

      {/* the keyboard */}
      {rows.flatMap((row) =>
        [...row].map((k) => {
          const [x, y] = keyXY(k, rows);
          const down = f.press && typeof f.point === 'object' && 'key' in f.point && f.point.key === k;
          return (
            <g key={k} class={`demo-key ${down ? 'down' : ''}`}>
              <rect x={x + 1.5} y={y} width={KW - 3} height={KH} rx="4" />
              <text x={x + KW / 2} y={y + 16.5} text-anchor="middle">
                {k}
              </text>
            </g>
          );
        }),
      )}

      {/* the magic wand that shows the way */}
      <g class={`demo-wand ${f.press ? 'press' : ''}`} style={{ transform: `translate(${px}px, ${py}px)` }}>
        <g class="demo-wand-inner">
          <StitchG name="wand" s={4.4} x={-4} y={-4} flip />
        </g>
      </g>
    </svg>
  );
}

export function HowTo({ onDone, doneLabel = 'C’est parti !', onSkip, quick = false }: { onDone: () => void; doneLabel?: string; onSkip?: () => void; quick?: boolean }) {
  const [summary, setSummary] = useState(quick);
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const go = (n: number) => (sfx.page(), setStep(n));
  usePageKeys({ next: summary || last ? onDone : () => go(step + 1), dismiss: onSkip ?? onDone });
  if (summary) return (
    <main class="screen howto quick-start">
      <div class="howto-card">
        <div class="demo-wrap"><Demo step={1} /></div>
        <h2>Comment jouer</h2>
        <p>Choisis une case et tape ta réponse. À un croisement, touche la case une deuxième fois pour changer de sens.</p>
        <p>{SPELLING_TIP}</p>
        <p>« Indice » est gratuit. « Lettre » peut te coûter une étoile. Touche le livre pour relire un fragment.</p>
      </div>
      <button type="button" class="btn big" onClick={onDone}>{doneLabel}</button>
      <button type="button" class="link" onClick={() => setSummary(false)}>Voir les cinq étapes</button>
    </main>
  );
  return (
    <main class="screen howto">
      <header class="howto-head">
        <p class="kicker">Comment jouer · {step + 1} sur {STEPS.length}</p>
        <button type="button" class="link" onClick={() => (sfx.tap(), (onSkip ?? onDone)())}>
          Passer
        </button>
      </header>
      <div class="howto-card" key={step}>
        <div class="demo-wrap">
          <Demo step={step} />
        </div>
        <h2>{STEPS[step]!.title}</h2>
        <p>{STEPS[step]!.text}</p>
      </div>
      <div class="howto-dots" role="tablist" aria-label="Étapes">
        {STEPS.map((s, n) => (
          <button key={n} type="button" role="tab" aria-selected={n === step} aria-label={s.title} class={n === step ? 'dot on' : 'dot'} onClick={() => go(n)} />
        ))}
      </div>
      <footer class="howto-foot">
        <button type="button" class="btn ghost" disabled={step === 0} onClick={() => go(step - 1)}>
          Retour
        </button>
        <button type="button" class="btn big" onClick={() => (last ? (sfx.start(), onDone()) : go(step + 1))}>
          {last ? doneLabel : 'Suivant'}
        </button>
      </footer>
    </main>
  );
}

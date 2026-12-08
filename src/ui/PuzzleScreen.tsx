import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ISLANDS, type Island } from '../data.ts';
import { goldCell } from '../game/gold.ts';
import {
  backspace,
  currentWord,
  gotoWord,
  initialState,
  isComplete,
  revealLetter,
  selectCell,
  selectWord,
  toggleDir,
  typeLetter,
  type PlayState,
} from '../engine/puzzle.ts';
import { normalizeKey } from '../engine/normalize.ts';
import type { IslandSave } from '../engine/progress.ts';
import { ProgressPicture } from './pictures.tsx';
import { ChapterCard, IslandOutro } from './StoryCards.tsx';
import { setVoicing, sfx } from '../audio/sound.ts';
import { bandFor } from '../audio/bands.ts';
import { IslandFinale } from './IslandFinale.tsx';
import { Balloon } from './Balloon.tsx';
import { StitchG } from '../art/Stitched.tsx';
import { starsFor } from '../game/badges.ts';
import { CHAPTER_SCENES } from '../scenes/index.ts';
import { LivingView } from '../scenes/LivingView.tsx';
import { DESK, LAND, useMedia, WIDE } from './useMedia.ts';
import { useComfort } from './prefs.ts';
import { Confetti } from './Confetti.tsx';

const ROWS = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'];

const HINT: Record<Island['id'], { label: string; title: string }> = {
  brume: { label: 'Un souffle', title: 'Le vent d’Oriandre souffle une lettre' },
  tapis: { label: 'Atchoum', title: 'Diddy éternue une lettre' },
  perles: { label: 'Une perle', title: 'Une perle contre une lettre' },
  grimoire: { label: 'Une note', title: 'Une note d’Ashaël dans la marge' },
  chardons: { label: 'Un dé', title: 'Lancer le dé des bardes pour une lettre' },
  enfers: { label: 'Un œuf', title: 'Un œuf cuit à la vapeur contre une lettre' },
};

export type PlayEvent = { type: 'word'; combo: number } | { type: 'wrong' } | { type: 'hint' } | { type: 'secret' } | { type: 'gold' };

const NUDGES = ['Presque ! Une lettre fait la timide.', 'Hmm… le fil s’est emmêlé.', 'Pas tout à fait. Diddy penche la tête.', 'Une maille a sauté quelque part.'];

/**
 * A key of the on-screen keyboard: a plain button (for the keyboard and screen readers), with a transparent pad over
 * it that holds a hidden switch. On iPhone, a finger tapping a switch gives a small haptic tick, the only one a web
 * page can get (since iOS 26.5, only from a real tap like this one). The letter is typed on touch-down, at once;
 * the pad reaches into the gaps between keys, so a slightly-off tap still lands, and a bubble shows the letter.
 */
function Key({ wide, label, onPress, children, k }: { wide?: boolean; label?: string; onPress: () => void; children: ComponentChildren; k?: string }) {
  const wrap = useRef<HTMLSpanElement>(null);
  const tick = useComfort('haptics');
  const up = () => wrap.current?.classList.remove('down');
  return (
    <span class={wide ? 'keywrap wide' : 'keywrap'} ref={wrap} data-k={k}>
      <label
        class="hpad"
        aria-hidden="true"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          wrap.current?.classList.add('down');
          onPress();
        }}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
      >
        {tick && <input type="checkbox" class="haptic" {...{ switch: true }} tabIndex={-1} />}
      </label>
      <button type="button" class="key" tabIndex={-1} aria-label={label} onClick={(e) => e.detail === 0 && onPress()}>
        {children}
      </button>
    </span>
  );
}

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
  /** the travel code for the voyage so far, shown when the island is finished */
  code?: string | null;
  onIntroSeen: () => void;
  /** the gold thread has been pointed out before */
  goldSeen?: boolean;
}

/** A found word: its line of the story, and the island's picture taking one step forward. */
function Moment({
  island,
  wordId,
  solved,
  leaving,
  combo,
  onClose,
  picture,
}: {
  island: Island;
  wordId: string;
  solved: number;
  leaving: boolean;
  combo: number;
  onClose: () => void;
  /** islands with a living scene show the progress there instead */
  picture: boolean;
}) {
  const w = island.puzzle.wordById.get(wordId)!;
  // the more words in a row, the sillier it gets, up to the bards' best roll
  const [praise] = useState(() => (combo >= 5 ? 'Vingt naturel !!' : combo === 4 ? 'Coup critique !' : combo === 3 ? 'Enchanté !' : combo === 2 ? 'Joli !' : PRAISE[Math.floor(Math.random() * PRAISE.length)]!));
  const [n, setN] = useState(solved - 1);
  useEffect(() => {
    const t = setTimeout(() => setN(solved), 450);
    return () => clearTimeout(t);
  }, []);
  return (
    <button type="button" class={leaving ? 'moment leaving' : 'moment'} onClick={onClose} aria-live="polite">
      <span class={`praise c${Math.min(5, combo)}`} aria-hidden="true">
        {praise}
        {combo >= 2 && <span class="combo">Combo ×{combo}</span>}
      </span>
      {picture && <ProgressPicture theme={island.id} solved={n} total={island.puzzle.words.length} />}
      <span class="moment-word">{w.display}</span>
      {w.fragment && <span class="moment-text">{w.fragment}</span>}
    </button>
  );
}

/** On a computer: every clue at once, across and down; a click goes to the word. The keyboard does the typing. */
function ClueList({ pz, st, current, onPick }: { pz: Island['puzzle']; st: PlayState; current: string; onPick: (id: string) => void }) {
  const list = useRef<HTMLDivElement>(null);
  // keep the clue being played in view
  useEffect(() => {
    list.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [current]);
  return (
    <div class="clue-list" ref={list} aria-label="Toutes les définitions">
      {(['across', 'down'] as const).map((dir) => (
        <section key={dir}>
          <h3>{dir === 'across' ? 'Horizontal' : 'Vertical'}</h3>
          <ol>
            {pz.words
              .filter((w) => w.dir === dir)
              .sort((a, b) => a.number - b.number)
              .map((w) => {
                const solved = st.solved.includes(w.id);
                return (
                  <li key={w.id} class={`${w.id === current ? 'on' : ''} ${solved ? 'solved' : ''}`}>
                    <button type="button" onClick={() => onPick(w.id)} aria-current={w.id === current ? 'true' : undefined}>
                      <span class="cl-num">{w.number}</span>
                      <span class="cl-text">
                        {w.clue} <span class="enum">{w.enumeration}</span>
                        {solved && <span class="cl-answer">{w.display}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
      <p class="cl-help">
        Tape les lettres au clavier · <kbd>Espace</kbd> change de sens · <kbd>Tab</kbd> passe à la définition suivante
      </p>
    </div>
  );
}

/** Stitches fly out of a word just found. */

export function PuzzleScreen({ island, saved, onSave, onBack, onNext, nextLabel, seenIntro, onIntroSeen, onEvent, code, goldSeen }: Props) {
  const pz = island.puzzle;
  // the cell stitched in gold: its letter goes to the sampler on the map
  const gold = useMemo(() => goldCell(pz, ISLANDS.findIndex((x) => x.id === island.id)), [pz]);
  const [st, setSt] = useState<PlayState>(() => initialState(pz, saved));
  const [popped, setPopped] = useState<string[]>([]);
  const done = isComplete(pz, st);
  const [showDone, setShowDone] = useState(false);
  // the island's last letter: its scene plays its finale before the ending card
  const [finale, setFinale] = useState(false);
  // a balloon with a present drifts by once per visit, after a few words (each island its own moment)
  const [balloon, setBalloon] = useState(0);
  const balloonAt = useMemo(() => 2 + ([...island.id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 4), [island.id]);
  const balloonSent = useRef(false);
  // the scene reacts: the heroes cheer at each word; Diddy dozes off when nobody has played for a while
  const [pulse, setPulse] = useState<{ id: string; n: number }>();
  const [nap, setNap] = useState(false);
  // two minutes without a touch: the phone has been put down, the screen may go to sleep as usual
  const [drowsy, setDrowsy] = useState(false);
  // on screens too short to keep the scene above the grid, it comes up as a postcard for each word found
  const [postcard, setPostcard] = useState(0);
  useEffect(() => {
    let last = Date.now();
    const poke = () => {
      last = Date.now();
      setNap(false);
      setDrowsy(false);
    };
    const id = window.setInterval(() => {
      const idle = Date.now() - last;
      if (idle > 40000) setNap(true);
      if (idle > 120000) setDrowsy(true);
    }, 4000);
    window.addEventListener('pointerdown', poke);
    window.addEventListener('keydown', poke);
    return () => {
      clearInterval(id);
      window.removeEventListener('pointerdown', poke);
      window.removeEventListener('keydown', poke);
    };
  }, []);
  const [showCard, setShowCard] = useState(!seenIntro && !done);
  const [moment, setMoment] = useState<{ id: string; leaving: boolean; combo: number } | null>(null);
  const word = currentWord(pz, st);
  // words found in a row with no hint and no wrong word in between
  const combo = useRef(0);
  const [burst, setBurst] = useState<{ n: number; word: string; combo: number } | null>(null);
  const [wobble, setWobble] = useState(0);
  const [stamp, setStamp] = useState<{ i: number; n: number } | null>(null);
  const stars = starsFor(st.revealed.length);
  const [lostStar, setLostStar] = useState<number | null>(null);
  const [nudge, setNudge] = useState<{ n: number; text: string } | null>(null);
  const stRef = useRef(st);
  stRef.current = st;
  // the hint ladder, per word: 1 = Diddy's second clue shown, 2 = the word checked; then letters are revealed
  const [ladder, setLadder] = useState<Record<string, number>>({});
  // letters marked as wrong ("frayed"): by a check, on a second miss, or as you type in the gentle mode
  const [frayed, setFrayed] = useState<number[]>([]);
  const misses = useRef<Record<string, number>>({});
  const gentle = useComfort('gentle');

  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (s: number, f: () => void) => void timers.current.push(window.setTimeout(f, s * 1000));

  /** Close the story moment (only that one, if an id is given: a newer word may have replaced it). */
  const closeMoment = (id?: string) => {
    setMoment((m) => (m && (!id || m.id === id) ? { ...m, leaving: true } : m));
    later(0.38, () => setMoment((m) => (m?.leaving ? null : m)));
  };

  // save on every change; a newly solved word pops, sparkles, and brings its line of the story
  const prevSolved = useRef(st.solved);
  useEffect(() => {
    onSave(st, done);
    const fresh = st.solved.filter((id) => !prevSolved.current.includes(id));
    prevSolved.current = st.solved;
    if (!fresh.length) return;
    combo.current++;
    for (let k = 0; k < fresh.length; k++) onEvent?.({ type: 'word', combo: combo.current });
    const c = combo.current;
    // a breath of stillness after the last letter, then the word clicks shut: stitches tighten, the hoop wobbles
    later(0.06, () => {
      setPopped(fresh);
      setPulse({ id: 'word', n: Date.now() });
      if (!done) setPostcard(Date.now());
      setBurst({ n: Date.now(), word: fresh[fresh.length - 1]!, combo: c });
      setWobble((w) => w + 1);
      sfx.word(c);
    });
    // these timers must outlive the next key press: she keeps typing while the word celebrates
    later(0.8, () => setPopped((p) => (p === fresh ? [] : p)));
    // the gold cell just got sewn in: it shimmers, and the first time, Diddy points it out
    if (gold !== null && fresh.some((id) => pz.wordById.get(id)!.cells.includes(gold))) {
      later(0.35, () => sfx.gold());
      if (!goldSeen) {
        onEvent?.({ type: 'gold' });
        const n = Date.now();
        later(1.1, () => setNudge({ n, text: 'Diddy : « Tiens… ce fil doré, garde-le. »' }));
        later(5.5, () => setNudge((v) => (v?.n === n ? null : v)));
      }
    }
    if (!done && !balloonSent.current && st.solved.length === balloonAt) {
      balloonSent.current = true;
      later(6.5, () => setBalloon(Date.now()));
    }
    if (done) {
      setMoment(null);
      setBalloon(0);
      later(0.55, () => setFinale(true));
    } else {
      const id = fresh[fresh.length - 1]!;
      setMoment({ id, leaving: false, combo: combo.current });
      later(5.6, () => closeMoment(id));
    }
  }, [st]);

  // the island's own band plays the ballad, and grows with the words found
  useEffect(() => {
    setVoicing(bandFor(island.id, st.solved.length, pz.words.length, finale));
  }, [st.solved.length, finale]);
  useEffect(() => () => setVoicing(null), []);

  useEffect(() => {
    if (!st.wrong) return;
    sfx.wrong();
    // the last word, wrong: the tavern crowd, offstage, goes "ohhh"
    if (pz.words.length - st.solved.length === 1) sfx.groan();
    combo.current = 0;
    onEvent?.({ type: 'wrong' });
    const n = Date.now();
    const w = pz.wordById.get(st.wrong)!;
    const off = w.cells.filter((i) => st.entries[i] !== pz.cells[i]!.solution);
    const tries = (misses.current[w.id] = (misses.current[w.id] ?? 0) + 1);
    // a second miss on the same word shows which letters are wrong
    if (tries >= 2) setFrayed((f) => [...new Set([...f, ...off])]);
    const text =
      off.length === 1
        ? 'Presque ! Une seule lettre à recoudre.'
        : tries >= 2
          ? 'Les lettres effilochées sont à recoudre.'
          : NUDGES.filter((t) => t !== nudge?.text)[Math.floor(Math.random() * (NUDGES.length - 1))]!;
    setNudge({ n, text });
    later(2.9, () => setNudge((v) => (v?.n === n ? null : v)));
  }, [st.wrong]);

  // the screen stays awake while she thinks (not once the phone has been put down: the battery matters on a trip)
  useEffect(() => {
    if (drowsy) return;
    let lock: WakeLockSentinel | null = null;
    let alive = true;
    const ask = () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (alive) lock = l;
          else void l.release();
        })
        .catch(() => {});
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', ask);
      lock?.release().catch(() => {});
    };
  }, [drowsy]);

  // the letter just typed is stamped into its cell
  const prevEntries = useRef(st.entries);
  useEffect(() => {
    // a letter changed is no longer frayed
    setFrayed((f) => (f.some((k) => st.entries[k] !== prevEntries.current[k]) ? f.filter((k) => st.entries[k] === prevEntries.current[k]) : f));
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

  const rung = st.solved.includes(word.id) ? 2 : (ladder[word.id] ?? (word.hint ? 0 : 2));
  const hint = () => {
    if (done) return;
    // first, free: Diddy's easier clue; then, free: check the word; only then a letter, which costs stars
    if (rung === 0) {
      setLadder((l) => ({ ...l, [word.id]: 1 }));
      sfx.bark();
      return;
    }
    if (rung === 1) {
      setLadder((l) => ({ ...l, [word.id]: 2 }));
      const off = word.cells.filter((i) => st.entries[i] && st.entries[i] !== pz.cells[i]!.solution);
      setFrayed((f) => [...new Set([...f, ...off])]);
      const n = Date.now();
      setNudge({ n, text: off.length ? (off.length === 1 ? 'Une lettre est effilochée.' : `${off.length} lettres sont effilochées.`) : 'Tout est juste pour l’instant !' });
      later(2.6, () => setNudge((v) => (v?.n === n ? null : v)));
      off.length ? sfx.wrong() : sfx.pop(1.2);
      return;
    }
    const next = revealLetter(pz, st);
    if (next === st) return;
    sfx.hint(island.id);
    combo.current = 0;
    onEvent?.({ type: 'hint' });
    setSt(next);
  };

  const act = (f: (s: PlayState) => PlayState) => setSt((s) => f(s));
  // each letter of a word plays the next note of a little scale
  const type = (ch: string) => {
    const s = stRef.current;
    sfx.key(Math.max(0, currentWord(pz, s).cells.indexOf(s.cursor)), island.id);
    act((s) => typeLetter(pz, s, ch));
  };
  // previous / next clue, by the arrows or a swipe on the clue
  const navDir = useRef(1);
  const go = (d: 1 | -1) => {
    navDir.current = d;
    act((s) => gotoWord(pz, s, d));
  };
  useEffect(() => {
    navDir.current = 1;
  }, [word.id]);
  const swipe = useRef<{ x: number; y: number; done: boolean } | null>(null);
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
  const scene = CHAPTER_SCENES[island.id];
  const wide = useMedia(WIDE);
  const desk = useMedia(DESK);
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
      let pic = matchMedia(WIDE).matches || matchMedia(LAND).matches ? 0 : Math.min(240, W * 0.62, H - pz.height * 32 - gap);
      if (pic < 56) pic = 0;
      const cell = Math.floor(Math.min(matchMedia(WIDE).matches ? 54 : 50, W / pz.width, (H - (pic ? pic + gap : 0)) / pz.height));
      setFit({ cell: Math.max(cell, 22), pic: Math.floor(pic), top: el.offsetTop });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pz, wide, desk, land]);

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
    <main class={`screen puzzle theme-${island.id} dusk isl-${island.id}`}>
      {scene && (
        <div class="top-scene" style={{ height: `${fit.top + 4 + fit.pic + 8}px` }}>
          {/* (it is stitched in from its chart once the chapter card is closed: so the card does not hide it) */}
          <LivingView key={`${wide ? 'wide' : 'band'}${showCard ? '-card' : ''}`} reveal={showCard ? 0 : 1.5} scene={scene} fit={wide ? 'cover' : 'focus'} progress={st.solved.length / pz.words.length} pulse={pulse} nap={nap} onTouch={(id) => (sfx.secret(id), onEvent?.({ type: 'secret' }))} />
          {balloon > 0 && <Balloon key={balloon} island={island.id} onGone={() => setBalloon(0)} />}
        </div>
      )}
      <header class="bar">
        <button type="button" class="icon-btn" aria-label="Retour à l’archipel" onClick={onBack}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M14 4l-7 7 7 7" />
          </svg>
        </button>
        <button type="button" class="bar-title" onClick={() => setShowCard(true)} title="Relire le début du chapitre">
          <h1>{island.name}</h1>
          <p>
            <span class="bar-stars" role="img" aria-label={`${stars} étoiles sur 3`}>
              {[0, 1, 2].map((k) => (
                <svg key={k === lostStar ? `lost${st.revealed.length}` : k} class={k === lostStar ? 'bar-star lost' : 'bar-star'} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <StitchG name={k < stars ? 'star' : 'starOff'} s={2} />
                </svg>
              ))}
            </span>
            <span class="bar-prog">
              {island.progressLabel} · {st.solved.length}/{pz.words.length}
            </span>
          </p>
        </button>
        <button
          type="button"
          class={`hint-btn rung-${rung}`}
          title={rung === 0 ? 'Diddy souffle une autre définition (gratuit)' : rung === 1 ? 'Vérifier les lettres du mot (gratuit)' : HINT[island.id].title}
          onClick={hint}
          disabled={done}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 1v4M8 11v4M1 8h4M11 8h4M3 3l2.2 2.2M10.8 10.8L13 13M13 3l-2.2 2.2M5.2 10.8L3 13" />
          </svg>
          {rung === 0 ? 'Indice' : rung === 1 ? 'Vérifier' : HINT[island.id].label}
        </button>
      </header>

      <div class="stage" ref={stage}>
        {moment && (
          <Moment
            key={moment.id}
            island={island}
            wordId={moment.id}
            solved={st.solved.length}
            leaving={moment.leaving}
            combo={moment.combo}
            onClose={() => closeMoment()}
            picture={!scene}
          />
        )}
        {scene && fit.pic === 0 && !wide && !land && postcard > 0 && (
          <div class="postcard" key={postcard} aria-hidden="true" onAnimationEnd={() => setPostcard(0)}>
            <LivingView scene={scene} fit="focus" progress={st.solved.length / pz.words.length} cue="word" cueLength={3} interactive={false} />
          </div>
        )}
        {fit.pic > 0 &&
          (scene ? (
            <div class="band" style={{ height: `${fit.pic}px` }} />
          ) : (
            <div class="pic-wrap" style={{ height: `${fit.pic}px` }}>
              <ProgressPicture theme={island.id} solved={st.solved.length} total={pz.words.length} />
            </div>
          ))}
        <div
          key={`b${wobble}`}
          class={wobble ? 'board wobble' : 'board'}
          role="grid"
          aria-label="Grille de mots croisés"
          style={{ '--cell': `${fit.cell}px`, gridTemplateColumns: `repeat(${pz.width}, var(--cell))`, gridAutoRows: 'var(--cell)' }}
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
                    data-i={i}
                    class={cls.join(' ')}
                    style={wave !== undefined ? { '--k': wave } : undefined}
                    aria-label={`${cell.number ?? ''}${st.entries[i] ?? ''}${cell.number || st.entries[i] ? ', ' : ''}ligne ${cell.row + 1}, colonne ${cell.col + 1}${i === gold ? ', fil d’or' : ''}`}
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
          ))}
        </div>
      </div>

      {/* the clue being played, read out by screen readers when it changes */}
      <div class="sr-only" aria-live="polite">
        {word.number} {word.dir === 'across' ? 'horizontal' : 'vertical'} : {word.clue} {word.enumeration}
      </div>
      <div class="clue">
        {nudge && (
          <div class="nudge" key={nudge.n} role="status">
            {nudge.text}
          </div>
        )}
        <button type="button" class="icon-btn" aria-label="Définition précédente" onClick={() => go(-1)}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M13 4l-6 6 6 6" />
          </svg>
        </button>
        <button
          type="button"
          class="clue-text"
          onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY, done: false })}
          onPointerUp={(e) => {
            const s = swipe.current;
            if (!s) return;
            const dx = e.clientX - s.x;
            if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.5) {
              s.done = true;
              sfx.page();
              go(dx < 0 ? 1 : -1);
            }
          }}
          onClick={() => {
            const swiped = swipe.current?.done;
            swipe.current = null;
            if (!swiped) act((s) => toggleDir(pz, s));
          }}
        >
          <span class="clue-in" key={word.id} style={{ '--from': `${navDir.current * 18}px` }}>
            <span class="clue-label">
              {word.number} {word.dir === 'across' ? 'horizontal' : 'vertical'}
            </span>
            <span class="clue-body">
              {word.clue} <span class="enum">{word.enumeration}</span>
            </span>
            {rung >= 1 && word.hint && !st.solved.includes(word.id) && <span class="clue-hint">Diddy : « {word.hint} »</span>}
          </span>
          <span class="sr-only"> (touche pour changer de sens)</span>
        </button>
        <button type="button" class="icon-btn" aria-label="Définition suivante" onClick={() => go(1)}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M7 4l6 6-6 6" />
          </svg>
        </button>
      </div>

      {desk ? (
        <ClueList pz={pz} st={st} current={word.id} onPick={(id) => act((s) => selectWord(pz, s, id))} />
      ) : (
      <div class="keyboard" role="group" aria-label="Clavier">
        {ROWS.map((row, r) => (
          <div class="krow" key={row}>
            {r === 2 && (
              <Key wide label="Changer de sens" onPress={() => act((s) => toggleDir(pz, s))}>
                <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                  {st.dir === 'across' ? <path d="M3 11h15M14 7l4 4-4 4" /> : <path d="M11 3v15M7 14l4 4 4-4" />}
                </svg>
              </Key>
            )}
            {[...row].map((k) => (
              <Key key={k} k={k} onPress={() => type(k)}>
                {k}
              </Key>
            ))}
            {r === 2 && (
              <Key wide label="Effacer" onPress={erase}>
                <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden="true">
                  <path d="M8 4h13v14H8l-6-7z M11 8l6 6 M17 8l-6 6" />
                </svg>
              </Key>
            )}
          </div>
        ))}
      </div>
      )}

      {finale && (
        <IslandFinale
          island={island}
          total={pz.words.length}
          onEnd={() => {
            setFinale(false);
            setShowDone(true);
          }}
        />
      )}
      {showDone && <IslandOutro island={island} stars={stars} nextLabel={nextLabel} onNext={onNext} onReview={() => setShowDone(false)} code={code} />}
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

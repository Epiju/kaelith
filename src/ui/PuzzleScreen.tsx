import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ISLANDS, type Island } from '../data.ts';
import { MINI } from '../game/mini.ts';
import { familyPortrait, type Home } from '../scenes/home.ts';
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
import { setVoicing, sfx, useMusic } from '../audio/sound.ts';
import { bandFor } from '../audio/bands.ts';
import { lineLength, say as speak, stopVoice } from '../audio/voice.ts';
import { IslandFinale } from './IslandFinale.tsx';
import { Balloon } from './Balloon.tsx';
import { DiddySays, type SayAt } from './DiddySays.tsx';
import { SockTrail, TRAIL } from './SockTrail.tsx';
import { StitchG } from '../art/Stitched.tsx';
import { starsFor } from '../game/badges.ts';
import { CHAPTER_SCENES } from '../scenes/index.ts';
import { LivingView } from '../scenes/LivingView.tsx';
import { DESK, LAND, useMedia, WIDE } from './useMedia.ts';
import { useComfort, useKeyboardMode, useKeyRows } from './prefs.ts';
import { PuzzlePanel, type Panel } from './PuzzlePanel.tsx';
import { SoundToggle } from './SoundToggle.tsx';
import { usePageKeys } from './usePageKeys.ts';
import { Confetti } from './Confetti.tsx';
import { comboLine } from '../game/combos.ts';

/** How each island gives a letter (its sound, and the button's tooltip). */
const HINT: Record<Island['id'], string> = {
  brume: 'Une bourrasque d’Oriandre souffle une lettre du mot',
  tapis: 'Diddy éternue une lettre du mot',
  perles: 'Une perle contre une lettre du mot',
  grimoire: 'Une note d’Ashaël dans la marge : une lettre du mot',
  chardons: 'Un jet de dé donne une lettre du mot',
  enfers: 'La source chaude fait remonter une lettre du mot',
};

export type PlayEvent = { type: 'word'; combo: number } | { type: 'wrong' } | { type: 'hint' } | { type: 'secret' } | { type: 'gold' };

const NUDGES = [
  'Presque ! Une lettre fait la timide.',
  'Hmm… le fil s’est emmêlé.',
  'Pas tout à fait. Diddy penche la tête.',
  'Une maille a sauté quelque part.',
];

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

interface Props {
  island: Island | typeof MINI;
  home?: Home;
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

interface StoryMoment {
  id: string;
  combo: number;
  line: string;
  last: boolean;
  leaving?: 'fade' | 'immediate';
}

/** On a computer, the word and its fragment sit at the foot of the scene. */
function Moment({ island, moment, onClose }: { island: Props['island']; moment: StoryMoment; onClose: () => void }) {
  const { id: wordId, combo, line, leaving } = moment;
  const w = island.puzzle.wordById.get(wordId)!;
  return (
    <button type="button" class={`moment caption ${leaving ? 'leaving' : ''}`} onClick={onClose} aria-live="polite">
      <span class="moment-head">
        <span class="moment-word">{w.display}</span>
        <span class={`praise c${Math.min(5, combo)}`}>
          {combo >= 2 && <b class="combo">Combo ×{combo}</b>}
          {line}
        </span>
      </span>
      {w.fragment && <span class="moment-text">{w.fragment}</span>}
    </button>
  );
}

/** Before a grid is started over: what goes (the letters) and what stays (a finished island, its stars). */
function RestartSheet({ finished, onYes, onNo }: { finished: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <div class="sheet-wrap" onClick={(e) => e.target === e.currentTarget && onNo()}>
      <div class="sheet restart-sheet" role="alertdialog" aria-modal="true" aria-labelledby="restart-title">
        <h2 id="restart-title">Recommencer la grille ?</h2>
        <p>{finished ? 'Les lettres s’effacent pour un nouveau tour. L’île reste terminée, avec ses étoiles.' : 'Les lettres déjà posées s’effacent.'}</p>
        <div class="sheet-confirm-row">
          <button type="button" class="btn" onClick={onYes}>
            Recommencer
          </button>
          <button type="button" class="btn ghost" onClick={onNo}>
            Annuler
          </button>
        </div>
      </div>
    </div>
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
    </div>
  );
}

/** The miniature uses the tavern's colours and music, without another chapter or a seventh gold letter. */
function MiniCard({ completed, onClose, onRestart }: { completed: boolean; onClose: () => void; onRestart?: () => void }) {
  return (
    <div class="story-card mini-card" role="dialog" aria-modal="true" aria-labelledby="mini-title">
      <div class="story-inner">
        <p class="kicker">Grille secrète</p>
        <h2 id="mini-title">{completed ? 'Cinq sur cinq !' : MINI.name}</h2>
        <svg width="140" height="70" viewBox="0 0 140 70" aria-hidden="true"><StitchG name="makihead" s={7} /></svg>
        <p>{completed ? 'Enquête bouclée. Les deux miettes ont disparu.' :
          'Cinq mots pour vérifier que tu as bien lu les rapports de Diddy. Tes étoiles de l’archipel sont à l’abri.'}</p>
        <div class="story-actions">
          <button type="button" class="btn big" onClick={onClose}>{completed ? 'Retour aux souvenirs' : 'Jouer'}</button>
          {onRestart && <button type="button" class="btn ghost" onClick={onRestart}>Recommencer la grille</button>}
        </div>
      </div>
    </div>
  );
}

export function PuzzleScreen({ island, home, saved, onSave, onBack, onNext, nextLabel, seenIntro, onIntroSeen, onEvent, code, goldSeen }: Props) {
  const pz = island.puzzle;
  const mini = island.id === MINI.id;
  const theme = mini ? 'tapis' : island.id;
  useMusic('tavern', { volume: 0.45 });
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
  // the cell stitched in gold: its letter goes to the sampler on the map
  const gold = useMemo(
    () =>
      goldCell(
        pz,
        ISLANDS.findIndex((x) => x.id === island.id),
      ),
    [pz],
  );
  const [st, setSt] = useState<PlayState>(() => initialState(pz, saved));
  const [popped, setPopped] = useState<string[]>([]);
  const done = isComplete(pz, st);
  const [showDone, setShowDone] = useState(false);
  const [miniPending, setMiniPending] = useState(false);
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
  const [asking, setAsking] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [mode, onMode] = useKeyboardMode();
  const rows = useKeyRows();
  const zoom = useComfort('zoom');
  // finished once, before this round (a finished grid can be played again)
  const finishedBefore = !!saved?.doneAt;
  // a found word's line of the story: the caption of the framed scene on a computer; on a phone, told in the clue
  // card for a few seconds (nothing on the scene, the grid or the buttons), until a tap, a key or the time is up
  const [moments, setMoments] = useState<StoryMoment[]>([]);
  const moment = moments[0];
  const lastId = saved?.lastFound ?? saved?.found?.at(-1) ?? st.solved.at(-1);
  const reading = mini ? undefined : pz.wordById.get(moment?.id ?? lastId ?? '');
  const word = currentWord(pz, st);
  // words found in a row with no hint and no wrong word in between
  const combo = useRef(0);
  const [burst, setBurst] = useState<{
    n: number;
    word: string;
    combo: number;
  } | null>(null);
  const [wobble, setWobble] = useState(0);
  const [stamp, setStamp] = useState<{ i: number; n: number } | null>(null);
  const stars = starsFor(st.revealed.length);
  const [lostStar, setLostStar] = useState<number | null>(null);
  const [nudge, setNudge] = useState<{ n: number; text: string } | null>(null);
  const stRef = useRef(st);
  stRef.current = st;
  // the words Diddy has given his easier clue for (it stays under the clue); and the clue he is saying now
  const [asked, setAsked] = useState<string[]>([]);
  const [say, setSay] = useState<{
    text: string;
    n: number;
    at: SayAt;
    leaving: boolean;
  } | null>(null);
  const root = useRef<HTMLElement>(null);
  const topScene = useRef<HTMLDivElement>(null);
  const sceneFrame = useRef<{ s: number; x0: number; y0: number } | null>(null);
  // letters marked as wrong ("frayed"): by a check, on a second miss, or as you type in the gentle mode
  const [frayed, setFrayed] = useState<number[]>([]);
  const misses = useRef<Record<string, number>>({});
  const gentle = useComfort('gentle');

  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (s: number, f: () => void) => void timers.current.push(window.setTimeout(f, s * 1000));

  const closedAt = useRef(0);
  const hintN = useRef(0);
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
    if (!moment || showCard || asking || panel) return;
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
  }, [moment, showCard, asking, panel]);

  // Mounting, navigation and typing over a crossing must not rewrite the save.
  const previous = useRef(st);
  useEffect(() => {
    const prev = previous.current;
    previous.current = st;
    if (st.entries === prev.entries && st.revealed === prev.revealed && st.usedClue === prev.usedClue) return;
    onSave(st, done);
    const fresh = st.solved.filter((id) => !prev.solved.includes(id));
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
    if (mini) {
      if (done) setMiniPending(true);
      return;
    }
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
    if (done) setBalloon(0);
    const added = fresh.map((id, k) => ({ id, ...comboLine(c), last: done && k === fresh.length - 1 }));
    setMoments((queue) => [...queue, ...added]);
  }, [st]);

  // A crossing may have filled the last letter. Leave the keys under the player's fingers
  // while they finish typing, before putting a button in the same place.
  useEffect(() => {
    if (!miniPending || asking || panel || showCard) return;
    const timer = setTimeout(() => {
      sfx.tada();
      setMiniPending(false);
      setShowDone(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [miniPending, asking, panel, showCard]);

  // the island's own band plays the ballad, and grows with the words found
  useEffect(() => {
    setVoicing(bandFor(theme, st.solved.length, pz.words.length, finale));
  }, [st.solved.length, finale]);
  useEffect(() => () => setVoicing(null), []);

  // Clear old marks before marking a new miss, even if the same square was edited twice.
  const prevEntries = useRef(st.entries);
  useEffect(() => {
    const before = prevEntries.current;
    setFrayed((f) => f.some((k) => st.entries[k] !== before[k]) ? f.filter((k) => st.entries[k] === before[k]) : f);
    const i = st.entries.findIndex((e, k) => e && e !== before[k]);
    prevEntries.current = st.entries;
    if (i >= 0) setStamp((s) => ({ i, n: (s?.n ?? 0) + 1 }));
  }, [st.entries]);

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
  }, [st.wrong, st.entries]);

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

  // a letter typed over the one already there (the whole word typed): that square is stamped as if typed
  useEffect(() => {
    if (st.echo !== null && st.echo !== undefined) setStamp((s) => ({ i: st.echo!, n: (s?.n ?? 0) + 1 }));
  }, [st.echo]);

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

  /**
   * Where Diddy's bubble goes: from his mouth in the scene when he is in sight (beside his head, on the side
   * with more room), otherwise above the Indice button.
   */
  const sayAt = (): SayAt => {
    const main = root.current!;
    const mr = main.getBoundingClientRect();
    const box = topScene.current;
    const f = sceneFrame.current;
    if (box && f && scene?.diddy) {
      const r = box.getBoundingClientRect();
      const m = scene.diddy(st.solved.length / pz.words.length);
      const x = r.left + (m.x - f.x0) * f.s;
      const y = r.top + (m.y - f.y0) * f.s;
      // in sight: inside the scene's box, below the title bar (on a phone the bar covers the scene's top)
      const bar = main.querySelector('.bar')?.getBoundingClientRect();
      const top = wide ? r.top : Math.max(r.top, bar?.bottom ?? r.top);
      // (a scene too short to hold a bubble beside him: it comes from the button instead)
      if (r.height >= 150 && x > r.left + 8 && x < r.right - 8 && y > top + 6 && y < r.bottom - 4) {
        // the tail touches his cheek, by the mouth
        const side = x - r.left > r.right - x ? 'left' : 'right';
        const cheek = 5 * f.s;
        const floor = r.bottom - mr.top;
        return side === 'left'
          ? {
              x: x - cheek - mr.left,
              y: y - mr.top,
              side,
              room: x - cheek - mr.left - 12,
              floor,
            }
          : {
              x: x + cheek - mr.left,
              y: y - mr.top,
              side,
              room: mr.right - (x + cheek) - 12,
              floor,
            };
      }
    }
    const b = main.querySelector('.diddy-btn')?.getBoundingClientRect();
    const bx = (b ? b.left + b.width / 2 : mr.right - 60) - mr.left;
    // from the button: above it when it is low on the screen, under it when it is high (a phone held sideways)
    if (b && b.top < mr.top + mr.height / 2) return { x: bx, y: b.bottom - mr.top, side: 'below', room: mr.width - 24 };
    return { x: bx, y: (b ? b.top : mr.height - 200) - mr.top, side: 'above', room: mr.width - 24 };
  };

  const closeSay = (n?: number) => {
    if (n === undefined || n === hintN.current) stopVoice('diddy');
    setSay((v) => (v && (n === undefined || v.n === n) ? { ...v, leaving: true } : v));
    later(0.3, () => setSay((v) => (v?.leaving && (n === undefined || v.n === n) ? null : v)));
  };

  const diddySays = (text: string) => {
    const n = Date.now();
    setSay({ text, n, at: sayAt(), leaving: false });
    setPulse({ id: 'diddy', n });
    hintN.current = n;
    void speak('diddy', text);
    later(Math.max(4.5, text.length / 15 + 2, lineLength('diddy', text) / 1000 + 0.8), () => closeSay(n));
  };

  /** Free: Diddy says the word's easier clue, in his own voice, from where he sits in the scene. */
  const askDiddy = () => {
    if (done || !word.hint || st.solved.includes(word.id) || moment?.leaving || Date.now() - closedAt.current < 400) return;
    // help, even free, ends the combo: a combo is words found all alone
    combo.current = 0;
    setSt((s) => s.usedClue ? s : { ...s, usedClue: true });
    setAsked((a) => (a.includes(word.id) ? a : [...a, word.id]));
    diddySays(word.hint);
  };

  /** The grid starts over: every letter goes, and the little states that went with them. */
  const restart = () => {
    setAsking(false);
    setShowCard(false);
    setShowDone(false);
    setMiniPending(false);
    setFinale(false);
    setMoments([]);
    setSay(null);
    setAsked([]);
    setFrayed([]);
    setPopped([]);
    setNudge(null);
    misses.current = {};
    combo.current = 0;
    balloonSent.current = false;
    const fresh = initialState(pz);
    prevEntries.current = fresh.entries;
    prevStars.current = 3;
    sfx.page();
    setSt(fresh);
  };

  /** A letter of the word, picked at random among those not right yet: it counts as help (stars). */
  const giveLetter = () => {
    setPanel(null);
    if (done) return;
    const next = revealLetter(pz, st);
    if (next === st) return;
    sfx.hint(theme);
    combo.current = 0;
    onEvent?.({ type: 'hint' });
    setSt(next);
  };

  const act = (f: (s: PlayState) => PlayState) => {
    if (!wideRef.current && !isComplete(pz, stRef.current)) dismissMoment('immediate');
    setSt((s) => f(s));
  };
  // each letter of a word plays the next note of a little scale
  const type = (ch: string) => {
    const s = stRef.current;
    sfx.key(Math.max(0, currentWord(pz, s).cells.indexOf(s.cursor)), theme);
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

  // Keep focus in the topmost dialog. The restart sheet can sit above a chapter card.
  const modal = asking || showCard || showDone || finale;
  const leaveChapter = () => {
    setShowCard(false);
    onIntroSeen();
  };
  usePageKeys({
    dismiss: asking ? () => setAsking(false) : showCard ? leaveChapter : mini && showDone ? () => setShowDone(false) : !modal && say ? () => closeSay() : undefined,
    next: showCard && !asking ? leaveChapter : undefined,
  });
  useLayoutEffect(() => {
    if (!modal) return;
    const main = root.current!;
    const dialog = main.querySelector<HTMLElement>(asking ? '.sheet-wrap' : '[aria-modal="true"]')!;
    const background = Array.from(main.children).filter((el): el is HTMLElement => el instanceof HTMLElement && el !== dialog);
    const focused = document.activeElement;
    background.forEach((el) => (el.inert = true));
    dialog.querySelector<HTMLElement>(asking ? '.ghost' : showDone ? '.story-actions .big' : 'button')?.focus({ preventScroll: true });
    return () => {
      background.forEach((el) => (el.inert = false));
      if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
    };
  }, [asking, showCard, showDone, finale]);

  // Physical keyboard on a computer
  useLayoutEffect(() => {
    if (modal || panel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || document.querySelector('dialog[open]')) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        erase();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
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
          return pz.cells[i] ? selectCell(pz, s, i, 'arrow') : s;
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
  }, [pz, modal, panel]);

  // fit the grid (and the picture, when there is room) inside the stage
  const stage = useRef<HTMLDivElement>(null);
  const scene = useMemo(() => home ? familyPortrait(home) : CHAPTER_SCENES[theme], [home, theme]);
  const wide = useMedia(WIDE);
  const wideRef = useRef(wide);
  wideRef.current = wide;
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
  }, [zoom, st.cursor, fit, wobble]);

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
    return {
      x: ((mid % pz.width) + 0.5) * fit.cell,
      y: (Math.floor(mid / pz.width) + 0.5) * fit.cell,
    };
  }, [burst, fit.cell]);
  const wrongCells = useMemo(() => new Set(st.wrong ? pz.wordById.get(st.wrong)!.cells : []), [st.wrong]);

  const story = moment && moment.leaving !== 'immediate' && !wide ? moment : null;
  const compact = !fit.pic && !wide && !land;
  const trail = !mini && (
    <SockTrail island={theme} bar={wide || land ? 0 : fit.top} compact={compact}
      onFind={(line) => {
        onEvent?.({ type: 'secret' });
        diddySays(line);
      }}
    />
  );

  return (
    <main ref={root} class={`screen puzzle theme-${theme} dusk isl-${theme}${zoom ? ' zoom-grid' : ''}`}>
      {scene && (
        <div class="top-scene" ref={topScene} style={{ height: `${fit.top + 4 + fit.pic + 8}px` }}>
          {/* (it is stitched in from its chart once the chapter card is closed: so the card does not hide it) */}
          <LivingView
            key={`${wide ? 'wide' : 'band'}${showCard ? '-card' : ''}`}
            reveal={showCard ? 0 : 1.5}
            scene={scene}
            fit={wide ? 'cover' : 'focus'}
            progress={st.solved.length / pz.words.length}
            pulse={pulse}
            nap={nap}
            onFrame={(f) => {
              sceneFrame.current = f;
              // Position the secret without reflowing the puzzle inside the canvas resize observer.
              const { x, y } = TRAIL[theme];
              const style = topScene.current!.style;
              style.setProperty('--trail-x', `${(x - f.x0) * f.s}px`);
              style.setProperty('--trail-y', `${(y - f.y0) * f.s}px`);
              style.setProperty('--trail-stitch', `${Math.max(2.5, f.s)}px`);
            }}
            onTouch={(id) => (sfx.secret(id), onEvent?.({ type: 'secret' }))}
          />
          {!compact && trail}
          {balloon > 0 && <Balloon key={balloon} island={theme} onGone={() => setBalloon(0)} />}
          {moment && wide && <Moment key={moment.id} island={island} moment={moment} onClose={closeMoment} />}
        </div>
      )}
      <header class="bar">
        <button type="button" class="icon-btn" aria-label={mini ? 'Retour aux souvenirs' : 'Retour à l’archipel'} onClick={onBack}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M14 4l-7 7 7 7" />
          </svg>
        </button>
        <button type="button" class="bar-title" onClick={() => setShowCard(true)} title={mini ? 'Règles de la grille secrète' : 'Relire le début du chapitre'}>
          <h1>{island.name}</h1>
          <p>
            <span class="bar-stars" role="img" aria-label={`${stars} étoiles sur 3`}>
              {[0, 1, 2].map((k) => (
                <svg
                  key={k === lostStar ? `lost${st.revealed.length}` : k}
                  class={k === lostStar ? 'bar-star lost' : 'bar-star'}
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  aria-hidden="true"
                >
                  <StitchG name={k < stars ? 'star' : 'starOff'} s={2} />
                </svg>
              ))}
            </span>
            <span class="bar-prog">
              <span class="progress-name">{island.progressLabel} · </span>{st.solved.length}/{pz.words.length}
            </span>
          </p>
        </button>
        {compact && trail}
        <div class="play-tools">
          {reading && (
            <button type="button" class="icon-btn read-fragment" aria-label="Relire le dernier fragment" title="Lire à mon rythme"
              onClick={() => setPanel('read')}>
              <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14" />
              </svg>
            </button>
          )}
          <SoundToggle />
          <button type="button" class="icon-btn" aria-label="Réglages de la grille" title="Clavier, zoom et raccourcis"
            onClick={() => setPanel('options')}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 7h3m6 0h9M3 17h9m6 0h3" /><circle cx="9" cy="7" r="3" /><circle cx="15" cy="17" r="3" />
            </svg>
          </button>
        </div>
      </header>

      <div class="stage" ref={stage}>
        {scene && fit.pic === 0 && !wide && !land && !zoom && postcard > 0 && (
          <div class="postcard" key={postcard} aria-hidden="true" onAnimationEnd={() => setPostcard(0)}>
            <LivingView scene={scene} fit="focus" progress={st.solved.length / pz.words.length} cue="word" cueLength={3} interactive={false} />
          </div>
        )}
        {fit.pic > 0 &&
          (scene ? (
            <div class="band" style={{ height: `${fit.pic}px` }} />
          ) : (
            <div class="pic-wrap" style={{ height: `${fit.pic}px` }}>
              <ProgressPicture theme={theme} solved={st.solved.length} total={pz.words.length} />
            </div>
          ))}
        <div
          key={`b${wobble}`}
          class={wobble ? 'board wobble' : 'board'}
          role="grid"
          aria-label="Grille de mots croisés"
          style={{
            '--cell': `${fit.cell}px`,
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
                    data-i={i}
                    class={cls.join(' ')}
                    style={wave !== undefined ? { '--k': wave } : undefined}
                    aria-label={`${cell.number ?? ''}${st.entries[i] ?? ''}${cell.number || st.entries[i] ? ', ' : ''}ligne ${cell.row + 1}, colonne ${cell.col + 1}${i === gold ? ', fil d’or' : ''}`}
                    onClick={() => act((s) => selectCell(pz, s, i))}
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
      </div>

      {/* the clue being played, read out by screen readers when it changes */}
      <div class="sr-only" aria-live="polite">
        {word.number} {word.dir === 'across' ? 'horizontal' : 'vertical'} : {word.clue} {word.enumeration}
      </div>
      <div class={story ? 'clue telling' : 'clue'}>
        {nudge && (
          <div class="nudge" key={nudge.n} role="status">
            {nudge.text}
          </div>
        )}
        {story && (
          <button
            type="button"
            key={story.id}
            class={story.leaving ? 'clue-story leaving' : 'clue-story'}
            onClick={closeMoment}
            aria-live="polite"
          >
            <span class="story-head">
              <span class="story-word">{pz.wordById.get(story.id)!.display}</span>
              <span class={`praise c${Math.min(5, story.combo)}`}>
                {story.combo >= 2 && <b class="combo">×{story.combo}</b>}
                {story.line}
              </span>
            </span>
            <span class="story-line">{pz.wordById.get(story.id)!.fragment}</span>
          </button>
        )}
        <button type="button" class="icon-btn" aria-label="Définition précédente" onClick={() => go(-1)}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M13 4l-6 6 6 6" />
          </svg>
        </button>
        <div class="clue-main">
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
              {wide && asked.includes(word.id) && word.hint && !st.solved.includes(word.id) && <span class="clue-hint">Diddy : « {word.hint} »</span>}
            </span>
            <span class="sr-only"> (touche pour changer de sens)</span>
          </button>
          {done && moment ? null : done ? (
            <div class="hint-pair">
              <button type="button" class="hint-btn restart-btn" onClick={() => setAsking(true)}>
                <svg class="ico" viewBox="0 0 18 18" width="15" height="15" aria-hidden="true">
                  <path d="M4 9a5 5 0 1 0 1.6-3.7M4 3v3h3" />
                </svg>
                <span>Recommencer</span>
              </button>
            </div>
          ) : (
            <div class="hint-pair" aria-label="Aide">
              <button
                type="button"
                class={asked.includes(word.id) && !st.solved.includes(word.id) ? 'hint-btn diddy-btn asked' : 'hint-btn diddy-btn'}
                title="Indice gratuit pour les étoiles, interrompt le combo"
                aria-label="Indice de Diddy, sans perdre d’étoile, interrompt le combo"
                onClick={askDiddy}
                disabled={done || !word.hint || st.solved.includes(word.id)}
              >
                <svg viewBox="0 0 20 10" width="26" height="13" aria-hidden="true">
                  <StitchG name="makihead" s={1} />
                </svg>
                <span>Indice</span>
              </button>
              <button
                type="button"
                class="hint-btn letter-btn"
                title={HINT[theme]}
                aria-label={`Révéler une lettre au hasard, ${starsFor(st.revealed.length + 1)} étoile(s) après confirmation`}
                onClick={() => {
                  if (!moment?.leaving && Date.now() - closedAt.current >= 400) setPanel('reveal');
                }}
                disabled={done || st.solved.includes(word.id)}
              >
                <svg class="ico" viewBox="0 0 18 18" width="17" height="17" aria-hidden="true">
                  <rect x="2.5" y="2.5" width="13" height="13" rx="2.5" />
                  <path d="M6 12.5l3-7 3 7M7.2 10h3.6" />
                </svg>
                <span>Lettre{starsFor(st.revealed.length + 1) < stars && ' −1★'}</span>
              </button>
            </div>
          )}
        </div>
        <button type="button" class="icon-btn" aria-label="Définition suivante" onClick={() => go(1)}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M7 4l6 6-6 6" />
          </svg>
        </button>
      </div>

      {physical ? (
        <div class="physical-panel">
          <p class="cl-help"><kbd>↔ ↕</kbd> Case · <kbd>Espace</kbd> Sens · <kbd>Tab</kbd> Suite · <kbd>Maj + Tab</kbd> Retour</p>
          {desk && <ClueList pz={pz} st={st} current={word.id} onPick={(id) => act((s) => selectWord(pz, s, id))} />}
        </div>
      ) : (
        <div class="keyboard" role="group" aria-label="Clavier">
          {rows.map((row, r) => (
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

      {say && <DiddySays text={say.text} at={say.at} leaving={say.leaving} onClose={() => closeSay(say.n)} />}
      <span class="sr-only" aria-live="polite">
        {say ? `Diddy : ${say.text}` : ''}
      </span>
      {!mini && finale && (
        <IslandFinale
          island={island}
          total={pz.words.length}
          onEnd={() => {
            setFinale(false);
            setShowDone(true);
          }}
        />
      )}
      {asking && <RestartSheet finished={done || finishedBefore} onYes={restart} onNo={() => setAsking(false)} />}
      {panel && (
        <PuzzlePanel panel={panel} word={panel === 'read' && reading ? reading : word}
          mode={mode} onMode={onMode} reveals={st.revealed.length} onReveal={giveLetter}
          onClose={() => {
            if (panel === 'read') closeMoment();
            setPanel(null);
          }}
        />
      )}
      {mini && (showDone || showCard) && <MiniCard completed={showDone} onClose={showDone ? onNext : leaveChapter}
        onRestart={st.entries.some(Boolean) ? () => setAsking(true) : undefined} />}
      {!mini && showDone && <IslandOutro island={island} stars={stars} nextLabel={nextLabel} onNext={onNext} onReview={() => setShowDone(false)} code={code} />}
      {!mini && showCard && (
        <ChapterCard
          island={island}
          onClose={leaveChapter}
          onRestart={st.entries.some(Boolean) ? () => setAsking(true) : undefined}
        />
      )}
    </main>
  );
}

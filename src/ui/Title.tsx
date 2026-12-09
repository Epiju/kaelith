import { useEffect, useRef, useState } from 'preact/hooks';
import type { AnimName, Who } from '../art/actor.ts';
import { StitchedLogo } from '../art/Logo.tsx';
import { StitchG } from '../art/Stitched.tsx';
import { audioReady, getPrefs, music, onSoundChange, setPrefs, sfx, useMusic, type Prefs, type VoiceMode } from '../audio/sound.ts';
import { BOOK } from '../data.ts';
import { brushes, type Hit, type SceneState } from '../scenes/kit.ts';
import { LivingView } from '../scenes/LivingView.tsx';
import { heroes, SPOTS, TAVERNE } from '../scenes/taverne.ts';
import { FILM_LOGO, IntroFilm, SHOTS, WALK_START, WAVE_AT } from './IntroFilm.tsx';
import { NightSky } from './NightSky.tsx';
import { SoundToggle } from './SoundToggle.tsx';
import { setComfort, touchDevice, useComfort } from './prefs.ts';
import { DESK, useMedia, WIDE } from './useMedia.ts';
import { TITLE_LINES } from '../story/text.ts';
import { say as speakLine } from '../audio/voice.ts';

/**
 * The title screen. A tap opens the book (the phone wants a tap before any sound). The first time, the opening film
 * plays in the tavern at the end of the world; then the menu, in the same tavern, where the three of them stay by
 * the fire and answer when touched.
 */

type Phase = 'tap' | 'opening' | 'menu';

const LOGO_SEW = 4.2;

/** The film's sounds, on its clock: a door and steps, the title sewn stitch by stitch, Diddy's sneeze. */
const FILM_CUES: { at: number; play: () => void }[] = [
  { at: WALK_START + 0.3, play: () => sfx.secret('door') },
  ...Array.from({ length: 12 }, (_, k) => ({ at: FILM_LOGO + 0.2 + k * (LOGO_SEW / 12), play: () => sfx.stitches(4, 0.07) })),
  { at: FILM_LOGO + LOGO_SEW + 0.3, play: () => sfx.whoosh() },
  // they arrive, turn to us and wave: Ashaël wishes us a merry Christmas, and Diddy sneezes
  { at: WALK_START + WAVE_AT + 0.15, play: () => void speakLine('ashael', 'Joyeux Noël !') },
  { at: WALK_START + WAVE_AT + 1.75, play: () => sfx.sneeze() },
];

const LINES = TITLE_LINES;

/** The three of them by the fire, to be touched. */
const HERO_HITS: Hit[] = [
  { id: 'ash', x: SPOTS.ash.x - 9, y: SPOTS.ash.floor - 26, w: 18, h: 26, label: 'Ashaël' },
  { id: 'jor', x: SPOTS.jor.x - 9, y: SPOTS.jor.floor - 23, w: 18, h: 23, label: 'Jorren' },
  { id: 'did', x: SPOTS.did.x - 10, y: SPOTS.did.floor - 15, w: 20, h: 15, label: 'Diddy' },
];

/** A little speech bubble over someone's head, in cream thread with a dark outline. */
function bubble(ctx: CanvasRenderingContext2D, s: number, x: number, y: number, text: string, alpha: number) {
  const px = Math.max(11, s * 3.2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `500 ${px}px 'Shantell Sans', 'Comic Sans MS', cursive`;
  const w = ctx.measureText(text).width + px * 1.2;
  const h = px * 1.8;
  const bx = Math.round(x * s - w / 2);
  const by = Math.round(y * s - h - px * 0.6);
  ctx.fillStyle = '#fff8ea';
  ctx.strokeStyle = '#1b1f3b';
  ctx.lineWidth = Math.max(1.5, s * 0.35);
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, h / 2);
  ctx.moveTo(x * s - px * 0.4, by + h);
  ctx.lineTo(x * s, by + h + px * 0.6);
  ctx.lineTo(x * s + px * 0.2, by + h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1b1f3b';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text, x * s, by + h / 2 + 1);
  ctx.restore();
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" class={`toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on} onClick={() => (onChange(!on), sfx.tap())}>
      <span>{label}</span>
      <span class="toggle-track" aria-hidden="true">
        <span class="toggle-knob" />
      </span>
    </button>
  );
}

/** The heroes' voices: the story read aloud, a babble in their own voices, or silence. */
function VoicePicker({ mode, onChange }: { mode: VoiceMode; onChange: (v: VoiceMode) => void }) {
  const opts: [VoiceMode, string][] = [
    ['lues', 'Lues'],
    ['babillage', 'Babillage'],
    ['muettes', 'Muettes'],
  ];
  return (
    <div class="toggle voice-pick" role="radiogroup" aria-label="Voix des héros">
      <span>Voix</span>
      <span class="seg">
        {opts.map(([v, label]) => (
          <button key={v} type="button" role="radio" aria-checked={mode === v} class={mode === v ? 'on' : ''} onClick={() => (onChange(v), sfx.tap(), v !== 'muettes' && void speakLine(v === 'lues' ? 'ashael' : 'jorren', v === 'lues' ? 'Joyeux Noël !' : 'Par ma barbe de trois jours !'))}>
            {label}
          </button>
        ))}
      </span>
    </div>
  );
}

/** On an iPhone, in Safari: the book can live on the home screen, full screen like an app. */
const A2HS_KEY = 'kaelith:a2hs';
const isIOS = () => typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const isStandalone = () => typeof navigator !== 'undefined' && (!!(navigator as Navigator & { standalone?: boolean }).standalone || matchMedia('(display-mode: standalone)').matches);
const canInstall = () => isIOS() && !isStandalone();
const installDismissed = () => {
  try {
    return localStorage.getItem(A2HS_KEY) === '1';
  } catch {
    return true;
  }
};

const ShareIcon = () => (
  <svg class="inline-ico" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path d="M9 11V2M5.5 5.5L9 2l3.5 3.5M4 9H3v7h12V9h-1" />
  </svg>
);
const AddIcon = () => (
  <svg class="inline-ico" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <rect x="2.5" y="2.5" width="13" height="13" rx="3" />
    <path d="M9 6v6M6 9h6" />
  </svg>
);

/**
 * How to put the book on the home screen. On an iPhone the icon keeps its own progress, apart from Safari's:
 * so it is asked first, before the film, and once a voyage has begun in Safari, its travel code goes along.
 * `first`: the very first open, with the choice to read in Safari anyway (`onHere`).
 */
function InstallSheet({ onClose, onDone, first, started, code, onHere }: { onClose: () => void; onDone: () => void; first?: boolean; started?: boolean; code?: string | null; onHere?: () => void }) {
  return (
    <div class="sheet-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sheet install-sheet" role="dialog" aria-modal="true" aria-labelledby="install-title">
        <h2 id="install-title">{first ? 'D’abord, le livre sur ton écran d’accueil' : 'Le livre sur ton écran d’accueil'}</h2>
        {first && <p class="install-lead">Il s’ouvrira en plein écran, comme une vraie appli, et ton voyage y sera bien gardé.</p>}
        <ol class="install-steps">
          <li>
            Dans Safari, touche <b>Partager</b> <ShareIcon /> (parfois rangé sous <b>•••</b>).
          </li>
          <li>
            Choisis <b>Sur l’écran d’accueil</b> <AddIcon />.
          </li>
          <li>Ouvre le livre depuis sa nouvelle icône : plein écran, comme une vraie appli.</li>
        </ol>
        {started ? (
          <p class="install-warn">
            Attention : l’icône repart de zéro, elle ne voit pas ce que tu as fait dans Safari.
            {code ? (
              <>
                {' '}Note ton code de voyage, <b>{code}</b>, et entre-le dans les options de l’icône.
              </>
            ) : (
              ' L’île en cours y serait à refaire.'
            )}
          </p>
        ) : (
          <p class="quiet">L’icône et Safari ne partagent pas la progression : mieux vaut le faire avant de commencer.</p>
        )}
        <button type="button" class="btn" onClick={onDone}>
          Compris
        </button>
        {first && onHere && (
          <button type="button" class="btn ghost" onClick={onHere}>
            Lire ici, dans Safari
          </button>
        )}
      </div>
    </div>
  );
}

/** A button that acts only once held for `ms`: its fill shows how long is left; letting go cancels. */
function HoldButton({ label, onDone, ms = 2000 }: { label: string; onDone: () => void; ms?: number }) {
  const [held, setHeld] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const start = () => {
    if (timer.current !== undefined) return;
    setHeld(true);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHeld(false);
      onDone();
    }, ms);
  };
  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHeld(false);
  };
  useEffect(() => stop, []);
  return (
    <button
      type="button"
      class={`btn small danger hold${held ? ' held' : ''}`}
      style={{ '--hold': `${ms}ms` }}
      onPointerDown={(e) => (e.preventDefault(), start())}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && (e.preventDefault(), start())}
      onKeyUp={(e) => (e.key === 'Enter' || e.key === ' ') && stop()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span class="hold-fill" aria-hidden="true" />
      <span class="hold-label">{label}</span>
    </button>
  );
}

/** Typing a travel code from another phone or computer: the voyage comes back where it was. */
function CodeForm({ onCode, startOpen = false }: { onCode: (text: string) => number | null; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!open)
    return (
      <button type="button" class="sheet-row" onClick={() => (sfx.tap(), setOpen(true))}>
        J’ai un code de voyage
      </button>
    );
  return (
    <form
      class="code-form"
      onSubmit={(e) => {
        e.preventDefault();
        const n = onCode(text);
        if (n === null) {
          sfx.wrong();
          setMsg({ ok: false, text: 'Ce code ne mène nulle part… Vérifie les deux mots.' });
        } else {
          sfx.tada();
          setMsg({ ok: true, text: n > 1 ? `Voyage retrouvé : ${n} îles terminées.` : 'Voyage retrouvé : une île terminée.' });
        }
      }}
    >
      <label for="code-in">Les deux mots notés à la fin d’une île</label>
      <div class="code-row">
        <input id="code-in" type="text" value={text} autocomplete="off" autocapitalize="characters" spellcheck={false} placeholder="NEIGE · HIBOU" onInput={(e) => (setText((e.target as HTMLInputElement).value), setMsg(null))} />
        <button type="submit" class="btn small">
          Valider
        </button>
      </div>
      {msg && <p class={msg.ok ? 'code-msg ok' : 'code-msg'}>{msg.text}</p>}
    </form>
  );
}

function Options({
  onClose,
  onReplay,
  onLetter,
  onReset,
  onWipe,
  code,
  onInstall,
  onCode,
  codeOpen = false,
}: {
  onClose: () => void;
  onReplay: () => void;
  onLetter: () => void;
  onReset: () => void;
  /** everything goes, as on the first day */
  onWipe: () => void;
  /** the travel code of the voyage so far, to note before wiping */
  code?: string | null;
  onInstall?: () => void;
  onCode: (text: string) => number | null;
  /** opened to type a travel code straight away */
  codeOpen?: boolean;
}) {
  const [prefs, setP] = useState<Prefs>(getPrefs());
  const [confirm, setConfirm] = useState(false);
  const [wipe, setWipe] = useState(false);
  const big = useComfort('big');
  const gentle = useComfort('gentle');
  const haptics = useComfort('haptics');
  useEffect(() => onSoundChange(setP), []);
  return (
    <div class="sheet-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="opt-title">
        <h2 id="opt-title">Options</h2>
        <Toggle label="Musique" on={prefs.music} onChange={(v) => setPrefs({ music: v })} />
        <Toggle label="Effets sonores" on={prefs.sfx} onChange={(v) => setPrefs({ sfx: v })} />
        <VoicePicker mode={prefs.voices} onChange={(v) => setPrefs({ voices: v })} />
        <Toggle label="Grand texte" on={big} onChange={(v) => setComfort('big', v)} />
        <Toggle label="Mode tout doux (lettres fausses signalées)" on={gentle} onChange={(v) => setComfort('gentle', v)} />
        {touchDevice() && <Toggle label="Vibrations du clavier" on={haptics} onChange={(v) => setComfort('haptics', v)} />}
        <button type="button" class="sheet-row" onClick={onReplay}>
          Revoir l’introduction
        </button>
        <button type="button" class="sheet-row" onClick={onLetter}>
          Relire le parchemin de Julien
        </button>
        {onInstall && (
          <button type="button" class="sheet-row" onClick={onInstall}>
            Mettre le livre sur l’écran d’accueil
          </button>
        )}
        <CodeForm onCode={onCode} startOpen={codeOpen} />
        {confirm ? (
          <div class="sheet-confirm">
            <p>Les îles et l’histoire repartent de zéro. Tes souvenirs restent.</p>
            <div>
              <button type="button" class="btn small danger" onClick={() => (onReset(), setConfirm(false), onClose())}>
                Oui, recommencer
              </button>
              <button type="button" class="btn small ghost" onClick={() => setConfirm(false)}>
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <button type="button" class="sheet-row warn" onClick={() => (setConfirm(true), setWipe(false))}>
            Recommencer le voyage
          </button>
        )}
        {wipe ? (
          <div class="sheet-confirm erase-all">
            <p>
              <b>Tout disparaît de ce livre</b> : les îles, les étoiles, les badges, les cartes postales et les réglages, comme au premier jour.
              {code ? (
                <>
                  {' '}Pour retrouver tes îles plus tard, note ton code de voyage : <b class="wipe-code">{code}</b>.
                </>
              ) : null}
            </p>
            <p class="wipe-note">Seul ce livre-ci est effacé : celui de ce téléphone, dans ce navigateur.</p>
            <div>
              <HoldButton label="Maintenir pour tout effacer" onDone={onWipe} />
              <button type="button" class="btn small ghost" onClick={() => setWipe(false)}>
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <button type="button" class="sheet-row warn" onClick={() => (setWipe(true), setConfirm(false))}>
            Tout effacer, comme au premier jour
          </button>
        )}
        <button type="button" class="btn" onClick={onClose}>
          Fermer
        </button>
      </div>
    </div>
  );
}

interface Props {
  started: boolean;
  /** the travel code of the voyage so far (null before the first island is finished) */
  code?: string | null;
  openingSeen: boolean;
  badges: number;
  badgeTotal: number;
  stars: number;
  maxStars: number;
  onPlay: () => void;
  onHowTo: () => void;
  onSouvenirs: () => void;
  onLetter: () => void;
  onOpeningSeen: () => void;
  onPet: () => void;
  /** the title logo was poked */
  onPoke: () => void;
  onReset: () => void;
  /** everything goes, as on the first day */
  onWipe: () => void;
  /** a travel code typed in the options: how many islands it brought back, or null if it is not a code */
  onCode: (text: string) => number | null;
  onPhase?: (p: Phase) => void;
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Title(p: Props) {
  // a tap is needed before the phone lets any sound play; once the audio runs, the menu comes straight away
  const [phase, setPhase] = useState<Phase>(() => (audioReady() ? 'menu' : 'tap'));
  const [logo, setLogo] = useState(phase === 'menu' ? 2 : 0);
  const [caption, setCaption] = useState<string | undefined>(undefined);
  const [filmKey, setFilmKey] = useState(0);
  const [poke, setPoke] = useState(0);
  const [options, setOptions] = useState(false);
  const [install, setInstall] = useState(false);
  const [installable] = useState(canInstall);
  const [chip, setChip] = useState(() => installable && !installDismissed());
  // the first open in Safari: the home screen is offered before the film (once per visit)
  const [firstAsk, setFirstAsk] = useState(false);
  const asked = useRef(false);
  // the book opened from its icon with nothing in it: perhaps the voyage began in Safari
  const [fromSafari] = useState(() => isIOS() && isStandalone() && !p.started);
  const [codeOpen, setCodeOpen] = useState(false);
  const wide = useMedia(WIDE);
  const desk = useMedia(DESK);
  const closeInstall = (forever: boolean) => {
    setInstall(false);
    if (!forever) return;
    setChip(false);
    try {
      localStorage.setItem(A2HS_KEY, '1');
    } catch {
      /* private mode: the chip comes back, no harm */
    }
  };
  const timers = useRef<number[]>([]);
  const pets = useRef(0);
  const t0 = useRef(0);
  const lastT = useRef(0);
  /** what each of them last said, and when (scene time) */
  const said = useRef<Partial<Record<Who, { text: string; at: number }>>>({});
  const sneezes = useRef<number[]>([]);

  useMusic(phase === 'tap' ? null : 'tavern');
  useEffect(() => p.onPhase?.(phase), [phase]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (s: number, f: () => void) => void timers.current.push(window.setTimeout(f, s * 1000));

  const playOpening = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase('opening');
    setLogo(0);
    setCaption(undefined);
    setFilmKey((k) => k + 1);
    seek(0);
  };

  /** Puts the film (and its music, so they stay together) at a time in seconds. */
  const seek = (T: number) => {
    music('tavern', { intro: true, restart: true, from: T });
    // the film runs on the music's clock (its notes start a little after the call)
    t0.current = performance.now() + 120 - T * 1000;
    lastT.current = T - 0.01;
  };

  /** The film's own little sounds and the title, on its clock: a jump ahead skips the sounds it passed. */
  const onFilmTime = (T: number) => {
    const from = lastT.current;
    lastT.current = T;
    for (const c of FILM_CUES) if (c.at > from && c.at <= T && T - c.at < 0.4) c.play();
    const l = T >= FILM_LOGO + LOGO_SEW + 0.3 ? 2 : T >= FILM_LOGO ? 1 : 0;
    setLogo((v) => (v === l ? v : l));
  };

  const toMenu = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setLogo(2);
    setCaption(undefined);
    setPhase('menu');
    p.onOpeningSeen();
  };

  /** Passer: on to the next part of the film; from the last one, the menu. */
  const skip = () => {
    sfx.whoosh();
    const T = (performance.now() - t0.current) / 1000;
    const next = SHOTS.find((x) => x.from > T + 0.3);
    if (!next) toMenu();
    else seek(next.from);
  };

  const openBook = () => {
    if (installable && !p.started && !p.openingSeen && !installDismissed() && !asked.current) {
      asked.current = true;
      setFirstAsk(true);
      setInstall(true);
      return;
    }
    if (p.openingSeen || reducedMotion()) {
      setPhase('menu');
      setLogo(2);
      sfx.start();
    } else playOpening();
  };

  /** A touch in the tavern: the three of them answer; the scene's own secrets have their sounds. */
  const onTouch = (id: string) => {
    if (phase !== 'menu') return;
    const now = (performance.now() - menuStart.current) / 1000 + 30;
    const say = (who: Who) => {
      const lines = LINES[who];
      const text = lines[Math.floor(Math.random() * lines.length)]!;
      said.current[who] = { text, at: now };
      return text;
    };
    if (id === 'ash') {
      sfx.wand();
      void speakLine('ashael', say('ash'));
    } else if (id === 'jor') {
      sfx.boing(0.7);
      void speakLine('jorren', say('jor'));
    } else if (id === 'did') {
      pets.current++;
      p.onPet();
      if (pets.current % 5 === 0) {
        sfx.sneeze();
        sneezes.current.push(now);
        said.current.did = { text: 'Atchoum !', at: now };
      } else {
        sfx.bark();
        say('did');
      }
    } else if (id === 'badger') sfx.secret('cloud');
    else if (id === 'fire') sfx.puff(true);
    else if (id === 'window') sfx.shoot();
    else if (id === 'fir') sfx.jingle();
    else if (id === 'gifts') sfx.pop(1.1);
    else if (id === 'hat') sfx.wand();
    else if (id === 'mic') sfx.secret('mic');
    else if (id === 'mugs') sfx.pop(1.5);
  };

  const menuStart = useRef(performance.now());
  useEffect(() => {
    if (phase === 'menu') menuStart.current = performance.now();
  }, [phase]);

  /** The three of them by the fire in the menu: breathing, blinking, waving when touched. */
  const menuHeroes = (ctx: CanvasRenderingContext2D, t: number, s: number, st: SceneState) => {
    const { since } = brushes(ctx, s, t, st.taps);
    const cast = (['ash', 'jor', 'did'] as Who[]).map((who) => {
      const ago = since(who);
      const sneezing = who === 'did' && sneezes.current.some((at) => t - at < 1.95);
      const anim: AnimName = who === 'did' ? (sneezing ? 'sneeze' : 'idle') : ago < 2.2 ? 'wave' : 'idle';
      return { who, x: SPOTS[who].x, anim, t: anim === 'idle' ? t + (who === 'jor' ? 1.3 : who === 'did' ? 0.6 : 0) : sneezing ? t - Math.max(...sneezes.current) : ago };
    });
    heroes(ctx, s, cast);
    for (const who of ['ash', 'jor', 'did'] as Who[]) {
      const b = said.current[who];
      if (!b || t - b.at > 1.9) continue;
      const top = SPOTS[who].floor - (who === 'did' ? 15 : who === 'jor' ? 23 : 26);
      bubble(ctx, s, SPOTS[who].x, top, b.text, Math.min(1, (1.9 - (t - b.at)) * 3));
    }
  };

  const menu = phase === 'menu';

  return (
    <main class={`screen title tavern phase-${phase} ${wide ? 'wide' : ''}`}>
      <NightSky />

      {phase === 'tap' && (
        <button type="button" class="tap-to-start" onClick={openBook}>
          <span class="tap-hoop" aria-hidden="true">
            <svg viewBox="0 0 36 36" width="64" height="64">
              <StitchG name="needle" s={4} />
            </svg>
          </span>
          <span class="tap-label">Touche pour ouvrir le livre</span>
          <span class="tap-hint">Monte le son : il y a de la musique.</span>
        </button>
      )}

      <div class="title-corner left">
        {phase !== 'tap' && <SoundToggle />}
        {menu && (
          <button type="button" class="round-btn" aria-label="Options" onClick={() => (sfx.tap(), setOptions(true))}>
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="5.4" />
              <circle cx="11" cy="11" r="1.8" />
              <path class="teeth" d="M11 2.6v2.6M11 16.8v2.6M2.6 11h2.6M16.8 11h2.6M5.1 5.1l1.8 1.8M15.1 15.1l1.8 1.8M16.9 5.1l-1.8 1.8M6.9 15.1l-1.8 1.8" />
            </svg>
          </button>
        )}
      </div>
      <div class="title-corner right">
        {menu && fromSafari && !p.started && (
          <button type="button" class="install-chip" onClick={() => (sfx.tap(), setCodeOpen(true), setOptions(true))}>
            Commencé dans Safari ?
          </button>
        )}
        {menu && chip && !p.started && !desk && (
          <button type="button" class="install-chip" onClick={() => (sfx.tap(), setInstall(true))}>
            <AddIcon />
            Écran d’accueil
          </button>
        )}
        {phase === 'opening' && (
          <button type="button" class="skip-btn" onClick={skip}>
            Passer
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 3l5 4-5 4M8 3l5 4-5 4" />
            </svg>
          </button>
        )}
      </div>

      <h1 class="sr-only">Les Aventures des Kawaii Wizards : {BOOK.chapter}</h1>
      <header class="title-top">
        <p class={`series ${logo ? 'in' : ''}`}>Les Aventures des</p>
        <div
          class={`logo-slot ${poke ? 'poke' : ''}`}
          key={`logo${poke}`}
          onClick={() => {
            if (!menu) return;
            // poke the title: its stitches hop loose and settle back, and Diddy has something to say about it
            setPoke((n) => n + 1);
            sfx.boing(1.1);
            later(0.45, () => sfx.bark());
            p.onPoke();
          }}
        >
          {logo > 0 && <StitchedLogo sew={phase === 'opening'} dur={LOGO_SEW} class={menu ? 'wave' : ''} />}
        </div>
        <div class={`ribbon ${logo > 1 ? 'in' : ''}`}>
          <span class="ribbon-band">{BOOK.chapter}</span>
          <span class="ribbon-sub">{BOOK.chapterName}</span>
        </div>
      </header>

      <div class="title-stage">
        {phase === 'opening' && (
          <IntroFilm key={filmKey} clock={() => (performance.now() - t0.current) / 1000} onEnd={toMenu} onCaption={setCaption} onTime={onFilmTime} />
        )}
        {menu && <LivingView scene={TAVERNE} fit={wide ? 'cover' : 'focus'} overlay={menuHeroes} hits={HERO_HITS} onTouch={onTouch} start={30} />}
      </div>

      <div class="title-bottom">
        {phase === 'opening' && caption && (
          <p key={caption} class="caption">
            {caption}
          </p>
        )}
        {menu && (
          <nav class="menu" aria-label="Menu">
            <button type="button" class="btn-patch primary" onClick={() => (sfx.start(), p.onPlay())}>
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M5 3l10 6-10 6z" />
              </svg>
              {p.started ? 'Continuer' : 'Jouer'}
              {p.started && <span class="pill">★ {p.stars}/{p.maxStars}</span>}
            </button>
            <div class="menu-row">
              <button type="button" class="btn-patch" onClick={() => (sfx.tap(), p.onHowTo())}>
                Comment jouer
              </button>
              <button type="button" class="btn-patch" onClick={() => (sfx.tap(), p.onSouvenirs())}>
                Souvenirs
                <span class="pill">
                  {p.badges}/{p.badgeTotal}
                </span>
              </button>
            </div>
            <p class="credit">Une histoire d’Alice · brodée par Julien</p>
          </nav>
        )}
      </div>

      {options && (
        <Options
          onClose={() => (setOptions(false), setCodeOpen(false))}
          codeOpen={codeOpen}
          onReplay={() => (setOptions(false), playOpening())}
          onLetter={() => (setOptions(false), p.onLetter())}
          onReset={p.onReset}
          onWipe={p.onWipe}
          code={p.code}
          onInstall={installable ? () => (setOptions(false), setInstall(true)) : undefined}
          onCode={p.onCode}
        />
      )}
      {install && (
        <InstallSheet
          first={firstAsk}
          started={p.started}
          code={p.code}
          onClose={() => closeInstall(false)}
          // (on the first open, "Compris" leaves the book closed: she goes and adds it, and opens it from its icon)
          onDone={() => (sfx.tap(), firstAsk ? (setInstall(false), setFirstAsk(false)) : closeInstall(true))}
          onHere={() => {
            sfx.tap();
            setFirstAsk(false);
            closeInstall(true);
            openBook();
          }}
        />
      )}
    </main>
  );
}

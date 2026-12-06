import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Bubble, Hero, Sparkles, type HeroName } from '../art/Hero.tsx';
import { StitchedLogo } from '../art/Logo.tsx';
import { bigFir, floatingIsland, moonRows } from '../art/shapes.ts';
import { stitchMarkup } from '../art/sprites.ts';
import { StitchG } from '../art/Stitched.tsx';
import { audioReady, getPrefs, music, onSoundChange, setPrefs, sfx, useMusic, type Prefs } from '../audio/sound.ts';
import { BOOK } from '../data.ts';
import { NightSky } from './NightSky.tsx';

/**
 * The title screen. The first time, a tap opens the book and a short opening plays, timed on the music:
 * the island rises, the three heroes pop in one by one, the title is sewn stitch by stitch. Then the menu.
 */

type Phase = 'tap' | 'opening' | 'menu';

/** Cues of the opening, in seconds, on the bars of the title theme. */
const CUE = [0, 4.1, 6.2, 8.3, 10.3, 14.5, 16.6] as const;
const LOGO_SEW = 4.2;
const CAPTIONS = [
  'Il était une fois, dans l’archipel brumeux de Kaelith…',
  'une sorcière au chapeau safran,',
  'un mage au chapeau sarcelle,',
  'et Diddy, qui éternue des étincelles.',
];

const S = 4;
const GROUND = 204;
const ISLAND_W = 76;
const HERO = {
  ashael: { x: 46, y: GROUND - 24 * S, tip: [116, 162], head: [82, 98] },
  jorren: { x: 242, y: GROUND - 24 * S, tip: [308, 162], head: [278, 110] },
  diddy: { x: 140, y: GROUND + 2 - 15 * S, tip: [178, 180], head: [180, 144] },
} as const;

const LINES: Record<HeroName, string[]> = {
  ashael: ['Abracadabroderie !', 'Un point, deux points… croix !', 'Safran-tastique !'],
  jorren: ['Par ma barbe de trois jours !', 'Sarcelle-ment !', 'Ça, c’est de la magie.'],
  diddy: ['Wouf !', 'Wouf wouf !', 'Wouuuf ?'],
};

interface Burst {
  id: number;
  x: number;
  y: number;
  colour: 'gold' | 'teal' | 'saffron';
}

function Scene({ shown, entrance, react, bursts, bubble, onTap }: {
  shown: (n: number) => boolean;
  entrance: boolean;
  react: Record<HeroName, number>;
  bursts: Burst[];
  bubble: { who: HeroName; text: string; key: number } | null;
  onTap: (who: HeroName) => void;
}) {
  const art = useMemo(() => {
    const isl = floatingIsland(ISLAND_W, 16, 4);
    const fir = bigFir(5);
    return {
      island: stitchMarkup(isl, S),
      fir: stitchMarkup(fir.tree, S),
      lightsA: stitchMarkup(fir.lightsA, S),
      lightsB: stitchMarkup(fir.lightsB, S),
      moon: stitchMarkup(moonRows(8), 3),
    };
  }, []);
  const ix = (360 - ISLAND_W * S) / 2;
  const cls = (n: number, kind: string) => (entrance ? `enter-${kind}` : 'enter-quick') + ` q${n}`;
  return (
    <svg class="title-scene" viewBox="24 40 312 254" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Ashaël, Jorren et Diddy sur une île flottante, sous la neige, au pied d’un sapin">
      <g class="moon" transform="translate(286,42)" dangerouslySetInnerHTML={{ __html: art.moon }} />
      <g class={`island ${entrance ? 'rise' : ''}`}>
        <g class="isl-bob">
          {/* sky lanterns drift up from the island */}
          {[60, 196, 296].map((x, i) => (
            <g key={x} class="sky-lantern" style={{ animationDelay: `${-i * 4.6}s` }}>
              <StitchG name="lantern" s={2.4} x={x} y={170} />
            </g>
          ))}
          <g transform={`translate(${ix},${GROUND - S})`} dangerouslySetInnerHTML={{ __html: art.island }} />
          <g transform={`translate(130,${GROUND + 2 - 32 * S})`}>
            <g dangerouslySetInnerHTML={{ __html: art.fir }} />
            <g class="lights a" dangerouslySetInnerHTML={{ __html: art.lightsA }} />
            <g class="lights b" dangerouslySetInnerHTML={{ __html: art.lightsB }} />
          </g>
          <StitchG name="gift" s={3} x={112} y={GROUND - 23} />
          <StitchG name="giftb" s={3} x={222} y={GROUND - 20} />
          <StitchG name="gift" s={2.2} x={98} y={GROUND - 17} class="tilt" />
          {shown(1) && (
            <g class={cls(1, 'pop')}>
              <Hero name="ashael" s={S} x={HERO.ashael.x} y={HERO.ashael.y} react={react.ashael} blinkDelay={0.4} onTap={() => onTap('ashael')} label="Ashaël" />
            </g>
          )}
          {shown(2) && (
            <g class={cls(2, 'pop')}>
              <Hero name="jorren" s={S} x={HERO.jorren.x} y={HERO.jorren.y} react={react.jorren} blinkDelay={2.1} onTap={() => onTap('jorren')} label="Jorren" />
            </g>
          )}
          {shown(3) && (
            <g class={cls(3, 'drop')}>
              <Hero name="diddy" s={S} x={HERO.diddy.x} y={HERO.diddy.y} react={react.diddy} blinkDelay={1.3} onTap={() => onTap('diddy')} label="Diddy, à caresser" />
            </g>
          )}
          {bursts.map((b) => (
            <Sparkles key={b.id} x={b.x} y={b.y} colour={b.colour} n={10} />
          ))}
          {bubble && (
            <g key={bubble.key}>
              <Bubble x={HERO[bubble.who].head[0]} y={HERO[bubble.who].head[1]} text={bubble.text} minX={28} maxX={332} />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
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

function Options({ onClose, onReplay, onLetter, onReset }: { onClose: () => void; onReplay: () => void; onLetter: () => void; onReset: () => void }) {
  const [prefs, setP] = useState<Prefs>(getPrefs());
  const [confirm, setConfirm] = useState(false);
  useEffect(() => onSoundChange(setP), []);
  return (
    <div class="sheet-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="opt-title">
        <h2 id="opt-title">Options</h2>
        <Toggle label="Musique" on={prefs.music} onChange={(v) => setPrefs({ music: v })} />
        <Toggle label="Effets sonores" on={prefs.sfx} onChange={(v) => setPrefs({ sfx: v })} />
        <button type="button" class="sheet-row" onClick={onReplay}>
          Revoir l’introduction
        </button>
        <button type="button" class="sheet-row" onClick={onLetter}>
          Relire le parchemin de Julien
        </button>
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
          <button type="button" class="sheet-row warn" onClick={() => setConfirm(true)}>
            Recommencer le voyage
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
  onReset: () => void;
  onPhase?: (p: Phase) => void;
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Title(p: Props) {
  // a tap is needed before the phone lets any sound play; once the audio runs, the menu comes straight away
  const [phase, setPhase] = useState<Phase>(() => (audioReady() ? 'menu' : 'tap'));
  const [stage, setStage] = useState(phase === 'menu' ? 6 : 0);
  const [entrance, setEntrance] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [options, setOptions] = useState(false);
  const [react, setReact] = useState<Record<HeroName, number>>({ ashael: 0, jorren: 0, diddy: 0 });
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [bubble, setBubble] = useState<{ who: HeroName; text: string; key: number } | null>(null);
  const timers = useRef<number[]>([]);
  const pets = useRef(0);
  const nextId = useRef(1);

  useMusic(phase === 'tap' ? null : 'title');
  useEffect(() => p.onPhase?.(phase), [phase]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (s: number, f: () => void) => void timers.current.push(window.setTimeout(f, s * 1000));
  const burst = (x: number, y: number, colour: Burst['colour'] = 'gold') => {
    const id = nextId.current++;
    setBursts((b) => [...b, { id, x, y, colour }]);
    later(1.1, () => setBursts((b) => b.filter((x) => x.id !== id)));
  };
  const say = (who: HeroName, text: string) => {
    const key = nextId.current++;
    setBubble({ who, text, key });
    later(1.8, () => setBubble((b) => (b?.key === key ? null : b)));
  };
  const bump = (who: HeroName) => setReact((r) => ({ ...r, [who]: r[who] + 1 }));

  const playOpening = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase('opening');
    setStage(0);
    setSkipped(false);
    setEntrance(true);
    setBubble(null);
    music('title', { intro: true, restart: true });
    CUE.forEach((t, n) => n && later(t, () => setStage(n)));
    later(CUE[1], () => (sfx.puff(), burst(HERO.ashael.x + 36, GROUND - 40, 'saffron')));
    later(CUE[2], () => (sfx.puff(true), burst(HERO.jorren.x + 36, GROUND - 40, 'teal')));
    later(CUE[3] + 0.45, () => sfx.boing(1));
    later(CUE[3] + 0.85, () => sfx.boing(0.6));
    later(CUE[3] + 1.3, () => (sfx.sneeze(), burst(HERO.diddy.tip[0], HERO.diddy.tip[1]), bump('diddy')));
    for (let k = 0; k < 12; k++) later(CUE[4] + k * (LOGO_SEW / 12), () => sfx.stitches(4, 0.07));
    later(CUE[5], () => sfx.whoosh());
    later(CUE[6], () => {
      sfx.tada();
      setPhase('menu');
      p.onOpeningSeen();
    });
  };

  const skip = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setSkipped(true);
    setStage(6);
    setPhase('menu');
    sfx.whoosh();
    p.onOpeningSeen();
  };

  const openBook = () => {
    if (p.openingSeen || reducedMotion()) {
      setPhase('menu');
      setStage(6);
      sfx.start();
    } else playOpening();
  };

  const onTap = (who: HeroName) => {
    if (phase !== 'menu') return;
    bump(who);
    const h = HERO[who];
    if (who === 'ashael') {
      sfx.wand();
      burst(h.tip[0], h.tip[1], 'saffron');
    } else if (who === 'jorren') {
      sfx.voice('jorren');
      sfx.boing(0.7);
      burst(h.tip[0], h.tip[1], 'teal');
    } else {
      pets.current++;
      p.onPet();
      if (pets.current % 5 === 0) {
        sfx.sneeze();
        later(0.5, () => burst(h.tip[0], h.tip[1]));
        say('diddy', 'Atchoum !');
        return;
      }
      sfx.bark();
    }
    const lines = LINES[who];
    say(who, lines[Math.floor(Math.random() * lines.length)]!);
  };

  const shown = (n: number) => phase !== 'tap' && stage >= n;
  const menu = phase === 'menu';

  return (
    <main class={`screen title phase-${phase} ${skipped ? 'skipped' : ''}`}>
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
        {phase === 'opening' && (
          <button type="button" class="skip-btn" onClick={skip}>
            Passer
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 3l5 4-5 4M8 3l5 4-5 4" />
            </svg>
          </button>
        )}
      </div>

      <header class="title-top">
        <p class={`series ${shown(4) ? 'in' : ''}`}>Les Aventures des</p>
        <div class="logo-slot">{shown(4) && <StitchedLogo sew={entrance && !skipped} dur={LOGO_SEW} class={menu ? 'wave' : ''} />}</div>
        <div class={`ribbon ${shown(5) ? 'in' : ''}`}>
          <span class="ribbon-band">{BOOK.chapter}</span>
          <span class="ribbon-sub">{BOOK.chapterName}</span>
        </div>
      </header>

      <div class="title-stage">
        {phase !== 'tap' && <Scene shown={shown} entrance={entrance} react={react} bursts={bursts} bubble={bubble} onTap={onTap} />}
      </div>

      <div class="title-bottom">
        {phase === 'opening' && stage < 4 && (
          <p key={stage} class="caption">
            {CAPTIONS[stage]}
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
          onClose={() => setOptions(false)}
          onReplay={() => (setOptions(false), playOpening())}
          onLetter={() => (setOptions(false), p.onLetter())}
          onReset={p.onReset}
        />
      )}
    </main>
  );
}

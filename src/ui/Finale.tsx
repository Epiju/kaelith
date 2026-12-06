import { useEffect, useState } from 'preact/hooks';
import { StitchG } from '../art/Stitched.tsx';
import type { SpriteName } from '../art/sprites.ts';
import { BOOK } from '../data.ts';

/**
 * The ending: the whole story told again, scene by scene, in cross-stitch.
 * Each actor slides from `from` to `to`; extras are small effects.
 * This is the working skeleton: five scenes now, the full storyboard comes next.
 */
interface Actor {
  name: SpriteName;
  s: number;
  from: [number, number];
  to?: [number, number];
  delay?: number;
  dur?: number;
  flip?: boolean;
  bob?: boolean;
}

interface Scene {
  key: string;
  ground: string;
  caption: string;
  actors: Actor[];
  extra?: 'mist' | 'burst' | 'snow';
}

const SCENES: Scene[] = [
  {
    key: 'archipel',
    ground: 'mist',
    caption: 'Dans l’archipel brumeux de Kaelith, deux sorciers soignaient tout le monde… sauf eux-mêmes.',
    actors: [
      { name: 'ashael', s: 4, from: [20, 120], to: [36, 120], dur: 4 },
      { name: 'diddy', s: 2.5, from: [-60, 170], to: [96, 170], dur: 3 },
      { name: 'jorren', s: 4, from: [268, 120], to: [252, 120], dur: 4 },
      { name: 'crystal', s: 3, from: [56, 96], bob: true },
      { name: 'crystal', s: 3, from: [272, 96], bob: true },
    ],
    extra: 'mist',
  },
  {
    key: 'parchemin',
    ground: 'saffron',
    caption: 'Un jour, le vent arracha un parchemin d’un mur d’auberge et le posa sur la joue d’Ashaël.',
    actors: [
      { name: 'ashael', s: 4, from: [40, 120] },
      { name: 'diddy', s: 2.5, from: [96, 172] },
      { name: 'parchment', s: 4, from: [330, 40], to: [104, 128], dur: 2.6, delay: 0.4 },
    ],
  },
  {
    key: 'cafe',
    ground: 'latte',
    caption: 'Le vingt-sixième jour du sixième mois, un latté, un café noir. Le temps s’arrondit.',
    actors: [
      { name: 'ashael', s: 4, from: [-80, 120], to: [74, 120], dur: 2.4 },
      { name: 'jorren', s: 4, from: [360, 120], to: [214, 120], dur: 2.4 },
      { name: 'latte', s: 4, from: [162, 168], delay: 2.2, bob: true },
      { name: 'heart', s: 3, from: [168, 70], delay: 3, bob: true },
    ],
  },
  {
    key: 'tapis',
    ground: 'teal',
    caption: 'Le troisième jour des douze lunes, le tapis céda. « Je crois que… » « Moi aussi. »',
    actors: [
      { name: 'ashael', s: 4, from: [30, 110] },
      { name: 'jorren', s: 4, from: [258, 110] },
      { name: 'carpet', s: 6, from: [147, 184] },
      { name: 'heart', s: 3, from: [170, 180], to: [170, 60], delay: 1.6, dur: 1.6 },
    ],
    extra: 'burst',
  },
  {
    key: 'noel',
    ground: 'night',
    caption: `Le vingt-cinquième jour des douze lunes, le grimoire continue de s’écrire. Joyeux Noël, Ashaël.`,
    actors: [
      { name: 'ashael', s: 4, from: [96, 120] },
      { name: 'jorren', s: 4, from: [192, 120] },
      { name: 'diddy', s: 2.5, from: [380, 180], to: [140, 180], dur: 2.5, delay: 0.6 },
      { name: 'heart', s: 3, from: [168, 76], bob: true, delay: 1.4 },
    ],
    extra: 'snow',
  },
];

const SCENE_MS = 5600;

export function Finale({ onBack }: { onBack: () => void }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const scene = SCENES[i]!;
  const last = i === SCENES.length - 1;

  useEffect(() => {
    if (!playing || last) return;
    const t = setTimeout(() => setI((n) => n + 1), SCENE_MS);
    return () => clearTimeout(t);
  }, [i, playing, last]);

  return (
    <main class="screen finale">
      <div class={`stagebox ground-${scene.ground}`} key={scene.key}>
        <svg viewBox="0 0 360 260" class="scene" role="img" aria-label={scene.caption}>
          {scene.extra === 'mist' && (
            <g class="mist">
              <rect x="-200" y="60" width="760" height="26" rx="13" />
              <rect x="-260" y="150" width="760" height="20" rx="10" />
            </g>
          )}
          {scene.extra === 'snow' &&
            Array.from({ length: 18 }, (_, k) => (
              <StitchG key={k} name="crystal" s={1.6} x={(k * 53) % 350} y={(k * 37) % 120} class="flake" />
            ))}
          {scene.actors.map((a, k) => {
            const to = a.to ?? a.from;
            return (
              <g
                key={k}
                class={`actor${a.bob ? ' bob' : ''}`}
                style={{
                  '--fx': `${a.from[0]}px`,
                  '--fy': `${a.from[1]}px`,
                  '--tx': `${to[0]}px`,
                  '--ty': `${to[1]}px`,
                  animationDuration: `${a.dur ?? 0.8}s, 2.4s`,
                  animationDelay: `${a.delay ?? 0}s, ${(a.delay ?? 0) + (a.dur ?? 0.8)}s`,
                }}
              >
                <StitchG name={a.name} s={a.s} flip={a.flip} />
              </g>
            );
          })}
          {scene.extra === 'burst' &&
            Array.from({ length: 10 }, (_, k) => {
              const ang = (Math.PI * (k + 0.5)) / 10;
              return (
                <g
                  key={k}
                  class="actor spark"
                  style={{
                    '--fx': '176px',
                    '--fy': '186px',
                    '--tx': `${176 + Math.cos(ang) * -130}px`,
                    '--ty': `${186 - Math.sin(ang) * 120}px`,
                    animationDuration: '1.4s, 2.4s',
                    animationDelay: '1.2s, 2.6s',
                  }}
                >
                  <StitchG name={k % 3 ? 'crystal' : 'heart'} s={2} />
                </g>
              );
            })}
        </svg>
        <p class="caption">{scene.caption}</p>
      </div>
      <nav class="finale-nav" aria-label="Lecture">
        <button type="button" class="btn ghost" onClick={onBack}>
          Archipel
        </button>
        <span class="dots" aria-label={`Scène ${i + 1} sur ${SCENES.length}`}>
          {SCENES.map((s, k) => (
            <span key={s.key} class={k === i ? 'dot on' : 'dot'} />
          ))}
        </span>
        {last ? (
          <button type="button" class="btn" onClick={() => (setI(0), setPlaying(true))}>
            Revoir
          </button>
        ) : (
          <button type="button" class="btn" onClick={() => setI((n) => Math.min(n + 1, SCENES.length - 1))}>
            Suivant
          </button>
        )}
      </nav>
      {BOOK.placeholder && <p class="quiet center">Brouillon de l’animation finale : cinq scènes sur une douzaine.</p>}
    </main>
  );
}

/**
 * The art direction board: what the book will look like, for Julien to react to before it is built everywhere.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { drawActor, type AnimName, type Who } from '../art/actor.ts';
import { ALL_THREADS, FAMILIES } from '../art/palette.ts';
import { stitched } from '../art/stitch.ts';
import { StitchCanvas } from '../art/StitchCanvas.tsx';
import { BEPPU } from '../scenes/beppu.ts';
import { BRUME } from '../scenes/brume.ts';
import { TAPIS } from '../scenes/tapis.ts';
import { PERLES } from '../scenes/perles.ts';
import { GRIMOIRE } from '../scenes/grimoire.ts';
import { TAVERNE } from '../scenes/taverne.ts';
import { CHARDONS } from '../scenes/chardons.ts';
import type { LivingScene } from '../scenes/kit.ts';
import { LivingView } from '../scenes/LivingView.tsx';

/** For screenshots of an exact moment: set window.__labT to a time in seconds to freeze every canvas there. */
const at = (t: number) => ((globalThis as { __labT?: number }).__labT ?? t);

function Swatch({ k }: { k: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const img = stitched([k.repeat(3), k.repeat(3), k.repeat(3)], 12, ALL_THREADS);
    c.width = img.width;
    c.height = img.height;
    c.getContext('2d')!.drawImage(img, 0, 0);
  }, [k]);
  return (
    <figure class="swatch">
      <canvas ref={ref} style={{ width: '36px', height: '36px' }} />
      <figcaption>{ALL_THREADS[k]}</figcaption>
    </figure>
  );
}

/** A scene framed like a screen: the box gives the shape, the scene keeps its focus in frame. */
function SceneView({ scene, w, h, label, progress, phone = false }: { scene: LivingScene; w: number; h: number; label: string; progress: number; phone?: boolean }) {
  const [hint, setHint] = useState<string | null>(null);
  return (
    <figure class={phone ? 'scene-view phone' : 'scene-view'}>
      <div class="scene-frame" style={{ width: `${w}px`, maxWidth: '100%', aspectRatio: `${w} / ${h}` }}>
        <LivingView scene={scene} progress={progress} start={at(0)} onTouch={(id) => setHint(scene.hits.find((x) => x.id === id)?.label ?? id)} />
      </div>
      <figcaption>
        {label}
        {hint && <span class="hint"> · touched: {hint}</span>}
      </figcaption>
    </figure>
  );
}

/** One chapter scene, at MacBook and iPhone framing, with its progress to play with. */
function Chapter({ scene, title, note }: { scene: LivingScene; title: string; note: string }) {
  const [p, setP] = useState(0.6);
  return (
    <section>
      <div class="sec-head">
        <h2>{title}</h2>
        <label class="prog">
          progress <input type="range" min="0" max="1" step="0.125" value={p} onInput={(e) => setP(Number((e.target as HTMLInputElement).value))} /> {Math.round(p * 8)}/8
        </label>
      </div>
      <p class="note">{note}</p>
      <div class="scenes">
        <SceneView scene={scene} w={960} h={540} progress={p} label="On a MacBook: the whole view, behind the puzzle" />
        <SceneView scene={scene} w={390} h={230} progress={p} label="On her iPhone: the band above the grid" phone />
      </div>
    </section>
  );
}

function AnimCard({ who, anim, label, left = false }: { who: Who; anim: AnimName; label: string; left?: boolean }) {
  const s = 7;
  return (
    <figure class="anim-card">
      <StitchCanvas width={30 * s} height={32 * s} fps={30} label={label} draw={(ctx, t) => drawActor(ctx, who, anim, at(t), 15, 31, s, left)} />
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/**
 * A taste of the opening: Diddy trots in first, then Jorren, then Ashaël; they stop, turn to us and wave,
 * Diddy sneezes, and the two of them cast together before the scene fades for the title.
 */
function WalkOn() {
  const s = 5;
  const width = 180;
  const floor = 36;
  const LOOP = 17.6;
  const WAVE = [11.7, 14.4];
  const CAST = [14.5, 16.2];
  const FADE = 16.4;
  const cast: { who: Who; start: number; target: number; delay: number }[] = [
    { who: 'did', start: -14, target: 106, delay: 0 },
    { who: 'jor', start: -12, target: 80, delay: 1.2 },
    { who: 'ash', start: -12, target: 56, delay: 3.8 },
  ];
  return (
    <StitchCanvas
      width={width * s}
      height={40 * s}
      fps={30}
      label="Ashaël, Jorren et Diddy arrivent en marchant, se tournent vers nous et font coucou"
      draw={(ctx, T) => {
        const t = at(T) % LOOP;
        // a running stitch for the ground
        for (let x = 2; x < width - 2; x += 3) ctx.drawImage(stitched(['pp'], s, ALL_THREADS, 'ground'), x * s, (floor + 1) * s);
        ctx.globalAlpha = t > FADE ? Math.max(0, 1 - (t - FADE) / 0.6) : 1;
        for (const c of cast) {
          const speed = c.who === 'did' ? 13 : 9;
          const walkIn = (c.target - c.start) / speed;
          const tin = t - c.delay;
          if (tin < 0) continue;
          let x = c.target;
          let anim: AnimName = 'idle';
          let from = c.delay + walkIn;
          if (tin < walkIn) {
            x = c.start + speed * tin;
            anim = 'walk';
            from = c.delay;
          } else if (c.who === 'did') {
            if (t > 12.2 && t < 14.15) [anim, from] = ['sneeze', 12.2];
          } else if (t > WAVE[0]! && t < WAVE[1]!) [anim, from] = ['wave', WAVE[0]!];
          else if (t > CAST[0]! && t < CAST[1]!) [anim, from] = ['cast', CAST[0]!];
          drawActor(ctx, c.who, anim, t - from, x, floor, s);
        }
        ctx.globalAlpha = 1;
      }}
    />
  );
}

export function Lab() {
  return (
    <main class="lab">
      <header class="lab-head">
        <p class="kicker">Chapitre 11 · art direction · round 2</p>
        <h1>A living embroidery</h1>
        <p class="lede">
          Everything in the book is cross-stitched on linen, and everything moves a whole stitch at a time, like stop-motion embroidery. One thread kit for every
          chapter, lofi at dusk: deep indigos, dusty roses, warm lamp light against cool night, calm loops that never pulse together.
        </p>
      </header>

      <Chapter
        scene={TAVERNE}
        title="La taverne du bout du monde · the opening and the menu"
        note="Christmas night in the tavern where the story is told: the hearth, snow at the window, the little fir and its gifts. For Magic Tavern listeners: a badger asleep on a barrel (touch it a few times), a blue wizard's hat on a hook, an old microphone."
      />
      <Chapter
        scene={BRUME}
        title="Les Parchemins d’Oriandre · chapters 1 to 3"
        note="Oriandre at dusk, in the mist of the opal year: the Singing Leaven and its wall of Parchments Without Addressee, Jorren by the wall, Ashaël and Diddy across the street, her saffron promontory over the bay. The wind carries a parchment to her cheek. Each word found lifts the mist."
      />
      <Chapter
        scene={TAPIS}
        title="Le Tapis des Six Charbons · chapters 4 to 8"
        note="The back table at the Six Coals on a rainy evening: two golden lattés steaming with mana, the stove of six coals, the shrill bell. Each word found swells the bump under the old carpet, until Diddy rides it."
      />
      <Chapter
        scene={PERLES}
        title="La Ville des Perles · chapter 9"
        note="A terrace hung over the port at night: the tall tiered tower, the floating taverns, the black water. Each word found lights one turquoise lantern on the string, its reflection trembling below. Touch the sky (a distracted jade dragon), the gondola, the taverns, the lanterns (a sky lantern), the teas, the cat."
      />
      <Chapter
        scene={GRIMOIRE}
        title="Le Grimoire sans fin · chapter 10 and the epilogue"
        note="A spring evening on the edge of a promontory: the blue of the sky melting into saffron, the ship with shining sails, a blossoming tree. The two of them sit facing the sunset; each word found writes a line in the open grimoire. Touch the sun (a green flash), the ship, the tree, the grimoire, the quill, the gull."
      />
      <Chapter
        scene={CHARDONS}
        title="La Citadelle des Chardons · Edinburgh, a summer night"
        note="From a terrace above the gardens: the citadel on its old volcano, the old town climbing its spine, the crowned spire, the white and red cottages under the esplanade. The bards' stage, and their die of twenty faces: each word found turns it one face closer to twenty. Touch the die, the cannon, the flag, the piper, the unicorn, the bookshop, the glasses, the cloud, Diddy."
      />
      <Chapter
        scene={BEPPU}
        title="Les Sept Enfers · Beppu, Christmas Eve"
        note="Their room at the top of the hill: the stone bath on the balcony, the town steaming down to the bay. The full moon rises out of the sea as the words are found. Touch Diddy, the bath, the hats, the lantern, the eggs, the moon."
      />

      <section>
        <h2>The heroes, animated</h2>
        <p class="note">Real animation frames: a side-on walk with the staff swinging and the cloak trailing, breathing and blinking, waving, casting. Diddy trots, wags and sneezes.</p>
        <div class="anims">
          <AnimCard who="ash" anim="idle" label="Ashaël · idle" />
          <AnimCard who="ash" anim="walk" label="Ashaël · walk" />
          <AnimCard who="ash" anim="wave" label="Ashaël · wave" />
          <AnimCard who="ash" anim="cast" label="Ashaël · cast" />
          <AnimCard who="jor" anim="idle" label="Jorren · idle" />
          <AnimCard who="jor" anim="walk" label="Jorren · walk" />
          <AnimCard who="jor" anim="wave" label="Jorren · wave" />
          <AnimCard who="jor" anim="cast" label="Jorren · cast" />
          <AnimCard who="did" anim="idle" label="Diddy · idle" />
          <AnimCard who="did" anim="walk" label="Diddy · trot" />
          <AnimCard who="did" anim="sneeze" label="Diddy · sneeze" />
          <AnimCard who="ash" anim="walk" label="Ashaël · walk, other way" left />
        </div>
      </section>

      <section>
        <h2>A taste of the opening</h2>
        <div class="walk">
          <WalkOn />
        </div>
      </section>

      <section>
        <h2>The thread kit</h2>
        <p class="note">One palette for the whole book. Every scene and every screen picks from it.</p>
        {FAMILIES.map((f) => (
          <div class="family" key={f.name}>
            <h3>{f.name}</h3>
            <div class="swatches">
              {f.keys.map((k) => (
                <Swatch key={k} k={k} />
              ))}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}

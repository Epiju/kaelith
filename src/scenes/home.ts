import { SPRITES, type SpriteName } from '../art/sprites.ts';
import type { Accessory, Who } from '../art/dolls/index.ts';
import type { ThemeId } from '../data.ts';
import type { Save } from '../engine/progress.ts';
import { BADGES } from '../game/badges.ts';
import { brushes, type LivingScene } from './kit.ts';
import { heroes, SPOTS, TAVERNE } from './taverne.ts';

interface Treasure {
  from: ThemeId;
  label: string;
  pieces: [SpriteName, number, number][];
}

// The shelf above the fire and the counter are both inside the portrait crop.
export const TREASURES: Treasure[] = [
  { from: 'brume', label: 'le parchemin d’Oriandre', pieces: [['parchment', 70, 40]] },
  { from: 'tapis', label: 'deux lattés dorés', pieces: [['latte', 105, 49], ['latte', 113, 49]] },
  { from: 'perles', label: 'la lanterne des Perles', pieces: [['lantern', 52, 29]] },
  { from: 'grimoire', label: 'le grimoire ouvert', pieces: [['book', 83, 39]] },
  { from: 'chardons', label: 'le dé à vingt faces', pieces: [['die', 65, 29]] },
  { from: 'enfers', label: 'le bain des Sept Enfers', pieces: [['onsen', 85, 30]] },
];

export function homeRewards(save: Save) {
  const collected = (id: ThemeId) => !!(save.islands[id]?.doneAt || save.badges?.[id]);
  const clothes: Partial<Record<Who, Accessory>> = {};
  if (collected('grimoire')) clothes.jor = 'scarf';
  if (save.stats?.finale || save.badges?.finale) clothes.did = 'xmas';
  // Diddy's last letter must be the first place that gives away where his sock went.
  const sock = !!save.badges?.sock || !!save.seen?.includes('mail-enfers') || !!clothes.did;
  return { items: TREASURES.filter(item => collected(item.from)), clothes, sock };
}

export type Home = ReturnType<typeof homeRewards>;

export function decoratedTavern({ items, clothes, sock }: Home): LivingScene {
  const labels = items.map(item => item.label);
  if (sock) labels.push('la chaussette rayée de Diddy');
  if (clothes.jor) labels.push('Jorren en écharpe');
  if (clothes.did) labels.push('Diddy en bonnet de Noël');
  return {
    ...TAVERNE,
    label: [TAVERNE.label, ...labels].join(' · '),
    draw(ctx, t, s, st) {
      TAVERNE.draw(ctx, t, s, st);
      const b = brushes(ctx, s, t, st.taps);
      for (const item of items) {
        if (item.from === 'tapis') {
          b.sprite(['ooooooooooooooooo', 'ppppppppppppppppp', '.pp...........pp.', '.pp...........pp.'], 'latte-shelf', 104, 56);
        }
        if (item.from === 'chardons') {
          b.sprite(['o'.repeat(34), 'p'.repeat(34)], 'hearth-shelf', 63, 37);
        }
        if (item.from === 'perles') {
          b.dots(Array.from({ length: 21 }, (_, i) => [54, i + 8]), 'p');
          b.glow(54, 32, 11, '#ffc267', 0.24 + Math.sin(t * 2) * 0.05);
        }
        for (const [name, x, y] of item.pieces) b.sprite(SPRITES[name], 'home-' + name, x, y);
      }
      if (sock) b.sprite(SPRITES.sock, 'home-sock', 97, 48);
    },
  };
}

/** A smaller family portrait for the bonus crossword, once everyone is home. */
export function familyPortrait(home: Home): LivingScene {
  const room = decoratedTavern(home);
  return {
    ...room,
    draw(ctx, t, s, st) {
      room.draw(ctx, t, s, st);
      const happy = brushes(ctx, s, t, st.taps).since('word') < 1.6;
      heroes(ctx, s, [
        { who: 'ash', anim: happy ? 'wave' : 'idle', x: SPOTS.ash.x, t },
        { who: 'jor', anim: happy ? 'wave' : 'idle', x: SPOTS.jor.x, t: t + 0.4, accessory: home.clothes.jor },
        { who: 'did', anim: happy ? 'sneeze' : 'idle', x: SPOTS.did.x, t, accessory: home.clothes.did },
      ]);
    },
  };
}

/** A curtain call with one light for every badge. The two mages conduct Diddy's sneeze. */
export function curtainCall(home: Home): LivingScene {
  const room = decoratedTavern(home);
  return {
    ...room, id: 'rappel',
    label: 'Ashaël et Jorren lèvent leurs baguettes sous une guirlande de dix-huit lumières. Diddy éternue des cœurs.',
    draw(ctx, t, s, st) {
      room.draw(ctx, t, s, st);
      const b = brushes(ctx, s, t, st.taps);
      const beat = t % 6;
      for (let i = 0; i < BADGES.length; i++) {
        const x = 20 + i * 7;
        const y = 9 + Math.round(10 * Math.sin(i * Math.PI / 8.5) ** 2);
        b.sprite(SPRITES.star, 'home-star', x, y, 0.75 + 0.25 * Math.sin(t * 4 - i));
        b.glow(x + 3, y + 3, 8, '#ffd579', 0.3);
      }
      heroes(ctx, s, [
        { who: 'ash', anim: beat < 2 ? 'wave' : 'cast', x: SPOTS.ash.x, t: beat },
        { who: 'jor', anim: beat < 2 ? 'wave' : 'cast', x: SPOTS.jor.x, t: beat + 0.4, accessory: 'scarf' },
        { who: 'did', anim: beat < 2 ? 'sneeze' : 'idle', x: SPOTS.did.x, t: beat, accessory: 'xmas' },
      ]);
      for (let i = 0; i < 9; i++) {
        const u = (beat - 0.9 - i * 0.18) / 3.4;
        if (u < 0 || u > 1) continue;
        b.sprite(SPRITES.heart, 'home-heart', 96 + u * (i * 11 - 60), 66 - u * 48, 1 - u ** 3);
      }
    },
  };
}

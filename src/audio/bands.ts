/**
 * The tavern ballad, played by each island's own band: the same tune everywhere, so the voyage feels like one
 * song, but other hands on it. The band grows with the words found (first the chords, then the tune, then the
 * drums), and with one word left, the tune plays alone: everyone holds their breath.
 */
import type { ThemeId } from '../data.ts';
import type { Inst, Voicing } from './music.ts';

/** the score's parts, as written */
const TUNE: Inst[] = ['whistle'];
const DRUMS: Inst[] = ['kick', 'tok', 'shaker'];
const ALL: Inst[] = ['tine', 'pluck', 'bass', 'tok', 'shaker', 'kick', 'whistle', 'lute', 'pad', 'crackle'];

const BANDS: Record<ThemeId, Voicing> = {
  // a music box lost in the mist: no drums, the chords on the harmonium
  brume: { swap: { whistle: ['tine', 1.9], lute: ['pluck', 1.1] }, drop: DRUMS },
  // the inn on a rainy evening: the house band by the fire, brushed, no big drum
  tapis: { swap: { crackle: ['crackle', 1.8] }, drop: ['kick', 'shaker'] },
  // porcelain and lanterns: bells for the tune, a light shaker
  perles: { swap: { whistle: ['tine', 1.6], lute: ['pluck', 1.2], kick: ['tok', 0.8] } },
  // pages turning: a harp for the tune, the music box on the chords, no drums at all
  grimoire: { swap: { whistle: ['pluck', 1.5], lute: ['tine', 0.8] }, drop: [...DRUMS, 'crackle'] },
  // the bards' night: the whole session, drums and all, the whistle out front
  chardons: { swap: { whistle: ['whistle', 1.15], kick: ['kick', 1.4], tok: ['tok', 1.6] } },
  // the hot springs at night: chimes on the water, a slow pad, the lute on bells
  enfers: { swap: { lute: ['tine', 0.7], whistle: ['whistle', 0.85], pad: ['pad', 1.6] }, drop: ['kick', 'shaker'] },
};

/**
 * The band for an island with `found` words out of `total`. `finale` brings everyone in, whatever the island leaves out.
 */
export function bandFor(island: ThemeId, found: number, total: number, finale = false): Voicing {
  const band = BANDS[island];
  if (finale) return { swap: band.swap };
  const left = total - found;
  // one word left: the tune alone, as the island plays it
  if (left === 1 && total > 1) return { swap: band.swap, drop: ALL.filter((i) => !TUNE.includes(i)) };
  const p = total ? found / total : 0;
  const drop = new Set(band.drop ?? []);
  if (p < 0.25) {
    TUNE.forEach((i) => drop.add(i));
    drop.add('tine'); // (the tune's doubling, when it lifts)
  }
  if (p < 0.5) DRUMS.forEach((i) => drop.add(i));
  return { swap: band.swap, drop: [...drop] };
}

/**
 * The thread kit: one palette for the whole book, like a box of embroidery floss.
 * Every scene and every screen picks from it, so the chapters stay one world.
 * Lofi at dusk: deep indigos, muted roses and peaches, warm lamp light, misty blues, stone and wood.
 * The heroes' threads (in sprites.ts) are part of it and do not change.
 */
import { THREADS } from './sprites.ts';

export const SCENE_THREADS: Record<string, string> = {
  // night and dusk
  '0': '#161A30', // deepest night
  '1': '#1F2442', // night
  '2': '#2E3260', // dusk indigo
  '3': '#4A3F6B', // twilight violet
  '4': '#76557A', // mauve
  '5': '#B46E78', // dusty rose
  '6': '#E39A7B', // peach
  '7': '#F2C28A', // apricot
  // warm lights
  l: '#FFD27A', // lamp light
  '8': '#C6483B', // lantern red
  // water and mist
  U: '#A7B9C9', // mist
  Q: '#6C86A6', // haze blue
  v: '#2F5F86', // sea
  u: '#1E3B5E', // deep sea
  // stone and wood
  A: '#B4AA9A', // light stone
  Z: '#7A7166', // stone
  V: '#4A4440', // dark stone
  o: '#8C5B3A', // wood
  p: '#5B3A26', // dark wood
  b: '#B79A5A', // bamboo, straw
  x: '#FAF0DC', // cream, paper, towels
  // greens
  '9': '#8AA68C', // sage
  d: '#4F6E4A', // moss
  j: '#22392E', // pine in the dark
  // Beppu: the hotel's iron-oxide concrete, granite, cedar, and the steam of the town
  '%': '#7E6A5D', // concrete, iron oxide
  '&': '#55473F', // concrete in shadow
  '=': '#A97B52', // cedar
  '#': '#9A9893', // granite
  '+': '#64625F', // granite in shadow
  '~': '#E9E3DA', // steam
  '^': '#C79BB0', // the pink band over the bay at dusk
};

export const ALL_THREADS: Record<string, string> = { ...THREADS, ...SCENE_THREADS };

/** For the art direction board: the kit in families. */
export const FAMILIES: { name: string; keys: string[] }[] = [
  { name: 'Night & dusk', keys: ['0', '1', '2', '3', '4', '^', '5', '6', '7'] },
  { name: 'Warm lights', keys: ['l', 'y', 'Y', 'O', '8', 'r'] },
  { name: 'Water & mist', keys: ['~', 'i', 'U', 'Q', 'v', 'u', 'X'] },
  { name: 'Stone & wood', keys: ['x', 'A', 'Z', 'V', '#', '+', '%', '&', 'b', '=', 'o', 'p', 'n'] },
  { name: 'Greens', keys: ['9', 'd', 'j', 'f', 'J'] },
  { name: 'Heroes', keys: ['S', 'H', 'g', 'E', 'T', 'D', 'L', 'N', 'R', 'C', 'B', 'P', 'K'] },
];

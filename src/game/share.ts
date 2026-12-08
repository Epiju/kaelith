/**
 * A few lines to send once the voyage is played: stars per island and badges, like a little postcard.
 * On the phone it opens the share sheet (Messages, WhatsApp…); elsewhere it is copied.
 */
import type { Island } from '../data.ts';
import type { Save } from '../engine/progress.ts';
import { BADGES, MAX_STARS, islandStars, totalStars } from './badges.ts';

export function shareText(save: Save, islands: Island[], title: string) {
  const rows = islands.map((isl) => {
    const n = islandStars(save, isl.id);
    const done = !!save.islands[isl.id]?.doneAt;
    return `${'★'.repeat(n)}${'☆'.repeat(3 - n)}  ${isl.name}${done ? '' : ' (en cours)'}`;
  });
  const badges = BADGES.filter((b) => save.badges?.[b.id]).length;
  const combo = save.stats?.bestCombo ?? 0;
  return [
    title,
    '',
    ...rows,
    '',
    `${totalStars(save)}/${MAX_STARS} étoiles · ${badges}/${BADGES.length} badges brodés${combo >= 2 ? ` · combo ×${combo}` : ''}`,
    'Diddy a éternué de fierté. 🐾',
  ].join('\n');
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** A link that opens the game and brings the voyage with it: AirDrop it from the phone to the computer. */
export function voyageLink(code: string): string {
  return `${location.origin}${location.pathname}#voyage=${code.replace(/[^A-Za-zÀ-ÿ]+/g, '-')}`;
}

export async function share(text: string, url?: string): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(url ? { text, url } : { text });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(url ?? text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

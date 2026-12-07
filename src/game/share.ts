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

export async function share(text: string): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

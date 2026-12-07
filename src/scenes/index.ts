/** The living scene of each island: above its grid on a phone, behind the whole puzzle on a computer. */
import type { ThemeId } from '../data.ts';
import { BEPPU } from './beppu.ts';
import { BRUME } from './brume.ts';
import { CHARDONS } from './chardons.ts';
import { GRIMOIRE } from './grimoire.ts';
import type { LivingScene } from './kit.ts';
import { PERLES } from './perles.ts';
import { TAPIS } from './tapis.ts';

export const CHAPTER_SCENES: Record<ThemeId, LivingScene> = {
  brume: BRUME,
  tapis: TAPIS,
  perles: PERLES,
  grimoire: GRIMOIRE,
  chardons: CHARDONS,
  enfers: BEPPU,
};

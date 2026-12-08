/**
 * Stars and badges: little embroidered souvenirs of the way the voyage was played.
 * Everything is worked out from the save, so a badge can never be lost or earned twice.
 */
import type { SpriteName } from '../art/sprites.ts';
import type { Save } from '../engine/progress.ts';

export interface Badge {
  id: string;
  name: string;
  /** how to earn it, shown in the album */
  how: string;
  icon: SpriteName;
  /** the album hides how to earn it until it is */
  secret?: boolean;
  test: (s: Save) => boolean;
}

const ISLAND_IDS = ['brume', 'tapis', 'perles', 'grimoire', 'chardons', 'enfers'] as const;
const done = (s: Save, id: string) => !!s.islands[id]?.doneAt;
const st = (s: Save) => s.stats ?? { words: 0, wrong: 0, hints: 0, pets: 0, bestCombo: 0 };

/** Stars of an island: three without help, two with a little, one with more. Zero until it is finished. */
export function islandStars(s: Save, id: string) {
  const isl = s.islands[id];
  if (!isl?.doneAt) return 0;
  // a finished grid played again keeps its best stars
  return isl.best ?? starsFor(isl.revealed.length);
}

/** Stars the grid would give if it were finished now. */
export const starsFor = (hints: number) => (hints === 0 ? 3 : hints <= 2 ? 2 : 1);

export const totalStars = (s: Save) => ISLAND_IDS.reduce((n, id) => n + islandStars(s, id), 0);
export const MAX_STARS = ISLAND_IDS.length * 3;

export const BADGES: Badge[] = [
  { id: 'first', name: 'Premier point de croix', how: 'Trouver un premier mot.', icon: 'needle', test: (s) => st(s).words >= 1 },
  { id: 'fairy', name: 'Main de fée', how: 'Trouver trois mots d’affilée, sans aide ni erreur.', icon: 'wand', test: (s) => st(s).bestCombo >= 3 },
  {
    id: 'nowand',
    name: 'Sans baguette magique',
    how: 'Finir une île sans aucune aide.',
    icon: 'crystal',
    test: (s) => ISLAND_IDS.some((id) => done(s, id) && s.islands[id]!.revealed.length === 0),
  },
  { id: 'sneezy', name: 'Diddy enrhumé', how: 'Demander cinq coups de pouce.', icon: 'makihead', test: (s) => st(s).hints >= 5 },
  { id: 'brume', name: 'Un oui tout de même', how: 'Finir Les Parchemins d’Oriandre.', icon: 'parchment', test: (s) => done(s, 'brume') },
  { id: 'tapis', name: 'Le tapis a craqué', how: 'Finir Le Tapis des Six Charbons.', icon: 'carpet', test: (s) => done(s, 'tapis') },
  { id: 'perles', name: 'Mille lanternes', how: 'Finir La Ville des Perles.', icon: 'lantern', test: (s) => done(s, 'perles') },
  { id: 'grimoire', name: 'Page blanche', how: 'Finir Le Grimoire sans fin.', icon: 'book', test: (s) => done(s, 'grimoire') },
  { id: 'chardons', name: 'Vingt naturel', how: 'Finir La Citadelle des Chardons.', icon: 'die', test: (s) => done(s, 'chardons') },
  { id: 'enfers', name: 'Cristaux rechargés', how: 'Finir Les Sept Enfers.', icon: 'onsen', test: (s) => done(s, 'enfers') },
  { id: 'owl', name: 'Oiseau de nuit', how: 'Trouver un mot entre minuit et cinq heures.', icon: 'moon', secret: true, test: (s) => !!st(s).night },
  { id: 'pets', name: 'Gratouilles', how: 'Caresser Diddy dix fois sur l’écran titre.', icon: 'paw', secret: true, test: (s) => st(s).pets >= 10 },
  { id: 'stubborn', name: 'Têtu comme un mage', how: 'Remplir cinq mots de travers.', icon: 'hat', secret: true, test: (s) => st(s).wrong >= 5 },
  { id: 'logo', name: 'Fil tiré', how: 'Tirer trois fois sur le titre du livre.', icon: 'needle', secret: true, test: (s) => (st(s).pokes ?? 0) >= 3 },
  { id: 'curious', name: 'Petite curieuse', how: 'Toucher vingt petits secrets dans les paysages.', icon: 'spark', secret: true, test: (s) => (st(s).secrets ?? 0) >= 20 },
  { id: 'sock', name: 'Chaussette retrouvée', how: 'Lire la dernière lettre de Diddy.', icon: 'sock', secret: true, test: (s) => !!s.seen?.includes('mail-enfers') },
  { id: 'stars', name: 'Constellation', how: 'Gagner toutes les étoiles de l’archipel.', icon: 'star', test: (s) => totalStars(s) === MAX_STARS },
  { id: 'finale', name: 'Chapitre 11', how: 'Lire le chapitre 11 jusqu’à la dernière page.', icon: 'letter', test: (s) => !!st(s).finale },
];

/** Badges the save deserves but has not been given yet. */
export function freshBadges(s: Save) {
  return BADGES.filter((b) => !s.badges?.[b.id] && b.test(s));
}

export const badgeById = (id: string) => BADGES.find((b) => b.id === id);

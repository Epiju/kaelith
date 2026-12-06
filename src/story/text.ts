/**
 * Every line of the storytelling, in one place so it can be rewritten without touching the code.
 * The narration retells "Les Aventures des Kawaii Wizards" in its own words, with her characters' names.
 * The two letters are from Julien to Alice, under their real names: drafts for him to rewrite in his own voice.
 */
import type { ThemeId } from '../data.ts';
import type { SceneId } from './scenes.tsx';

export interface Letter {
  greeting: string;
  lines: string[];
  signature: string;
}

/** Brought by the wind at the start, like the parchment of chapter 2. */
export const PROLOGUE: Letter = {
  greeting: 'Alice,',
  lines: [
    'Tu as écrit dix chapitres de notre histoire, et un grimoire sans fin.',
    'Le onzième, c’est moi qui le tiens. Mais le vent d’Oriandre, fidèle à lui-même, en a dispersé les mots sur trois îles de l’archipel.',
    'Retrouve-les, un à un. Le chapitre s’écrira tout seul.',
  ],
  signature: 'Julien',
};

/** The last page of chapter 11. */
export const CHRISTMAS: Letter = {
  greeting: 'Alice,',
  lines: [
    'Tu as écrit notre histoire mieux que je n’aurais su la raconter.',
    'Pour ce chapitre, je n’ai pas cherché de grand sortilège : seulement des mots cachés sur trois îles, pour que tu les retrouves un à un.',
    'Le grimoire n’a pas de fin. J’ai bien l’intention d’y écrire avec toi encore très longtemps.',
    'Joyeux Noël.',
  ],
  signature: 'Julien',
};

export interface StoryCard {
  scene: SceneId;
  kicker: string;
  lines: string[];
  action: string;
}

/** Shown when an island is opened: where we are in her story. */
export const CHAPTER_CARDS: Record<ThemeId, StoryCard> = {
  tapis: {
    scene: 'lattes',
    kicker: 'Chapitres 1 à 8',
    lines: [
      'Il y eut un parchemin emporté par le vent, un pain partagé sans un regard, une année de brume, puis un café où le temps s’arrondit.',
      'Vinrent ensuite les lattés dorés des Six Charbons. Sous leur table, un vieux tapis gardait tout ce qu’ils n’osaient pas se dire.',
      'Chaque mot retrouvé glisse dessous, et la bosse grandit.',
    ],
    action: 'S’asseoir à la table du fond',
  },
  perles: {
    scene: 'nacelle',
    kicker: 'Chapitre 9',
    lines: [
      'Allégés par la vérité, ils montèrent dans une nacelle céleste le huitième jour des douze lunes.',
      'Direction le Royaume du Thé : un vieux rêve de Jorren, qu’Ashaël avait retenu mot pour mot.',
      'Chaque mot retrouvé allume une lanterne au-dessus du port.',
    ],
    action: 'Débarquer en ville',
  },
  grimoire: {
    scene: 'hiver',
    kicker: 'Chapitre 10 et épilogue',
    lines: [
      'Puis vint l’hiver des luttes : la mer entre eux, et des parchemins qui arrivaient brûlés sur les bords.',
      'Au printemps, un navire fendit la brume. Sur un promontoire, un grimoire attendait, ses pages laissées vierges.',
      'Chaque mot retrouvé y écrit une ligne.',
    ],
    action: 'Ouvrir le grimoire',
  },
};

export interface Outro {
  scene: SceneId;
  /** captions appear one after the other, in step with the scene */
  beats: { at: number; text: string; voice?: 'jorren' | 'ashael' }[];
}

/** Played when the last word of an island is found. */
export const OUTROS: Record<ThemeId, Outro> = {
  tapis: {
    scene: 'tapis',
    beats: [
      { at: 0, text: 'Le troisième jour des douze lunes, le tapis céda sous tout ce qu’il cachait.' },
      { at: 3.4, text: '« Je crois que… »', voice: 'jorren' },
      { at: 5.2, text: '« Moi aussi. »', voice: 'ashael' },
    ],
  },
  perles: {
    scene: 'perles',
    beats: [
      { at: 0, text: 'Le soir venu, les lanternes turquoise se reflétaient dans l’eau noire.' },
      { at: 3.6, text: 'La lumière qu’ils ramenaient brillait assez pour tenir tout un hiver.' },
    ],
  },
  grimoire: {
    scene: 'grimoire',
    beats: [
      { at: 0, text: '« Nous avançons. Ensemble. »' },
      { at: 3.6, text: 'Le vent souleva les pages. Il en restait une, toute blanche.' },
    ],
  },
};

export interface FinaleScene {
  scene: SceneId;
  text: string;
  /** seconds before moving on by itself */
  hold?: number;
}

/** Chapter 11: the whole story told again, then the new page. */
export const FINALE: FinaleScene[] = [
  { scene: 'archipel', text: 'Dans l’archipel brumeux de Kaelith vivaient deux sorciers qui soignaient tout le monde… sauf eux-mêmes.' },
  { scene: 'parchemin', text: 'Un jour, le vent d’Oriandre arracha un parchemin d’un mur d’auberge et le posa sur la joue d’Ashaël.' },
  { scene: 'levain', text: 'Au Levain qui Chante, ils partagèrent un pain sans partager un regard.' },
  { scene: 'brume', text: 'Une année de brume avala leurs messages. Puis un oui hésitant passa. Un oui tout de même.' },
  { scene: 'cafe', text: 'Le vingt-sixième jour du sixième mois : un latté, un café noir. Le temps se dilata. Il s’arrondit.' },
  { scene: 'cigales', text: 'Au festival des lanternes et des cigales, il marcha un demi-pas devant elle. Juste assez proche.' },
  { scene: 'lattes', text: 'Aux Six Charbons, les lattés dorés brillaient de leur propre mana. « Rentre bien. » « On se revoit bientôt. »' },
  { scene: 'tapis', text: 'Le troisième jour des douze lunes, le tapis céda. « Je crois que… » « Moi aussi. »', hold: 8 },
  { scene: 'perles', text: 'Puis la Ville des Perles, ses lanternes turquoise, et un regard qui accueillait.' },
  { scene: 'hiver', text: 'L’hiver mit la mer entre eux. « Ce n’est pas l’île qui me soigne. C’est toi. C’est nous. »', hold: 8 },
  { scene: 'grimoire', text: 'Au printemps, un grimoire aux pages vierges. « Nous avançons. Ensemble. »' },
  { scene: 'noel', text: 'Le vingt-cinquième jour des douze lunes, pour la première fois, ce fut Jorren qui prit la plume.', hold: 8 },
];

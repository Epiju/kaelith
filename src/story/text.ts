/**
 * Every line of the storytelling, in one place so it can be rewritten without touching the code.
 * The narration retells "Les Aventures des Kawaii Wizards" in its own words, with her characters' names.
 * The two letters are from Julien to Alice, under their real names: drafts for him to rewrite in his own voice.
 * Her ten chapters and the epilogue make the first four islands; the two far lands are new pages, chapter 11 itself.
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
    'Le onzième, c’est moi qui le tiens. Mais une bourrasque d’Oriandre, fidèle à elle-même, en a dispersé les mots sur les îles de l’archipel, et jusque sur deux terres lointaines où ton histoire ne nous avait pas encore menés.',
    'Retrouve-les, un à un. Le chapitre s’écrira tout seul.',
  ],
  signature: 'Julien',
};

/** The last page of chapter 11. */
export const CHRISTMAS: Letter = {
  greeting: 'Alice,',
  lines: [
    'Tu as écrit notre histoire mieux que je n’aurais su la raconter.',
    'Pour ce chapitre, je n’ai pas cherché de grand sortilège : seulement des mots cachés sur six îles, pour que tu les retrouves un à un.',
    'Le grimoire n’a pas de fin. J’ai bien l’intention d’y écrire avec toi encore très longtemps.',
    'Joyeux Noël.',
  ],
  signature: 'Julien',
};

/** The gold thread's word, at the foot of the last letter: before it, and after it. */
export const GOLD_PS = ['P.-S. Le fil d’or de tes six îles disait ', '. Je crois qu’il parlait de toi.'] as const;

export interface StoryCard {
  scene: SceneId;
  kicker: string;
  lines: string[];
  action: string;
}

/** Shown when an island is opened: where we are in her story. */
export const CHAPTER_CARDS: Record<ThemeId, StoryCard> = {
  brume: {
    scene: 'oriandre',
    kicker: 'Chapitres 1 à 3',
    lines: [
      'Dans l’archipel de Kaelith vivaient deux sorciers qui soignaient tout le monde, sauf eux-mêmes. Leur magie s’usait sans bruit, aux deux bouts d’une même île.',
      'Un jour, une bourrasque arracha un message d’un mur d’auberge et le posa sur une joue. Puis vint une longue année d’occasions manquées.',
      'Chaque mot retrouvé dégage un peu le ciel.',
    ],
    action: 'Entrer dans l’auberge',
  },
  tapis: {
    scene: 'charbons',
    kicker: 'Chapitres 4 à 8',
    lines: [
      'Le vingt-sixième jour du sixième mois, un premier rendez-vous. Puis une saison de petits pas, et un rituel doré, toujours à la même table des Six Charbons.',
      'Sous cette table, tout ce qu’ils n’osaient pas se dire s’entassait en silence, deux mois durant.',
      'Chaque mot retrouvé glisse dessous… et ça se voit de plus en plus.',
    ],
    action: 'S’asseoir à la table du fond',
  },
  perles: {
    scene: 'port',
    kicker: 'Chapitre 9',
    lines: [
      'Allégés par la vérité, ils prirent les airs le huitième jour des douze lunes.',
      'Cap sur le royaume des feuilles infusées : Jorren en parlait depuis toujours, et Ashaël n’en avait rien oublié.',
      'Chaque mot retrouvé allume une lumière au-dessus de l’eau.',
    ],
    action: 'Débarquer en ville',
  },
  grimoire: {
    scene: 'promontoire',
    kicker: 'Chapitre 10 et épilogue',
    lines: [
      'Puis vint la saison des luttes : la mer entre eux, et des parchemins qui arrivaient brûlés sur les bords.',
      'Aux beaux jours, une voile fendit la brume. Sur un promontoire, un gros volume attendait, encore vierge.',
      'Chaque réponse trouvée y écrit une ligne.',
    ],
    action: 'Prendre la plume',
  },
  chardons: {
    scene: 'chardons',
    kicker: 'Chapitre 11 · l’été',
    lines: [
      'Aux beaux jours, ils mirent les voiles vers le haut de la carte, jusqu’à un royaume de bruine et de cornemuses où ni l’un ni l’autre n’avait jamais mis les pieds.',
      'Sur un volcan endormi veille une forteresse. Une troupe de joueurs, de ceux qui inventent des mondes en lançant des dés, devait y raconter une histoire pour une seule nuit.',
      'Chaque mot retrouvé fait tourner le dé d’une face.',
    ],
    action: 'Monter au château',
  },
  enfers: {
    scene: 'enfers',
    kicker: 'Chapitre 11 · Noël',
    lines: [
      'Au bout de l’année, ils traversèrent la mer jusqu’à l’archipel du Soleil-Levant, dans une cité où la terre respire : des nuages blancs y montent de mille fissures.',
      'On y visite sept sources brûlantes aux couleurs étranges, bleues, rouges ou blanches comme le lait. Sur la colline, une chambre les attend, avec une eau chaude face à la baie.',
      'Chaque mot retrouvé recharge un peu leurs cristaux, et l’astre de la nuit monte sur la baie.',
    ],
    action: 'Se glisser dans l’eau chaude',
  },
};

export interface Outro {
  scene: SceneId;
  /** captions appear one after the other, in step with the scene */
  beats: { at: number; text: string; voice?: 'jorren' | 'ashael' }[];
}

/** Played when the last word of an island is found. */
export const OUTROS: Record<ThemeId, Outro> = {
  brume: {
    scene: 'oriandre',
    beats: [
      { at: 0, text: 'Après un an d’actes manqués, un parchemin tint bon. Il n’en restait qu’une poignée de mots.' },
      { at: 3.6, text: '« Oui. »', voice: 'jorren' },
      { at: 5, text: 'Hésitant. Mais un oui tout de même.' },
    ],
  },
  tapis: {
    scene: 'charbons',
    beats: [
      { at: 0, text: 'Le troisième jour des douze lunes, le tapis céda sous tout ce qu’il cachait.' },
      { at: 3.4, text: '« Je crois que… »', voice: 'jorren' },
      { at: 5.2, text: '« Moi aussi. »', voice: 'ashael' },
    ],
  },
  perles: {
    scene: 'port',
    beats: [
      { at: 0, text: 'Le soir venu, les lanternes turquoise se reflétaient dans l’eau noire.' },
      { at: 3.6, text: 'La lumière qu’ils ramenaient brillait assez pour tenir tout un hiver.' },
    ],
  },
  grimoire: {
    scene: 'promontoire',
    beats: [
      { at: 0, text: '« Nous avançons. Ensemble. »' },
      { at: 3.6, text: 'Le vent souleva les pages. Il en restait une, toute blanche.' },
    ],
  },
  chardons: {
    scene: 'chardons',
    beats: [
      { at: 0, text: 'Sur l’esplanade, le dé roula longtemps. Des milliers de voyageurs retenaient leur souffle.' },
      { at: 3.6, text: 'Vingt.' },
      { at: 5, text: '« On revient l’été prochain ? »', voice: 'ashael' },
    ],
  },
  enfers: {
    scene: 'enfers',
    beats: [
      { at: 0, text: 'La lune pleine se posa sur la baie. Dans le bain, leurs cristaux brillaient comme au premier jour.' },
      { at: 3.8, text: '« Joyeux Noël. »', voice: 'jorren' },
    ],
  },
};

export interface FinaleScene {
  scene: SceneId;
  /** for the living scenes: how far along the place is (the mist lifting, the bump growing...) */
  progress?: number;
  text: string;
  /** seconds before moving on by itself */
  hold?: number;
}

/**
 * Chapter 11, the page Jorren writes: what came after the epilogue (a summer up north, a Christmas in the land of
 * steam), in the novel's voice. Words she found in the grids are written [[like this]]: they are stitched in gold.
 * One short page at a time, turned by a tap.
 */
export const FINALE: FinaleScene[] = [
  {
    scene: 'promontoire',
    progress: 1,
    text: 'Ce chapitre-là, pour une fois, ce ne fut pas Ashaël qui l’écrivit. Un soir, Jorren ouvrit le [[grimoire]] à la première page blanche, prit la [[plume]] qu’elle lui tendait, et resta longtemps immobile, comme on hésite au bord d’une eau froide.',
  },
  {
    scene: 'promontoire',
    progress: 1,
    text: 'Il n’avait jamais su écrire comme elle. Alors il fit ce qu’il savait faire : il tissa des runes, cacha des [[mots]] sur six îles et laissa le [[vent]] d’Oriandre les disperser. « Elle les retrouvera, dit-il à Diddy. Elle retrouve toujours tout. »',
  },
  {
    scene: 'chardons',
    progress: 0,
    text: 'L’[[été]] venu, ils mirent les voiles vers le [[nord]], plus haut que toutes les cartes de Kaelith. Le Royaume des [[Chardons]] les accueillit sous une [[pluie]] fine qui ne s’arrêtait jamais tout à fait, au son des cornemuses, sous l’œil des [[licornes]] de pierre.',
  },
  {
    scene: 'chardons',
    progress: 0.4,
    text: 'Ils grimpèrent jusqu’à la [[citadelle]] perchée sur son volcan endormi, sursautèrent quand le canon tonna à une heure pile, et se perdirent dans une librairie où chaque [[livre]] avait un avis sur tout. Le soir, une odeur d’[[épices]] les ramenait toujours à la même petite table.',
  },
  {
    scene: 'chardons',
    progress: 0.7,
    text: 'Ils passèrent un après-midi à appeler le monstre trop timide d’un [[lac]]. Il ne vint pas. Il plut, évidemment, et pour la première fois un sort raté de Jorren servit à quelque chose : son vieux parapluie les abrita tous les trois. Diddy en garda le meilleur coin.',
  },
  {
    scene: 'chardons',
    progress: 1,
    text: 'Puis vint la nuit des [[bardes]], ceux-là mêmes qu’ils écoutaient depuis des lunes à travers leurs cristaux, et qui inventent des mondes avec des dés. Des milliers de voyageurs retenaient leur souffle. Ce soir-là, chacun tenait un [[rôle]] dans le même [[conte]].',
  },
  {
    scene: 'chardons',
    progress: 1,
    text: 'Le dé roula longtemps. [[Vingt]]. Ashaël cria, Jorren cria, Diddy aboya, et des milliers d’inconnus avec eux. En redescendant, les yeux encore pleins d’étincelles, elle lui prit le bras : « On revient l’été prochain ? »',
  },
  {
    scene: 'enfers',
    progress: 0,
    text: 'Au bout de l’année, quand le givre gagna Kaelith, ils traversèrent la mer jusqu’à l’archipel du Soleil-Levant, dans une cité où la terre respire. La [[vapeur]] montait des toits, des trottoirs et des flancs de la colline, comme si la ville entière avait le souffle chaud.',
  },
  {
    scene: 'enfers',
    progress: 0.3,
    text: 'Ils visitèrent les sept [[enfers]], qui n’en étaient pas : des bassins bleus comme le ciel, rouges comme la braise, blancs comme le lait, où la [[boue]] faisait des bulles en grommelant. Diddy mangea deux [[œufs]] cuits dans la vapeur et sentit le soufre jusqu’au soir.',
  },
  {
    scene: 'enfers',
    progress: 0.6,
    text: 'À l’auberge, on leur prêta un [[kimono]] de coton léger. Sur le [[balcon]], un [[bain]] de pierre fumait face à la baie. Ashaël posa la tête sur l’[[épaule]] de Jorren, qui n’osa plus bouger d’un poil.',
  },
  {
    scene: 'enfers',
    progress: 1,
    text: 'Dans l’eau chaude, quelque chose se répara qu’aucun sort n’avait jamais su réparer. Leurs cristaux, qui avaient tant donné aux autres, se remplirent lentement, pour eux seuls, pendant que la [[lune]] sortait de la mer, toute ronde.',
  },
  {
    scene: 'enfers',
    progress: 1,
    text: 'C’était presque [[Noël]]. Diddy retrouva enfin sa chaussette à rayures, roulée au fond d’une [[serviette]], et ne la lâcha plus. Jorren, qui n’avait fait apparaître qu’une [[tong]] la veille, leva la main pour un dernier sort de fête, sans trop y croire.',
  },
  {
    scene: 'taverne',
    progress: 1,
    text: 'Pour la première fois, le sort marcha : un bouquet, couleur [[safran]], comme le chapeau d’Ashaël. Diddy éternua dedans. Des étincelles d’or retombèrent sur la page encore humide d’encre.',
    hold: 8,
  },
  {
    scene: 'promontoire',
    progress: 1,
    text: 'Jorren relut ce qu’il avait écrit. Ce n’était pas aussi beau que les chapitres d’Ashaël, mais c’était vrai, et il restait après lui beaucoup de pages blanches. Il posa la plume près de la sienne. Ils avançaient. [[Ensemble]].',
    hold: 8,
  },
];

/**
 * Jorren's party spell, at the end of each island: it never conjures what he meant. Until chapter 11.
 * (One running gag; the other is Diddy's sock, in his letters.)
 */
export const SPELLS: Record<ThemeId, { sprite: 'turnip' | 'umbrella' | 'teapot' | 'duck' | 'haggis' | 'flipflop'; text: string }> = {
  brume: { sprite: 'turnip', text: 'Jorren lance un sort de fête… et fait apparaître un navet.' },
  tapis: { sprite: 'umbrella', text: 'Nouveau sort de fête. Un parapluie. Il ne pleut même pas.' },
  perles: { sprite: 'teapot', text: 'Jorren se concentre très fort. Une théière. « Presque », dit-il.' },
  grimoire: { sprite: 'duck', text: 'Cette fois, c’est un canard en plastique. Diddy l’adopte aussitôt.' },
  chardons: { sprite: 'haggis', text: 'Le sort produit un haggis. Les bardes applaudissent quand même.' },
  enfers: { sprite: 'flipflop', text: 'Une tong. Une seule. Jorren soupire dans son bain.' },
};
/** ...and at the very end, the spell finally works. */
export const LAST_SPELL = 'Et pour la première fois, le sort de fête de Jorren a marché : un bouquet, couleur safran.';

/** Diddy writes after each island. He has lost his striped sock. */
export const DIDDY_LETTERS: Record<ThemeId, string[]> = {
  brume: ['Wouf.', 'J’ai perdu ma chaussette préférée, celle à rayures rouges. Si tu la vois, aboie.', 'Bisous, Diddy'],
  tapis: ['Wouf !', 'Elle n’est pas sous le tapis. J’ai vérifié. Plusieurs fois. Il est un peu bosselé maintenant, pardon.', 'Diddy'],
  perles: ['Toujours pas de chaussette.', 'Par contre, j’ai trouvé une perle de thé sous mon coussin. Je la garde. C’est la mienne.', 'Diddy (enrhumé)'],
  grimoire: ['J’ai cherché dans le grimoire.', 'Il n’y a que des mots. Pas une seule chaussette. Quel livre bizarre.', 'Diddy'],
  chardons: ['Là-bas, les gens portent des jupes et pas de chaussettes ! Mystère total.', 'J’ai fait un vingt naturel en éternuant. Personne n’a vu.', 'Diddy'],
  enfers: ['JE L’AI RETROUVÉE !!!', 'Elle était dans la serviette du bain. Elle sent un peu le soufre. Je l’adore.', 'Joyeux Noël. Wouf. Diddy'],
};

/** What the three of them answer when touched by the fire, on the title screen. */
export const TITLE_LINES: Record<'ash' | 'jor' | 'did', string[]> = {
  ash: ['Abracadabroderie !', 'Un point, deux points… croix !', 'Safran-tastique !', 'Joyeux Noël !'],
  jor: ['Par ma barbe de trois jours !', 'Sarcelle-ment !', 'Ça, c’est de la magie.', 'Le micro est allumé ?'],
  did: ['Wouf !', 'Wouf wouf !', 'Wouuuf ?'],
};

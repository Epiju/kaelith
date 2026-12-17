/**
 * Every line of the storytelling, in one place so it can be rewritten without touching the code.
 * The narration retells "Les Aventures des Kawaii Wizards" in its own words, with her characters' names.
 * The two letters are from Julien to Alice, under their real names.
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
    'À la fin de ton histoire, tu as laissé un grimoire avec tout plein de pages blanches.',
    'Je ne sais pas si c’était une invitation, mais je me suis permis d’en prendre une.',
    'J’avais prévu de t’écrire un petit quelque chose pour Noël. De fil en aiguille, je me suis un peu emballé.',
    'Il y a maintenant six îles, une poignée de sortilèges douteux et un chien qui a perdu sa chaussette.',
    'Quant aux mots de mon chapitre, le vent d’Oriandre les a éparpillés aux quatre coins de l’archipel.',
    'Tu veux bien m’aider à les retrouver ?',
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
    'Je t’aime.',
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
  brume: {
    scene: 'oriandre',
    kicker: 'Chapitres 1 à 3',
    lines: [
      'Dans l’archipel de Kaelith vivaient deux sorciers qui avaient pris l’habitude de soigner tout le monde, sauf eux-mêmes.',
      'Ils habitaient la même île, fréquentaient les mêmes auberges et riaient parfois aux mêmes histoires.',
      'Il leur fallut pourtant une bourrasque, un parchemin et presque une année entière pour parvenir à se rencontrer.',
      'Chaque mot retrouvé dissipe un peu la brume.',
    ],
    action: 'Entrer dans l’auberge',
  },
  tapis: {
    scene: 'charbons',
    kicker: 'Chapitres 4 à 8',
    lines: [
      'Le vingt-sixième jour du sixième mois, Ashaël poussa la porte des Six Charbons.',
      'Juste un café.',
      'Puis un autre. Puis quelques dizaines d’autres.',
      'À la table du fond, les lattés devenaient de plus en plus dorés et le tapis de moins en moins plat.',
      'Chaque mot retrouvé ajoute un petit quelque chose sous le tapis.',
    ],
    action: 'S’asseoir à la table du fond',
  },
  perles: {
    scene: 'port',
    kicker: 'Chapitre 9',
    lines: [
      'Un jour, entre deux gorgées de latté, Jorren avait parlé d’un royaume lointain qu’il rêvait de visiter.',
      'Il avait probablement oublié cette conversation.',
      'Ashaël, elle, n’en avait pas oublié un mot.',
      'Le huitième jour des douze lunes, une nacelle les attendait au port.',
      'Chaque mot retrouvé allume une lanterne.',
    ],
    action: 'Débarquer en ville',
  },
  grimoire: {
    scene: 'promontoire',
    kicker: 'Chapitre 10 et épilogue',
    lines: [
      'Puis vint l’hiver des luttes.',
      'Il y eut la mer, les départs, les parchemins aux bords brûlés et les soirs où même les plus puissants des sorciers auraient bien aimé qu’on leur tienne la main.',
      'Et puis, lentement, le printemps revint.',
      'Sur un promontoire d’Oriandre, un grimoire attendait ses deux auteurs.',
      'Chaque mot retrouvé y écrit une ligne.',
    ],
    action: 'Prendre la plume',
  },
  chardons: {
    scene: 'chardons',
    kicker: 'Chapitre 11 · l’été',
    lines: [
      'Le premier été du nouveau chapitre, ils partirent vers le nord, là où les journées sont interminables et les étés étonnamment humides.',
      'Depuis des lunes, ils écoutaient une drôle de troupe de bardes inventer des mondes autour d’une table.',
      'Cette fois, ils allaient les voir pour de vrai.',
      'Dans un château.',
      'Sur un volcan.',
      'Diddy trouvait ce dernier détail particulièrement préoccupant.',
      'Chaque mot retrouvé fait tourner le dé.',
    ],
    action: 'Monter au château',
  },
  enfers: {
    scene: 'enfers',
    kicker: 'Chapitre 11 · Noël',
    lines: [
      'Pour Noël, les deux sorciers partirent dans une ville où la terre elle-même semblait avoir besoin de prendre un bon bain chaud.',
      'Sept enfers, mille colonnes de vapeur et une petite chambre tout en haut de la colline les attendaient.',
      'Sur le balcon, face à la baie, un bassin de pierre fumait doucement.',
      'Pour une fois, personne n’avait besoin d’être sauvé.',
      'Chaque mot retrouvé rend un peu de lumière à leurs cristaux.',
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
      { at: 0, text: 'De toutes les grandes formules magiques que connaissait Jorren, aucune ne lui avait jamais demandé autant de courage que ce petit mot de trois lettres.' },
      { at: 3.6, text: '« Oui. »', voice: 'jorren' },
      { at: 5, text: 'Et le ciel commença à s’éclaircir.' },
    ],
  },
  tapis: {
    scene: 'charbons',
    beats: [
      { at: 0, text: 'Après soixante jours, le vieux tapis des Six Charbons avait atteint les limites de ses capacités.' },
      { at: 3.4, text: '« Je crois que… »', voice: 'jorren' },
      { at: 5.2, text: '« Moi aussi. »', voice: 'ashael' },
      { at: 6.5, text: 'Le tapis retrouva enfin sa forme d’origine.' },
    ],
  },
  perles: {
    scene: 'port',
    beats: [
      { at: 0, text: 'Sous les lanternes turquoise, Jorren contempla longtemps la ville dont il avait tant rêvé.' },
      { at: 3.2, text: 'Puis il regarda Ashaël.' },
      { at: 4.8, text: 'De tout le voyage, ce qu’il préférait, c’était qu’elle s’en soit souvenue.' },
    ],
  },
  grimoire: {
    scene: 'promontoire',
    beats: [
      { at: 0, text: '« Nous avançons. Ensemble. »' },
      { at: 2, text: 'Le vent tourna quelques pages du grimoire.' },
      { at: 3.8, text: 'La suivante était blanche.' },
      { at: 5.5, text: 'Cette fois, Ashaël tendit la plume à Jorren.' },
    ],
  },
  chardons: {
    scene: 'chardons',
    beats: [
      { at: 0, text: 'Le dé roula sur la table. Des milliers de voyageurs retinrent leur souffle.' },
      { at: 3.1, text: 'Vingt.' },
      { at: 4.3, text: '« On revient l’été prochain ? »', voice: 'ashael' },
      { at: 6, text: 'Ils n’avaient pas encore quitté le château.' },
    ],
  },
  enfers: {
    scene: 'enfers',
    beats: [
      { at: 0, text: 'Ashaël posa la tête sur l’épaule de Jorren.' },
      { at: 2, text: 'La lune se leva sur la baie.' },
      { at: 3.6, text: 'Leurs cristaux se remplirent doucement, sans que personne ait eu besoin de prononcer la moindre formule.' },
      { at: 6.6, text: '« Joyeux Noël. »', voice: 'jorren' },
    ],
  },
};

export interface FinaleScene {
  scene: SceneId;
  /** for the living scenes: how far along the place is (the mist lifting, the bump growing...) */
  progress?: number;
  text: string;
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
    text: 'Le premier [[mot]] du onzième chapitre fut « Zut ».\nJorren venait de laisser tomber une grosse goutte d’encre au beau milieu de la première [[page]] blanche du [[grimoire]].\nDiddy, qui supervisait les opérations, éternua.',
  },
  {
    scene: 'promontoire',
    progress: 1,
    text: 'Ashaël avait écrit dix chapitres. Jorren avait réussi à faire une tache.\nIl reposa sa [[plume]], réfléchit longtemps, puis décida de procéder autrement. Il broda des runes, cacha des mots et demanda au [[vent]] d’Oriandre un tout petit service.\nLe vent, comme à son habitude, en fit beaucoup trop.',
  },
  {
    scene: 'chardons',
    progress: 0,
    text: 'L’[[été]] venu, ils mirent les voiles vers le [[nord]], plus haut que toutes les cartes de Kaelith.\nLe Royaume des [[Chardons]] les accueillit avec des cornemuses, des [[licornes]] de pierre et une [[pluie]] si fine que ses habitants refusaient catégoriquement de reconnaître son existence.',
  },
  {
    scene: 'chardons',
    progress: 0.25,
    text: 'Ils grimpèrent jusqu’à la [[citadelle]], sursautèrent à une heure pile et se perdirent dans une petite librairie où chaque [[livre]] avait une opinion bien arrêtée.\nAshaël les aurait volontiers écoutés jusqu’au lendemain.\nJorren connaissait heureusement le chemin d’une maison aux mille [[épices]].',
  },
  {
    scene: 'chardons',
    progress: 0.45,
    text: 'Ils consacrèrent un après-midi entier à appeler le monstre d’un [[lac]]. Il ne vint pas.\nLa pluie, en revanche, vint.\nJorren sortit alors le vieux parapluie des Six Charbons.\n« Je t’avais dit qu’il servirait. »\nDiddy obtint, comme de coutume, la meilleure place.',
  },
  {
    scene: 'chardons',
    progress: 0.75,
    text: 'Puis vint la nuit des [[bardes]].\nCes voix qui, depuis si longtemps, leur tenaient compagnie le soir à travers leurs cristaux étaient là, devant eux, en chair et en os.\nSous les remparts du château, des milliers d’inconnus se retrouvèrent à tenir un [[rôle]] dans le même [[conte]].',
  },
  {
    scene: 'chardons',
    progress: 1,
    text: 'Le dé roula.\nIl hésita.\n[[Vingt]].\nAshaël cria. Jorren cria. Diddy aboya sans savoir pourquoi, mais avec une conviction admirable.\nEt pendant quelques instants, le vieux volcan dut se demander qui, exactement, venait de se réveiller.',
  },
  {
    scene: 'chardons',
    progress: 1,
    text: 'En redescendant du château, ils passèrent devant leur auberge.\nPuis une deuxième fois.\n« Tu sais, dit Jorren, quand tu me raccompagnais après les Six Charbons, je faisais exprès de marcher tout doucement. »\nAshaël lui prit le bras.\n« Tu croyais vraiment que je te raccompagnais pour que tu rentres plus vite ? »\nIls firent encore un tour.',
  },
  {
    scene: 'enfers',
    progress: 0.15,
    text: 'Au bout de l’année, ils gagnèrent l’archipel du Soleil-Levant.\nLà-bas, la [[vapeur]] montait des toits, des trottoirs et des flancs de la colline.\nIls visitèrent sept [[enfers]] aux couleurs merveilleuses, où la [[boue]] grommelait et où Diddy découvrit que la terre savait faire cuire des [[œufs]].',
  },
  {
    scene: 'enfers',
    progress: 0.55,
    text: 'À l’auberge, ils enfilèrent chacun un [[kimono]] de coton léger.\nSur le [[balcon]], un [[bain]] de pierre fumait face à la baie.\nAshaël posa la tête sur l’[[épaule]] de Jorren.\nJorren décida qu’il n’aurait probablement plus jamais besoin de cette épaule pour autre chose.',
  },
  {
    scene: 'enfers',
    progress: 1,
    text: 'Au loin, une tour clignotait comme un sapin de [[Noël]].\nLa [[lune]] sortit de la mer.\nEt pendant que les deux sorciers, pour une fois, ne s’occupaient absolument de rien, leurs cristaux se remplirent lentement de lumière.\nIls laissèrent faire.',
  },
  {
    scene: 'enfers',
    progress: 1,
    text: 'Diddy, coiffé de sa [[serviette]], surveillait la baie avec le sérieux d’un amiral.\nÀ côté de lui flottait l’unique [[tong]] que Jorren avait réussi à faire apparaître.\nIl restait quelques minutes avant le vingt-cinquième jour des douze lunes.\nJorren décida de tenter sa chance une dernière fois.',
  },
  {
    scene: 'taverne',
    progress: 1,
    text: 'Il leva la main.\nUne petite lumière dansa au creux de sa paume, hésita, puis s’ouvrit en un bouquet de fleurs couleur [[safran]], exactement comme le chapeau d’Ashaël.\n« Oh », fit Jorren, sincèrement surpris.\nDiddy éternua dedans.\nIl neigea des étincelles d’or.',
  },
  {
    scene: 'promontoire',
    progress: 1,
    text: 'Lorsque Jorren eut terminé, Ashaël lui emprunta sa plume.\nElle revint à la toute première page, celle de la grosse tache d’encre, et lui dessina cinq branches.\nPuis elle glissa sa main dans la sienne.\nIl restait encore beaucoup de pages blanches.\nIls les rempliraient [[ensemble]].',
  },
];

export const DELIVERY_PAGE = FINALE.length;
export const LETTER_PAGE = DELIVERY_PAGE + 1;

/**
 * Jorren's party spell, at the end of each island: it never conjures what he meant. Until chapter 11.
 * (One running gag; the other is Diddy's sock, in his letters.)
 */
export const SPELLS: Record<ThemeId, { sprite: 'turnip' | 'umbrella' | 'teapot' | 'duck' | 'haggis' | 'flipflop'; text: string }> = {
  brume: { sprite: 'turnip', text: 'Pour fêter ça, Jorren tente un sortilège. Un navet apparaît. C’est un début.' },
  tapis: { sprite: 'umbrella', text: 'Un parapluie. En pleine auberge. Jorren prétend que c’est pour plus tard.' },
  perles: { sprite: 'teapot', text: 'Une théière. Pour une fois, Jorren estime qu’il était plutôt proche du résultat attendu.' },
  grimoire: { sprite: 'duck', text: 'Un canard en plastique. Diddy décide immédiatement qu’il s’appelle Gérard.' },
  chardons: { sprite: 'haggis', text: 'Un haggis. Diddy est le seul à considérer ce sortilège comme une réussite incontestable.' },
  enfers: { sprite: 'flipflop', text: 'Une tong. Une seule. Jorren la regarde flotter en silence.' },
};

/** Diddy writes after each island. He has lost his striped sock. */
export const DIDDY_LETTERS: Record<ThemeId, string[]> = {
  brume: [
    'Wouf, Ashaël !',
    'J’ai un problème très grave.',
    'J’ai perdu ma chaussette préférée. La rouge à rayures. Celle qui sent exactement comme il faut.',
    'Si tu la vois, aboie.',
    'Bisous, Diddy',
  ],
  tapis: [
    'Rapport d’enquête n° 1.',
    'La chaussette n’est pas sous le tapis.',
    'J’ai vérifié sept fois.',
    'Par contre, j’ai trouvé deux miettes de biscuit et beaucoup de sentiments.',
    'Diddy, détective',
  ],
  perles: [
    'J’ai cru reconnaître ma chaussette dans une taverne flottante.',
    'C’était un poisson.',
    'Il n’a pas beaucoup apprécié.',
    'Diddy, détective mouillé',
  ],
  grimoire: [
    'J’ai fouillé le grimoire.',
    'Aucune chaussette.',
    'Mais j’ai surpris Jorren en train d’écrire quelque chose pour toi.',
    'Il m’a demandé de garder le secret.',
    'Je suis extrêmement discret.',
    'Diddy',
  ],
  chardons: [
    'Ici, les hommes portent des jupes et de très grandes chaussettes.',
    'J’en ai interrogé huit.',
    'Aucun ne parle chien.',
    'L’enquête piétine.',
    'Diddy, enquêteur international',
  ],
  enfers: [
    'JE L’AI RETROUVÉE !!!',
    'Elle était roulée dans ma serviette depuis tout ce temps.',
    'Mais il y a quelque chose dedans.',
    'Un parchemin.',
    'Et dessus, c’est écrit « Pour Alice ».',
    'Je crois que c’est pour toi.',
    'Joyeux Noël. Wouf.',
    'Diddy',
  ],
};

/** What the three of them answer when touched by the fire, on the title screen. */
export const TITLE_LINES: Record<'ash' | 'jor' | 'did', string[]> = {
  ash: ['Abracadabroderie !', 'Un point, deux points… croix !', 'Safran-tastique !', 'Joyeux Noël !'],
  jor: ['Par ma barbe de trois jours !', 'Sarcelle-ment !', 'Ça, c’est de la magie.', 'Le micro est allumé ?'],
  did: ['Wouf !', 'Wouf wouf !', 'Wouuuf ?'],
};

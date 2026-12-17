# Chapitre 11

A French Christmas crossword game for Alice, set in the world of *Les Aventures des Kawaii Wizards*. The first four islands revisit her novel. The Citadelle des Chardons and the Sept Enfers introduce chapter 11. Each of the 73 answers unlocks a line of the story. After the sixth island, fourteen illustrated pages lead to Diddy’s delivery and Julien’s Christmas letter. A hidden five-word crossword has its own save.

The game runs on phones and computers. A production build can reopen offline once the service worker has cached the game. Progress stays in this browser. On startup, a missing or damaged local save can be recovered from IndexedDB. If local storage fills up, IndexedDB can also recover newer progress when the old local copy is still present. An intentional reset or a different valid save from another tab takes precedence. If both copies disappear, a travel code can recover completed islands and stars. It does not include partial grids or badges.

## Run it

Use Node 22. The local development server uses the same base path as GitHub Pages.

```sh
npm ci
npm run dev        # http://localhost:5173/kaelith/
npm test           # engine, saves, content and rewards
npx playwright install --only-shell chromium  # once, for browser tests
npm run test:browser
npm run build      # type check and production build in dist/
```

In development, [#atelier](http://localhost:5173/kaelith/#atelier) opens every island and the ending for the current tab. Production ignores the shortcut and its session flag. **Anyone who can open the published site can access the names and personal story in the downloaded game.** The puzzle locks and scrambled answers only discourage spoilers.

### Regression checks

Playwright builds the production app and starts a preview on port 5179. It tests a fresh voyage through the Christmas letter, checks every discovery, and covers cross-tab edits, refreshes, travel codes and offline recovery. The mobile screenshots use Chromium touch emulation at 320 × 568, 390 × 844 and 667 × 375. They hide the moving scene canvas so the keyboard, clue and grid can be compared consistently.

The offline recovery and keepsake tests shut down their own preview servers. To exercise these on WebKit alongside touch layouts and the end of each answer, run `npx playwright install webkit` followed by `npm run test:browser -- --browser=webkit -g "cold offline|both downloadable PNG|stalled font|touch layouts|typing a prefilled ending"`.

Chromium renders the embedded fonts slightly differently on macOS and Linux. Each platform has its own baseline. After an intentional visual change, on each platform run `npm run test:browser -- mobile.spec.ts --update-snapshots` and review the PNGs in `tests/browser/snapshots/` before committing them. Check haptics and home-screen installation on an iPhone separately.

## Words and clues

Edit the six main crosswords in `content/islands.json`. The independent bonus grid is in `src/game/mini.ts`. The layout script checks every island before writing any files. It rejects answers in their own clues, repeated clue wording, missing fragments and fragments longer than 200 characters. The limit fits the 14-second caption timer. Unit tests also check the bonus clues, which have no story fragments.

- `fragment` is the line of the story that appears when the word is found. It is scrambled in the build like the answers.
- `hint` is Diddy's second clue, easier and sillier: the first, free rung of the hint button (see below). It is also shown in the Carnet once the word is found.
- `answer` is written naturally. Accents are ignored in the grid, `Œ` becomes `OE`, and spaces and hyphens are dropped.
  The clue shows the length, such as `(5)` or `(5, 4)` for two words.
  In the grid, a red seam of running stitches marks where two words meet (« Moi aussi »), and a short dash marks a hyphen.
- Five islands have 12 answers each. The Citadelle has 13. Short answers help the generator fit a grid within 11 columns and 9 rows.
- **Clues.** Mix everyday definitions with playful misdirection and memories from the story. Match the answer’s grammar and keep the answer out of its own clue. Give Diddy an easier way in from a different angle.
- **Changing a grid that has been played.** Each saved island remembers a fingerprint of its grid (`src/engine/regrid.ts`). After a change, a finished island stays finished (shown complete, with its stars), and an unfinished one starts that grid over.
- **The gold thread.** Each grid has one cell stitched in gold. The six letters spell **ÉTOILE** on the map as the player completes the islands. `npm test` checks that each grid contains its letter from `GOLD_WORD` in `src/game/gold.ts`.

After any change, run:

```sh
npm run layout            # every island
npm run layout -- perles  # only one island, the others keep their grid
```

This prints each grid so you can check it by eye, then writes `src/data/puzzles.json`, the file the app reads.
If you don't like a grid, change `seed` and run it again. When a seed gives no grid, the script tries the next ones and prints the seed it used.
Answers in `puzzles.json` are scrambled so a curious look at the page source does not give them away.
They are not encrypted, and `content/islands.json` holds them in plain text.

### Difficulty along the voyage

The wording sets the pace. Oriandre starts gently, the Citadelle is the toughest stop, and the Sept Enfers give the player a breather before the ending. These are editorial estimates. They don't affect scoring or the order of play.

| Island | Easy | Medium | Challenging | Challenging answers |
| --- | ---: | ---: | ---: | --- |
| Les Parchemins d’Oriandre | 9 | 3 | 0 | — |
| Le Tapis des Six Charbons | 7 | 4 | 1 | Soixante |
| La Ville des Perles | 6 | 5 | 1 | Lanterne |
| Le Grimoire sans fin | 5 | 5 | 2 | Froid, Ensemble |
| La Citadelle des Chardons | 5 | 5 | 3 | Vingt, Rôle, Conte |
| Les Sept Enfers | 7 | 4 | 1 | Vapeur |

Each challenging answer crosses at least two easier words, including one easy word. The ratings and crossing checks live in `tests/content.test.ts`.

## The look: a living embroidery

Everything is cross-stitched, and everything moves a whole stitch at a time, like stop-motion embroidery. One thread kit (`src/art/palette.ts`) for the whole book: lofi at dusk, deep indigos, dusty roses, warm lamp light against the cool night.

- **Living scenes** (`src/scenes/`): one place per island, plus the tavern of the opening and the menu. Each is a chart of stitches painted once (`Grid` in `src/art/grid.ts`), then a few things that move on clocks that never line up. Each shows its island's progress in its own way: the mist lifts, the carpet's bump grows, the lanterns light up, the grimoire fills, the die turns towards twenty, the moon rises. Each has little secrets to touch (the `hits` list at the bottom of each file).
- `src/scenes/LivingView.tsx` frames a scene in any box: on a phone it comes close on the heroes (`focus`), on a computer it shows the whole place. It rests when hidden, and holds still for people who asked their device for less motion.
- **The heroes** are paper dolls of stitches (`src/art/dolls/`), embroidered twice as finely as the world around them. Each hero is a file (`jor.json`, `ash.json`, `did.json`) of pieces: hat, head, eyes, mouth, arms, robe, feet, staff, and accessories that can be switched off (Ashaël's glasses and hoops, Diddy's collar, Jorren's scarf and Diddy's Christmas hat). A pose swaps or moves pieces (eyes shut, a mouth talking, an arm up, a foot lifted, a breath), so a piece changed once changes in every pose; colours go through each hero's own table. `src/art/dolls/index.ts` plays the animations (idle, walk, wave, cast; Diddy wags, sneezes and naps) and opens the mouth while a hero speaks. The files are what the **stitch editor** of the mock-up page exports: paint a piece there, copy the hero as text, and it replaces the file here. Seen from behind: `src/art/backs.ts`.
- **The art board** (`lab.html`, built with `LAB=1`) shows every scene with a progress slider, the animations and the thread kit.
- **The scenes react.** When an island opens, its scene first shows as its printed chart, then is stitched in. The heroes cheer (or hop, seen from behind) at every word found. When nobody plays for 40 seconds, Diddy falls asleep (Zzz). Now and then a balloon with a present drifts across: a tap pops it (a little gift or a joke, `src/ui/Balloon.tsx`). On screens too short to keep the scene above the grid, it slides up as a postcard for each word.
- **Island finales** (`src/ui/IslandFinale.tsx`): with one word left, the band thins to a lone tune. On the last letter the scene comes forward in an embroidery hoop and plays its own over-the-top gag, with a fanfare and fireworks of stitches: Diddy sneezes the last mist out to sea, the carpet's bump launches him to the shelves, every lantern of the port flies off, the grimoire slams shut in a puff of letters, the bards' die lands on a natural twenty, the moon pops out of the bay like a bath duck. A tap skips it. The gags are drawn in each scene under `since('finale')`.

## The story

The main story lives in `src/story/text.ts`.

- the parchment that opens the game and Julien's Christmas letter at the end
- Jorren's six misfired party spells (`SPELLS`) and the bouquet on page 13
- Diddy's six letters about his missing sock (`DIDDY_LETTERS`)
- the chapter card shown when each island opens and the captions of its ending
- the fourteen pages of chapter 11 (`FINALE`). Wrap a found word in `[[mot]]` to stitch it in gold. A test checks each marked word against the answers.

The first five letters appear in the map mailbox after their islands. Each puzzle scene hides a small discovery from Diddy’s investigation (`src/ui/SockTrail.tsx`). On very short screens it moves beside the chapter title. Tapping it counts as a secret and leaves hints, combos and stars alone. The balloons in `src/ui/Balloon.tsx` carry two possible messages per island.

The ink blot from the opening page becomes a star on page 14. Diddy then brings his last note and the striped stocking. His note is now available in the mailbox too. **Ouvrir le parchemin** opens Julien's Christmas letter. Two buttons save local 1440 × 1800 PNGs of the adventure and the illustrated letter (`src/ui/keepsake.ts`). Both use the same embroidery as the game and work offline.

The opening film's lines are in `src/ui/IntroFilm.tsx`.

The pictures are in `src/story/scenes.tsx`. Each one is a small embroidered scene, made from the sprites in `src/art/sprites.ts`, that plays when it appears.

## Title, menu and rewards

The game opens on a title screen at night: a tap opens the book. The first time, the opening film plays (`src/ui/IntroFilm.tsx`), cut on the tavern ballad: in the tavern at the end of the world someone tells a story, her chapters pass by one place every two bars, then the far lands; back in the tavern, Diddy trots in, then Jorren, then Ashaël; they wave by the fire and the title sews itself. A single tap on « Passer » skips the whole film. Options can replay it. The menu stays in the tavern (`src/scenes/taverne.ts`), a nod to a certain magical tavern: a badger asleep on a barrel (who is not always a badger), a blue wizard's hat, a microphone that records everything.

From the menu:

- **Jouer / Continuer**: the first time, the parchment, a one-page guide with a little grid that plays itself, then the map. The full five-step guide remains available from the short guide and the menu.
- **Comment jouer**: the rules again.
- **Souvenirs**: the album of stars and badges (`src/ui/Souvenirs.tsx`).
- **Options** (the gear): music and effects, keyboard mode and layout, replay the opening, reread the parchment, start the voyage again. Starting again clears the islands and the story, and keeps the badges.

Tap the heroes and objects in the tavern for small reactions. Diddy sneezes every fifth pet during a visit. Ten pets across visits earn « Gratouilles ».

Every island awards three stars for finishing without revealing a letter, two for one or two reveals, and one for more. The eighteen badges (six of them secret) are listed in `src/game/badges.ts`. Starting a new voyage keeps them. A full wipe clears them.

### Hidden extras

- The menu tavern collects a parchment, two golden lattés, a lantern, an open grimoire, a die and a tiny hot spring. Jorren wears his scarf after the fourth island. Diddy's stocking appears after the delivery and he wears his Christmas hat after the final letter. The opening film keeps its original costumes. Earned badges preserve the decorations across a new voyage.
- Eighteen stars reveal Julien's note on the map and in Souvenirs. Collecting all eighteen **badges** unlocks a separate curtain call in Souvenirs. The music box plays three themes and all six island arrangements.
- On the last page, choose « Voir l’envers de la broderie » and unfold the scrap of paper. Ashaël's sketch reveals a little five-word crossword that can be reopened from Souvenirs. Its answers refer to Diddy's reports and Jorren's spells. The bonus has its own save, cleared on a new voyage. It adds no stars, badges, gold letters or travel code entries to the six islands.
- Snow falls over the map on December 24 and 25 in the device's local time, unless reduced motion is enabled.

**Help** has two small buttons at the top right of the clue card, under the grid. *Indice* (Diddy's face) is free: Diddy says the word's easier clue (`hint`) in a speech bubble from his mouth in the scene (above the button when the scene is out of sight); a second tap says it again (on a computer the line also stays under the clue). *Lettre* shows −1★ when the next letter costs a star. A confirmation shows the resulting star count before revealing a random letter from those still missing or incorrect. Cancelling leaves the combo and stars intact. A wrong word that is one letter off says « Presque ! »; a second miss on the same word frays the wrong letters (as does every wrong letter in *Mode tout doux*). Words found in a row with no help and no mistake build a combo: « Combo ×2 », « ×3 »… each with a short in-joke of the story (`src/game/combos.ts`), never the same line twice in a row. Any help, even Diddy's free clue, or a wrong word, ends the combo. An answer helped by a hint or a revealed letter cannot start a new combo, even after reloading. « Sans baguette magique » requires finishing a round on this device without either kind of help. A restart clears assistance for that round. Imported stars do not award this badge.

**The phone layout** keeps the embroidery above the grid when space allows. The header includes a speaker that mutes and restores the chosen mix, a settings button and, after a discovery, a book. The book opens a larger reading view of the current or most recently discovered fragment. It pauses the story queue, even on the final word. The last discovery is remembered per island across visits.

**A found word** appears in the clue card for a few seconds. Tapping the fragment or continuing to type brings the next clue back. Help buttons ignore taps briefly to protect against accidental double taps. On a computer the fragment appears as the caption of the framed scene. Badges earned while playing appear as a small tag at the side.

**Typing a whole word** works over the letters already in place: for PORTE with its O already there from another word, typing P-O-R-T-E or P-R-T-E both fill it (the O is "typed over" and glows). Typing a prefilled ending keeps the fragment visible. For a double letter like the S in BOSSE, you can type both letters or just the missing one.

**Starting a grid over**: from the chapter card (a tap on the chapter's name) or, on a finished grid, the « Recommencer » button in the clue card, after a confirmation. A finished island stays finished and keeps its best stars. The Carnet keeps all words discovered on the island, even after restarting a partial grid.

**Starting everything over**: Options has two ways. « Recommencer le voyage » starts the islands and the story again and keeps the souvenirs. « Tout effacer, comme au premier jour » (held two seconds) clears everything this copy of the book keeps: the voyage, badges, postcards and settings, and the IndexedDB copy of the save, which would otherwise bring the old voyage back (`wipeAll` in `src/engine/progress.ts`). It shows the travel code first, as a way back. Moving focus away from the erase button or leaving the tab cancels the hold.

**Souvenirs** also holds each island's **Carnet**: a tap on an island lists the words found with their lines of the story and Diddy's clues, and, once the island is finished, sends its scene as a stitched **postcard** (a PNG, through the share sheet or downloaded). The last page has the **back of the embroidery**, with the credits.

**Travel codes** (`src/game/passcode.ts`) carry completed islands and their stars. Type the two words in Options (« J’ai un code de voyage ») or open the link from « Envoyer ». Both show the islands and stars first. « Reprendre » applies the code, keeping your best stars and any later islands. « Annuler » leaves progress untouched. New codes avoid answers from all seven grids. Older codes containing MIEL or BISCUIT still work.

**Chapter 11** remembers the current page on this device, including Diddy’s delivery and the Christmas letter. Older letter bookmarks still open the letter. The map offers a choice to resume or reread from the beginning. Starting the voyage over clears the bookmark.

## Playing on her iPhone

- **Home screen.** On an iPhone, Safari and a home-screen icon keep separate progress. So on the very first open in Safari, before the film, the book asks to be put on the home screen (it then opens full screen), with « Lire ici, dans Safari » to skip. Once a voyage has begun in Safari, the same help (in Options) warns that the icon starts from zero and shows the travel code to carry over; an icon opened empty offers « Commencé dans Safari ? » to type it.
- **The link.** Sent in a message, the address shows a card: the stitched title and the tavern (`public/og-card.jpg`, tags added at build time). If the book moves to another address, build with `SITE_URL` set to it.
- **Battery.** The screen stays awake while a grid is open, until two minutes pass without a touch: then the phone may go to sleep as usual.
- **Keyboard.** Keys type on touch-down, sink when pressed, and each letter of a word plays the next note of a little scale. Every key wraps a hidden switch: on recent iPhones, tapping a switch gives a small haptic tick, the only one a web page can get. This depends on the iOS version and may do nothing.
- **Clues.** Swipe the clue bar left or right to go to the next or previous clue; a tap on it changes direction. A tap on a square of the word being played, where another word crosses it, swaps to that word (and back). Typing skips letters already found, and arrows skip finished words.
- **An island's ending** fits one screen with no scrolling: the picture takes the room the rest leaves (side by side when the phone is held sideways).
- **Gentle mistakes.** A wrong word shakes and Diddy says so kindly, with no penalty. Only revealed letters cost stars.
- **Screen.** Held sideways, the grid takes the left and the keyboard the right.
- **Grid settings.** Enlarge the grid and drag it to explore. It follows the active cell while the clue and keyboard stay in place. Choose automatic, physical or on-screen keyboard mode and AZERTY (default) or QWERTY. Accents are optional. Type Œ as O followed by E.
- **Comfort** (Options): *Grand texte* for bigger clues, *Mode tout doux* to fray a wrong letter as soon as it is typed, and *Vibrations* for the haptic ticks.
- **Offline and updates.** Let the first online visit finish loading. A waiting update is applied when the map opens.
- **Sharing.** The album and the last page have a "Partager mes étoiles" button: a short text with the stars of each island and the badges, sent with the phone's share sheet (or copied).

## On a computer

From 900 pixels wide and 560 pixels tall, the puzzle shows its chapter's scene framed on the left and the grid in a panel on the right. In automatic mode with a mouse or trackpad, a clickable clue list takes the place of the on-screen keyboard. Arrow keys move through the grid, Space changes direction, Tab and Shift+Tab move between clues. Escape switches Tab to the puzzle controls. Press Escape again to return to the current square. In a dialog, Escape closes it. Enter advances narrative pages. The title shows the whole tavern framed beside the menu.

## Sound

All the sound is made in the browser (`src/audio/`), so there are no audio files:

- `engine.ts`: the audio context, two buses (music, effects) and the instruments;
- `music.ts`: the tavern ballad (tin whistle and lute over a harmonium, an old record crackling under it, in three-four; the opening film is cut on its bars, and it plays on in the menu and the map), the lullaby of the letters and chapter 11, and the older bouncy title theme;
- `sfx.ts`: the effects, named after what happens (keys, words found, hints, stars, badges, Diddy's bark and sneeze, the heroes' babble, the islands' finales and fanfares, the tavern crowd's « ohhh » at a wrong last word…);
- `bands.ts`: each island plays the same ballad with its own band (a music box in the mist, the inn's fireside band, porcelain bells in the port, a harp for the grimoire, the whole session with drums for the bards, chimes over the hot springs). The band grows with the words found, and the letters typed follow the ballad's chords.

- `voice.ts`: **the heroes' voices**, a make-believe French that never says a real word. Every syllable of a line becomes a little round sung note (an ocarina for Jorren, a flute for Ashaël, a « bip » for Diddy) with a soft click or hush for its consonant; the notes keep French rhythm (even syllables, the last one of a phrase held) and its tune (climbing through a phrase, rising at a comma or a question, settling at a full stop), all on a major pentatonic scale, so it always sounds cheerful. A hero says the gist of a line, never the whole page (a dozen syllables at most: the first phrase, kept by its beginning and its end, and the line's own ending, so a question still rises): about a second or two, the text is there to be read. Diddy says his hints and the start of his letters, Ashaël (who writes their adventures) the story lines, the opening of each chapter card and of each island ending, Jorren the opening film, the pages of chapter 11 and the greeting, first line and signature of Julien's two letters. Mouths open and close with the notes, and the music steps back while they talk. Options › « Voix des héros » turns them off.

On iPhone it starts after the first tap and plays even when the phone is on silent. Music, effects and voices can be turned off separately in Options, and the choices are remembered.

## Where things are

| Path | What |
| --- | --- |
| `src/engine/` | Normalising answers, grid layout, play rules, saving progress |
| `src/art/sprites.ts` | The cross-stitch characters and objects, one letter per stitch colour |
| `src/art/dolls/` | The three heroes as pieces and poses (paper dolls), and how they are played |
| `src/art/` | Also: the sewn logo, the living heroes (blink, breathe, react), islands and the fir drawn by rule, badge patches |
| `src/game/badges.ts` | Stars and badges |
| `src/game/share.ts` | The text sent by "Partager mes étoiles" |
| `src/story/` | All the storytelling text, and the animated scenes |
| `src/audio/` | Synthesised music and sound effects |
| `src/ui/` | Title and menu, rules, album, prologue, map, puzzle screen, chapter cards, island endings, chapter 11 |
| `src/styles/app.css` | Base styles, the puzzle screen, the story pages |
| `src/styles/dusk.css` | The dusk look over everything: the night, the accent thread of each island (`.isl-brume`…), the computer layout |
| `src/scenes/` | The living scenes, the frame that shows them, the kit they are painted with |
| `src/game/passcode.ts` | Travel codes |
| `src/game/gold.ts` | The gold thread: its word, and each grid's gold cell |
| `src/ui/IslandFinale.tsx`, `Balloon.tsx`, `EmbroideryBack.tsx`, `postcard.ts` | The island finales, the present balloons, the credits, the postcards |
| `src/offline.ts`, `src/engine/backup.ts` | The service worker's updates, the IndexedDB copy of the save |
| `src/styles/game.css` | Title, menu, rules, album, rewards and transitions |
| `src/ui/PuzzleScreen.tsx` | Coordinates PuzzleBoard, PuzzleKeyboard, PuzzleCards and the layout, activity and story hooks |
| `scripts/layout.ts`, `scripts/validateContent.ts` | Validate the word lists and build the grids from `content/islands.json` |

## Publishing

`.github/workflows/pages.yml` builds the app and puts it on GitHub Pages. It only runs by hand (Actions → *Deploy to GitHub Pages* → *Run workflow*).
GitHub Pages needs either a public repository or a paid plan.
The site is served from `https://<user>.github.io/kaelith/`.
For a different repository name or a custom domain, set `BASE` when building, for example `BASE=/ npm run build`.

Reference photos stay out of the repository. `references/` is ignored on purpose.

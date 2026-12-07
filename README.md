# Chapitre 11

Crosswords for Christmas, from the world of *Les Aventures des Kawaii Wizards*.
There are six islands, each with its own grid. The first four follow her novel (chapters 1 to 3, 4 to 8, 9, then 10 and the epilogue); the last two are new pages, the far lands of chapter 11: the Citadel of Thistles (a summer night at the castle, with the bards and their die) and the Seven Hells (the steaming city, Christmas Eve, the stone bath on the balcony). After the last one comes a short animation that tells the whole story again.

Everything is in French. The app is built for phones, works offline once loaded, and keeps progress in the browser.

## Run it

```sh
npm install
npm run dev        # http://localhost:5173/kaelith/
npm test           # engine and badge tests
npm run build      # type check + production build in dist/
```

To open every island and the ending without solving anything, add `#atelier` to the address (for example `http://localhost:5173/kaelith/#atelier`).
It lasts until the tab is closed.

## Words and clues

The words and clues all live in `content/islands.json`:

```json
{
  "id": "tapis",
  "name": "Le Tapis des Six Charbons",
  "progressLabel": "La bosse grandit",
  "seed": 25,
  "words": [
    {
      "answer": "Latté",
      "clue": "Doré, il brillait de leur propre mana",
      "fragment": "Le vingt-sixième jour du sixième mois, un latté et un café noir. Le temps s’arrondit."
    }
  ]
}
```

- `fragment` is the line of the story that appears when the word is found. It is scrambled in the build like the answers.
- `answer` is written naturally. Accents are ignored in the grid, `Œ` becomes `OE`, and spaces and hyphens are dropped.
  The clue shows the length, such as `(5)` or `(5, 4)` for two words.
- Aim for 6 to 10 words per island. Grids are at most 9 columns wide so they fit a phone.

After any change, run:

```sh
npm run layout            # every island
npm run layout -- perles  # only one island, the others keep their grid
```

This prints each grid so you can check it by eye, then writes `src/data/puzzles.json`, the file the app reads.
If you don't like a grid, change `seed` and run it again. When a seed gives no grid, the script tries the next ones and prints the seed it used.
Answers in `puzzles.json` are scrambled so a curious look at the page source does not give them away.
They are not encrypted, and `content/islands.json` holds them in plain text.

Set `"placeholder": false` once the real words are in. That removes the "version d’essai" notes.

## The look: a living embroidery

Everything is cross-stitched, and everything moves a whole stitch at a time, like stop-motion embroidery. One thread kit (`src/art/palette.ts`) for the whole book: lofi at dusk, deep indigos, dusty roses, warm lamp light against the cool night.

- **Living scenes** (`src/scenes/`): one place per island, plus the tavern of the opening and the menu. Each is a chart of stitches painted once (`Grid` in `src/art/grid.ts`), then a few things that move on clocks that never line up. Each shows its island's progress in its own way: the mist lifts, the carpet's bump grows, the lanterns light up, the grimoire fills, the die turns towards twenty, the moon rises. Each has little secrets to touch (the `hits` list at the bottom of each file).
- `src/scenes/LivingView.tsx` frames a scene in any box: on a phone it comes close on the heroes (`focus`), on a computer it shows the whole place. It rests when hidden, and holds still for people who asked their device for less motion.
- **The heroes** are animated frame by frame (`src/art/heroFrames.ts`, `src/art/actor.ts`): walk, idle, blink, wave, cast; Diddy trots, wags and sneezes. Seen from behind: `src/art/backs.ts`.
- **The art board** (`lab.html`, built with `LAB=1`) shows every scene with a progress slider, the animations and the thread kit.

## The story

Everything else that is told lives in `src/story/text.ts`:

- the parchment that opens the game and Jorren's Christmas letter at the end;
- the chapter card shown when each island opens;
- the captions of each island's ending;
- the fourteen pages of chapter 11 (each on a living scene, its progress telling the time passing).

The opening film's lines are in `src/ui/IntroFilm.tsx`.

The pictures are in `src/story/scenes.tsx`. Each one is a small embroidered scene, made from the sprites in `src/art/sprites.ts`, that plays when it appears.

## Title, menu and rewards

The game opens on a title screen at night: a tap opens the book. The first time, the opening film plays (`src/ui/IntroFilm.tsx`), cut on the tavern ballad: in the tavern at the end of the world someone tells a story, her chapters pass by one place every two bars, then the far lands; back in the tavern, Diddy trots in, then Jorren, then Ashaël; they wave by the fire and the title sews itself. It can be skipped, and replayed from Options. The menu stays in the tavern (`src/scenes/taverne.ts`), a nod to a certain magical tavern: a badger asleep on a barrel (who is not always a badger), a blue wizard's hat, a microphone that records everything.

From the menu:

- **Jouer / Continuer**: the first time, the parchment, then the rules (`src/ui/HowTo.tsx`, a little grid that plays itself), then the map.
- **Comment jouer**: the rules again.
- **Souvenirs**: the album of stars and badges (`src/ui/Souvenirs.tsx`).
- **Options** (the gear): music and effects, replay the opening, reread the parchment, start the voyage again. Starting again clears the islands and the story, and keeps the badges.

The three heroes in the tavern can be tapped (they wave and talk; pet Diddy five times), and so can the fire, the window (a shooting star), the fir, the gifts, the badger, the hat, the microphone and the mugs. Each island gives up to three stars: three without help, two with one or two hints, one with more. The fifteen badges are listed in `src/game/badges.ts`; each one is a test on the save, so they are worked out again on every change and can never be lost.

**Travel codes** (`src/game/passcode.ts`): at the end of each island, two words to write down (like `NEIGE · HIBOU`). Typed in Options (« J’ai un code de voyage ») on another phone or computer, they bring the voyage back: the islands finished so far, with their stars. The words are never crossword answers.

## Playing on her iPhone

- **Home screen.** On an iPhone in Safari, before the voyage starts, a chip on the menu explains how to put the book on the home screen (it then opens full screen). The same help is in Options. Do it before playing: Safari and the home-screen icon do not share their progress.
- **Keyboard.** Keys type on touch-down, sink when pressed, and each letter of a word plays the next note of a little scale. Every key wraps a hidden switch: on recent iPhones, tapping a switch gives a small haptic tick, the only one a web page can get. This depends on the iOS version and may do nothing.
- **Clues.** Swipe the clue bar left or right to go to the next or previous clue; a tap still changes direction. Typing skips letters already found, and arrows skip finished words.
- **Gentle mistakes.** A wrong word shakes and Diddy says so kindly, with no penalty. Only hints cost stars.
- **Screen.** The screen stays awake while a grid is open.
- **Sharing.** The album and the last page have a "Partager mes étoiles" button: a short text with the stars of each island and the badges, sent with the phone's share sheet (or copied).

## On a computer

From 900 pixels wide, the puzzle shows its chapter's scene framed on the left and the grid in a panel on the right. With a mouse or trackpad, the keyboard on screen gives way to the list of all the clues (a click goes to the word); the computer's keyboard types (Space turns the direction, Tab goes to the next clue). The title shows the whole tavern framed beside the menu.

## Sound

All the sound is made in the browser (`src/audio/`), so there are no audio files:

- `engine.ts`: the audio context, two buses (music, effects) and the instruments;
- `music.ts`: the tavern ballad (tin whistle and lute over a harmonium, an old record crackling under it, in three-four; the opening film is cut on its bars, and it plays on in the menu and the map), the lullaby of the letters and chapter 11, and the older bouncy title theme;
- `sfx.ts`: the effects, named after what happens (keys, words found, hints, stars, badges, Diddy's bark and sneeze…).

On iPhone it starts after the first tap and plays even when the phone is on silent. Music and effects can be turned off separately in Options, and the choice is remembered.

## Where things are

| Path | What |
| --- | --- |
| `src/engine/` | Normalising answers, grid layout, play rules, saving progress |
| `src/art/sprites.ts` | The cross-stitch characters and objects, one letter per stitch colour |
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
| `src/styles/game.css` | Title, menu, rules, album, rewards and transitions |
| `scripts/layout.ts` | Builds the grids from `content/islands.json` |

## Publishing

`.github/workflows/pages.yml` builds the app and puts it on GitHub Pages. It only runs by hand (Actions → *Deploy to GitHub Pages* → *Run workflow*).
GitHub Pages needs either a public repository or a paid plan.
The site is served from `https://<user>.github.io/kaelith/`.
For a different repository name or a custom domain, set `BASE` when building, for example `BASE=/ npm run build`.

Reference photos stay out of the repository. `references/` is ignored on purpose.

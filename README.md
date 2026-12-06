# Chapitre 11

Crosswords for Christmas, from the world of *Les Aventures des Kawaii Wizards*.
There are three islands, each with its own grid. After the last one comes a short animation that tells the whole story again.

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

## The story

Everything else that is told lives in `src/story/text.ts`:

- the parchment that opens the game and Jorren's Christmas letter at the end;
- the chapter card shown when each island opens;
- the captions of each island's ending;
- the twelve pages of chapter 11.

The pictures are in `src/story/scenes.tsx`. Each one is a small embroidered scene, made from the sprites in `src/art/sprites.ts`, that plays when it appears.

## Title, menu and rewards

The game opens on a title screen at night: a tap opens the book. The first time, a short opening plays, timed on the music: the floating island rises, Ashaël, Jorren and Diddy pop in, and the title is sewn stitch by stitch (`src/ui/Title.tsx`). It can be skipped, and replayed from Options.

From the menu:

- **Jouer / Continuer**: the first time, the parchment, then the rules (`src/ui/HowTo.tsx`, a little grid that plays itself), then the map.
- **Comment jouer**: the rules again.
- **Souvenirs**: the album of stars and badges (`src/ui/Souvenirs.tsx`).
- **Options** (the gear): music and effects, replay the opening, reread the parchment, start the voyage again. Starting again clears the islands and the story, and keeps the badges.

The three heroes on the title screen can be tapped. Each island gives up to three stars: three without help, two with one or two hints, one with more. The twelve badges are listed in `src/game/badges.ts`; each one is a test on the save, so they are worked out again on every change and can never be lost.

## Sound

All the sound is made in the browser (`src/audio/`), so there are no audio files:

- `engine.ts`: the audio context, two buses (music, effects) and the instruments;
- `music.ts`: the title theme (a bouncy tune for marimba and music box, with a short intro the opening is timed on) and the lullaby played during the letters and chapter 11;
- `sfx.ts`: the effects, named after what happens (keys, words found, hints, stars, badges, Diddy's bark and sneeze…).

On iPhone it starts after the first tap and plays even when the phone is on silent. Music and effects can be turned off separately in Options, and the choice is remembered.

## Where things are

| Path | What |
| --- | --- |
| `src/engine/` | Normalising answers, grid layout, play rules, saving progress |
| `src/art/sprites.ts` | The cross-stitch characters and objects, one letter per stitch colour |
| `src/art/` | Also: the sewn logo, the living heroes (blink, breathe, react), islands and the fir drawn by rule, badge patches |
| `src/game/badges.ts` | Stars and badges |
| `src/story/` | All the storytelling text, and the animated scenes |
| `src/audio/` | Synthesised music and sound effects |
| `src/ui/` | Title and menu, rules, album, prologue, map, puzzle screen, chapter cards, island endings, chapter 11 |
| `src/styles/app.css` | The three island themes (`.theme-tapis`, `.theme-perles`, `.theme-grimoire`) |
| `src/styles/game.css` | Title, menu, rules, album, rewards and transitions |
| `scripts/layout.ts` | Builds the grids from `content/islands.json` |

## Publishing

`.github/workflows/pages.yml` builds the app and puts it on GitHub Pages. It only runs by hand (Actions → *Deploy to GitHub Pages* → *Run workflow*).
GitHub Pages needs either a public repository or a paid plan.
The site is served from `https://<user>.github.io/kaelith/`.
For a different repository name or a custom domain, set `BASE` when building, for example `BASE=/ npm run build`.

Reference photos stay out of the repository. `references/` is ignored on purpose.

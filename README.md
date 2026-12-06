# Chapitre 11

Crosswords for Christmas, from the world of *Les Aventures des Kawaii Wizards*.
There are three islands, each with its own grid. After the last one comes a short animation that tells the whole story again.

Everything is in French. The app is built for phones, works offline once loaded, and keeps progress in the browser.

## Run it

```sh
npm install
npm run dev        # http://localhost:5173/kaelith/
npm test           # engine tests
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

## Sound

All the sound is made in the browser by `src/audio/sound.ts`, so there are no audio files:

- a music-box lullaby, played during the first letter and chapter 11;
- small effects for keys, words found, hints, page turns, the wind and Diddy's flight.

On iPhone it starts after the first tap and plays even when the phone is on silent. The speaker button turns it off, and the choice is remembered.

## Where things are

| Path | What |
| --- | --- |
| `src/engine/` | Normalising answers, grid layout, play rules, saving progress |
| `src/art/sprites.ts` | The cross-stitch characters and objects, one letter per stitch colour |
| `src/story/` | All the storytelling text, and the animated scenes |
| `src/audio/` | Synthesised music and sound effects |
| `src/ui/` | Intro, prologue, map, puzzle screen, chapter cards, island endings, chapter 11 |
| `src/styles/app.css` | The three island themes (`.theme-tapis`, `.theme-perles`, `.theme-grimoire`) |
| `scripts/layout.ts` | Builds the grids from `content/islands.json` |

## Publishing

`.github/workflows/pages.yml` builds the app and puts it on GitHub Pages. It only runs by hand (Actions → *Deploy to GitHub Pages* → *Run workflow*).
GitHub Pages needs either a public repository or a paid plan.
The site is served from `https://<user>.github.io/kaelith/`.
For a different repository name or a custom domain, set `BASE` when building, for example `BASE=/ npm run build`.

Reference photos stay out of the repository. `references/` is ignored on purpose.

# Puzzle Planet

A puzzle game for iPhone and iPad. It runs in Safari, works offline, and has no ads, accounts or tracking.
Everything a player does stays on their own device.

Play: https://rsiuasia.github.io/puzzle-planet/

To install it, open the page in Safari, tap Share, then **Add to Home Screen**.

## Update the game

1. Change the files.
2. If you added, renamed or removed a file, run `node tools/list-files.mjs`. It updates `files.js`, the list of files kept for offline play, and the list of code files in `index.html`.
3. Raise `VERSION` at the top of `sw.js`. Without this, devices keep the old game.
4. Run `node tools/validate.mjs`. It must say "All good."
5. Push to `main`. GitHub Pages puts it live in a minute or two.

A device downloads the new version in the background and starts using it at "Who's flying today?", never during a puzzle.

## Add a country

Add it to `countries` in `content/countries.json`: name, continent, cost (about 10 coins for every 1,000 km from home), 4 places with a story each, and one question (`ask`).
`since: 1889` asks how many years ago that was. `from` and `to` ask how far apart two numbers are.
Put the pictures in `art/`, the Chinese texts in `js/i18n.zh.js`, then follow the steps above.

## Add a friend story

Add it to `data/friends.json`. Every text is a pair: English, then traditional Chinese. `feeling` is `sad`, `angry`, `scared`, `sick`, `left` (left out), `long` (sad for many days) or `gift` (giving something up).
A story has 3 questions (`kind: true` for the kind ones) and 4 ways to help (`ok: true` for the ones that help). `back` is what the friend says later when helping in return, and `talk` is the question for grown-ups.
The small pictures are in `js/world/friends.art.js`, or use the name of a picture in `art/`. Then follow the steps above.

## Levels and questions

A level is 3 puzzles. The game keeps a list of the questions each player has had (`js/games/fresh.js`), so a question does not come back.
`node tools/validate.mjs fresh` plays all 30 levels of every game and fails if a question comes twice.

## More pictures for the question games

The newer things are drawn by code in `tools/art3d/objects.js`; `render.mjs` explains how to make them again.
Put a new 256 x 256 `.webp` in `art/`, give it a name in `js/names.js` and `js/i18n.zh.js`, and tags in `data/lineup.json`.
Then add it to the lists at the top of the game files in `js/games/` and follow the steps above.

## Where things are

| Folder | What is in it |
| --- | --- |
| `js/games/` | One maker (`*.gen.js`) and one screen for each game |
| `js/world/` | Players, star map, levels, Grown-ups |
| `js/i18n.js`, `js/i18n.zh.js` | The language: English words are the keys, traditional Chinese is in the second file |
| `js/store.js` | Saving, backup and restore |
| `content/`, `data/` | Country facts, friend stories, picture facts |
| `art/`, `icons/`, `fonts/` | Pictures, app icons and the Fredoka font (license in the folder) |
| `tools/` | Checks to run on a computer. The game does not use them. |

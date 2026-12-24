# Puzzle Planet

A puzzle game for iPhone and iPad. It runs in Safari, works offline, and has no ads, accounts or tracking.
Everything a player does stays on their own device.

Play: https://rsiuasia.github.io/puzzle-planet/

To install it, open the page in Safari, tap Share, then **Add to Home Screen**.

## Update the game

1. Change the files.
2. If you added, renamed or removed a file, run `node tools/list-files.mjs`. It updates `files.js`, the list of files kept for offline play.
3. Raise `VERSION` at the top of `sw.js`. Without this, devices keep the old game.
4. Run `node tools/validate.mjs`. It must say "All good."
5. Push to `main`. GitHub Pages puts it live in a minute or two.

A device downloads the new version in the background and starts using it at "Who's flying today?", never during a puzzle.

## Add a country

Add it to `countries` in `content/countries.json`: name, continent, cost (about 10 coins for every 1,000 km from home), 4 places with a story each, and one question (`ask`).
`since: 1889` asks how many years ago that was. `from` and `to` ask how far apart two numbers are.
Put the pictures in `art/`, the Chinese texts in `js/i18n.zh.js`, then follow the steps above.

## Where things are

| Folder | What is in it |
| --- | --- |
| `js/games/` | One maker (`*.gen.js`) and one screen for each game |
| `js/world/` | Players, star map, levels, Grown-ups |
| `js/i18n.js`, `js/i18n.zh.js` | The language: English words are the keys, traditional Chinese is in the second file |
| `js/store.js` | Saving, backup and restore |
| `content/` | Country facts |
| `art/`, `icons/`, `fonts/` | Pictures, app icons and the Fredoka font (license in the folder) |
| `tools/` | Checks to run on a computer. The game does not use them. |

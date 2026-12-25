# cat-control

A browser extension that blocks distracting websites, enforced by a pixel cat called Rory.

You set a timer and pick the sites you waste time on. If you open one anyway, Rory wrecks the page
(or steals your cursor) and you end up in her room instead.

## What it does

- Focus timer from 1 minute to 12 hours
- Quick block list, plus any site you type in
- Four ways of stopping you: clawing the page up, slapping the letters off, pushing it off the
  screen, or taking your cursor
- Ending early means solving a puzzle, and you only get one hint
- Hides just the distracting bits of YouTube, Instagram, X and Reddit if you don\x27t want to block
  the whole site
- Streaks and history
- Seven cats, a name of your choice, and light and dark themes

Rory also sits in the corner of normal pages. You can drag her around and resize her.

## Install

You need Node 20 or newer, and Chrome or Edge 123 or newer.

1. Download the repo and run `npm install` and `npm run build`
2. Open `chrome://extensions` and turn on Developer mode
3. Click Load unpacked and pick the `dist` folder

## Permissions

It asks to read and change data on all sites because Rory appears on every page and has to spot
blocked ones. When she wrecks a page she uses a screenshot of it, which stays in memory and gets
deleted straight after. Everything is stored on your computer and nothing is sent anywhere.

## Layout

- `src/rory` is the cat\x27s art and animation
- `src/pet` is how she behaves and gets drawn
- `src/content` is what runs on web pages
- `src/background` is sessions and blocking
- `src/popup` is the toolbar popup
- `src/block` is the blocked page, her room and the puzzle screen
- `src/puzzles` makes the puzzles
- `src/hide` hides parts of sites, one file per site
- `src/stats` is the history page
- `src/shared` is state, storage and wording

`npm test` runs the tests.

## Art

I\x27m an independent coder with realistically zero art skills, so the art in this project was made
with AI. I know it would be better to use other means, but this is a small project and a proof of
concept for myself, so this is what I\x27m using for now. If people end up really liking it, I\x27d be
very open to replacing it with work from actual artists. If that\x27s you, open an issue.

## Credits

- Cat naps is a version of Star Battle, which LinkedIn\x27s Queens is also based on
- Box jam is a version of Rush Hour
- Hiding feeds was inspired by Unhook and News Feed Eradicator, and streaks by focus apps such as
  Forest
- [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) for the pixel font, under the SIL
  Open Font License, which the build copies to `dist/fonts/LICENSE.txt`
- Built with TypeScript, esbuild, Vitest, ESLint and Prettier

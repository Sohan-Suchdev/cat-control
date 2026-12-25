# cat-control

A focus-timer website blocker with a pet. Rory is a pixel cat who lives in the corner of every
web page, and during a focus session she takes your blocked sites personally.

## What she does

- **Keeps you company.** Sits, grooms, dozes off. Drag her anywhere and resize her with the small
  square that appears on hover. She stays put across tabs.
- **Guards your session.** Pick a length on the dial in the toolbar popup, tap the usual
  suspects or type your own, press Start. Sites can be added during a session but not removed.
- **Deals with visits.** A blocked site shows for about a second, muted, then she claws the page to
  ribbons, swats every letter off it or shoves it over the edge, and you are left in her room. Or
  she skips all that and steals your cursor (Esc always gets it back).
- **Slaps search boxes.** Type a blocked site's name into one and she will remove it.
- **Makes quitting awkward.** The only way to end early is to solve a puzzle, Cat naps or Box jam,
  new every time, with two hints.

## Build and load

Needs Node 20 or newer.

```sh
npm install
npm run build     # or: npm run watch
npm run check     # types, lint, formatting, tests
```

In Chrome or Edge, open `chrome://extensions`, turn on Developer mode, choose **Load unpacked**
and pick `dist/`. Reload any tabs that were already open.

## Permissions

| Permission             | Why                                                                 |
| ---------------------- | ------------------------------------------------------------------- |
| `storage`              | Her position, the site list and the session                         |
| `scripting`            | Adding her to open tabs, and reading where a blocked page's text is |
| `alarms`               | Ending a session on time                                            |
| Access to all websites | Drawing her on pages, noticing blocked visits and picturing them    |

Access has to be `<all_urls>`: Chrome only lets an extension take a picture of the visible tab with
that, or after a click on its icon.

To animate a blocked page she takes one picture of it and notes where its letters and images are.
Both are held in memory until her room opens, then deleted. Nothing is written to disk or sent
anywhere, and typed text is never read. What you type in a search box is checked for blocked names
on your own machine and never stored.

## Layout

```
src/rory/        the cat: rig, coat, poses and animations (no DOM or browser APIs)
src/pet/         behaviour, canvas and speech bubble
src/content/     the corner cat and the search box slap
src/background/  session state, and what happens to a blocked tab
src/popup/       dial and block list
src/block/       her room, the four moves, the puzzle boards and the finish screen
src/puzzles/     the two puzzle generators
src/shared/      state, blocklist, everything she says, position and storage
```

## Limits

- She cannot reach the browser's own address bar, new tab page or built-in pages.
- The blocked site does load for a moment, so it can see the visit.
- A tab opened in the background, or left before the second is up, goes to her room with no show.
- With reduced motion switched on there is no show, only her room.
- Embedded players on other sites are not blocked, only visits to the site itself.
- Private windows need "Allow in Incognito" switched on for the extension.

The pixel font is [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) (SIL Open Font
License), bundled with the extension.

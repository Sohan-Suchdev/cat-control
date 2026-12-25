# cat-control

A focus-timer website blocker with a pet. Rory is a pixel cat who lives in the corner of every
web page, and during a focus session she takes your blocked sites personally.

## What she does

- **Keeps you company.** Sits, grooms, dozes off. Drag her anywhere and resize her with the small
  square that appears on hover. She stays put across tabs.
- **Guards your session.** Turn the dial in the toolbar popup, or type a length in the middle of
  it (`90`, `1h 30m`, `1:30`, `2.5h`; from a minute to twelve hours). Tap the usual suspects or
  type your own, press Start. Sites can be added during a session but not removed.
- **Deals with visits.** A blocked site shows for about a second, muted, then she claws the page to
  ribbons, swats every letter off it or shoves it over the edge, and you are left in her room. Or
  she skips all that and steals your cursor (Esc always gets it back).
- **Slaps search boxes.** Type a blocked site's name into one and she will remove it.
- **Makes quitting awkward.** The only way to end early is to solve a puzzle, Cat naps or Box jam,
  new every time, with one hint.
- **Has a room in your new tab.** She naps, washes and strolls about under a clock, with a search
  box that uses your browser's own search engine, and a button to start a session.
- **Comes in seven coats.** Tortoiseshell, ginger, grey, black, tuxedo, calico or siamese.
- **Answers to your name for her.** She is Rory until you type something else beside the coats.
- **Keeps a notebook.** Streaks, the last seven days, the sites that tempted you most and totals,
  on a page you open from the popup or the finish screen. A streak is days in a row with at least
  one finished session.
- **Remembers.** Now and then she mentions how often you have tried a site today, or how your
  streak is going. Only true things, and not every time.
- **Hides the distracting parts.** For sites you do not block outright: YouTube Shorts, home
  recommendations, up next and comments, Instagram Reels and Explore, the For you and trending
  parts of X, and the Reddit home and popular feeds. Each has its own switch, all off to begin
  with, applied during sessions or always.
- **Keeps the lights how you like.** Auto, Light or Dark; in the dark her room turns to evening.

## Build and load

Needs Node 20 or newer.

```sh
npm install
npm run build     # or: npm run watch
npm run check     # types, lint, formatting, tests
```

In Chrome or Edge (version 123 or newer), open `chrome://extensions`, turn on Developer mode, choose **Load unpacked**
and pick `dist/`. Reload any tabs that were already open.

## Permissions

| Permission             | Why                                                                 |
| ---------------------- | ------------------------------------------------------------------- |
| `storage`              | Her position, coat and name, settings, the session and the history  |
| `scripting`            | Adding her to open tabs, and reading where a blocked page's text is |
| `alarms`               | Ending a session on time                                            |
| `search`               | Handing the new tab search to your default search engine            |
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
src/newtab/      the new tab page
src/puzzles/     the two puzzle generators
src/hide/        what to hide on YouTube, Instagram, X and Reddit, one data file per site
src/stats/       the notebook page
src/shared/      state, blocklist, history, everything she says, position and storage
```

## History

Kept in the browser on your own computer for about a year and never sent anywhere. It holds counts
for each day: minutes focused, sessions finished or ended early, cursors caught, and blocked visits
for each site. **Clear history** on the notebook page removes it.

## Limits

- She cannot reach the browser's own address bar or built-in pages. The new tab page is replaced
  with her room, and the browser may ask you to confirm that.
- The blocked site does load for a moment, so it can see the visit.
- A tab opened in the background, or left before the second is up, goes to her room with no show.
- With reduced motion switched on there is no show, only her room.
- Embedded players on other sites are not blocked, only visits to the site itself.
- Private windows need "Allow in Incognito" switched on for the extension.
- Hiding parts of a site depends on how that site builds its pages. When a site changes, a switch
  can stop working until its file in `src/hide/` is updated; the page itself is left alone. The
  YouTube rules have been tried on the real site signed out. The Instagram, X and Reddit rules have
  not been tried on the real sites.

Hiding feeds is a well-trodden idea, with [Unhook](https://unhook.app/) for YouTube and News Feed
Eradicator among the known extensions; streaks are familiar from focus apps such as Forest. The
rules and code here are written for this extension.

The pixel font is [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) (SIL Open Font
License), bundled with the extension.

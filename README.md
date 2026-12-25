# cat-control

A focus-timer website blocker with a pet. Rory is a pixel cat who lives in the corner of every
web page, and during a focus session she takes your blocked sites personally.

## What she does

- **Keeps you company.** Sits, grooms, dozes off. Drag her anywhere and resize her with the small
  square that appears on hover. She stays put across tabs.
- **Guards your session.** Pick a length on the dial in the toolbar popup, list the sites, press
  Start. Sites can be added during a session but not removed.
- **Deals with visits.** A blocked site never loads. Instead she swats its name off the page,
  claws the page to ribbons, steals your cursor, or pushes the tab off the window (and really
  closes it). Esc always frees the cursor.
- **Slaps search boxes.** Type a blocked site's name into one and she will remove it.
- **Makes quitting awkward.** Ending early takes some pleading and then catching her three times.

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

| Permission                             | Why                                                    |
| -------------------------------------- | ------------------------------------------------------ |
| `storage`                              | Her position, the site list and the session            |
| `scripting`                            | Adding her to tabs already open when you install       |
| `alarms`                               | Ending a session on time                               |
| `declarativeNetRequestWithHostAccess`  | Redirecting blocked sites before they load             |
| Access to all `http` and `https` sites | Drawing her on pages and blocking whichever you choose |

Nothing is sent anywhere. What you type is checked for blocked names on your own machine and never
stored.

## Layout

```
src/rory/        the cat: rig, coat, poses and animations (no DOM or browser APIs)
src/pet/         behaviour, canvas and speech bubble
src/content/     the corner cat and the search box slap
src/background/  session state and blocking
src/popup/       dial and site list
src/block/       the block page, its moves, the quit game and finish screen
src/shared/      state, blocklist, position and storage
```

## Limits

- She cannot reach the browser's own address bar, new tab page or built-in pages.
- Embedded players on other sites are not blocked, only visits to the site itself.
- Private windows need "Allow in Incognito" switched on for the extension.

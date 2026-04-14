# Friend Bill Splitter

## What It Is

`index.html` is a local-only bill splitter for friends. It stores the active group and expenses in browser `localStorage`; no backend, accounts, analytics, or external APIs are used.

## Files

| File | Purpose |
|---|---|
| `index.html` | App structure and script/style references |
| `styles.css` | Responsive layout and visual styling |
| `app.js` | DOM events, validation, rendering, and `localStorage` |
| `splitter.js` | Pure calculation module used by browser and tests |
| `tests/splitter.test.js` | Node tests for split and settlement math |
| `assets/split-evenly.png` | Local raster header image |

## Verification

Run:

```powershell
node tests\splitter.test.js
node --check splitter.js
node --check app.js
```

Open `index.html` directly in a browser to use the app.

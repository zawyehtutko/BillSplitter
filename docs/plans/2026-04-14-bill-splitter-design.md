# Friend Bill Splitter Design

## Goal

Build a local-only web app for splitting bills between friends on desktop and mobile devices.

## Scope

- Add, edit through reset, and remove friends from the active group.
- Add expenses with a description, payer, amount, and selected participants.
- Calculate total spend, per-person paid/share/balance, and a simplified settlement list.
- Persist the current group in browser `localStorage`.
- Validate names, amounts, payer selection, and participant selection before saving.
- Provide an explicit reset path for clearing local data.

## Architecture

The app is a static browser app made of `index.html`, `styles.css`, `splitter.js`, and `app.js`. `splitter.js` owns pure bill-splitting logic so it can be tested with Node. `app.js` owns DOM rendering, form handling, validation, and `localStorage`.

No backend, accounts, sharing links, analytics, external storage, or third-party packages are included in this version.

## UX

The first screen is the tool itself. On mobile, forms and results stack vertically with large controls and stable rows. On desktop, entry forms sit beside the summary so a group can be managed without scrolling through a stretched mobile layout.

## Error Handling

Validation errors appear inline near the relevant form. Corrupt or missing saved data falls back to an empty group. Reset requires confirmation before data is removed.

## Testing

The calculation module is covered by a Node test script. Browser behavior is verified with syntax checks and manual static-file inspection.

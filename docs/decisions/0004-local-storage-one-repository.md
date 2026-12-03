# 0004 Saved data goes through one storage layer

Status: accepted
Date: 2026-11-25
Kind: technical
Replaces: none

## Context
Written down on 2026-12-03 from the old rules file (sections 2 to 4) and `BLUEPRINT.md` section 3. Several New Tabs, the Side
Panel and the background worker can all write at the same time.

## Decision
- Saved data lives in `chrome.storage.local` through WXT storage. Keys start with `local:`.
- Pictures (page previews, wallpaper) live in IndexedDB, the browser's larger local database.
- `chrome.storage.sync` is never used. Its size limits would break a user's library.
- Screens read and write only through `src/lib/storage/repo.ts`. Every write runs inside one lock (`src/lib/storage/storage-lock.ts`), and writes that belong together are saved together.
- Zustand holds screen state only. It is never a second home for saved data.
- A save that fails is always shown to the user (`src/lib/storage/write-errors.ts`).

## Consequences
Easier: no lost edits between tabs, and one place to change for a future export.
Harder: a new kind of saved data needs a function in the storage layer first.
Known exceptions today: custom sounds (`src/lib/audio/custom-sfx-store.ts`, row 7 in [ideas](../ideas.md)), and the
emergency backup (`src/lib/import-export/panic-backup.ts`), which reads storage directly on purpose because it runs when the app has crashed.

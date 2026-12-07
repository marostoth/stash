# Check for updates and backup test — 2026-12-07

Frozen record (`docs/reviews.md`). Version 1.35.0, branch `docs/handoff-after-17`.

## Check for updates
**Scope:** `pnpm outdated`, `pnpm audit`, `pnpm licenses list`, and `npm view` for the release
date, last update and licence of each direct add-on. Our limits: a version at least 7 days old, and
MIT, Apache-2.0, BSD or ISC.

**Must fix:** none. `pnpm audit`: no known holes.

**Should fix**
1. Three add-ons deep in the tree have a licence outside our list, so they need the owner's yes:
   `lightningcss` (MPL-2.0; a build tool under Tailwind and Vite, not shipped in the extension),
   `tslib` (0BSD; shipped, through Radix), `graceful-fs` (BlueOak-1.0.0; build only). 0BSD and
   BlueOak are permissive, like MIT. MPL-2.0 asks us to share changes only if we edit its own
   files, which we never do. Fix: the owner says yes; replacing them would mean replacing Tailwind,
   Vite or Radix.

**Could fix** (small updates; none fixes a hole)
1. Old enough now: `vitest` 5.1.2, `@types/react` 19.3.3. Small, safe updates.
2. Too new for our 7-day rule (released 2026-12-01 to 2026-12-05): `@biomejs/biome` 2.6.10, the
   four Radix packages, `@vitejs/plugin-react` 6.3.1, `tailwind-merge` 3.7.3, `vite` 8.4.1,
   `lucide-react` 1.88.0. Update after 2026-12-12.
3. Big updates: `motion` 15 (released 2026-12-04, too new; a new main version, so animation code
   may need changes: about one session). `unimport` 7: stays at 6, because WXT 0.21.5 uses 6.

**Looked after:** every direct add-on had a release in the last 4 months, except
`class-variance-authority` (last 2024-11; small and finished, still fine).

**Not checked:** the release notes of `motion` 15 in detail; add-ons used only by other add-ons,
for whether they are still looked after.

**Verdict:** OK to go on.

## Backup test
**Scope:** the newest backup, `stash-backup-2026-12-03.json` (the owner's own export, 69 KB), was
restored with Stash's own restore code (`validateExportBundle`, then `stashRepo.restoreBundle`
with "replace") into a separate, empty fake browser storage in a one-off test. Never into the real
data. Then it was exported again and compared with the file.

**Result:** the restore worked in 18 ms. 2 Spaces, 11 collections, 103 links (1 note, 2 starred,
20 with a price) and the theme came back. No link was lost, and no field changed (only the order
numbers were not compared). The file has no rules and no custom themes, so those were not tested
with real data (the unit tests cover them).

**Must fix, should fix, could fix:** none.

**Not checked:** the import screen in Chrome (Settings, Backup & Import), the emergency backup,
and a backup made after 2026-12-03.

**Verdict:** OK to go on.

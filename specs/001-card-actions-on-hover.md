# Spec 001 — Card actions show when you point at the card

- **Status:** `built`
- **Date:** 2026-12-05 (approved: 2026-12-05, built: 2026-12-05)
- **Area:** Collections and cards
- **Follows decisions:** [0010 Calm by default](../docs/decisions/0010-calm-by-default.md)
- **Closes ideas:** 23
- **Changes the rules of:** none
- **Planned size:** 1 session (actual: 1)

## Before approval
- **Owner's answers:**
  - Card hover, or an always-on ⋯ button on each card? Card hover (2026-12-05).
- **Assumed:**
  - Note cards keep right-click to open the note editor. A note has no web address, so Chrome's menu gives nothing useful there.
  - Collection header tools stay as they are. They already show when you point at the header row, press Tab, or use a touch screen.
  - Keyboard Tab stops on cards stay as they are. That is screen finding 3, a separate fix.
- **Clashes:** No clashes. The actions stay hidden at rest, so the calm look of decision 0010 stays.
  This spec changes one row in `docs/ui.md` (Quick Edit, "Reached from"). Your **approve** is the yes for that change.

## 0. Already exists?
- Searched: `docs/features.md` ("Card actions", "card drawer", "Quick Edit", "hover", "right-click"), `specs/` (none yet), `docs/ideas.md`, unmerged branches (none), the code.
- Found: the card action drawer (`src/components/workbench/card-action-drawer.tsx`). Edit, Done and Delete slide out only when the pointer is within 52 px of the star corner.
  Right-click on a link card and on a Details row opens Quick Edit (`src/hooks/use-link-card-actions.ts`, `details-row.tsx`).
  This spec extends the drawer: it opens from anywhere on the card.

## 1. Goal
Users find Edit, Done and Delete without searching for a small corner.
Right-click on a link gives Chrome's own menu again ("Open link in new tab", "Copy link address").

## 2. Out of scope
- An always-on ⋯ button on cards.
- Changes to collection header tools, note cards, keyboard Tab stops or touch screens.

## 4. Data changes
None.

## 4b. Screens
- **Board** and **Details view** (rows in `docs/ui.md`).
- `docs/ui.md`, Quick Edit row, "Reached from": "pencil or right-click on a card" becomes "pencil on a card".
- Sketch of a card under the pointer (the same tiles as today):
  ```text
  [ favicon  Title          [✓][✎][★] ]
  [ example.com                   [🗑] ]
  ```
- Kit: no new parts. The tooltip "Quick edit (or right-click the card)" becomes "Quick edit".
- The tour step and the feature list say "point at a card" and no longer name right-click for edit.
- Empty, loading and error states: no change.

## 5. Acceptance checks
- [x] Given the feature list, when Quick Edit's ways in are read, then the pencil on a card is there and "Right-click a card" is not.
- [x] Given the tour, when the card step is read, then it says to point at a card, and it does not name right-click or the star corner.
- [x] Hover, right-click and motion are checked by hand in Chrome (project rule: no screen or drag tests). See section 6.

## 6. Owner walkthrough
- [x] Run `pnpm dev` and open a new tab in Chrome.
- [x] Point at the middle of a link card. Done, Edit and Delete slide out from the star corner.
- [x] Move the pointer off the card. The buttons slide back.
- [x] Rest on a card. The hover preview still shows.
- [x] Right-click a link card. Chrome's menu shows "Open link in new tab" and "Copy link address".
- [x] Click the pencil. Quick Edit opens.
- [x] Open Details view. Right-click a row. Chrome's menu shows.
- [x] Right-click a note card. The note editor opens (no change).
- [x] Settings → Effects → Motion Off. Point at a card. The buttons show with no animation.

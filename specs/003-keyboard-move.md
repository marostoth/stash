# Spec 003 — Move cards and collections with the keyboard, or with clicks

- **Status:** `built`
- **Date:** 2026-12-11 (approved: 2026-12-11, built: 2026-12-11)
- **Area:** Collections and cards
- **Follows decisions:** none
- **Closes ideas:** 46
- **Changes the rules of:** none (it adds one rule to `docs/ui.md`, see "Clashes")
- **Planned size:** 2 sessions (actual: 1)

## Before approval
- **Owner's answers:**
  - How does a keyboard user move a card? Move keys and a menu, not the drag library's grab mode (2026-12-11).
  - Where do the move keys work? The board only: link cards and collections on the New Tab board (2026-12-11).
  - Do mouse users see the move menu too? Yes: a "Move" button in the card's hover buttons (2026-12-11).
- **Assumed:**
  - **Alt+Up** moves the card that has focus one place earlier in its collection; **Alt+Down** one place later. Not Alt+Left or Alt+Right: Chrome uses them for Back and Forward.
  - **M** on the card that has focus opens the move menu. It joins the letter keys of spec 002 (S, D, E, N, Delete).
  - The move menu holds: Move up, Move down, then "Move to" with every collection, grouped by Space (the same list as the bulk bar's "Move to..."). The card's own collection is not in the list.
  - Focus stays on the moved card after Move up or Move down, so the user can press Alt+Up again.
  - After "Move to" another collection, the card leaves the board's view of this collection. Focus goes to the next card, as after Delete (spec 002). A message says "Moved to Reading" (or "Moved to Reading in Work", for another Space). The user stays in this Space, as "Move to Space" on a collection does today.
  - The Duplicate URL Guard still works: when the target collection has the same link, the card stays and the message says "Already in Reading".
  - Move up and Move down are off in the same cases as drag today: while a search or filter is on, when the collection sorts itself (`sortMode`), or when done items are hidden. The menu shows them greyed out, with the reason as a tooltip. "Move to" still works in these cases.
  - At the top of a collection, Move up does nothing and the menu greys it out; the same for Move down at the bottom. No wrap.
  - Collections: **Alt+Up** and **Alt+Down** on a collection's Reorder button move the whole collection one place in its Space. The collection's "..." menu gets "Move up" and "Move down" too, next to "Move to Space", so mouse users can reorder without a drag.
  - Screen readers hear each move from a hidden live region (`aria-live="polite"`): "Moved to place 3 of 8 in Reading". Move up and Move down show no pop-up message, so many presses stay quiet on screen.
  - The drag library's keyboard grab mode is turned off (`KeyboardSensor` leaves `src/lib/dnd/workbench-sensors.ts`). Nobody tested it, it fights Space and Enter on cards, and it would be a second keyboard way to do the same thing. Mouse drag does not change.
  - Note cards on the board are not moved by these keys in this spec.
- **Changed during the build (2026-12-11; the owner said yes to all 5 the same day):**
  - "Move to" is one list with a heading per Space, as in the bulk bar, not a second menu that opens to the side. The kit has no side menu yet.
  - When Move up and Move down are off, the menu shows the reason as a line under them, not as a tooltip: a greyed-out menu item cannot show a tooltip, and a line also works with the keyboard. Alt+Up or Alt+Down says the same reason to screen readers.
  - The "Move" button sits furthest left in the hover row (left of Done), so Delete stays where it was.
  - The drag library told screen readers "press the space bar to pick up" on every drag handle. That is false once its grab mode is off, so the hint now names Alt+Up, Alt+Down and M. This needs the library's own sub-package `@dnd-kit/dom` in `package.json`. It was already installed (`@dnd-kit/react` uses it); same version 0.5.3 (2026-10-31), MIT, same maintainer.
  - Turning off the grab mode also turns it off in the Details view and the Open Tabs list. Nobody had tested it there either.
- **Clashes:** No clashes with the core principles, `docs/product.md`, the decisions or `docs/retired.md`.
  It adds one rule to `docs/ui.md`, "Accessibility":
  "Every drag has a keyboard way (Alt+Up / Alt+Down, M for the move menu) and a click way (a menu), as WCAG 2.5.7 asks."
  The owner said yes to this on 2026-12-11. Usual practice: WCAG 2.2, rule 2.5.7 "Dragging Movements" (level AA) asks for a way without dragging
  (https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html); its own example is a sortable list with up and down controls.
  Atlassian's drag and drop guide recommends a menu of moves behind a button, and warns against arrow keys as the main way
  (https://atlassian.design/components/pragmatic-drag-and-drop/accessibility-guidelines; that part of their site is now marked "Deprecated").
  So the menu is the main way here, and Alt+Up / Alt+Down are only a shortcut to two of its items. I recommend yes.

## 0. Already exists?
- Searched: `docs/features.md` ("Drag to organise", "drag and drop", "reorder", "move", "Keyboard use", "Card actions"), `specs/` (002, 001), `docs/ideas.md` (46, plus "keyboard" and "drag"), unmerged branches (none after `git fetch --prune`), the code (`src/lib/dnd/workbench-sensors.ts`, `use-workbench-dnd.ts`, `use-card-keys.ts`, `card-keys.ts`, `card-action-drawer.tsx`, `collection-section.tsx`, `collection-actions-menu.tsx`, `bulk-action-bar.tsx`, `shortcut-catalog.ts`, the storage moves in `repo.ts`).
- Found:
  - The drag code turns on the drag library's `KeyboardSensor`, so Space or Enter on a drag handle may start a keyboard drag. Nobody checked it, it says nothing to screen readers, and no screen lists it (idea 46).
  - The storage already has every move this spec needs: `moveOrReorderLink` (place in a collection, or another collection), `moveLinksToCollection` (with the Duplicate URL Guard), `reorderCollections` (in a Space) and `moveCollectionToSpace`.
  - The bulk bar already has "Move to..." for selected links, with collections grouped by Space (`SpaceGroupedCollectionOptions`). The collection "..." menu already has "Move to Space".
  - Spec 002 gave the board one Tab stop, arrow keys and letter keys on a card (`use-card-keys.ts`, `src/config/card-keys.ts`). This spec adds M and Alt+Up / Alt+Down to the same key handler.
  - This spec reuses all of these. It adds no new storage code.

## 1. Goal
A keyboard user can put a card in a new place, move it to another collection or Space, and reorder collections, with no drag.
A mouse user who cannot drag well can do the same with clicks. A screen reader user hears where each move put the card.

## 2. Out of scope
- Details view rows, the Side Panel, the Notes Space and note cards on the board.
- "Move to top" and "Move to bottom".
- Moving a whole collection to another Space with the keyboard: the "..." menu already does it.
- Stashing an open tab with the keyboard (the Open Tabs list).
- Changes to mouse drag.

## 4. Data changes
None. The moves use the storage functions that exist; no new saved fields, no `schemaVersion` change.

## 4b. Screens
- **Board** (row in `docs/ui.md`).
- **Card hover buttons:** a new "Move" button (icon `ArrowUpDown` from Lucide, the kit's icon set), furthest left (left of Done), with the tooltip "Move".
  It opens the move menu (kit `DropdownMenu`):
  ```text
  [ Move up            Alt+↑ ]
  [ Move down          Alt+↓ ]
  [ ─────────────────────── ]
  [ MOVE TO                 ]
  [ Work                    ]
  [   Shopping              ]
  [ Home                    ]
  [   Recipes               ]
  ```
- **Collection "..." menu:** "Move up" and "Move down" above "Move to Space".
- **Keyboard Shortcuts panel** ("?"): the "On a card" group gets M Move menu, Alt+↑ / Alt+↓ Move up / down. A new line under collections: Alt+↑ / Alt+↓ on the Reorder button.
- Each card link adds M, Alt+ArrowUp and Alt+ArrowDown to its `aria-keyshortcuts`.
- Exact words:
  - Greyed out, with a line under Move down: "Clear the search to reorder" (search or filter on), "This collection sorts itself" (`sortMode`), "Show done items to reorder" (done items hidden).
  - Message after "Move to": "Moved to Reading"; another Space: "Moved to Reading in Work"; duplicate: "Already in Reading".
  - Live region after Move up or down: "Moved to place 3 of 8 in Reading"; for a collection: "Moved Reading to place 2 of 5".
- No empty, loading or error state is new. A failed save shows the error message the storage already gives.

## 5. Acceptance checks (automated tests; for core logic, written before the code)
- [x] Given a collection with cards A, B, C and focus on B, when Alt+Up is pressed, then the order is B, A, C and focus stays on B; Alt+Down from there gives A, B, C.
- [x] Given focus on the first card of a collection, when Alt+Up is pressed, then nothing moves; the same for Alt+Down on the last card.
- [x] Given a search is on, or the collection has a `sortMode`, or done items are hidden, when Alt+Up or Alt+Down is pressed, then nothing moves.
- [x] Given a card has focus, when M is pressed with no Ctrl, Alt or Cmd, then the move menu opens for that card; Alt+Up with Ctrl or Cmd also held does nothing.
- [x] Given focus is in a text box, when M or Alt+Up is pressed, then no card moves and no menu opens.
- [x] Given the move menu for a card in "Reading", then "Move to" lists every collection, grouped by Space, without "Reading".
- [x] Given a card is moved to a collection in another Space, then it is saved in that collection, the message says "Moved to [collection] in [Space]", and focus goes to the next card (the rules of spec 002 after Delete).
- [x] Given the target collection already has the same URL, when the card is moved there, then the card stays where it was and the message says "Already in [collection]".
- [x] Given collections X, Y, Z in a Space and focus on Y's Reorder button, when Alt+Up is pressed, then the order is Y, X, Z and focus stays on Y's Reorder button.
- [x] Given a card is moved up, then the live region says "Moved to place N of M in [collection]" with the right numbers.
- [x] Given `src/lib/dnd/workbench-sensors.ts`, then it holds no `KeyboardSensor` (a source scan).
- [x] Given the Keyboard Shortcuts panel data, then it lists M, Alt+↑ and Alt+↓.

## 6. Owner walkthrough (how you try it yourself)
- [x] Run `pnpm dev`. Open a new tab in Chrome. Press Tab until a card has the spotlight frame.
- [x] Press Alt+Down. The card moves one place later, and the frame stays on it. Press Alt+Up. It goes back.
- [x] Arrow to the first card of a collection. Press Alt+Up. Nothing happens.
- [x] Press M. The move menu opens. Press Down to "Move to", then Right. Pick a collection in another Space and press Enter. The card goes, the message says "Moved to … in …", and the frame is on the next card. Switch to that Space: the card is there.
- [x] Move a card to a collection that already has the same link. The message says "Already in …", and the card stays.
- [x] Type a word in the search box. Arrow to a card and press M. "Move up" and "Move down" are grey, and a line under them says why. Press Esc and clear the search.
- [x] Press Tab to a collection's Reorder button (the grip). Press Alt+Down. The whole collection moves one place.
- [x] With the mouse: point at a card, click the new "Move" button, then "Move down". Open a collection's "..." menu and click "Move up".
- [x] Press ? and find M and Alt+↑ / Alt+↓ in the "On a card" group.
- [x] Turn on Windows Narrator (Ctrl+Win+Enter). On a card, press Alt+Down. Narrator says "Moved to place … of … in …". Turn Narrator off with Ctrl+Win+Enter.
- [x] Drag a card and a collection with the mouse as usual: both work as before.

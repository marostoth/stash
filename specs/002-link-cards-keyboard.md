# Spec 002 — Link cards work with the keyboard and screen readers

- **Status:** `built`
- **Date:** 2026-12-11 (approved: 2026-12-11, built: 2026-12-11)
- **Area:** Collections and cards
- **Follows decisions:** none
- **Closes ideas:** 31, 32
- **Changes the rules of:** none (it changes one rule in `docs/ui.md`, see "Clashes")
- **Planned size:** 2 sessions (actual: 1)

## Before approval
- **Owner's answers:**
  - How does Tab move past the board? One Tab stop for the whole board; arrow keys move between cards (2026-12-11).
  - How does a keyboard user reach a card's buttons? Letter keys on the card that has focus (2026-12-11).
- **Assumed:**
  - The letters: **S** star, **D** done / bought, **E** Quick Edit, **N** card note, **Delete** delete (Undo stays). They work only when a card has focus and no Ctrl, Alt or Cmd is held.
  - All four arrows keep today's order: they step through the visible cards in reading order. **Home** and **End** go to the first and last card (the W3C standard for this pattern).
  - When the search box has focus, arrows still move the spotlight and focus stays in the box, so typing keeps working (as today).
  - Note cards on the board keep their place in the arrow order and take part in the one Tab stop. Enter opens them, as today. The letter keys are for link cards only.
  - Mouse use does not change: the star, the drawer and the note button look and work as today.
  - Each card and open tab row tells the drag library its own role (a list item), so the library stops adding "button" around it. Moving cards with the keyboard is idea 46, the next spec.
- **Clashes:** No clashes with the core principles, `docs/product.md`, the decisions or `docs/retired.md`.
  It changes one rule in `docs/ui.md`, "Accessibility": "One Tab stop per card. Arrow keys move between cards." becomes
  "One Tab stop for the board: Tab enters on the last card used (the first card at the start), arrow keys move between cards, letter keys run card actions."
  The owner said yes to this on 2026-12-11. It follows the W3C "roving tabindex" pattern
  (https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_roving_tabindex).

## 0. Already exists?
- Searched: `docs/features.md` ("Keyboard use", "spotlight", "shortcuts", "card actions"), `specs/` (001), `docs/ideas.md` (31, 32, 46), unmerged branches (none), the code (`link-card.tsx`, `open-tab-row.tsx`, `card-action-drawer.tsx`, `card-note-popover.tsx`, `use-workbench-shortcuts.ts`, the drag library `@dnd-kit/dom`).
- Found:
  - Arrow keys already move a **spotlight** between cards (`use-workbench-shortcuts.ts`), and Enter opens the card. But the spotlight is only a picture: real keyboard focus does not move, so a screen reader hears nothing.
  - The drag wrapper of each card and open tab row already skips Tab (`tabIndex={-1}`, Milestone J). But the drag library still marks it as a button, so the link and buttons inside sit in a "button" (finding 6).
  - Each card still has 2 or 3 Tab stops: the link, the star and the note button (more when the drawer is open).
  - This spec extends the spotlight: it becomes real focus, and the card buttons move to letter keys.

## 1. Goal
A keyboard user passes the whole board with one Tab press, and moves between cards with the arrows.
A screen reader user hears each card's title, site and state (starred, done), and can star, mark, edit, note or delete it with one key.

## 2. Out of scope
- Moving cards and collections with the keyboard (idea 46, next spec).
- Details view rows, the Side Panel and the Notes Space.
- Letter keys on note cards.
- A screen reader test in real Chrome by the agent (the owner's walkthrough covers it).

## 4. Data changes
None. The "last card used" lives only in memory, not in storage.

## 4b. Screens
- **Board** (row in `docs/ui.md`). No new looks: the spotlight frame stays the focus sign on a card.
- **Open Tabs** list on the board: same look; its rows no longer sit inside a "button".
- **Keyboard Shortcuts panel** ("?"): a new group "On a card": S Star, D Done / bought, E Quick Edit, N Card note, Delete Delete, Home / End First / last card.
- Each card link says its shortcuts to screen readers (`aria-keyshortcuts`) and its state in hidden text: "starred", "done".
- After **Delete**, focus moves to the next card (the one before, if it was the last; the search box, if none is left).
- After **E** or **N** closes (Esc or save), focus goes back to the card.

## 5. Acceptance checks (automated tests; written before the code)
- [x] Given 5 visible cards and focus on card 2, when ArrowRight or ArrowDown is pressed, then card 3 is the focus target; ArrowLeft or ArrowUp gives card 1.
- [x] Given focus on the last card, when ArrowRight is pressed, then the first card is the target (wrap, as today); Home gives the first, End the last.
- [x] Given a link card has focus, when S, D, E, N or Delete is pressed with no Ctrl, Alt or Cmd, then the matching action runs on that card and no other.
- [x] Given focus is in a text box, or Ctrl, Alt or Cmd is held, when a letter key is pressed, then no card action runs.
- [x] Given a note card has focus, when S, D, E or N is pressed, then nothing runs.
- [x] Given 5 visible cards and card 2 is deleted from the keyboard, then focus goes to the new card 2; deleting the last card gives the one before; deleting the only card gives the search box.
- [x] Given the board, then exactly one card link has `tabIndex` 0 and every other card link, star, drawer and note button has -1.
- [x] Given the card and open tab row source, then every drag wrapper sets its own `role`, so the drag library adds no `role="button"` (a source scan, like `shape-focus.test.ts`).
- [x] Given the Keyboard Shortcuts panel data, then it lists S, D, E, N, Delete, Home and End.

## 6. Owner walkthrough (how you try it yourself)
- [x] Run `pnpm dev`. Open a new tab in Chrome. Click the search box.
- [x] Press Tab until focus reaches the board. One more Tab must leave the board (to the next control after it), not go to the next card.
- [x] Press Shift+Tab to go back. Focus must land on the same card as before.
- [x] Press the arrow keys. The spotlight frame moves from card to card. Press Home, then End.
- [x] On a card, press S. The star turns on. Press S again: it turns off. Press D: the card shows as done.
- [x] Press E. Quick Edit opens. Press Esc. Focus is back on the same card.
- [x] Press N. The note opens. Press Esc. Focus is back on the card.
- [x] Press Delete. The card goes, the Undo message shows, and focus is on the next card. Press Undo.
- [x] Press ? and find the "On a card" group.
- [x] Turn on Windows Narrator (Ctrl+Win+Enter). Arrow between cards. It reads the title, the site, "starred" or "done", and never "button" around a link. Open the Open Tabs list and press Tab through it: Narrator never says "button" around a row. Turn Narrator off with Ctrl+Win+Enter.
- [x] Point and click with the mouse as usual: the star, drawer and note button work as before.

# UX audit — 2026-12-05

Frozen record (`docs/reviews.md`, "UX audit"). Version 1.35.0, branch `master` at `c14ad40`.

## 1. Scope
- **How:** the web preview (`pnpm preview:web`, fake data) in the built-in browser. Board at 1440 and 1024 px,
  Side Panel (`?panel`) at about 400 px, the Welcome screen (`?empty`).
- **Cold first:** three main jobs from the first lines of `docs/product.md`: find a saved link (search),
  save the page you are on (Side Panel), save open tabs (Save Session).
- **Then:** card actions, Quick Edit, delete and Undo, Auto-Categorize, Notes Space, Settings (General,
  Shortcuts, Library Tools), Welcome, Details view in the Shopping Space.
- **Methods:** cognitive walkthrough, and the 10 usability heuristics (NN/g), named by number:
  #1 status, #2 real-world words, #3 control and undo, #4 consistency, #5 error prevention,
  #6 recognition over recall, #7 efficiency, #8 minimal design. Severity 0–4 (NN/g). Effort:
  Small = Fast Lane, Medium = one spec, Large = several specs.
- **Code read** only to confirm a cause (named in the finding).

## 2. Findings

### Broken
| # | What, where | Heuristic | Evidence | Sev | Effort | Suggested change |
| --- | --- | --- | --- | --- | --- | --- |
| B1 | "New Space" is cut off in the Space bar: Shopping Space, 1440 px, Open Tabs open. Only 30 of its 94 px show, with no scroll cue. | #1, #8 | [02](02-new-space-cut-off.jpg); measured: scroller 442 px wide, content 505 px | 2 | Small | Keep "+ New Space" outside the scrolling list, or show it as "+" only when space is short. |

### Quick wins
| # | What, where | Heuristic | Evidence | Sev / value | Effort | Suggested change |
| --- | --- | --- | --- | --- | --- | --- |
| Q1 | Side Panel picks the first collection when it has no guess. One click on Stash Tab put Hacker News into Dev Docs. Auto-Categorize, for the same link, keeps it in the session. | #5 | [05](05-side-panel-first-collection.jpg); `src/components/sidepanel/quick-stash-card.tsx` lines 153–164 | 3 | Small | With no guess, save to the Space's unsorted place (the Space inbox already exists), or the last used collection, and say "No guess". |
| Q2 | Tips pop up during work and pile on top of the "Link removed / Undo" toast. One delete brought two tips at once. Switching Spaces brings more. | #3, #8 | [10](10-tips-over-undo.jpg) | 2 | Small | Never show a tip while another toast shows. At most one tip per visit. |
| Q3 | No way to add a note from the Notes Space. "Add note" lives only in each collection's hover tools on the board. | #6, #7 | [12](12-notes-space.jpg); the page has no "add note" control | 2 | Small | A "New note" button in the Notes Space, with a collection picker. |
| Q4 | Recently Deleted (the 7-day trash) is only at the bottom of Settings → Library Tools. After the Undo toast goes, a user must know where to look. | #3, #6 | [09](09-library-tools.jpg) | 2 | Small | Add "Recently Deleted" to the Undo toast, or to the board's top bar menu. |
| Q5 | Auto-Categorize has two "All" buttons side by side that do different things: "Apply to All" (sets every row) and "Accept All (1)" (moves the links). | #4 | [11](11-auto-categorize.jpg) | 2 | Small | Rename: "Set every row" and "Move 1 link". |
| Q6 | One thing, many names: "Quick Links strip" and "Quick Launch row" (Settings), "Pin to Quick Launch" (Quick Edit). Also "Starred / Highlighted" and "Marked Done / Bought". | #4 | Settings → General text; [04](04-right-click-quick-edit.jpg) | 2 | Small | One name each, from `docs/glossary.md` ("One name per thing", `docs/ui.md`). |
| Q7 | Cover cards with no picture: half of each card is an empty grey box with a globe. It doubles the card height for no information. Cost of looks. | #8 | [06](06-board-1024-cover-cards.jpg), Design Inspiration | 2 | Small | Show the compact card when there is no picture. The look is the owner's call. |
| Q8 | The "All Spaces" chip in search reads like a status, but it is off. A search in Main finds only Main. | #1 | the chip's `aria-pressed` is `false` while its label says "All Spaces" | 2 | Small | When a search finds nothing here, say "3 more in other Spaces". Or label the chip "This Space" / "All Spaces". |
| Q9 | Idea: the Welcome screen does not offer the user's open tabs. With 4 tabs open, "Save these 4 tabs" would fill the board in one click. | — | [08](08-welcome.jpg) | Medium value | Small | Add "Save my 4 open tabs" as a first-step button. |

### Worth a spec
| # | What, where | Heuristic | Evidence | Sev | Effort | Suggested change |
| --- | --- | --- | --- | --- | --- | --- |
| W1 | Main controls are hidden. Edit, Delete and Done show only when the pointer is on a 28 px corner of a card (the star). Add Link and Add Note show only on a collection header hover. Right-click opens Quick Edit and removes the browser menu ("Open in new tab", "Copy link"). | #6, #4 | [03](03-card-actions-hidden.png), [04](04-right-click-quick-edit.jpg) | 3 | Medium | Show the card actions on card hover, or add one visible "⋯" menu per card. Keep the browser menu on right-click (Quick Edit inside the ⋯ menu). This touches the calm look ([decision 0010](../../../decisions/0010-calm-by-default.md)) and `docs/ui.md`. |

### Maybe later
| # | What, where | Heuristic | Evidence | Sev | Effort | Suggested change |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | Hard words in Settings: "Local-only IndexedDB cache", "Pause 500ms", "parked domains, root redirects, dev clutter", "sweeps", "Nano Off", "Glide keyboard spotlight", "Live Chrome global bindings". Welcome: "local-first workbench", "Seed 3 starter collections". | #2 | [07](07-settings-shortcuts.jpg), [08](08-welcome.jpg), [09](09-library-tools.jpg) | 2 | Medium | Rewrite in plain words, in `src/lib/discovery/feature-catalog.ts` and the settings panels. |
| L2 | "Detect Price" is an accent button on every page in the Side Panel, also on non-shop pages. It competes with "Stash Tab". | #8 | [05](05-side-panel-first-collection.jpg) | 1 | Small | Plain style unless the page looks like a shop. Names [decision 0010](../../../decisions/0010-calm-by-default.md) (accent for the main action only). |
| L3 | Long note cards fade out at the bottom with no "more" cue. | #1 | [12](12-notes-space.jpg), Release checklist | 1 | Small | Add "+ 2 more" under the cut. |

Good on the way: search is instant and marks the match; Save Session is one click and the session shows at
the top; delete has Undo; Quick Edit is clear; the Welcome screen has one main action; Details view shows totals.

## 3. Not checked
- **Real people.** Watching real users is the gold standard; an agent cannot do it.
- **Real Chrome.** Only the web preview with fake data. Not tried: the real Side Panel, tab groups, Wake Up,
  Clear Tabs, Alt+Shift shortcuts, the right-click menu in pages, the address bar search, bookmark import.
- **Drag and drop:** not simulated (project rule). The owner checks drag feel.
- **AI features:** AI is off in the preview (Auto-Categorize ran without AI).
- **Not reached:** Theme Studio, themes, backdrops, effects, sounds, Smart Views, tag bar, Quick Launch,
  bulk select, hover preview, Health Check run (needs the network), Duplicate Finder run, Backup & Import,
  Details view in depth, Copy shopping list, price badges.
- **Speed:** only the dev server: load in 528 ms with 250 unbundled files. That is not the built extension,
  so it is no real measure. A speed check on the built extension is the right tool.
- **Side Panel at 320 px:** the phone emulator changed the width to 401 px; no overflow at 401 px.
- **The "?" key** did not arrive from the browser tool; sent by script, it opens Shortcuts. Not a finding.

## 4. Verdict
OK to go on. Make these three first: **Q1** (Side Panel saves into the wrong collection), **Q2** (tips cover
Undo), **B1** (New Space cut off). **W1** (hidden controls) is the one spec worth writing.

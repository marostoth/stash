# Ideas

Every owner idea, and where it lands, so nothing is lost and current work stays on track.
At each tidy-up, `done` and `dropped` rows move to `docs/archive/YYYY-MM-DD/ideas.md`.

## The answers
Every owner idea gets one of these, told to the owner in one or two lines (`constitution.md`):
   - **planned:** it has a spec or a place in "Next". Say which. Current work goes on.
   - **later:** a good idea, parked. Current work goes on.
   - **foundation:** it changes the core shape of the product. Only these stop current work,
     and only if the owner agrees. It usually ends as a new decision.
   - **booked YYYY-MM-DD:** a big swing (a rewrite of a working part, a redesign, or a new tool,
     framework or service), set for a date the owner has time for. The row says why, its rough
     size, what it costs and a smaller option. On that date the agent raises it; then it becomes
     planned, later or dropped (`constitution.md`, "Book a big swing").
   - **dropped:** it clashes with a decision or "What it is NOT". Say which, in one line.
   - **done:** it exists. "Where" links the spec that built it, the row in `docs/features.md`,
     or, for a finished study, its research note (and the branch, if it is not merged yet).

## Ideas

| No. | Date | Idea (plain words) | Answer | Where |
| --- | --- | --- | --- | --- |
| 1 | 2026-12-03 | Send data to Trace later. Open item, nothing to build yet. It changes the local-only rule, so it starts with a new decision, and `PRIVACY.md` and the store privacy answers change with it | later | [decision 0002](decisions/0002-local-first-no-server.md), [features](features.md) "Open items" |
| 2 | 2026-11-30 | Optional bridge to ADOS or a webhook. The old design is only an idea, and the old promise that a backup imports into ADOS unchanged no longer holds | later | [old design](archive/kickoff/BLUEPRINT.md), section 6 |
| 3 | 2026-11-30 | Store promo video, made from real screens with Remotion (a new tool; check its licence first) | planned | Next in [status](status.md); [old plan](archive/kickoff/PLAN.md), Milestone H |
| 4 | 2026-11-29 | Dinosaur Claws: small claws pull a dropped card into place (an Arcade effect) | later | [old idea list](archive/kickoff/IDEAS.md) |
| 5 | 2026-12-03 | The store name and short text in `STORE_LISTING.md` are longer than the name and description in `wxt.config.ts`. Chrome's store takes them from the extension, so choose one wording | later | `wxt.config.ts` |
| 6 | 2026-12-03 | 11 files do not follow the file name rule (kebab-case), such as `HealthCheckModal.tsx`. Rename them | later | `src/components/`, `src/lib/icons/`, `src/lib/tabs/` |
| 7 | 2026-12-03 | Custom sounds are saved outside the one storage layer. Move them behind it | later | [decision 0004](decisions/0004-local-storage-one-repository.md) |
| 8 | 2026-12-03 | Two files in `src/lib/` used the screen stores. They moved to `src/jobs/` | done | [architecture](architecture.md) |
| 9 | 2026-12-03 | Smart Views says "Most Opened" in its tooltip and summary, but it lists recently opened links. Fix the words | later | `src/components/workbench/board-filter-controls.tsx` |
| 10 | 2026-12-03 | The feature catalog misses the Wake Up button in the header, the Clear Tabs button and Visual Previews | later | `src/lib/discovery/feature-catalog.ts` |
| 11 | 2026-11-30 | In the Notes Space, a standalone note still opens in the older note layout when you hover over it | later | `src/components/workbench/note-card-overlay.tsx` |
| 12 | 2026-12-01 | Smart Reorganize was never measured in the screen audit, because it needs Chrome's AI | later | [old audit](archive/kickoff/UI-AUDIT.md) |
| 13 | 2026-12-05 | UX audit B1: "New Space" was cut off in the Space bar | done | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 14 | 2026-12-05 | UX audit Q1: the Side Panel saved a page into the first collection when it had no guess | done | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 15 | 2026-12-05 | UX audit Q2: tips popped up during work and covered the Undo message | done | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 16 | 2026-12-05 | UX audit Q3: a "New note" button in the Notes Space | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 17 | 2026-12-05 | UX audit Q4: Recently Deleted was hard to find after the Undo message went | done | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 18 | 2026-12-05 | UX audit Q5: two "All" buttons in Auto-Categorize ("Apply to All", "Accept All") | done 2026-12-11 | pull request 28; [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 19 | 2026-12-05 | UX audit Q6: one name per thing (Quick Launch, Starred, Done / bought), and Store instead of Retailer | done | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 20 | 2026-12-05 | UX audit Q7: show the compact card when a cover card has no picture. Low priority | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 21 | 2026-12-05 | UX audit Q8: make clear that search looks in this Space only, and say when other Spaces have matches | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 22 | 2026-12-05 | UX audit Q9: "Save my open tabs" on the Welcome screen. Low priority | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 23 | 2026-12-05 | UX audit W1: show card and collection actions without hover, and keep the browser's right-click menu. The owner chose card hover, not an always-on ⋯ button (2026-12-05) | done | [spec 001](../specs/001-card-actions-on-hover.md), [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 24 | 2026-12-05 | UX audit L1: plain words in Settings and on the Welcome screen | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 25 | 2026-12-05 | UX audit L2: "Detect Price" uses the accent colour on every page, also on non-shop pages | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 26 | 2026-12-05 | UX audit L3: long note cards fade out with no "more" cue | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 27 | 2026-12-03 | Screen review 1: prices were cut off in Details at 1024 px with Open Tabs open | done | [review report](archive/2026-12-03/reviews/report.md), pull request 9 |
| 28 | 2026-12-03 | Screen review 2: the active Space was hidden in the Space bar | done | [review report](archive/2026-12-03/reviews/report.md), pull request 9 |
| 29 | 2026-12-03 | Screen review 3: finished tasks showed as not ticked in the Side Panel | done | [review report](archive/2026-12-03/reviews/report.md), pull request 9 |
| 30 | 2026-12-03 | Screen review 4: keyboard focus was lost when a dialog closed | done | [review report](archive/2026-12-03/reviews/report.md), pull request 17 |
| 31 | 2026-12-03 | Screen review 5: one Tab stop per link card, and arrow keys move between cards | done | [spec 002](../specs/002-link-cards-keyboard.md) |
| 32 | 2026-12-03 | Screen review 6: buttons inside buttons on link cards and open tab rows confuse screen readers | done | [spec 002](../specs/002-link-cards-keyboard.md) |
| 33 | 2026-12-03 | Screen review 7: the active Space's count and the Open Tabs count are too faint in some themes; add both to the contrast test | done 2026-12-10 | pull request 25; [review report](archive/2026-12-03/reviews/report.md) |
| 34 | 2026-12-03 | Screen review 8: two star buttons have no name for screen readers | done | [review report](archive/2026-12-03/reviews/report.md), pull request 20 |
| 35 | 2026-12-03 | Screen review 9: the "Default" label is on motion Off, but the real default is Tactile | done 2026-12-11 | pull request 28; [review report](archive/2026-12-03/reviews/report.md) |
| 36 | 2026-12-03 | Screen review 11: text on done items is too faint. Small polish | done 2026-12-10 | pull request 26; [review report](archive/2026-12-03/reviews/report.md) |
| 37 | 2026-12-03 | Screen review 12: some controls are 22 px high, under the 24 px minimum. Small polish | later | [review report](archive/2026-12-03/reviews/report.md) |
| 38 | 2026-12-03 | Screen review 13: headings for collections in Details and in the Side Panel. Small polish | later | [review report](archive/2026-12-03/reviews/report.md) |
| 39 | 2026-12-03 | Screen review 14: five places use plain black, not a theme colour. Small polish | dropped | The owner, 2026-12-07: "Drop idea 39: reuse the overlay colour". No new theme colour |
| 40 | 2026-12-03 | Screen review 15: plainer words in Settings, such as "perimeter drop shockwaves". Small polish; see also idea 24 | later | [review report](archive/2026-12-03/reviews/report.md) |
| 41 | 2026-12-03 | Code review S3: with NumLock off, number pad arrows switched Space, and Shift+1 did too | done | [review report](archive/2026-12-03/reviews/report.md), pull request 22 |
| 42 | 2026-12-03 | Code review S4: own tags such as "next.js" and "c++" never matched a link | done | [review report](archive/2026-12-03/reviews/report.md), pull request 21 |
| 43 | 2026-12-03 | Code review S5: keyboard focus was lost after Detect Price, Stash or Save Session (the tooltip rebuilt the button) | done | [review report](archive/2026-12-03/reviews/report.md), pull request 22 |
| 44 | 2026-12-03 | Code review C1: Auto-Tag All is slow on a big library (1,500 links took 6 seconds) | later | [review report](archive/2026-12-03/reviews/report.md) |
| 45 | 2026-12-03 | Code review C2: "CA$50" and "A$50" were saved as US dollars | done | [review report](archive/2026-12-03/reviews/report.md), pull request 21 |
| 46 | 2026-12-07 | Move cards and collections with the keyboard, not only by drag. Exists in part: the drag code turns on the keyboard sensor of the drag library (`src/lib/dnd/workbench-sensors.ts`), but nobody checked it, it says nothing to screen readers, and no screen or shortcut list mentions it | done | [spec 003](../specs/003-keyboard-move.md), [features](features.md) "Drag to organise" |
| 47 | 2026-12-07 | Security review S1: "Replace All" deleted the whole library with no safety copy | done | [security review](archive/2026-12-07/security-review/report.md), pull request 24 |
| 48 | 2026-12-07 | Security review S2: Visual Previews captured every opened page, not only saved links | done | [security review](archive/2026-12-07/security-review/report.md), pull request 24 |
| 49 | 2026-12-07 | Security review S3: turn on GitHub secret scanning and push protection (a GitHub setting only the owner can change) | planned | "Waiting on you" in [status](status.md) |
| 50 | 2026-12-07 | Security review C1: pin the CI add-on actions to commit hashes | later | [security review](archive/2026-12-07/security-review/report.md) |
| 51 | 2026-12-11 | Alt+Left and Alt+Right on a card with focus move the focus like plain arrows, so Chrome's Back and Forward do not run there (spec 002's arrow keys do not check Alt). Found while building spec 003 | later | Fast Lane candidate |

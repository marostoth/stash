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
| 13 | 2026-12-05 | UX audit B1: "New Space" was cut off in the Space bar | done | [UX audit](archive/2026-12-05/ux-audit/report.md), branch `fix/ux-audit` |
| 14 | 2026-12-05 | UX audit Q1: the Side Panel saved a page into the first collection when it had no guess | done | [UX audit](archive/2026-12-05/ux-audit/report.md), branch `fix/ux-audit` |
| 15 | 2026-12-05 | UX audit Q2: tips popped up during work and covered the Undo message | done | [UX audit](archive/2026-12-05/ux-audit/report.md), branch `fix/ux-audit` |
| 16 | 2026-12-05 | UX audit Q3: a "New note" button in the Notes Space | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 17 | 2026-12-05 | UX audit Q4: Recently Deleted was hard to find after the Undo message went | done | [UX audit](archive/2026-12-05/ux-audit/report.md), branch `fix/ux-audit` |
| 18 | 2026-12-05 | UX audit Q5: two "All" buttons in Auto-Categorize ("Apply to All", "Accept All") | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 19 | 2026-12-05 | UX audit Q6: one name per thing (Quick Launch, Starred, Done / bought), and Store instead of Retailer | done | [UX audit](archive/2026-12-05/ux-audit/report.md), branch `fix/ux-audit` |
| 20 | 2026-12-05 | UX audit Q7: show the compact card when a cover card has no picture. Low priority | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 21 | 2026-12-05 | UX audit Q8: make clear that search looks in this Space only, and say when other Spaces have matches | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 22 | 2026-12-05 | UX audit Q9: "Save my open tabs" on the Welcome screen. Low priority | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 23 | 2026-12-05 | UX audit W1: show card and collection actions without hover, and keep the browser's right-click menu. Waits for the owner's call on the calm rule ([decision 0010](decisions/0010-calm-by-default.md)) | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 24 | 2026-12-05 | UX audit L1: plain words in Settings and on the Welcome screen | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 25 | 2026-12-05 | UX audit L2: "Detect Price" uses the accent colour on every page, also on non-shop pages | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |
| 26 | 2026-12-05 | UX audit L3: long note cards fade out with no "more" cue | later | [UX audit](archive/2026-12-05/ux-audit/report.md) |

# Status

The front page: where the project is and what comes next.
Update it at every approve, build and session end. Short rows only; details live in specs.
Finished items move to `docs/archive/YYYY-MM-DD/status.md` at each tidy-up.
Last update: 2026-12-03.

## Handoff (rewritten at the end of every session; read first)
- **Done:** The five bug fixes from the code review and the template update to 1.15 are merged (2026-12-03, pull requests 3 to 8). A screen review found nothing that must be fixed, 10 things that should be, and 5 that could be. The first three are fixed on branch `fix/screen-review`; the owner approved them and a pull request is open.
- **Half-done:** The pull request for `fix/screen-review` waits for green CI and the owner's **merge**. Left from the screen review: lost keyboard focus after a dialog closes, Tab stops on cards, buttons inside buttons, faint counts on the active Space, two star buttons with no name, the wrong "Default" label on motion, "Retailer" and "Store", and the small polish. Left from the code review: the number keys, missed rule tags, the tooltip focus.
- **Next:** After **merge**, ask which of these to fix next, one Fast Lane fix each. Then draft `specs/001-...` for the store promo video (idea 3) and stop for approval.

## Now

| | |
| --- | --- |
| **Version** | 1.35.0 in `package.json` (plus Milestone L and two fixes). The last tagged release is v1.30.0 (2026-11-30). |
| **Working on** | Fixes from the screen review: prices, Spaces and ticked tasks (2026-12-03) |
| **Waiting on you** | Say **merge** for the screen fixes. Tell us which version is live in the store (not checked). |
| **Last real-world check** | none yet, after spec 000 (the docs check counts specs built after it) |
| **Last tidy-up** | 2026-12-03 |

## Next, in order
1. Store promo video [idea 3] — added 2026-11-30

## Still to check in Chrome
- Warm Paper (light) and Gruvbox Warm (sharp corners) after the calm board change — added 2026-12-01
- The AI features with AI on, on a computer that has Gemini Nano: Auto-Categorize, price capture, Smart Reorganize — added 2026-12-01
- The hand checks in [TESTING.md](../TESTING.md) before the next store release — added 2026-11-30

## Done in this version
- 2026-12-03 — Details keeps prices in view at 1024 px with Open Tabs open (Fast Lane, branch `fix/screen-review`)
- 2026-12-03 — The Space bar scrolls to the active Space, and shows more Spaces below 1280 px (Fast Lane, branch `fix/screen-review`)
- 2026-12-03 — Note previews show finished tasks as ticked (Fast Lane, branch `fix/screen-review`)
- 2026-12-03 — Auto-Icon shows an error and works again after a storage error (Fast Lane, branch `fix/auto-icon-lock`)
- 2026-12-03 — Auto-Tag uses the rule tags when the AI fails, is slow or finds nothing (Fast Lane, branch `fix/auto-tag-fallback`)
- 2026-12-03 — The Side Panel opens on the matched collection, not the first one (Fast Lane, branch `fix/panel-collection`)
- 2026-12-03 — Save Product and Refresh Price change the copy in the chosen collection, and show an error when a save fails (Fast Lane, branch `fix/save-product`)
- 2026-12-03 — Save Product keeps the saved details you did not type (Fast Lane, branch `fix/save-product`)
- 2026-12-03 — Detect Price keeps your spec, and a late or old price no longer lands on the wrong product (Fast Lane, branch `fix/price-capture`)
- 2026-12-03 — Detect Price reads prices over 999 and "RRP: £99" correctly (Fast Lane, branch `fix/price-capture`)
- 2026-12-03 — Moved to project template 1.12: new docs, rules, docs check, commit hook and CI
- 2026-12-01 — AI chooses before word guesses, and edits in the Auto-Categorize window are kept (`13c5a29`)
- 2026-12-01 — Auto-Categorize works without AI (Milestone L)
- 2026-12-01 — Scripts first, AI optional (Milestone K), version 1.35.0

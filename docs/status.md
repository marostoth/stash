# Status

The front page: where the project is and what comes next.
Update it at every approve, build and session end. Short rows only; details live in specs.
Finished items move to `docs/archive/YYYY-MM-DD/status.md` at each tidy-up.
Last update: 2026-12-03.

## Handoff (rewritten at the end of every session; read first)
- **Done:** The price and Save Product bugs from the code review are fixed and merged (2026-12-03, pull requests 3 and 4). The owner says saving works in Chrome after adding the Autoglym item again. The wrong first collection in the Side Panel is fixed on branch `fix/panel-collection`; the owner approved it and a pull request is open.
- **Half-done:** The pull request for `fix/panel-collection` waits for green CI and the owner's **merge**.
- **Next:** After **merge**, ask which "should fix" items to do. Then draft `specs/001-...` for the store promo video (idea 3) and stop for approval.

## Now

| | |
| --- | --- |
| **Version** | 1.35.0 in `package.json` (plus Milestone L and two fixes). The last tagged release is v1.30.0 (2026-11-30). |
| **Working on** | Fixes from the code review: the first collection in the Side Panel (2026-12-03) |
| **Waiting on you** | Say **merge** for the Side Panel fix. Tell us which version is live in the store (not checked). |
| **Last real-world check** | none yet, after spec 000 (the docs check counts specs built after it) |
| **Last tidy-up** | 2026-12-03 |

## Next, in order
1. Store promo video [idea 3] — added 2026-11-30

## Still to check in Chrome
- Warm Paper (light) and Gruvbox Warm (sharp corners) after the calm board change — added 2026-12-01
- The AI features with AI on, on a computer that has Gemini Nano: Auto-Categorize, price capture, Smart Reorganize — added 2026-12-01
- The hand checks in [TESTING.md](../TESTING.md) before the next store release — added 2026-11-30

## Done in this version
- 2026-12-03 — The Side Panel opens on the matched collection, not the first one (Fast Lane, branch `fix/panel-collection`)
- 2026-12-03 — Save Product and Refresh Price change the copy in the chosen collection, and show an error when a save fails (Fast Lane, branch `fix/save-product`)
- 2026-12-03 — Save Product keeps the saved details you did not type (Fast Lane, branch `fix/save-product`)
- 2026-12-03 — Detect Price keeps your spec, and a late or old price no longer lands on the wrong product (Fast Lane, branch `fix/price-capture`)
- 2026-12-03 — Detect Price reads prices over 999 and "RRP: £99" correctly (Fast Lane, branch `fix/price-capture`)
- 2026-12-03 — Moved to project template 1.12: new docs, rules, docs check, commit hook and CI
- 2026-12-01 — AI chooses before word guesses, and edits in the Auto-Categorize window are kept (`13c5a29`)
- 2026-12-01 — Auto-Categorize works without AI (Milestone L)
- 2026-12-01 — Scripts first, AI optional (Milestone K), version 1.35.0

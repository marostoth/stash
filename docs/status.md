# Status

The front page: where the project is and what comes next.
Update it at every approve, build and session end. Short rows only; details live in specs.
Finished items move to `docs/archive/YYYY-MM-DD/status.md` at each tidy-up.
Last update: 2026-12-07.

## Handoff (rewritten at the end of every session; read first)
- **Done:** The code and screen reviews of 2026-12-03 are written up ([report](archive/2026-12-03/reviews/report.md)); each open finding is an idea, 31 to 45. Check for updates and the backup test ran ([report](archive/2026-12-07/reviews/report.md)): no known holes, and the newest backup restores in full. New rule: the handoff goes in the same pull request as the work. All in pull request 18 (2026-12-07). Earlier: screen finding 4 (pull request 17), spec 001 (pull request 16), the UX audit and its fixes (pull request 13), template 1.29, and the code review fixes (pull requests 3 to 9).
- **Half-done:** nothing.
- **Next:** Fix screen finding 8, the star buttons with no name (idea 34), as a Fast Lane fix. Then draft `specs/002-...` for the store promo video (idea 3) and stop for approval.

## Now

| | |
| --- | --- |
| **Version** | 1.35.0 in `package.json` (plus Milestone L and two fixes). The last tagged release is v1.30.0 (2026-11-30). |
| **Working on** | nothing; next is screen finding 8, idea 34 (2026-12-07) |
| **Waiting on you** | Tell us which version is live in the store (not checked). Say yes or no to three add-on licences outside our list: `lightningcss` (MPL-2.0), `tslib` (0BSD), `graceful-fs` (BlueOak-1.0.0) (2026-12-07, [report](archive/2026-12-07/reviews/report.md)). |
| **Last real-world check** | none yet, after spec 000 (the docs check counts specs built after it) |
| **Last tidy-up** | 2026-12-03 |

## Reviews
When each review last ran and is next due (how often: the "When" column in `docs/reviews.md`).
The spec check and fresh eyes run with each spec; the health check is "Last tidy-up" above.

| Review | Last run | Next due |
| --- | --- | --- |
| Security review | never | at the launch review, or when a spec adds sign-in, user data, payments or an outside service |
| Code review | 2026-12-03 | at the next tidy-up |
| UX audit | 2026-12-05 | at the next tidy-up |
| Screen review | 2026-12-03 | after the next big screen change |
| Speed check | never | after the next big screen change |
| Check for updates | 2026-12-07 | 2027-01-07 (monthly) |
| Launch review | never | when the owner says **go live** |
| Still worth it? | never | at the next tidy-up, right after the real-world check |
| Backup test | 2026-12-07 | 2027-03-07 (every 3 months) |
| Template health | never | 2027-01-05 (monthly) |

## Next, in order
1. Store promo video [idea 3] — added 2026-11-30

## Still to check in Chrome
- Warm Paper (light) and Gruvbox Warm (sharp corners) after the calm board change — added 2026-12-01
- The AI features with AI on, on a computer that has Gemini Nano: Auto-Categorize, price capture, Smart Reorganize — added 2026-12-01
- The hand checks in [TESTING.md](../TESTING.md) before the next store release — added 2026-11-30

## Done in this version
- 2026-12-07 — Check for updates (no known holes) and backup test (the newest backup restores in full) ran; the 2026-12-03 review findings are written up as ideas 27 to 45 (pull request 18)
- 2026-12-06 — Closing a dialog puts keyboard focus back on the button that opened it (screen finding 4, Fast Lane, pull request 17, merged)
- 2026-12-05 — Card actions show when you point anywhere on a card; right-click on a link gives Chrome's menu (spec 001, pull request 16, merged)
- 2026-12-05 — Details groups rows by "Store", not "Retailer", on every screen (Fast Lane, pull request 13)
- 2026-12-05 — One name each: Quick Launch, Starred, Done / bought (Fast Lane, pull request 13)
- 2026-12-05 — "New Space" stays in view; only the Space pills scroll (Fast Lane, pull request 13)
- 2026-12-05 — Tips never cover a message with Undo, and come at most once per visit (Fast Lane, pull request 13)
- 2026-12-05 — The delete message has a "Recently Deleted" button that opens the 7-day trash (Fast Lane, pull request 13)
- 2026-12-05 — The automatic Inbox shows its icon, not the word "inbox" (Fast Lane, pull request 13)
- 2026-12-05 — With no guess, the Side Panel saves to the Space Inbox, not the first collection (Fast Lane, pull request 13)
- 2026-12-05 — Moved to project template 1.29: no `cd` before commands; fewer permission prompts for routine steps; `--no-verify` asks first (pull request 15)
- 2026-12-05 — Moved to project template 1.28: UX audit rules (pull request 14)
- 2026-12-05 — Moved to project template 1.27: shorter pull requests and commits, the guardrail log holds its own format (pull request 11)
- 2026-12-05 — Moved to project template 1.26: reviews table, guardrail log, stricter push guard, hooks warning (branch `template/1.26`)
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

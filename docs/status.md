# Status

The front page: where the project is and what comes next.
Update it at every approve, build and session end. Short rows only; details live in specs.
Finished items move to `docs/archive/YYYY-MM-DD/status.md` at each tidy-up.
Last update: 2026-12-11.

## Handoff (rewritten at the end of every session; read first)
- **Done:** Spec 003: move cards and collections with the keyboard or with clicks: Alt+Up / Alt+Down, M and a Move button for the move menu, Move up / down for collections (idea 46); the owner's walkthrough in Chrome passed (pull request pending, on **approve**). Spec 002: link cards work with the keyboard and screen readers (ideas 31 and 32); the owner's walkthrough in Chrome passed (pull request 30, merged). Template 1.34 to 1.35: the monthly template health review also asks what the project must learn from outside itself, and what tells it (pull request 29, merged). Batch D: "Default" sits on Tactile, the real default; Auto-Categorize buttons say "Set every row" and "Move 3 links" (ideas 35 and 18, pull request 28, merged). Template 1.31 to 1.34: a Health check row in Reviews, the reader helper, and the docs check says when a newer template is out (pull request 27). Batch C2: done items no longer fade, so their text reads at 4.5:1 (idea 36, pull request 26). Batch C1: the counts on the active Space chip, the Notes chip and the shown Open Tabs button read clearly in every theme (idea 33, pull request 25). Before that: security fixes S1 and S2 (pull request 24), the security review ([report](archive/2026-12-07/security-review/report.md)), the owner's new order, batch B (pull request 22), template 1.31 (pull request 23), batch A (pull request 21).
- **Half-done:** nothing. Spec 003 is built on branch `spec/003-keyboard-move`; its pull request opens on **approve**.
- **Next:** on **approve**, open the pull request for spec 003 and write its number here; then batch E, Auto-Tag All in one write (idea 44).

## Now

| | |
| --- | --- |
| **Version** | 1.35.0 in `package.json` (plus Milestone L and two fixes). The last tagged release is v1.30.0 (2026-11-30). |
| **Working on** | [spec 003](../specs/003-keyboard-move.md) is built and waits on **approve** for its pull request; then batch E (2026-12-11) |
| **Waiting on you** | Turn on Secret Protection (secret scanning and push protection) in the repository's GitHub settings, security finding S3 (2026-12-07). If Visual Previews was ever on: press "Clear Cache" in its settings once, to drop pictures of pages you never saved. Tell us which version is live in the store (not checked). |
| **Last real-world check** | none yet, after spec 000 (the docs check counts specs built after it) |
| **Last tidy-up** | 2026-12-03 |

## Reviews
When each review last ran and is next due (how often: the "When" column in `docs/reviews.md`).
The spec check and fresh eyes run with each spec.

| Review | Last run | Next due |
| --- | --- | --- |
| Health check | never | 2027-03-10 (3 months on), or sooner: at the next tidy-up, or today if you are a newer model than "Last run" names |
| Security review | 2026-12-07 | 2027-03-07 (every 3 months), at the launch review, or when a spec adds sign-in, user data, payments or an outside service |
| Code review | partial 2026-12-03 | now: the parts it left out (repeated code, missing tests, every code rule), then at the next tidy-up |
| UX audit | 2026-12-05 | at the next tidy-up |
| Screen review | partial 2026-12-03 | now: the parts it left out (axe scan, real Chrome, real screen reader), then after the next big screen change |
| Speed check | never | after the next big screen change |
| Check for updates | 2026-12-07 | 2027-01-07 (monthly) |
| Launch review | never | when the owner says **go live** |
| Still worth it? | never | at the next tidy-up, right after the real-world check |
| Backup test | 2026-12-07 | 2027-03-07 (every 3 months) |
| Template health | never | 2027-01-05 (monthly) |

## Next, in order
The open audit and review findings, by impact (sorted 2026-12-07; the owner changed the order the same day). "Batch" = one Fast Lane pull request.
1. Batch A, wrong saved data: currency, own tags [ideas 45, 42] — done, pull request 21
2. Batch B, keyboard slips: number pad and Shift+1 switch Space; focus lost after Detect Price [ideas 41, 43] — done, pull request 22
3. Security review: OWASP Top 10:2025, secrets in files, personal data — done 2026-12-07, [report](archive/2026-12-07/security-review/report.md); S1 and S2 fixed (pull request 24), S3 waits on the owner, C1 is idea 50
4. Batch C, too faint to read: Space bar counts, done items [ideas 33, 36] — split in two (5 code files): C1, counts [idea 33], pull request 25; C2, done items [idea 36], pull request 26
5. Batch D, wrong words: "Default" on motion Off; two "All" buttons [ideas 35, 18] — done, pull request 28
6. Spec: link cards for keyboard and screen readers, one Tab stop, no buttons in buttons [ideas 31, 32] — done, [spec 002](../specs/002-link-cards-keyboard.md), pull request 30
7. Spec: move cards and collections with the keyboard [idea 46] — done, [spec 003](../specs/003-keyboard-move.md)
8. Batch E, Auto-Tag All is slow: save all tags in one write [idea 44]
9. Batch F, page structure: 24 px controls, headings in Details and the Side Panel [ideas 37, 38]
10. Spec: plain words in Settings and on the Welcome screen [ideas 24, 40]
11. Spec: search says when other Spaces have matches [idea 21]
12. Spec: a "New note" button in the Notes Space [idea 16]
13. Batch G, calmer cards: "more" cue on long notes; compact card with no picture after the owner's yes on the look [ideas 26, 20]
14. Low: "Save my open tabs" on Welcome (spec) [idea 22]; plain Detect Price on non-shop pages (spec) [idea 25]
15. Store promo video [idea 3] — added 2026-11-30

## Still to check in Chrome
- Warm Paper (light) and Gruvbox Warm (sharp corners) after the calm board change — added 2026-12-01
- The AI features with AI on, on a computer that has Gemini Nano: Auto-Categorize, price capture, Smart Reorganize — added 2026-12-01
- The hand checks in [TESTING.md](../TESTING.md) before the next store release — added 2026-11-30

## Done in this version
- 2026-12-11 — Move cards and collections without a drag: Alt+Up / Alt+Down on a card or a collection's Reorder button, M or the new Move button for the move menu (up, down, or to another collection or Space), Move up / down in a collection's menu; screen readers hear each new place; the drag library's untested grab mode is off ([spec 003](../specs/003-keyboard-move.md), idea 46)
- 2026-12-11 — Link cards work with the keyboard and screen readers: one Tab stop for the board, arrows and Home / End move real focus, S, D, E, N and Delete act on the card; cards and open tab rows are list items, not buttons ([spec 002](../specs/002-link-cards-keyboard.md), ideas 31 and 32, pull request 30, merged)
- 2026-12-11 — The "Default" badge in Motion Feel sits on Tactile, the real default; Auto-Categorize buttons say what they do: "Set every row" and "Move 3 links", not two "All" buttons; a test checks both (screen finding 9, UX audit Q5, Fast Lane, pull request 28)
- 2026-12-10 — Moved to project template 1.34: the health check has its own Reviews row and is due every 3 months; a read-only reader helper; the docs check says when a newer template is out (pull request 27)
- 2026-12-10 — Done items no longer fade the whole row or card; the strike-through and grey text show they are done, and the text reads at 4.5:1 (screen finding 11, Fast Lane, pull request 26)
- 2026-12-10 — Counts on the active Space chip, the Notes chip and the shown Open Tabs button use the normal text colour, so they read at 4.5:1 in all 12 themes; a test measures them (screen finding 7, Fast Lane, pull request 25)
- 2026-12-07 — "Replace All" downloads a copy of the library first; Visual Previews captures only saved pages (security review S1 and S2, Fast Lane, pull request 24)
- 2026-12-07 — Moved to project template 1.31: a review that skipped part of its job is marked partial and stays due; the screen review runs on the real build (pull request 23)
- 2026-12-07 — Shift+1 and number pad arrows no longer switch Space; keyboard focus stays on a button that turns off and on (code review S3 and S5, Fast Lane, pull request 22)
- 2026-12-07 — "CA$50" and "A$50" keep their own dollar; own tags with dots, plus signs or accents match (code review S4 and C2, Fast Lane, pull request 21)
- 2026-12-07 — The two star buttons (Side Panel filter, Details sort) have a name for screen readers; a test checks every icon-only button (screen finding 8, Fast Lane, pull request 20)
- 2026-12-07 — Moved to project template 1.30: upkeep lines in the docs check; GitHub deletes merged branches (pull request 19)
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

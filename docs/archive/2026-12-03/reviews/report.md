# Code review and screen review — 2026-12-03

Frozen record. Written on 2026-12-07 from the session record of 2026-12-03, because the reports
were given in chat only. The words are shortened; the findings, places and numbers are the same.
"Now" says where each finding stands on 2026-12-07, and links its row in `docs/ideas.md`.

## Code review
**Scope:** source changes since v1.30.0. "Proved" means a test showed the bug; "read" means seen
in the code only. **Not checked:** Chrome, real Gemini Nano; repeated code, missing tests and every
code rule were not finished. **Verdict:** fix the must-fix items first.

| # | Group | Finding, where | Now |
| --- | --- | --- | --- |
| M1 | Must fix | "£1,299" read as £1.30, "1.299,00 €" as 299, proved (`src/lib/product/product-parsers.ts`) | fixed, pull request 3 |
| M2 | Must fix | Detect Price on a saved link erased its spec, proved (`src/hooks/use-quick-stash-product.ts`) | fixed, pull request 3 |
| M3 | Must fix | "RRP: £99.99 Now £79.99" saved £99.99, proved (`product-parsers.ts`) | fixed, pull request 3 |
| M4 | Must fix | A late AI price could get the wrong currency or land on another tab, read | fixed, pull request 3 |
| M5 | Must fix | On one shop, product A's price could be saved on product B, read | fixed, pull request 3 |
| S1 | Should fix | No tags when the AI fails, against decision 0006, proved (`src/lib/tagging/auto-tagger.ts`) | fixed, pull request 6 |
| S2 | Should fix | One storage error stopped Auto-Icon until a reload, proved (`src/jobs/background-sweeps.ts`) | fixed, pull request 7 |
| S3 | Should fix | With NumLock off, number pad arrows switch Space; Shift+1 does too, proved (`src/lib/shortcuts/shortcut-catalog.ts`) | open, idea 41 |
| S4 | Should fix | Own tags such as "next.js" and "c++" never match, proved (`src/lib/tagging/rule-tagger.ts`) | open, idea 42 |
| S5 | Should fix | Keyboard focus can be lost after Detect Price or Stash, read (`src/components/ui/tooltip.tsx`) | open, idea 43 |
| C1 | Could fix | Auto-Tag All is slow: 1,500 links took 6 seconds in a test (`auto-tagger.ts`) | open, idea 44 |
| C2 | Could fix | "CA$50" and "A$50" are saved as US dollars, proved (`product-parsers.ts`) | open, idea 45 |

## Screen review
**Scope:** the web preview with fake data. The board, Details, Notes, the Side Panel, all eight
Settings pages, Quick Edit, New Collection, Auto-Categorize, Health Check, Theme Studio and
Welcome. The board at 1024, 1440 and 1920 px, the Side Panel at 400 and 320 px, the rest at
1440 px. Keyboard, labels, contrast in all 12 themes, wording, code.
**Not checked:** real Chrome, real sites and AI; Smart Reorganize, the crash, loading and failed
save screens; a full axe scan (not installed); a real screen reader, dragging, reduced motion;
contrast in every pop-up in every theme. **Verdict:** OK to go on.

| # | Group | Finding, where | Now |
| --- | --- | --- | --- |
| 1 | Should fix | Prices cut off in Details at 1024 px with Open Tabs open (`details-view.tsx`) | fixed, pull request 9 (idea 27) |
| 2 | Should fix | The active Space hidden in the Space bar in that view (`space-bar.tsx`) | fixed, pull request 9 (idea 28) |
| 3 | Should fix | Finished tasks show ☐ in the Side Panel (`mini-markdown.ts`) | fixed, pull request 9 (idea 29) |
| 4 | Should fix | Focus lost when Settings, New Collection or Quick Edit closes | fixed, pull request 17 (idea 30) |
| 5 | Should fix | A link card takes three or more Tab presses; the rule says one; arrows do not move focus (`link-card.tsx`) | open, idea 31 |
| 6 | Should fix | Buttons inside buttons: 12 link cards, 4 open tabs (`link-card.tsx`, `open-tab-row.tsx`) | open, idea 32 |
| 7 | Should fix | The active Space's count is too faint in 11 of 12 themes (3.60 to 4.39, rule 4.5); the Open Tabs count fails in 3 light themes (`space-bar.tsx`) | open, idea 33 |
| 8 | Should fix | Two star buttons have no name for screen readers (`side-panel-app.tsx`, `details-view.tsx`) | open, idea 34 |
| 9 | Should fix | The "Default" label sits on motion Off; the real default is Tactile (`effects-panel.tsx`) | open, idea 35 |
| 10 | Should fix | Two names: "Retailer" and "Store", "Quick Links" and "Quick Launch" | fixed, pull request 13 (idea 19) |
| 11 | Could fix | Text on done items is faint: 2.78 in Details, 2.93 in the Side Panel | open, idea 36 |
| 12 | Could fix | Some controls are 22 px high (Grid, Details, currency); the smallest allowed is 24 px | open, idea 37 |
| 13 | Could fix | No headings for collections in Details, none in the Side Panel | open, idea 38 |
| 14 | Could fix | Five places use plain black, not a theme colour (for example `dialog.tsx`) | open, idea 39 |
| 15 | Could fix | Hard Settings words, such as "perimeter drop shockwaves" | open, idea 40 |

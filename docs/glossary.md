# Glossary

The words this project uses, in plain English.
Add a line the first time a new term appears in a spec, a decision or a report.
When a term is retired, remove it here and add it to `docs/retired.md`.

| Term | Plain meaning |
| --- | --- |
| Spec | A short plan for one feature, written and approved before any code. |
| Decision | A short note about one big choice and why we made it. Old ones are replaced, never edited. |
| Feature map | `docs/features.md`: the list of everything the product does today. |
| Constitution | `constitution.md`: the shared rules, the same in every project. `AGENTS.md` holds this project's own. |
| Fast Lane | A small fix that needs no spec (rules in `constitution.md`). |
| Living file | A doc that must always be true today. The archive, decisions, logs, research notes and finished specs are history instead (the docs check holds the exact list). |
| Archive | Frozen history. Never a rule. |
| Retired | A word or idea we no longer use. The docs check catches it. |
| Docs check | A small script that checks the docs before every commit: retired words, broken links, sizes, secrets, screen colours and more (its rules are at the top of the script). |
| Fresh eyes | A review by a new session that has not seen the chat, so it judges only the files. |
| Handoff | Three lines at the top of `docs/status.md` that tell the next session where to start. |
| Also called | Other words for a feature, listed on its feature map row so a search finds it. |
| Pre-commit hook | A small script git runs before each commit. It runs the docs check (seconds) and stops the commit if it fails. |
| UI guide | `docs/ui.md`: the one page that says how every screen looks, reads and behaves. |
| Component kit | A ready-made set of buttons, inputs and other screen parts, so every screen matches. |
| Design token | A named colour, font or size (like `primary`). Screens use the name, never the raw value. |
| Empty, loading, error state | What a screen shows when there is no data yet, while it waits, and when something fails. |
| Contrast | How much text stands out from its background. At least 4.5 : 1, so it is easy to read. |
| Review | A named check from `docs/reviews.md` (for example "security review"). It reports findings and changes nothing. |
| Must fix / Should fix / Could fix | How serious a review finding is: breaks or leaks, causes trouble later, small polish. |
| Template version | The version of the project template this project came from, written at the top of `constitution.md`. |
| Board | The New Tab page of Stash, with collections of cards. |
| Space | A separate board with its own collections (Work, Shopping). |
| Notes Space | A Space that Stash makes by itself. It shows every note from all Spaces and is never saved. |
| Collection | A named group of cards in a Space. |
| Link card | A card for one saved link. |
| Note card | A card with only Markdown text. It has no link. |
| Card note | A Markdown note attached to a link card. |
| "Why I saved this" | The short line of text on a link card (the `note` field). |
| Session | A collection made from the open tabs, with the date in its name. |
| Stash (verb) | To save a tab or page as a card. |
| Quick Stash | Saving the page you are on, from the Side Panel or with Alt+Shift+D. |
| Wake Up | Opening every link of a collection as a Chrome tab group. |
| Rail | The Open Tabs sidebar on the right of the board. |
| Smart View | A ready-made filter (recently added, recently opened, untagged). |
| Rule (Tier 1) | A user's own rule: this site or word goes to that collection. |
| Library memory | Choosing a collection because the same site is mostly saved there already. |
| Best guess | Choosing a collection by words shared with its saved links. |
| Auto-Categorize | Suggesting a collection for each link of a session, in one review window. |
| On-device AI | Chrome's built-in AI (Gemini Nano). It runs on the user's computer. |
| Recently Deleted | Deleted items, kept for 7 days. |
| Backup | A JSON file with the whole library (`schemaVersion: 1`). |
| Feature catalog | The code file with the words users see for each feature. |
| Theme Studio | The screen where a user makes a theme. |
| Motion tiers | Off, Reduced, Tactile (the default), Arcade. |
| VFX | The drawn effects in Arcade (dust, cracks, sparks). |
| Web preview | The New Tab page as a normal website with fake data, for testing. |
| Trace | Another app of the owner. Stash may send data to it later. Not ADOS. |
| ADOS (Life OS) | Another app of the owner. Not Trace. |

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
| Lead / reader | The lead is the main agent: it plans, writes, decides and reviews. The reader is a cheaper helper agent that only reads (searches, summaries, checks) and reports back. |
| Living file | A doc that must always be true today. The archive, decisions, logs, research notes and finished specs are history instead (the docs check holds the exact list). |
| Archive | Frozen history. Never a rule. |
| Retired | A word or idea we no longer use. The docs check catches it. |
| Docs check | A small script that checks the docs before every commit: retired words, broken links, sizes, secrets, screen colours and more (its rules are at the top of the script). It also prints `upkeep:` lines, never failing on them: chores that are due, such as an overdue review or merged branches to delete. |
| Fresh eyes | A review by a new session that has not seen the chat, so it judges only the files. |
| UX audit | A review where the agent uses the app like a demanding new user and critiques the whole product with standard expert methods: what is clunky, slow or missing, and what to add. (UX: user experience, how it feels to use.) |
| Handoff | Three lines at the top of `docs/status.md` that tell the next session where to start. |
| Big swing | A rewrite of a working part, a redesign, or a new tool, framework or service. It is booked for a date when the owner has time for it, not started on the spot. |
| Time-box | A spec's planned size in sessions: the time it is worth, not a guess of how long it takes. Past it, the agent stops and asks whether it is still worth it. |
| Backup test | A review that restores the newest backup or export into a separate copy, to prove saved data can really come back. |
| Force-push | A push that overwrites the history on GitHub, so commits there can be lost. The push guard refuses it. |
| Given / When / Then | How a spec writes each acceptance check: how things start, one action, and what must be true after it. |
| Least privilege | Each tool and person gets only the access it needs. The agent never holds the keys to live data. |
| Guardrail | A rule or check that protects the project from slips, like the push guard, the time-box or a due review. It nudges; the owner still decides. |
| Guardrail log | `docs/guardrail-log.md`: one dated line each time a guardrail acts (catches something, finds nothing, or is skipped). |
| Template health | A monthly review that reads the guardrail log: which rules catch things, which never fire, and which keep being skipped. |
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
| Quick Launch | The optional strip of one-click links at the top of the board. Not "Quick Links". |
| Starred | A card marked as a favourite. Not "Highlighted". |
| Done / bought | A card ticked off: a task done, or an item bought. |
| Store | The shop a product comes from. Details can group rows by store. Not "Retailer". |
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
| Tab stop | A place the Tab key lands on. Fewer stops means fewer key presses to get past a part of the screen. |
| Roving focus | One Tab stop for a whole group (the board); arrow keys move focus inside it. The W3C name is "roving tabindex". |
| Move menu | The menu on a card (the M key, or the "Move" hover button) with Move up, Move down and Move to a collection or Space ([spec 003](../specs/003-keyboard-move.md)). |
| Live region | A hidden part of the page that a screen reader reads out loud when its text changes (`aria-live`). |
| WCAG | The Web Content Accessibility Guidelines: the W3C's list of rules that make web pages usable for disabled people. "AA" is the level most laws ask for. |

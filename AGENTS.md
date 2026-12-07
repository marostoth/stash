Read [constitution.md](constitution.md) first: the shared rules. This file holds only this project's own.

# AGENTS.md — this project's rules

Only facts an agent cannot learn from the code, and rules that are true for
this project alone. A rule here may add to the constitution, never contradict it. A rule that would
help every project belongs in the template's constitution instead (mark it `(template?)`).
What the product is lives in `docs/product.md`; design principles and the tech stack are decisions
in `docs/decisions/`. This file never restates them.

## Project profile
- **Project name:** Stash
- **One line:** A free Chrome extension for people who save many links and keep many tabs open: a visual board instead of the New Tab page, plus a Side Panel. The full picture is in `docs/product.md`.
- **Mode:** Full Project
- **Commands:** install `pnpm install`; run `pnpm dev` (in Chrome) or `pnpm preview:web` (as a website with fake data); **`pnpm check`** runs every check (lint, types, tests, docs check, build); `pnpm check:fix` fixes format; `pnpm zip` packs the store file.

## Project rules
Each with its date and source (the owner's words or a link), added only after the owner's yes.
"Old rules" means `docs/archive/kickoff/AGENTS.md`.

**Git**
- The main branch is `master`. Where the constitution says `main`, read `master`. (2026-12-03, the owner's answer 2)
- The closing handoff goes in the same pull request as the work. Before the owner says **merge**, update `docs/status.md` on the work's branch so it reads true once merged ("pull request N, merged"). No separate handoff branch after a merge, so `master` never shows a stale status. (2026-12-07, the owner: "put the closing handoff note in the same PR as the fix, so master never shows a stale status") (template?)

**Add-ons**
- These licences are also allowed, on top of the constitution's list: `lightningcss` (MPL-2.0), `tslib` (0BSD), `graceful-fs` (BlueOak-1.0.0). All three come in through Tailwind, Vite or Radix. Any other licence outside the list still needs the owner's yes. (2026-12-07, the owner: "I approved them today because they're permissive and needed by Tailwind, Vite and Radix"; [report](docs/archive/2026-12-07/reviews/report.md))

**Code**
- Pure data files and test files have no line limit. All other code files stay at 500 lines or fewer, and the check warns above 300. (2026-12-03, the owner's answer 4; old rules, section 4)
- New tunable numbers go in `src/config/`. Older ones move there only when they are touched. (2026-12-03, the owner's answer 6)
- File names are kebab-case (`link-card.tsx`), components PascalCase, functions and variables camelCase. Eleven older files do not follow this yet. (2026-11-25, old rules, section 4)
- Never use `dangerouslySetInnerHTML` or `eval`. Manifest V3 blocks them, and they are unsafe. (2026-11-25, old rules, section 4)
- No abstraction layers or speed tricks before they are needed. (2026-11-25, old rules, section 4)

**WXT and Chrome**
- Import storage from `#imports` or `wxt/utils/storage`. Never from `wxt/storage`, `wxt/sandbox` or `wxt/client` (removed). (2026-11-25, old rules, section 3)
- Give each storage item a `version` and a `fallback` with `storage.defineItem`. (2026-11-25, old rules, section 3)
- If WXT words (`defineBackground`, `browser`) show type errors, run `pnpm exec wxt prepare`. Never add made-up imports. (2026-11-25, old rules, section 3)
- In tests, call `fakeBrowser.reset()` between tests. Mock a WXT helper by its real path (`wxt/utils/storage`), never `#imports`. (2026-11-25, old rules, section 3)
- Before using Chrome's AI, check `typeof LanguageModel !== 'undefined'`, then `LanguageModel.availability(...)` with text input and output in English. (2026-11-25, old rules, section 3)
- If the AI model must be downloaded, call `LanguageModel.create()` only from the user's click, and show the progress. (2026-11-25, old rules, section 3)
- Always call `session.destroy()` in `finally`. A missing or failing AI never blocks a save. (2026-11-25, old rules, section 3)

**Tests and trying it**
- Test the logic and data where a silent bug hurts users: saving and upgrades, the Duplicate URL Guard, tab session filters, rules and AI fallback, backup and restore, bookmark and theme import. (2026-11-25, old rules, section 5)
- No screen snapshot tests, no simulated drag tests and no Playwright tests. The owner checks looks and drag feel in Chrome. (2026-11-25, old rules, section 5)
- The walkthrough of every spec has exact click-by-click steps for Chrome. Do the hand checks in `TESTING.md` before a store release. (2026-11-25, old rules, section 6)

## Pitfalls (learned the hard way)
One dated line each: what went wrong, and the rule that prevents it (see "Pitfalls" in the constitution).
- 2026-12-03: `python -` (or any Python that reads from a pipe or heredoc) hangs on the owner's Windows computer until it times out. Run a script file, or use Node. (the owner's answer 8)

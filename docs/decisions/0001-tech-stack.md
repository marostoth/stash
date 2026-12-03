# 0001 Tech stack

Status: accepted
Date: 2026-12-03
Kind: technical
Replaces: none

## Context
The owner asked (2026-12-03) to keep the current stack and record it as the first decision. It has been
in use since 2026-11-25. Before this, it was spread over the old rules file, `SPEC.md` and `BLUEPRINT.md`,
and those lists did not fully agree. `package.json` is the truth for exact versions.

## Decision
- **Form:** a Chrome extension (Manifest V3), built with **WXT**. Source in `src/`, pages in `src/entrypoints/`. The manifest is set in `wxt.config.ts`, never by hand.
- **Language and UI:** **TypeScript** (strict) and **React 19**.
- **Styling:** **Tailwind CSS 4** on CSS variables, with our own small components in `src/components/ui/` on **Radix** (dialog, dropdown menu, tooltip, slot). Icons: **Lucide**. Toasts: **Sonner**. Movement: **Motion**.
- **Drag and drop:** **@dnd-kit/react**.
- **Short-lived screen state:** **Zustand**. Saved data: WXT storage ([0004](0004-local-storage-one-repository.md)).
- **AI (optional):** Chrome's built-in `LanguageModel` (Gemini Nano), on the device only ([0006](0006-script-first-ai-optional.md)).
- **Tools:** Node 22 or newer, **pnpm**, **Biome** (lint and format), **Vitest** with `WxtVitest`. The web preview runs on **Vite**.
- Not used: ESLint, Prettier, Playwright.

## Consequences
Easier: one language, one lint tool, fast tests without a browser.
Harder: WXT and Chrome APIs change, so agents must check the project rules before using them.
We would revisit this if WXT stopped being maintained, or if another browser became a goal.

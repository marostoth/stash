# Architecture

How the parts fit together, and how to add things without breaking them.
The tech stack itself is a decision ([0001](decisions/0001-tech-stack.md)); this page shows how it is used.
Last checked: 2026-12-03.

## Layers

Arrows mean "uses". Entrypoints, components, hooks, jobs and store are screen code (a few hooks use parts of components).
Nothing in `src/lib/` may use screen code. Lint checks this.

```text
  src/entrypoints/  newtab, sidepanel, background.ts: where Chrome starts Stash
     ▼
  src/components/   screens and parts
     ▼
  src/hooks/        connect screens to data and workflows
     ▼
  src/jobs/         background work that shows progress on screen (auto-icon, auto-tag, AI download)
     ▼
  src/store/        short-lived screen state (Zustand)
     ▼
  src/lib/          pure logic and engines: search, rules, prices, themes, notes, import and export
     ├ lib/storage/ the only home for saved data: repo.ts, lock, upgrades
     └ lib/types/   the data shapes
```

New tunable numbers go in `src/config/` (the owner's choice, 2026-12-03; the folder is made when the first one is added).
Older numbers live next to the code that uses them, and move only when they are touched.

Rules that checks enforce:
- `src/lib/` never uses screen code; at most 500 lines in a code file: lint (`biome.json`).
- Docs, secrets, raw colours: `scripts/docs-check.mjs` (its rules are at the top of the file). It also runs before each commit.
- Text sizes: `src/lib/ui/type-scale.test.ts`.
- Corners and the focus ring: `src/lib/ui/shape-focus.test.ts`.
- Contrast in all themes: `src/lib/themes/contrast.test.ts`.
- Features can be found, and their words are complete: `src/lib/discovery/feature-catalog.test.ts`.
- Saved data stays correct after random actions: `src/lib/storage/data-safety.test.ts`.
- Old libraries still load: `src/lib/storage/legacy-upgrade.test.ts`.

## Folders

| Path | What |
| --- | --- |
| `src/components/workbench/` | the board: Space bar, collections, cards, notes, Details, Open Tabs |
| `src/components/settings/` | the 8 Settings pages |
| `src/components/sidepanel/` | the Side Panel and Quick Stash |
| `src/components/reorganize/`, `src/components/health/`, `src/components/themes/`, `src/components/onboarding/` | Smart Reorganize, Health Check, Theme Studio, the tour |
| `src/components/ui/` | the component kit ([UI guide](ui.md)) |
| `src/hooks/`, `src/jobs/`, `src/store/` | workflows, background work, short-lived screen state |
| `src/lib/storage/` | all saved data: `repo.ts`, `items.ts` (the keys), `storage-lock.ts` |
| `src/lib/types/` | the data shapes (`stash.ts`) |
| `src/lib/categorizer/`, `src/lib/tagging/`, `src/lib/icons/`, `src/lib/reorganize/` | choosing collections, tags, icons and new groups |
| `src/lib/product/` | reading prices and product details from a page |
| `src/lib/import-export/` | backup, bookmark files, emergency backup, AI prompts |
| `src/lib/tabs/`, `src/lib/background/`, `src/lib/previews/`, `src/lib/health/` | work with Chrome tabs, the address bar, pictures and link checks |
| `src/lib/notes/`, `src/lib/onboarding/`, `src/lib/discovery/`, `src/lib/shortcuts/` | Notes Space, tour, feature catalog, shortcuts |
| `src/lib/themes/`, `src/lib/motion/`, `src/lib/audio/`, `src/lib/vfx/` | look, movement, sound and drawn effects |
| `src/lib/dnd/`, `src/lib/ui/`, `src/lib/utils/` | drag helpers, layout, small helpers |
| `preview-web/` | the web preview with a fake Chrome and demo data |
| `scripts/` | tools that run by hand |
| `public/icon/` | extension icons |

## Things that break easily

- **Cards and drag:** `LinkCard` and `NoteCard` must be direct children of the grid, with the drag reference on an outer plain `div`. An extra keyed wrapper leaves cards stretched.
- **Drag:** save the order only on drop. Never write saved data while the pointer moves.
- **Writes:** only functions at the top level of `stashRepo` take the lock. A lock inside a lock never ends.
- **Saved data in screens:** the storage watchers reuse unchanged objects (`src/lib/utils/structural-sharing.ts`). Do not copy every item on each change, or every card redraws.
- **Links:** show and import only `http` and `https` addresses (`src/lib/utils/url.ts`).
- **Notes:** standalone notes have no address. Leave them out of Wake Up, Health Check, address bar search, Quick Launch, HTML export, shopping lists, Smart Reorganize, Duplicate Finder and Auto-Tag.
- **Effects:** Arcade effects draw on the canvas in `src/lib/vfx/`. They never change layout or drop timing.
- **Text size names:** `cn()` must know the six size names (`src/lib/utils/cn.ts`), or it drops them.
- **Side Panel in development:** a panel that was open during `pnpm dev` keeps old code until it is closed and opened again.

## Files near the 500-line limit
Before adding to one of these, split it by concept: `attached-note-overlay.tsx`, `use-triage-workflow.ts`, `bundle-parsers.ts`,
`space-bar.tsx`, `HealthCheckModal.tsx`, `nano-engine.ts`, `collection-section.tsx`, `details-view.tsx`.
Pure data files and test files have no limit (the owner's choice, 2026-12-03).

## Recipes

### Recipe 1 — Add a setting
1. Add the field and its default in `src/lib/types/stash.ts`. Make it optional, so old backups load.
2. Read it safely in `parseSettings` (`src/lib/import-export/bundle-parsers.ts`).
3. Add the control to the right page in `src/components/settings/`.
4. Add a test for a backup that does not have the field.

### Recipe 2 — Add a feature a user can see
1. Add an entry in `src/lib/discovery/feature-catalog.ts`.
2. Use `<Tip>` for its button, and `data-tour` if the tour points at it.
3. Add or change its row in [features.md](features.md).

### Recipe 3 — Change saved data
1. Raise the version of the key in `src/lib/storage/items.ts`, with an upgrade step.
2. Add a library from the last release to `src/lib/storage/fixtures/legacy/`, and test it.
3. Check the backup reader and [decision 0005](decisions/0005-old-data-keeps-working.md).

### Recipe 4 — Release to the store
1. Run `pnpm check`, then the hand checks in [TESTING.md](../TESTING.md).
2. Raise the version in `package.json`, and run `pnpm zip`.
3. Update [STORE_LISTING.md](../STORE_LISTING.md) and [PRIVACY.md](../PRIVACY.md) if features or permissions changed.
4. The owner uploads the file and adds a version tag.

# Features

What the product does today: one row per thing a user can do or see.
This is the first place to look before planning any work. It is a map, not a history:
when a feature changes, its row changes; when it is removed, its row goes.
The docs check fails if a `built` spec is not linked here.

Rows are grouped by area, one heading each; specs name their area from these headings. Keep each row to one line.
**Also called:** the other words people (and studies) use for the same thing, so a search finds it.
When a search missed a row because it used another word, add that word to the row.
**Specs:** newest first. When a newer spec changed a rule of an older one, write "NNN (replaces the rule of MMM)".
The docs check also fails if a code path here does not exist (write paths from the project root).
"—" in Specs means: built before specs existed (up to version 1.35.0); see the archived [plan](archive/kickoff/PLAN.md).
**✓** means: the main code file was opened and its main part checked on 2026-12-03. Other rows come from the feature catalog and the archived plan.
The words that users see for each feature live in `src/lib/discovery/feature-catalog.ts` ([decision 0011](decisions/0011-every-feature-can-be-found.md)).
Last update: 2026-12-03.

## Open items (not built)
- **Send data to Trace.** Later, not built, nothing to build yet (row 1 in [ideas](ideas.md)). It needs a new decision first, because today nothing leaves the device ([0002](decisions/0002-local-first-no-server.md)).

## Board and search

| Feature (plain words) | Also called | Where in the code | Specs |
| --- | --- | --- | --- |
| Live search by title, address, note, tag or collection name ✓ | find, filter, Ctrl+K, `is:starred` | `src/lib/utils/search.ts` | — |
| Search all Spaces ✓ | global search, globe button | `src/lib/utils/search.ts` | — |
| Spaces: separate boards | workspaces, tabs, boards | `src/lib/storage/spaces-ops.ts` | — |
| Starred filter ✓ | favourites | `src/components/workbench/board-filter-controls.tsx` | — |
| Smart Views: added in 7 days, recently opened, untagged ✓ | views, frequent, Most Opened | `src/lib/utils/search.ts` | — |
| Tag filter bar | hashtags, tag chips | `src/components/workbench/tag-filter-bar.tsx` | — |
| Grid and Details views, collapse all | table, list view | `src/components/workbench/details-view.tsx` | — |
| Card size and board width | density, micro, compact, comfortable | `src/components/settings/general-panel.tsx` | — |
| Quick Launch strip (off by default) | dock, pins, Quick Links | `src/components/workbench/quick-launch-bar.tsx` | — |
| Keyboard use: one Tab stop for the board, arrows, Home / End, Enter, Esc, 1–9, ? | shortcuts, spotlight, roving focus | `src/hooks/use-workbench-shortcuts.ts` | [002](../specs/002-link-cards-keyboard.md) |
| Guided tour, one-time tips, What's New ✓ | onboarding, help | `src/lib/onboarding/tour-steps.ts` | — |
| Welcome screen for an empty library ✓ | first run, starter collections | `src/components/workbench/empty-state.tsx` | — |

## Collections and cards

| Feature (plain words) | Also called | Where in the code | Specs |
| --- | --- | --- | --- |
| Collections: add, rename, colour, collapse, delete | folders, groups, lists | `src/lib/storage/collections-ops.ts` | — |
| Sort a collection (manual, A–Z, newest, opened, price) | order | `src/lib/utils/collection-sort.ts` | — |
| Collection icon, tint and cover view | look, appearance, auto-icon | `src/components/CollectionAppearancePopover.tsx` | — |
| Link cards and Quick Edit (pencil; right-click gives Chrome's menu) | bookmarks, edit link | `src/components/workbench/quick-edit-modal.tsx` | [001](../specs/001-card-actions-on-hover.md) |
| Card actions: star, edit, done, move, delete, shown on card hover; S, D, E, N, M and Delete on the card that has focus | card drawer, hover actions, card keys | `src/components/workbench/card-action-drawer.tsx`, `src/hooks/use-card-keys.ts` | [001](../specs/001-card-actions-on-hover.md), [002](../specs/002-link-cards-keyboard.md), [003](../specs/003-keyboard-move.md) |
| Done / bought, and Hide done | checked, tick off | `src/lib/utils/checked-filter.ts` | — |
| Same address only once in a collection ✓ | Duplicate URL Guard | `src/lib/utils/link-duplicates.ts` | — |
| Select many links | multi-select, bulk bar | `src/components/workbench/bulk-action-bar.tsx` | — |
| Drag to organise, or move without a drag: Alt+Up / Alt+Down on a card or a collection's Reorder button, the move menu (M or the Move button), Move up / down in a collection's menu | drag and drop, reorder, move, keyboard move, move menu | `src/hooks/use-workbench-dnd.ts`, `src/lib/ui/card-move-actions.ts` | [003](../specs/003-keyboard-move.md) |
| Hover preview | peek, Space key | `src/components/workbench/link-preview-popover.tsx` | — |
| Visual Previews: page pictures (opt-in) | thumbnails, screenshots, cover | `src/lib/previews/worker-capture.ts` | — |
| Delete with Undo, and Recently Deleted for 7 days ✓ | trash, restore, bin | `src/lib/storage/trash-ops.ts` | — |

## Tabs and sessions

| Feature (plain words) | Also called | Where in the code | Specs |
| --- | --- | --- | --- |
| Open Tabs rail, and stash a tab | sidebar, drag a tab | `src/components/workbench/open-tabs-sidebar.tsx` | — |
| Save Session, Save & Close ✓ | save all tabs, include pinned tabs | `src/lib/tabs/session-filter.ts` | — |
| Wake Up: open a collection as a tab group or window ✓ | open all, restore session | `src/components/workbench/collection-wake.ts` | — |
| Clear Tabs, with Reopen | close tabs, tidy window | `src/lib/tabs/clearFilter.ts` | — |
| Auto-Categorize a session in one review window | Auto-Triage, triage, sort session | `src/hooks/use-triage-workflow.ts` | — |

## Notes

| Feature (plain words) | Also called | Where in the code | Specs |
| --- | --- | --- | --- |
| Note cards: Markdown and checklists | standalone notes, to-do | `src/components/workbench/note-card.tsx` | — |
| Card notes on a link | attached note, `cardNote` | `src/components/workbench/card-note-popover.tsx` | — |
| Notes Space: all notes in one place ✓ | virtual Space, all notes | `src/lib/notes/notes-space.ts` | — |
| Locate a note's card, and copy a note | jump to card | `src/hooks/use-notes-space-controller.ts` | — |

## Shopping

| Feature (plain words) | Also called | Where in the code | Specs |
| --- | --- | --- | --- |
| Store, spec, price and quantity | product details | `src/components/workbench/product-fields-section.tsx` | — |
| Detect Price on a shop page ✓ | Product Extraction, price capture, scrape | `src/lib/product/product-parsers.ts` | — |
| Totals, remaining cost, price change badges | subtotal, price tracking | `src/lib/utils/price-math.ts` | — |
| Copy shopping list ✓ | export list, Markdown list | `src/lib/utils/shopping-export.ts` | — |
| Group by shop in Details | Retailer, store view | `src/components/workbench/details-store-section.tsx` | — |

## Side Panel and Chrome

| Feature (plain words) | Also called | Where in the code | Specs |
| --- | --- | --- | --- |
| Side Panel next to any page | pocket workbench, Alt+Shift+S | `src/components/sidepanel/side-panel-app.tsx` | — |
| Quick Stash the page you are on ✓ | save page, capture, Stash Tab | `src/components/sidepanel/quick-stash-card.tsx` | — |
| Save by shortcut or right-click ✓ | Alt+Shift+D, context menu | `src/lib/background/context-menu-handler.ts` | — |
| Address bar search ✓ | omnibox, `s` | `src/lib/background/omnibox-handler.ts` | — |

## Library and data

| Feature (plain words) | Also called | Where in the code | Specs |
| --- | --- | --- | --- |
| Backup and restore: Merge or Replace ✓ | JSON export, import | `src/lib/import-export/bundle.ts` | — |
| Emergency backup when the app crashes | panic backup, error screen | `src/lib/import-export/panic-backup.ts` | — |
| Import Chrome bookmarks or an HTML file | Toby, Netscape, migration | `src/lib/import-export/bookmarks-html.ts` | — |
| Export bookmarks as HTML | Netscape export | `src/lib/import-export/bookmarks-html-export.ts` | — |
| Prompts to check a backup with an outside AI | AI audit, ChatGPT, Claude | `src/lib/import-export/ai-audit-prompt.ts` | — |
| Choose a collection: rules, memory, AI, word match ✓ | auto-categorizer, Best guess, Tier 1 | `src/lib/categorizer/categorizer.ts` | — |
| Auto-Tag, with or without AI | tags, labels | `src/lib/tagging/auto-tagger.ts` | — |
| Optional on-device AI, off by default | Gemini Nano, LanguageModel | `src/lib/categorizer/nano-engine.ts` | — |
| Smart Reorganize (needs AI) | suggest new collections | `src/lib/reorganize/engine.ts` | — |
| Library Health Check | dead links, broken links, clutter | `src/lib/health/scanner.ts` | — |
| Duplicate Finder across Spaces | same link twice | `src/lib/utils/duplicates.ts` | — |
| Background activity tray | running jobs, progress | `src/components/workbench/background-jobs-tray.tsx` | — |

## Look and feel

| Feature (plain words) | Also called | Where in the code | Specs |
| --- | --- | --- | --- |
| 12 built-in themes ✓ | skins, dark mode, light mode | `src/lib/themes/presets.ts` | — |
| Theme Studio, and share themes | custom theme, `.stash-theme.json` | `src/components/themes/ThemeStudio.tsx` | — |
| Backdrops and wallpaper | background picture | `src/lib/themes/wallpaper-store.ts` | — |
| Motion: Off, Reduced, Tactile, Arcade ✓ | animation, effects, VFX | `src/lib/motion/presets.ts` | — |
| Sound packs and own sounds (off by default) | foley, audio, SFX | `src/lib/audio/foley.ts` | — |

## Developer tools

| Feature (plain words) | Also called | Where in the code | Specs |
| --- | --- | --- | --- |
| Web preview of the New Tab and Side Panel ✓ | `pnpm preview:web`, `?panel` | `preview-web/vite.config.ts` | — |
| Make a large test library | load test | `scripts/make-large-library.mjs` | — |

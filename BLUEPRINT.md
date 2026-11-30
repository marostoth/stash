# Stash — Master Architecture Blueprint (v1.30.0)

**Product Identity:** Local-first Chrome Manifest V3 extension replacing the New Tab page with a tactile, studio-grade bookmark and open-tab workbench, paired with a docked Side Panel companion. Published publicly on the Chrome Web Store (`dplechafagddelmdjcgliojekehbdkdc`) as a free, non-trader project with zero backend, zero cloud accounts, and zero telemetry.

---

## 1. Tech Stack, Surfaces & Manifest

* **Core Stack:** WXT `^0.21.5` (MV3, `srcDir: 'src'`), React 19, TypeScript (`strict: true`, zero explicit `any`), Tailwind CSS v4 (`@tailwindcss/vite`), Radix/shadcn primitives, Motion (`motion/react`), `@dnd-kit/react`, Zustand (transient UI state only), Biome `2.6.8`, Vitest `5.1.1` + `WxtVitest`.
* **Entrypoints (`src/entrypoints/`):**
  * `background.ts` — MV3 service worker (context menus, `s <query>` Omnibox search, keyboard commands, preview capture messaging).
  * `newtab/` — Primary full-board workbench overriding Chrome's New Tab page.
  * `sidepanel/` — Docked pocket workbench triggered via toolbar icon or `Alt+Shift+S`.
* **Keyboard Commands & Omnibox (`wxt.config.ts`):**
  * Omnibox keyword: `s <query>`
  * `open-stash-sidepanel`: `Alt+Shift+S`
  * `quick-stash-active-tab`: `Alt+Shift+D`

| Permission Tier | Keys | Purpose / Disclosure Scope |
| :--- | :--- | :--- |
| **Required** | `storage`, `unlimitedStorage`, `tabs`, `tabGroups`, `sidePanel`, `contextMenus` | Local library persistence, Open Tabs sidebar & session capture, "Wake Up" named Chrome Tab Groups, Side Panel companion, right-click stashing. |
| **Optional** | `bookmarks`, `scripting` | User-initiated Chrome Bookmarks import; Side Panel active-tab product metadata extraction. |
| **Optional Host** | `https://*/*`, `http://*/*` | Requested only for three opt-in features: **Visual Previews**, **Library Health Check**, and **Product Extraction**. |

---

## 2. Module Map (`src/`)

* **`src/components/workbench/`** — Board surface (`workbench.tsx`, `space-bar.tsx`, `space-bar-controls.tsx`, `space-bar-popovers.tsx`, `collection-section.tsx`, `collection-grid-item.tsx`, `link-card.tsx`, `card-note-popover.tsx`, `card-note-undo-toast.ts`, `copy-note-button.tsx`, `note-card.tsx`, `note-card-overlay.tsx`, `note-card-overlay-reader.tsx`, `note-card-inline-editor.tsx`, `note-backdrop-scrim.tsx`, `notes-space-view.tsx`, `notes-space-details-row.tsx`, `attached-note-card.tsx`, `attached-note-overlay.tsx`, `workbench-board.tsx`, `collection-title-button.tsx`, `collection-motion-shell.tsx`, `collection-wake.ts`, `details-row-toggles.tsx`, `card-foil-wrapper.tsx`, `drag-ghost.tsx`, `details-view.tsx`, `details-collection-section.tsx`, `details-store-section.tsx`, `details-row.tsx`, `details-note-row.tsx`, `open-tabs-sidebar.tsx`, `open-tab-row.tsx`, `open-tabs-bridge.tsx`, `dnd-blur-guard.tsx`, `workbench-skeleton.tsx`, `bulk-action-bar.tsx`, `triage-modal.tsx`, `quick-edit-modal.tsx`, `quick-edit-toggles.tsx`, `wallpaper-layer.tsx`).
* **`src/components/settings/`** — 3 navigation groups across 8 tabs: *Preferences* (`General`, `Shortcuts`), *Look & Feel* (`Appearance`, `Effects`, `Sounds`), *Library & Data* (`AI & Rules`, `Library Tools`, `Backup & Import`), plus live Gemini Nano availability status.
* **`src/components/sidepanel/`** — Docked pocket workbench (`side-panel-app.tsx`, `side-panel-header.tsx`, `side-panel-space-bar.tsx`, `side-panel-collection-list.tsx`, `side-panel-link-row.tsx`, `side-panel-note-row.tsx`, `quick-stash-card.tsx`, `quick-stash-hero.tsx`, `quick-stash-collection-picker.tsx`, `quick-stash-chips.tsx`, `quick-stash-product-panel.tsx`).
* **`src/components/reorganize/`, `health/`, `themes/`, `ui/`** — Multi-step Smart Reorganize wizard (`reorganize-undo-toast.ts`), Link Health Check UI, `ThemeStudio.tsx`, `vfx-canvas.tsx`, Radix primitives, `mini-markdown.tsx`, `mini-markdown-toolbar.tsx`, `rolling-number.tsx`, `rolling-currency.tsx`, and `error-boundary.tsx`.
* **`src/hooks/`** — Data & workflow orchestration (`use-stash-data.ts`, `use-workbench-dnd.ts`, `use-workbench-shortcuts.ts`, `use-container-shake.ts`, `use-card-foil-tilt.ts`, `use-card-note-popover.ts`, `use-note-card-hover.ts`, `use-notes-space-controller.ts`, `use-copy-note-text.ts`, `use-link-card-actions.ts`, `use-debounced-order-qty.ts`, `use-stamp-feedback.ts`, `use-theme-hover-preview.ts`, `use-progressive-reveal.ts`, `use-storage-write-error-toast.ts`, `workbench-space-drop.ts`, `use-open-tabs.ts`, `use-active-tab.ts`, `use-quick-stash-categorizer.ts`, `use-quick-stash-product.ts`, `use-reorganize-workflow.ts`, `use-triage-workflow.ts`, `use-auto-tag-sweep.ts`, `use-health-scan.ts`).
* **`src/store/`** — Ephemeral Zustand stores only (`ui-store.ts` composed with the `ui-card-cues.ts` slice and `ui-store-types.ts`, `selection-store.ts`, `fx-store.ts`, `background-jobs-store.ts`, `open-tabs-store.ts`). Never used as durable storage.
* **`src/lib/`** — Domain logic & engines:
  * `storage/` — Single repository boundary (`repo.ts`, `items.ts`, `storage-lock.ts`, `spaces-ops.ts`, `collections-ops.ts`, `links-ops.ts`, `links-batch-ops.ts`, `rules-ops.ts`, `trash-ops.ts`, `delete-undo-ops.ts`, `reorganize-ops.ts`, `backup-ops.ts`, `write-errors.ts`, `library-invariants.ts`).
  * `vfx/` — 2D `<canvas>` impact & fracture engine (`engine.ts`, `types.ts`, `math.ts`, `sprites.ts`, `primitives.ts`, `packs/iron-ember.ts`, `packs/fissures.ts`).
  * `audio/` — Procedural Web Audio engine (`foley.ts`, `audio-bus.ts`, `audio-math.ts`, `audio-synth.ts`, `combo.ts`, `sound-packs*.ts`, `custom-sfx-store.ts`, `custom-sfx-player.ts`).
  * `dnd/` — DnD types, sensors & DOM reconciliation (`types.ts`, `reconcile-dom.ts`, `workbench-sensors.ts`, `card-paint.ts`).
  * `notes/` — Virtual Notes Space selectors (`notes-space.ts`: `selectNotesSpaceSnapshot`, `isNoteBearingItem`, `selectNotesKeyboardLinks`).
  * `utils/` safety helpers — `link-duplicates.ts` (single Duplicate URL Guard), `legacy-links.ts` (pre-1.26 empty-URL upgrade), `structural-sharing.ts` (reuse unchanged storage objects), `progressive-reveal.ts`, `checked-filter.ts`, `popover-guard.ts`.
  * `import-export/` — JSON bundle (`bundle.ts`, `bundle-parsers.ts`), Netscape HTML import/export, Chrome Bookmarks importer, Panic backup, and external AI prompt generator (`ai-audit-prompt.ts`).
  * Feature modules: `categorizer/`, `reorganize/`, `tagging/`, `icons/`, `health/`, `product/`, `previews/`, `tabs/`, `themes/`, `motion/` (`presets.ts`, `tactile.ts`, `arcade.ts`, `physics.ts`), `background/`, `shortcuts/`, `types/`, `utils/`.

---

## 3. Data Schema, Persistence & Safety Invariants

### Schema Contract (`src/lib/types/stash.ts`, `schemaVersion: 1`)
* **Timestamps:** Every timestamp across the entire schema (`exportedAt`, `createdAt`, `updatedAt`, `lastOpenedAt`, `capturedAt`) is an **ISO-8601 `string`** (`new Date().toISOString()`).
* **Backup Envelope:** `app: 'stash'`, `schemaVersion: 1`, `exportedAt`, `spaces`, `collections`, `links`, `rules`, `settings`, `customThemes`.
* **Core Entities:**
  * `Space`: `id`, `name`, `icon?`, `order`, `densityOverride?`, `viewMode?` (`grid|details`), `groupBy?` (`collection|store` — labeled `Collection | Retailer` in the UI), `hideChecked?` (Space-scoped, not per-collection), `createdAt`, `updatedAt`.
  * `Collection`: `id`, `name`, `description?`, `color` (`TabGroupColor`), `tintColor?`, `icon?`, `viewMode?` (`compact|cover`), `sortMode?`, `spaceId?`, `order`, `collapsed`, `isSession?`, `isAutoInbox?`, `createdAt`, `updatedAt`.
  * `LinkItem`: `id`, `collectionId`, `kind?` (`'link' | 'note'`, defaults to `'link'`), `url` (`''` for standalone notes), `title`, `note` (short "Why I saved this" subtitle on link cards, or full Markdown body on standalone notes), `cardNote?` (dedicated rich Markdown note attached to link cards), `tags[]` (lowercase kebab-case, no leading `#`), `tagsLocked?`, `starred?`, `checked?`, `pinnedToDock?`, `product?`, `faviconUrl?`, `order`, `createdAt`, `updatedAt`, `lastOpenedAt?`.
  * `ProductMeta`: `store?`, `price?`, `previousPrice?`, `currency?`, `priceIsEstimate?`, `spec?`, `orderQty?`, `source` (`extracted|ai|manual`), `capturedAt?`.
  * `CategorizationRule`: `id`, `name`, `enabled`, `priority`, `match` (`domainContains?`, `titleKeywords?`, `urlContains?`), `action` (`targetCollectionId`, `addTags?`).
  * `ThemeDefinition`: `id`, `name`, `isBuiltIn`, `mode` (`dark|light`), `colors`, `radius`, `fonts`, `cardRadius?`, `backdropStyle?`.
  * `TrashEntry`: 7-day auto-purged discriminated union (`kind: 'link' | 'collection'`) carrying full restore payloads.
* **Deprecated / Back-Compat Fields (`@deprecated` in `stash.ts`):**
  * `StashSettings.dropEffectStyle` — retained only for parsing pre-v1.27.0 backups; active UI uses independent `fxDropDust` and `fxDropFissures` toggles.
  * `StashSettings.customThemes` — retained only for back-compat parsing; authoritative custom themes live in `local:stash_custom_themes` and top-level `bundle.customThemes`.

### Storage Split (Backed Up vs. Device-Only)
All durable extension storage uses `chrome.storage.local` via WXT `storage.defineItem(..., { version: 1 })` or IndexedDB. Exception: `local:stash_links` is `version: 2` (v1.30.0 migration turns pre-1.26 empty-URL "links" into standalone notes via `upgradeLegacyEmptyUrlLinks`). **`chrome.storage.sync` is strictly forbidden.**

| Store | Storage Keys / Databases | Included in JSON Backup? |
| :--- | :--- | :--- |
| **`chrome.storage.local`** | `local:stash_spaces`, `local:stash_collections`, `local:stash_links`, `local:stash_rules`, `local:stash_settings`, `local:stash_custom_themes` | **Yes** (core library bundle) |
| **`chrome.storage.local`** | `local:stash_active_space_id`, `local:stash_trash`, `local:stash_custom_sfx` | **No** (device-local state & audio blobs) |
| **IndexedDB** | `stash_preview_cache` (`previews`, max 200 LRU); `stash_wallpaper_db` (`wallpapers`, auto-scaled `<= 2560px`) | **No** (device-local media caches) |

### Persistence & Security Invariants
* **Cross-Tab Serialization:** `withStorageLock` (`storage-lock.ts`) serializes all read-modify-write cycles via Web Locks (`navigator.locks`, with an in-process promise queue fallback) and commits multi-key updates atomically via `storage.setItems`.
* **Duplicate URL Guard (`link-duplicates.ts`):** One shared rule for add, move, bulk move, undo, Trash restore, JSON merge/replace, bookmark import and Smart Reorganize: duplicates only within the same collection, and standalone notes / empty URLs are always exempt.
* **No Silent Save Failures (`write-errors.ts`):** `withStorageLock` reports every rejected write to a central channel and rethrows; New Tab and Side Panel show one deduplicated "Your last change was not saved" toast.
* **Atomic Checklist Ticks:** `stashRepo.setChecklistLine` sets one checklist line against the latest stored text inside the lock (idempotent), so ticks from several tabs or the Side Panel never overwrite each other.
* **Order Safety:** Undo / Trash restore returns a collection to its previous position; imports and merges append after the highest existing order, never after a count.
* **URL & Favicon Sanitization:** `isSafeHttpUrl`, `toSafeHref`, and `sanitizeFaviconUrl` (`src/lib/utils/url.ts`) strictly enforce `http:`/`https:` across both UI rendering and backup imports—blocking `javascript:` and `data:` injection.
* **Destructive Safety:** `isLikelyTruncatedBackup` warns on **Replace All** when an imported JSON drops a major share of links (guarding against LLM truncation); Undo actions are double-click locked (`delete-undo-ops.ts`); Trash operations are busy-locked with two-step arming on **Empty Trash**; Smart Reorganize Undo is strictly Space-scoped.

---

## 4. Core UI, Interaction & Engine Architecture

* **Space Bar (`space-bar.tsx`, `space-bar-controls.tsx`):** Sticky inside `<main>` aligned to the card container (`px-5 sm:px-8`). Left side renders Space switcher pills (`1–9`) and `+ New Space`. Right side renders single-click inline controls (`Grid | Details`, contextual `Collection | Retailer` in Details mode only, contextual `Hide done` when checked items exist, and one-click `Collapse / Expand all`). Board strip toggles (`quickLaunchVisible`, `tagBarVisible`) live exclusively in Settings → General (`view-options-popover.tsx` was permanently removed in v1.27.0).
* **Chrome Side Panel (`src/components/sidepanel/`):** Machined Dark Console / Theme Studio pocket companion built strictly with `--stash-*` tokens (zero hardcoded hex colors) and responsive down to Chrome's `320px` minimum width:
  * **Header & Single-CTA Discipline (`side-panel-header.tsx`):** Unified subtle/ghost controls (`Collection` inline slide-down creator, `Capture` subtly highlighted only while expanded, and `Board`) compact cleanly at `320px`, leaving **`Stash Tab`** as the sole solid high-contrast accent CTA.
  * **Progressive-Disclosure Quick Stash (`quick-stash-card.tsx`, `quick-stash-collection-picker.tsx`, `quick-stash-chips.tsx`, `quick-stash-product-panel.tsx`):** Collapses to a slim single-line status strip on non-stashable (`chrome://` / New Tab) pages so the saved library fills the panel immediately. On webpages, shows a recessed `32×32` favicon Hero row with an "Already stashed" badge and top-right icon-only `Star` toggle, a custom Radix DropdownMenu collection picker (colored icons/dots, Space grouping, inline `+ New collection`), a promoted **`Detect Price`** secondary CTA, and collapsed-by-default summary chips (`Product & Price` with segmented currency & `Qty` stepper, `Tags`, `Note`) plus `Alt+Shift+D` tooltip on `Stash Tab`.
  * **Library List & Shopping Ergonomics (`side-panel-app.tsx`, `side-panel-collection-list.tsx`, `side-panel-link-row.tsx`, `smooth-collapse.tsx`):** Search row pairs live search (`/`, `Ctrl+K`), Starred filter, and a one-click **`Collapse / Expand all`** toggle. Collections render `color-mix()` tinted collapsible headers with live `font-mono tabular-nums` shopping subtotals (accounting for `orderQty`) and hover-revealed `Wake Up`, while `SmoothCollapse` (`grid-cols-[minmax(0,1fr)]` + `min-w-0`) and `min-w-0` / `overflow-hidden` mini-cards keep long titles truncated cleanly and right-aligned tabular price / price-drop pills fully visible at `320px`.
* **Theming (`theme-engine.ts`, `globals.css`):** 12 built-in themes + custom Theme Studio with WCAG contrast checks. Sets `data-theme`, `data-theme-mode`, `data-backdrop`, `color-scheme`, and `--stash-*` CSS variables on `document.documentElement`—including mode-aware `--stash-warning` (`#B45309` light / `#FBBF24` dark). Skips cold-boot cross-fades and suppresses transitions when `motionMode === 'off'`.
* **Motion Tiers (`src/lib/motion/presets.ts`, `animations.css`):**

| Tier | Behavior |
| :--- | :--- |
| `off` | Hard CSS lock (`html[data-motion="off"] * { animation: none; transition-duration: 0ms }`), `<MotionConfig transition={{ duration: 0 }}>`, instant scrolling, `<VfxCanvas>` unmounted, and hard-muted Web Audio (`foley.ts` + locked Sounds tab with 1-click `Enable Tactile + Sounds`). |
| `reduced` | Honors OS `prefers-reduced-motion`, disables decorative animations and wake waves, uses instant scrolling. |
| `tactile` | **Shipping default (v1.30+; sound stays off).** Crisp springs, 1px inset rim-light drop flashes, card foil tilt (cached `DOMRect` in `card-foil-wrapper.tsx`), `<VfxCanvas>` unmounted. |
| `arcade` | Mounts fixed `<VfxCanvas>`, vertical container punch (`use-container-shake.ts`), lockstep audio + impact VFX on first painted frame, combo pitch scaling, vacuum-implosion delete. |

* **`VfxCanvas` Engine (`src/lib/vfx/`):** Fixed DPR-scaled HTML5 2D canvas running a single `requestAnimationFrame` loop across two depth passes—`'floor'` (ground cracks/fissures, dust clouds, perimeter shockwaves) and `'air'` (sparks, vapor puffs). Ground fractures collect `excludeRects` from `[data-vfx-occluder="true"]` elements (`LinkCard`, `DetailsRow`, Settings preview cards) using rounded `evenodd` clipping so cracks travel across gutters and duck cleanly underneath sibling cards while sparks fly over top. Independent toggles: `fxDropDust` (Impact Shockwave) and `fxDropFissures` (Ground Fracture).
* **Procedural Web Audio (`src/lib/audio/`):** 5 synthesized foley packs (`arpg-heavy`, `studio-desk`, `mechanical-thock`, `retro-synth`, `glass-ceramic`) plus optional custom audio clips (`custom-sfx-player.ts`) and per-sound inline volume/mute mixer sliders (`sound-mixer-grid.tsx`, persisted in `StashSettings.soundEventVolumes`). Runs through a squared perceptual volume curve (`audio-math.ts`), 35Hz highpass + soft-limiter master bus (`audio-bus.ts`), voice choking with `gate.disconnect()` + `onended` cleanup, suspended `AudioContext` gating (preventing fresh-tab hover audio blasts), and deduplicated cold decodes.
* **Card Notes & Standalone Note Cards (`card-note-popover.tsx`, `use-card-note-popover.ts`, `note-card.tsx`, `note-card-overlay.tsx`, `note-card-overlay-reader.tsx`, `note-card-inline-editor.tsx`, `use-note-card-hover.ts`, `mini-markdown.tsx`, `mini-markdown-toolbar.tsx`, `markdown-editor.ts`, `details-note-row.tsx`, `side-panel-note-row.tsx`):**
  * **Dedicated Link `cardNote`:** Separate from the short `note` ("Why I saved this") card subtitle, every link card supports a full-fledged Markdown `cardNote` (searchable and backup-preserved). Populated cards display an accent-colored resting note indicator (native browser tooltip suppressed) that smoothly animates open on hover (`~110ms` delay, `140ms` bridge grace, direction-aware spring bloom / reduced-motion fade) directly in rendered Markdown view with live interactive `- [ ]` / `- [x]` checkboxes; clicking pins it open into edit mode. Empty cards stay clean at rest, fade in after `~270ms` hover, and open directly into an auto-focusing Mini Markdown editor on click.
  * **Standalone `kind: 'note'` Cards & Inline Mini Markdown Editor:** Neutral pure-Markdown cards (`url: ''`) sitting directly in collection grids, Details view, Side Panel, Trash, and `DragGhost`. At rest they match sibling grid rhythm (and remain visibly painted behind the opaque portal to guarantee zero 1-frame unmount blink); on `~180ms` hover they unfold cleanly **downward** (top-anchored flat 2D `createPortal(..., document.body)` `z-50`, shifting upward only when bottom-clamped, zero 3D tilt, `Math.round()`-snapped at native `scale: 1`). Clicking **Edit** locks the card open in place with a single-row 9-control Markdown toolbar (`H ▾` H1–H3/Normal, `B`/`I`/`S`, `List ▾` Bullet/Numbered/Checklist, `</> ▾` Inline/Code block, Quote, Divider, Link), `Ctrl/Cmd+B/I/E/K/Shift+X` shortcuts, smart `Enter` list/checklist/quote continuation, live **Preview / Edit** toggle, `data-dnd-card-surface` drag parity (`Distance(5px)/Delay(200ms)`), `data-dnd-no-drag` controls, Undo slam VFX parity, keyboard `Enter` editing, and strict URL-only workflow exclusions (Wake Up, Health Check, Omnibox, Quick Launch, Netscape HTML export, Shopping export, Smart Reorganize, Duplicate Finder, Auto-Tagger).
* **Virtual Notes Space (`notes-space.ts`, `notes-space-view.tsx`, `use-notes-space-controller.ts`):** An auto-generated, never-persisted `__notes__` Space that gathers every standalone note and every link `cardNote` across all Spaces, grouped by parent collection (Grid or Details). Standalone notes use `deepPreview` so both card kinds share one header strip, text depth and bottom fade; card-note actions (Open, Locate, Edit, Clear) appear on hover, and both hover views offer **Copy**. **Locate** switches to the owning Space, clears filters, expands the collection, reveals a checked card despite *Hide done*, scrolls it into view and flashes an accent ring. Keyboard spotlight, starred scope and Smart Views never leak Main-Space links into the Notes Space.
* **Rendering Performance:** Storage watchers reuse unchanged link / collection objects (`reuseUnchangedItems`), `CollectionSection` memo compares array props item by item, and big grids mount in batches of 12 cards per frame (`useProgressiveReveal`), so Save Session and other saves redraw only what changed.
* **Drag & Drop Invariant (`@dnd-kit/react`, `use-workbench-dnd.ts`, `reconcile-dom.ts`):**
  * **Critical DOM rule:** `<LinkCard>` and `<NoteCard>` must render directly as CSS grid children with their sortable ref attached to an outer plain `<div>`—**never** wrapped in an intermediate keyed `<div>`, which breaks `@dnd-kit/dom`'s `OptimisticSortingPlugin` and causes stuck inline heights / row stretching.
  * Synchronous optimistic reconciliation on `onDragEnd`, Space-scoped collection ordering, `hideChecked` visible-to-full index mapping, `data-dnd-card-surface` `Distance(5px)/Delay(200ms)` activation parity for full-card handles, `data-dnd-no-drag="true"` interactive guards, silent outside-zone drops, and `dnd-blur-guard.tsx` cancelling active drags on `window` blur, `visibilitychange`, or capture-phase `Escape`.
* **Keyboard & Layer Guards (`use-workbench-shortcuts.ts`):** Capture-phase `Escape` unwinds popovers and active drags first; global shortcuts (`/`, `Ctrl+K`, `1–9`, arrow navigation) yield to open modals/dialogs, editable inputs, and `event.defaultPrevented`.

---

## 5. AI Architecture

* **On-Device Gemini Nano (`src/lib/categorizer/nano-engine.ts`):** Strictly feature-detected (`typeof LanguageModel !== 'undefined'`), checked via `LanguageModel.availability(...)`, pre-warmed only via explicit user gesture (`nano-prewarm.ts`), always calls `session.destroy()` in `finally`, and falls back silently to Tier 1 local rules. Powers six features: Tier 2 Auto-Categorizer, Auto-Tagging (on-save & background sweep), Smart Reorganize Wizard (Space-scoped with Undo), AI Collection Icon Picker, Health Check Tie-Breaker, and Product Title Cleanup.
* **External AI Backup Prompt Generator (`src/lib/import-export/ai-audit-prompt.ts`):** Generates live-interpolated **Audit & Upgrade** and **Reorganize — Keep 100%** prompts in Settings → Backup & Import using runtime library counts, Space IDs, and valid `color`/`icon` catalogs. Both share `buildStep2BackupContract(...)`, enforcing `schemaVersion: 1`, ISO-8601 timestamps, Integrity Check headers, anti-truncation rules, blanket field preservation, `http(s)://` URLs, functional query-parameter protection, and `product` metadata guards.

---

## 6. Future Integration Seam (ADOS & External Handoffs)

Stash v1.30.0 remains strictly local-only and standalone for Chrome Web Store simplicity, while preserving clean structural seams so an opt-in **ADOS** (or generic webhook/external-app) bridge can be added later without refactoring the core:

* **Preserved Data Primitives:** Keep stable UUID `id`s on Spaces, Collections, and Links, ISO-8601 timestamps, structured `tags`/`note`/`product` fields, and `src/lib/storage/repo.ts` as the single mutation boundary.
* **Planned Additive Architecture (Future Release):**
  * Add `src/lib/integrations/` defining a versioned outbound link payload (`id`, `url`, `title`, `note`, `tags`, `collectionName`, `spaceName`, `product`, `createdAt`, `source: 'stash'`).
  * Execute outbound `fetch` calls from `background.ts` (to an HTTPS ADOS endpoint or local `http://localhost:PORT` server) so handoffs survive closing the New Tab or Side Panel.
  * Keep custom-scheme launchers (`ados://`) isolated in the outbound integration module—never weaken `isSafeHttpUrl` for bookmark rendering.
  * Expose the connector as an **opt-in Settings → Connections** feature (off by default, framed as a generic Webhook / External Handoff connector with an ADOS preset) with optional `LinkItem.externalRefs?: { adosId?: string; syncedAt?: string }` tracking.
* **Policy Gate:** Any release enabling outbound network handoffs must simultaneously update `AGENTS.md` (allowing opt-in export connectors), `PRIVACY.md`, and Chrome Web Store Privacy Practices to disclose user-initiated transmission over HTTPS/local endpoints.

---

## 7. Guardrails, Health & Tech Debt Watchlist

* **Repo Rules (`AGENTS.md`):** WXT imports via `#imports` or `wxt/utils/storage`; all storage keys prefixed `local:`; all persistence behind `repo.ts`; zero `chrome.storage.sync`, `dangerouslySetInnerHTML`, or `eval`; **300-line soft target / 500-line hard cap** per non-test, non-preset file; four mandatory verification gates before shipping (`pnpm check`, `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`).
* **v1.30.0 Health Snapshot:** **56 Vitest suites / 279 tests passing** (including seeded random-action data-safety invariants, legacy upgrade fixtures from v1.0.0–v1.29.2, and a 2,000-link large-library test), 344 Biome files clean (0 errors/warnings), 0 TypeScript errors, 0 `TODO`/`FIXME`/`HACK` comments, **1.64 MB** unpacked build / **486.24 kB** Chrome Web Store `.zip` (`stash-1.30.0-chrome.zip`). All non-test, non-preset source files remain within the 500-line hard ceiling (`bundle-parsers.ts` 485, `attached-note-overlay.tsx` 483, `backup-import-panel.tsx` 480, `HealthCheckModal.tsx` 474, `nano-engine.ts` 472, `note-card.tsx` 472). Manual release checks live in `TESTING.md`.
* **v1.30+ Tech Debt Watchlist:**
  * **File-size cliff:** The v1.29 cliff files were split in v1.30.0. Closest to the cap now: `src/lib/import-export/bundle-parsers.ts` (**485 lines**), `src/components/workbench/attached-note-overlay.tsx` (**483 lines**), `src/components/settings/backup-import-panel.tsx` (**480 lines**), `src/components/HealthCheckModal.tsx` (**474 lines**), `src/lib/categorizer/nano-engine.ts` (**472 lines**), and `src/components/workbench/note-card.tsx` (**472 lines**). Extract a focused sub-hook / sub-component from any of them *before* adding new features.
  * **Notes Space hover views:** Standalone notes in the Notes Space use the card-note layout at rest, but their hover overlay (`note-card-overlay.tsx`) still uses the classic note layout.
  * **Modular VFX packs:** New opt-in Arcade packs (e.g., playful drop animations like Dinosaur Claws tracked in `IDEAS.md`) should plug exclusively into `src/lib/vfx/packs/` via `VfxCanvas` without introducing layout delays or touching `@dnd-kit` drop timing.
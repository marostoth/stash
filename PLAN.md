# Stash V1 — Phased Build Plan

Execute **one milestone at a time**. At the end of each milestone, run all four verification gates in `AGENTS.md`, stop, and wait for human confirmation after visual testing in Chrome.

## Milestone 1: WXT Scaffold, Quality Tooling, Theme Engine & Core Collections

**Goal:** A runnable Chrome New Tab extension displaying Stash's Links-Only workbench with working themes, collections, link cards, Quick Edit modal, first-run empty state, and automated lint/test gates wired from day one.

### Deliverables

1. Scaffold WXT (`0.21.5+`) project with React 19, TypeScript (`strict: true`), Tailwind CSS v4, `shadcn/ui`, and Zustand (`pnpm`).
2. Configure **Biome** (`pnpm add -D -E @biomejs/biome`, `biome.json` ignoring `.output/` and `.wxt/`, plus `check` and `check:fix` scripts) and **Vitest + `WxtVitest`** (`vitest.config.ts` using `wxt/testing/vitest-plugin`, plus `test` script).
3. Configure `wxt.config.ts` with Manifest V3 permissions (`storage`, `unlimitedStorage`, `tabs`, `tabGroups`, `sidePanel`) and `newtab` + `sidepanel` entrypoints.
4. Implement the **Token Theme Engine** (`src/lib/themes/`) with all 3 built-in themes (`oscilloscope` default, `clean-dark`, `clean-light`) and a live theme switcher in the Top Bar.
5. Implement `src/lib/storage/repo.ts` using WXT `storage.defineItem` (`local:` prefix, `version: 1`) matching `SPEC.md` Section 4 exactly, including the Duplicate URL Guard.
6. Build the New Tab layout: Top Bar (with working `Ctrl+K` / live search), First-Run Empty State (create collection or seed starter collections), collapsible Collections Grid, visual Link Cards, and the **Quick Edit Modal** (pencil icon + right-click).
7. Write Vitest unit tests (via `WxtVitest`) covering repository CRUD, storage defaults, and the Duplicate URL Guard.

### Automated Verification Gates

* `pnpm check` passes with zero Biome diagnostics.
* `pnpm exec tsc --noEmit` passes cleanly.
* `pnpm test` passes.
* `pnpm build` generates `.output/chrome-mv3`.

### Your Visual Check in Chrome

1. Open a new tab in the dev Chrome window launched by `pnpm dev` — confirm the dark **Oscilloscope** (Cool Graphite + Mint) empty state loads instantaneously.
2. Switch between **Oscilloscope**, **Clean Dark**, and **Clean Light** in the top bar and confirm colors and border radii update immediately.
3. Create 2 collections, manually add a few links with notes/tags, test searching with `Ctrl+K`, right-click a card to edit it in Quick Edit, and confirm adding the same URL twice to one collection is blocked cleanly.

## Milestone 2: Open Tabs Sidebar, Cross-Pane Drag-and-Drop & Tab Sessions

**Goal:** Turn Stash into a real daily-driver Toby replacement with live Open Tabs, smooth `@dnd-kit/react` dragging, Safe Session Saving, and Tab Group Wake-Up.

### Deliverables

1. Build the collapsible **Open Tabs Sidebar** synced live with `chrome.tabs` events (`onCreated`, `onRemoved`, `onUpdated`, `onMoved`), visually separating/dimming pinned tabs and filtering out `chrome://` / `chrome-extension://` URLs.
2. Wire **`@dnd-kit/react`** cross-pane drag-and-drop with a lightweight GPU-accelerated tilted ghost overlay:
   * Drag open tabs from the sidebar onto any Collection or specific card position.
   * Drag Link Cards to reorder within a collection or move between collections.
   * Drag Collections to reorder them vertically.
   * Persist order strictly in `onDragEnd`.
3. Implement **Save Session** (leaves tabs open) and **Save & Close** (saves then closes non-pinned tabs), plus the `Include pinned tabs` toggle (default off).
4. Implement **Wake Up Collection** (`Open All` into a named, color-matched Chrome Tab Group via `chrome.tabs.group` + `chrome.tabGroups.update`, plus `Open in New Window` in the collection menu).
5. Write Vitest unit tests for pure session tab-filtering logic (excluding `chrome://` / `chrome-extension://` tabs, skipping pinned tabs by default, and including pinned tabs when enabled) and order-recalculation helpers.

### Automated Verification Gates

* `pnpm check`, `pnpm exec tsc --noEmit`, `pnpm test`, and `pnpm build` all pass cleanly.

### Your Visual Check in Chrome

1. Open 5–6 normal websites plus 1 pinned tab, then open a Stash New Tab.
2. Drag an open tab from the right sidebar onto a collection — verify smooth card motion and instant save.
3. Drag cards between collections and reorder them; reload the tab and confirm the new order persists.
4. Click **Save Session** — verify a dated session collection appears while your tabs remain open and your pinned tab was skipped.
5. Close a few tabs and click **Wake Up** on a collection — verify Chrome opens them neatly inside a colored Tab Group.

## Milestone 3: Chrome Native Side Panel & 2-Tier Auto-Categorizer

**Goal:** Enable 1-click stashing from any website via Chrome's Side Panel, backed by instant Tier 1 local rules and optional on-device Gemini Nano (`LanguageModel`).

### Deliverables

1. Build the **Chrome Side Panel** (`entrypoints/sidepanel/`) configured to open on toolbar icon click:
   * Active Tab Quick-Stash card with pre-selected suggested collection pill, *"Why I saved this"* note, tags, `Enter` to save, and `Close tab after saving` toggle (default off).
   * Compact live search and browsable collections list synced automatically with the New Tab page via WXT storage `watch()`.
2. Implement **Tier 1 Local Rules Engine** (`src/lib/categorizer/rules-engine.ts`) with full CRUD UI in Settings (match domain/title/URL keywords → target collection + tags).
3. Implement **Tier 2 Chrome Prompt API Adapter** (`src/lib/categorizer/nano-engine.ts`) using `LanguageModel.availability()`, user-gesture-safe `create()` with download progress feedback, strict `responseConstraint` JSON Schema, and `finally { session.destroy() }`. Must degrade silently to Tier 1 if unavailable.
4. Add **Auto-Triage** button on Session collections opening a single batch review modal with per-tab collection dropdowns and one-click **`Accept All`**.
5. Write Vitest unit tests covering Tier 1 rule matching, priority order, disabled rules, and mocked Tier 2 `LanguageModel` unavailable/error graceful fallback.

### Automated Verification Gates

* `pnpm check`, `pnpm exec tsc --noEmit`, `pnpm test`, and `pnpm build` all pass cleanly.

### Your Visual Check in Chrome

1. Browse to any normal site (e.g., GitHub or YouTube), click the Stash toolbar icon, and verify the Chrome Side Panel slides open beside the page.
2. Add a Tier 1 rule in Settings (e.g., `github.com` → `Dev`), visit a GitHub page, open the Side Panel, and verify `Dev` is pre-highlighted so pressing `Enter` saves it immediately.
3. Open a New Tab and verify the link saved from the Side Panel appears instantly without refreshing.
4. Run **Auto-Triage** on a saved session and confirm the single batch review modal lets you accept all suggestions cleanly.

## Milestone 4: Backup/Restore, Bookmark Importers, Custom Themes & Store Packaging

**Goal:** Make Stash safe for daily use, easy to onboard your friend, and ready for an Unlisted Chrome Web Store upload.

### Deliverables

1. Implement **JSON Backup & Restore** (`StashExportBundle` `schemaVersion: 1`) in Settings with schema validation and **Merge vs. Replace** import modes.
2. Implement **Bookmark Importers** (accessible both in Settings and the First-Run Empty State):
   * Direct Chrome Bookmarks importer (requesting optional `bookmarks` permission on click).
   * Standard Netscape HTML bookmarks file importer (`.html` upload).
3. Implement **Custom Theme Import / Export** (`.stash-theme.json`) in Settings with validation so custom Winamp-style token skins can be shared and loaded safely.
4. Polish keyboard shortcuts (`Ctrl+K`, `/`, `Esc`), visual density toggle (`comfortable` / `compact`), performance check with 200+ seeded mock links (smooth 60fps drag), and clean extension icons (16/32/48/128px).
5. Write Vitest unit tests covering `StashExportBundle` validation, Merge vs. Replace restore logic, Netscape HTML bookmark parsing, and `.stash-theme.json` schema validation.
6. Verify production Chrome Web Store zip packaging via `pnpm exec wxt zip`.

### Automated Verification Gates

* `pnpm check`, `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`, and `pnpm exec wxt zip` all succeed with zero errors or manifest warnings.

### Your Visual Check in Chrome

1. Export a JSON backup, clear storage or load a fresh profile, and re-import the backup — confirm all collections, links, rules, and theme settings restore identically.
2. Test importing your existing Chrome bookmarks (or a small `.html` bookmark export) from the Empty State.
3. Export a theme JSON, tweak the accent hex color, re-import it as a custom theme, and verify it applies live.
4. Confirm `.output/stash-*-chrome.zip` is generated and ready for Unlisted upload to the Chrome Web Store.

---

## Active Feature Roadmap (v1.17.0 – v1.20.0)

### v1.17.0 — Effects Studio, Perimeter Shockwaves & Tactile Animations (Shipped)
- Dedicated **Settings → Effects** page with Live Impact Preview Stage, Volume Slider (`0%–100%`), Foley Soundboard, and 4 Fine-Tune Physics toggles (`fxDeskJolt`, `fxDragTilt`, `fxHoverSheen`, `fxAmbientWaves`).
- Underneath perimeter dust shockwave (`Neutral Dust + Accent Ring` and `Full Accent Glow`), heavy tile slam, louder layered Web Audio foley with compressor bus, radial neighbor desk jolt, hover tilt sheen, star pop shimmer burst, delete vaporize, magnetic drop-zone breathing, Wake Up ignition wave, Save Session deck sweep, Space pill `+1` swallow, directional Space slide, Quick Stash vault stamp, and rolling odometer totals.

### Milestone A (v1.18.0) — Effects Studio 2.0: Sound Packs & Tactile Polish (Shipped)
- [x] **5 Synthesized Web Audio Sound Packs** (`arpg-heavy` *Heavy Stone & Iron*, `studio-desk`, `mechanical-thock`, `retro-synth`, `glass-ceramic`) powered by a Cinematic DSP bus (soft-clipping `WaveShaperNode`, stereo dark-hall `ConvolverNode`, stereo panning, brown noise, and 2-op FM synthesis).
- [x] **Gliding Keyboard Spotlight:** Smooth `layoutId` focus frame sliding directly between cards during keyboard navigation.
- [x] **Arcade Drag Trail:** Subtle glowing trailing echoes following the dragged card/tab ghost in Arcade mode.
- [x] **Accordion Deal & Search Match Highlight:** Smooth diagonal card-deal fan on manual collection expand + highlighted matching text snippets with subtle pop when searching.

### Milestone B (v1.19.0) — Shopping Lists Pro & Checkboxes (Shipped)
- [x] **Checked / Bought ✓ Mode** on links (works in Details view + Grid cards for both Shopping Lists and Study/Watch lists, with animated checkmark + per-Space *Hide checked* toggle).
- [x] **Live Remaining Total Odometer:** Checking off items smoothly rolls down the remaining subtotal & Space total (showing Remaining vs Total when items are checked).
- [x] **Automatic Price Change Badges:** Save `previousPrice` whenever a price is updated or re-captured from the Side Panel and display green `↓ £X.XX` / red `↑ £X.XX` badges.
- [x] **1-Click Copy Shopping List:** Clean formatted text/Markdown copy button on collections and Space Details footer (items, store, qty, price, subtotals, grand total).

### Milestone C (v1.20.0) — Power Workbench (Shipped)
- [x] **Multi-Select Bulk Bar:** `Alt+Click` / `Shift+Click` cards/rows to select multiple links, springing up a floating bottom bar for Bulk Move, Tag, Star, Done, Open Tabs, and Delete with Undo.
- [x] **Pinned Quick Launch Strip:** Compact favicon dock right below the Space bar for 1-click launch of pinned or starred daily sites, with inline `+ Pin` search popover and Settings toggle.
- [x] **Smart Filter Views & Cross-Space Duplicate Finder:** Top Bar **Views** dropdown (*Recently Added 7d*, *Recently Opened*, *Untagged*) + 1-click cross-Space duplicate URL scanner inside *Settings → Library Tools*.

### Milestone D (v1.21.0) — Custom Audio Pack Uploader & Dedicated Sounds Settings (Shipped)
- [x] **Custom Audio Pack (`.mp3` / `.wav` / `.ogg` per-event clips):** Upload your own sound files for any of the 7 events (`Drop Slam`, `Pickup`, `Star / Tag`, `Session Lock`, `Hover Riffle`, `Delete`, `Blocked`) stored locally via WXT storage, decoded into an instant 0ms `AudioBuffer` cache, routed through the shared master Volume + soft limiter with subtle ±3.5% pitch jitter, and automatic fallback to your active Sound Pack for unfilled slots.
- [x] **Dedicated Settings → Sounds Page:** Split **Sounds** (Sound Packs, Volume, Audition Soundboard, and Custom Audio Clips) into its own Settings tab separate from visual **Effects**.

---

## Discoverability Roadmap (v1.31.0 – v1.34.0)

**Why:** Many Stash features are hidden behind hover, right-click, modifier clicks, or shortcuts (`Space` peek, `Alt`/`Shift+Click` multi-select, right-click Quick Edit, `1–9` Space switch, `is:starred`, omnibox `s`, `Alt+Shift+S/D`, dragging from Open Tabs, inline Details editing, Notes Space Locate). Tooltips are plain browser `title=` text (126 places): slow, unstyled, and without shortcut keys. The only onboarding is the empty-library welcome screen.

**Core rule — one source of truth:** A typed **Feature Catalog** feeds the tooltips, the tour, the `?` help, and the promo video script. After a UI change, update the catalog once; the tour and video follow it. No full visual redesign: the look stays, discoverability is the fix.

### Milestone E (v1.31.0) — Feature Catalog & Visible Entry Points
- [x] **Feature Catalog (`src/lib/discovery/feature-catalog.ts`):** One typed entry per user-facing feature: `id` (later the tour target), `name`, one-line `summary`, `area`, `entryPoints` (`button`, `menu`, `chrome`, `automatic`, `keyboard`, `gesture`), optional Shortcuts-panel rows, and `since` when known. `shortcut-catalog.ts` now builds `SHORTCUT_GROUPS` from it.
- [x] **Audit:** 48 features listed from the card drawer, collection header, Space bar, Top Bar, Notes Space, Side Panel, Settings, background commands, omnibox, and context menu.
- [x] **Visible entry points:** Every feature has a button, menu item, Chrome place, or automatic cue (hover-revealed buttons count). Only arrow-key navigation and Esc are keyboard-only, and both are listed in Settings → Shortcuts. The one gap found, multi-select (Alt/Shift+Click only), got **Collection ⋯ → Select links**.
- [x] **Tests:** Unique ids, one-sentence summaries, no gesture-only feature, keyboard-only features listed in the panel, every catalog shortcut row reaches the panel.

### Milestone F (v1.32.0) — Real Tooltips
- [x] **One tooltip primitive (`src/components/ui/tooltip.tsx`):** Built on `@radix-ui/react-tooltip`, which matches the Radix Dialog and Dropdown already in use. It shows a short label plus the shortcut chord (`KeyChord`). It waits ~400 ms on the first hover and shows at once on the next buttons. It uses theme tokens, respects Motion Off and reduced motion, and opens on keyboard focus. A disabled button gets a focusable wrapper so its tooltip can still say why it is off. An Esc that only closes a tooltip still clears search, filters, or the selection (`isKeyEventHandledElsewhere`).
- [x] **Replaced `title=` on all 132 buttons and links** (`button`, `Button`, `motion.button`, `a`) across New Tab, Side Panel, and Settings with `<Tip>`. `aria-label` stays for screen readers. Native `title` stays only on plain text, badges, and inputs.
- [x] **Keys from the catalog:** `<Tip shortcut="<row id>">` reads keys from the Feature Catalog (`resolveShortcutChord`, tested). Space pills, Clear selection, the Starred filter, Save note, and inline Code show their keys as keycaps.

### Milestone G (v1.33.0) — First-Run Tour & "What's New"
- [x] **Onboarding state** behind `repo.ts`: `local:stash_onboarding` (`version: 1`) with `tourPending`, `tourCompletedVersion`, `tipsSeen[]`, and `whatsNewFrom` (`src/lib/onboarding/onboarding.ts`, `src/lib/storage/onboarding-ops.ts`). The tips switch is `settings.featureTips` (optional, missing = on).
- [x] **Install trigger:** `runtime.onInstalled` (`src/lib/background/onboarding-handler.ts`): `install` queues the tour and opens a Stash New Tab; `update` stores the old version for What's New (the oldest unseen one wins).
- [x] **Guided tour (8 steps):** `src/components/onboarding/guided-tour.tsx` dims the board and rings real elements marked `data-tour="<catalog id>"`: Spaces, search, card actions, multi-select, Save Session, notes, Side Panel (centered), Settings. Back / Next / Skip, → / ← / Esc, Tab stays in the card, Motion Off respected. Missing or hidden targets are skipped. It starts ~1 s after the library first has links.
- [x] **Replay:** "Take the tour" in Settings → General (new Tour & Tips card) and Settings → Shortcuts.
- [x] **One-time tips:** `showFeatureTipOnce` toasts once per feature across all tabs (claimed under the storage lock): first Space pill click, first click into search, first hover preview, first card delete. Silent during or before the tour, and when Settings → General → Feature tips is off.
- [x] **What's New:** The first New Tab after an update shows one toast with catalog entries whose `since` is newer than the old version, plus a "Take the tour" button.
- [x] **Tests:** State repair, version compare, What's New range, steps and tips use real catalog ids, tips claimed once across tabs, install/update handling, card placement.

### Milestone H (v1.34.0) — Store Promo Video (Remotion)
- [ ] **Separate `promo/` workspace** with its own `package.json`. It is never in the extension build or zip. It is excluded from the root `tsconfig` and has no ESLint or Prettier (Biome only).
- [ ] **Real components, demo data:** Scenes render actual Stash components with a fixed demo library fixture, so the video matches the shipped UI. Chrome APIs are replaced with fakes.
- [ ] **Script from the catalog:** Scene order and captions come from Feature Catalog entries marked for the promo. There is no voice-over; captions only.
- [ ] **Output:** `pnpm --dir promo render` writes `promo/out/stash-promo.mp4` (1280×720, 30–45 s). The same scenes export the 1280×800 store screenshots. After a UI change, run the render command again.
- [ ] **Store:** Upload the MP4 to YouTube as unlisted, and add the link to the Chrome Web Store listing.
- [ ] **License note:** Remotion is free for individuals and very small companies. Check its license before commercial use.

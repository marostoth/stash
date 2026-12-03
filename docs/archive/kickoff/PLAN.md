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

## Discoverability Roadmap (v1.31.0 – v1.36.0)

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

### Milestone I (v1.34.0) — Type & Size System (do before H)
**Why:** `UI-AUDIT.md` (2026-11-30, measured in the web preview). The fonts are not shipped, so Stash looks different on every computer. The code uses 15 font sizes (~200 uses under 11 px) and buttons come in 9 heights. H films the UI, so this goes first. The look stays: same themes, colors and layout. Only the numbers become a system.

- [x] **I1 — Ship the fonts:** Inter (normal + italic) and JetBrains Mono, Fontsource variable v5.3.0, Latin + Latin Extended, are vendored in `src/assets/fonts/` with their OFL licences. `src/styles/fonts.css` declares them under the exact theme names (`Inter`, `JetBrains Mono`), so built-in and saved custom themes use them with no migration. About 330 KB, no network. Toasts (sonner) now use the Stash font too. README has a Credits section.
- [x] **I2 — Two bugs:**
  - **(A)** Uppercase rows lose capitals on their buttons (Shopping table: "Item", "Store", "Price"). Fixed with `button, select { text-transform: inherit; }` in the base layer. Checked: only the 3 sort headers changed.
  - **(D)** A link preview stays open after a Space switch by number key. `setActiveSpaceId` (`src/store/ui-store.ts`) now clears the preview and its timer when the Space changes (`src/store/ui-store.test.ts`).
- [x] **I3 — Type tokens:** In `globals.css` `@theme`, define 6 steps with built-in line heights. No color token uses these names.

  | Token | Size / line | Use |
  |-------|-------------|-----|
  | `text-micro` | 10 / 14 | counts, keycaps, price chips (mono) |
  | `text-meta` | 11 / 16 | domains, tags, eyebrow labels |
  | `text-ui` | 12 / 16 | buttons, menus, descriptions |
  | `text-body` | 13 / 20 | note text, setting labels |
  | `text-title` | 14 / 20 | card, collection and settings-card titles |
  | `text-heading` | 16 / 24 | dialog and panel headings |

  Keep `text-xl` for the empty-state hero only. Keep `0.9em` in inline code (relative on purpose). `cn()` teaches tailwind-merge the six names (`TYPE_SCALE`); without that it read `text-meta` as a color and dropped it next to `text-fg-muted` (tested in `cn.test.ts`).
- [x] **I4 — Size codemod:** A script in the scratchpad (not committed) maps every `text-[Npx]`, `text-xs/sm/base` to the nearest token:
  - ≤ 10 → `micro`
  - 10.5–11.5 → `meta`
  - 12–12.5 and `xs` → `ui`
  - 13–13.5 → `body`
  - 14 and `sm` → `title`
  - 15–16 and `base` → `heading`

  Then do a hand pass: readable text that lands on `micro` moves up to `meta` (for example the Open Tabs domains and the "Drag any tab" hint). Only counts, keycaps and chips stay at 10 px. Result: 578 sizes mapped in 89 files; 119 readable 10 px texts lifted to 11 px; 80 chips, counts and keycaps stay at 10 px.
- [x] **I5 — One look per role:**
  - **(B) Link card:** Drop the 2-line `min-h` on titles. Push tags to the bottom (`mt-auto`), so cards keep equal height without a gap under short titles. Line the site icon up with the first title line. Done: icon and first line centres now match exactly; short cards are 16 px shorter.
  - **(C) Note titles:** One style on the board, in the Notes Space and in the Details view: `text-title font-medium`, like link titles (`text-body` in Micro density). Note body text: 12 px in cards, 13 px in the full note view.
  - **(E) One `eyebrow` utility:** `text-meta`, mono, uppercase, one tracking value, muted. Used in all 42 label places (Settings, Open Tabs, menus, Details header, Side Panel, Theme Studio, notes headings).
  - **(F) Settings:** Card headings use `text-title font-semibold`; row labels use `text-body font-medium`.
  - **(G)** Domains are `text-meta` everywhere.
  - **(J)** Theme cards say "Dark · Ambient Glow · Standard" (`describeTheme`, tested) instead of "dark · ambient-glow · 6px".
- [x] **I6 — Control heights:** 3 heights: 24 px (icon buttons), 28 px (toolbar and menu rows, Space pills), 32 px (main buttons, inputs, top bar). `<Button>` got `xs` (28) and `icon-sm` (24); `md` and `<Input>` went from 36 to 32 px. Fixed: Settings nav rows (36 → 32), Notes Space card buttons and the Space edit button (20 → 24), Side Panel chips (26 → 28, 22 → 24), Skip tour (20 → 24). Left on purpose: small widgets inside table rows and chips (qty steppers, done checkboxes, mute chips, segmented-control segments).
- [x] **I7 — Narrow screens (H):** Card grids now pick columns from the board width (`@container` on the board, `@min-[…]` steps in `resolveCollectionGridClass`), not the window, so the Open Tabs sidebar no longer squeezes them: 1024 px → 2 columns of 326 px (was 3 cramped); 1440 and 1920 px unchanged (3 and 4). The Space bar has no scroll line; its edges fade while pills are hidden, and the mouse wheel scrolls it sideways (`use-horizontal-scroll-strip.ts`).
- [x] **I8 — Guard test:** `src/lib/ui/type-scale.test.ts` reads every source file (`import.meta.glob`) and fails on `text-[Npx]` or `text-xs/sm/base/lg`. Proven to fail on a planted bad size.
- [x] **I9 — Check in the web preview:** Added `?panel` to `pnpm preview:web` to show the Side Panel. It was not covered by the audit. Measure every screen again, at 1024, 1440 and 1920 px:
  - board, Details and Notes Space;
  - Settings (all tabs) and menus;
  - tooltips and the tour;
  - Side Panel, and one light theme.

  `UI-AUDIT.md` has the before/after numbers. Fake `tabs.query` now honours `active`/`pinned`, and `?panel` makes a web page the active tab.

**Done when:** at most 6 font sizes and 3 control heights on screen, no text under 10 px, the same fonts on every computer, A and D fixed, and all 4 gates green.

### Milestone J (v1.35.0) — Layout, Shape & Contrast (do before H)
**Why:** `UI-AUDIT.md` → "Layout, white space, shape & contrast" (2026-12-01). The top bar is on a different grid from the board, and its search is small and off-centre. Page edges, corners and focus rings each come in several versions. Muted text is under 4.5:1 in 6 of 12 themes. H films the UI, so this goes first. Same idea as I: the look stays, the numbers become a system.

- [x] **J1 — Top bar:**
  - **Same edges as the board:** 32 px page gutter (`sm:px-8`), like the Space bar and board. Split the bar like the page below: a board zone and, while Open Tabs is shown, a zone exactly as wide as the sidebar. The actions sit in the sidebar zone, so their right edge and the sidebar share a line.
  - **Search is the main thing:** Centre the search on the board zone, not the window. It grows with the board: `flex-1`, at least 320 px, at most 560 px.
  - **Board filters move to the board toolbar:** Starred and Smart Views go to the right end of the Space bar row, next to Hide done and Grid / Details (they filter the board, like Hide done). "All Spaces" becomes a small scope toggle inside the search field, before the `Ctrl+K` keycap. Update the Feature Catalog entries and tour targets that point at them.
  - **One action style:** "+ Collection" stays the only accent button. Theme, Open Tabs and Settings become the same 32 px ghost buttons. One gap (8 px) in every group.
  - Check at 1024, 1440 and 1920 px, with the sidebar open and closed, and in the Notes Space (no Smart Views there).
  - Done: `top-bar.tsx` (board zone), `top-bar-app-actions.tsx` (theme, Open Tabs, Settings), `board-filter-controls.tsx` (Starred, Views in the Space bar), `src/lib/ui/layout.ts` (shared sidebar width). Both zones use `scrollbar-gutter: stable`, so the centres match to the pixel. With the sidebar closed, the app buttons join the board zone.
- [x] **J2 — White space:**
  - Cards line up with the collection header and Space pills: remove the 2 px grid inset (`collection-section.tsx:411`); keep room for the hover lift and focus ring another way (for example a negative margin on the wrapper).
  - Open Tabs sidebar: one inner padding (14 px) for header, list and footer.
  - One gap between collections: 40 px on the board, in the Notes Space and in the skeleton.
  - Spacing scale: checked the rare steps one by one. All are deliberate (`py-0.25` on count chips, `pl-7` room for input icons, `pr-14` room for the Settings close button), so they stay.
- [x] **J3 — Corners:** Done: 98 places moved to theme tokens. Plan: Add a theme token `--stash-radius-inner` (`rounded-inner`), derived from the control radius, for small parts inside controls (keycaps, checkboxes, inline chips, icon boxes). Map the ~100 plain `rounded` / `rounded-sm` / `rounded-[Npx]` to `rounded-inner`, `rounded-control` or `rounded-card`. `rounded-full` stays only for dots, avatars, switches and round icons. Check one Sharp and one Soft theme.
- [x] **J4 — One focus ring:** Done: 138 per-component ring classes removed; `focus-inset` utility for rows inside clipped lists. After the Chrome check: link cards and Open Tabs rows had 2–3 Tab stops (dnd-kit wrapper, motion card box, link). Now one each (`tabIndex={-1}` on the wrapper and motion box); arrow keys still move between cards; note cards keep one stop with a rounded ring. Plan: One keyboard focus style in the base layer: `:focus-visible` gives a 2 px accent outline with a 2 px offset. Remove the per-component `focus-visible:ring-*` mixes. Menu items keep their own highlight (no double ring). Text inputs keep `focus:border-accent` plus one soft ring. Tab through the top bar, a card, a menu, Settings and the Side Panel.
- [x] **J5 — Contrast:** Done: `buildThemeFromCoreTokens` picks the muted mix per theme (`pickMutedTextPercent`, from 58% up until 4.5:1 on canvas, card and panel), so custom themes get it too. Clean Light muted `#5B6B80`, Midnight Indigo accent `#7C80F4` (dark text on it), Warm Paper accent `#AD4D2B`. 26 readable texts lost their extra fade. Plan: In the 6 themes listed in the audit, raise muted text to ≥ 4.5:1 on canvas, card and panel. Fix accent text in Midnight Indigo and Warm Paper (≥ 4.5:1 on card and canvas, and text on accent buttons ≥ 4.5:1). Keep each theme's character: change lightness only, not hue. Readable text stops using `text-fg-muted/NN`; opacity stays only for disabled and decorative parts.
- [x] **J6 — Measure the rest:** Theme Studio editor, Health Check, Triage, Reorganize, at 1024 and 1440 px. Fix type, size, space and corner problems found there in the same way. Fixed: Health Check Select All / None (20 → 24 px), backdrop buttons (34 → 32 px). Smart Reorganize needs Chrome AI and cannot open in the web preview. Also fixed: Triage showed "no links" on first open in dev mode (React runs effects twice; the second run cancelled the first) in `use-triage-workflow.ts`.
- [x] **J7 — Guard tests:** Done: `src/lib/ui/shape-focus.test.ts` (proven to fail on a planted file) and `src/lib/themes/contrast.test.ts` (all 12 themes). Plan:
  - Extend the source guard (`src/lib/ui/type-scale.test.ts`, or a sibling): no plain `rounded` / `rounded-sm|md|lg` / `rounded-[…]`, no `focus-visible:ring-`, no banned spacing steps.
  - Theme contrast test: every built-in theme meets the J5 ratios. It resolves the `color-mix(in srgb, …)` values the presets use.
- [x] **J8 — Check in the web preview:** Measure again at 1024, 1440 and 1920 px: board, Notes Space, Details, Settings, Side Panel, one light and one dark theme. Add before/after numbers to `UI-AUDIT.md`.

**Done when:** the top bar shares the board's edges and the search is centred on the board; one page gutter; cards line up with headers; corners follow the theme everywhere; one focus ring; muted text ≥ 4.5:1 in all 12 themes; guard tests green; all 4 gates green.

### Calm Board Surface (after J, before H) — Shipped
Tried on the `try/calm-ui` branch, checked in the web preview, then merged into `master` (`6f8a4d1`). Goal: fewer lines, less green and less code font, so the board looks calmer.
- [x] **Collection headers:** Names are bigger (`text-heading`, 16 px). No rule line under the header. The link count is plain muted text (`text-ui`).
- [x] **Header tool drawer:** `src/components/workbench/collection-tools-drawer.tsx`. Add Link, note, view, sort, appearance and ⋯ are joined tiles, like the card action drawer. They unfold from Wake Up toward the title when you point at the header row (`[data-collection-header]`), Tab into them, or open one of their menus. The tile next to Wake Up opens first (20 ms steps, 180 ms in, 120 ms out). Touch screens always show them. Motion Off and reduced motion only fade. CSS lives in `src/styles/animations.css`.
- [x] **Wake Up:** A plain ghost button at the right edge of the header. No green.
- [x] **No resting borders:** Space bar and filter chips, the collapse button, and Side Panel link and note rows show a border or background only on hover or when on.
- [x] **Less code font:** About 185 places in ~70 files changed from `font-mono` to `tabular-nums` (domains, tags, labels, counts). Mono stays on keycaps (`key-chord.tsx`, kbd), the brand text, the Markdown editor, error details, rules and the Shortcuts panel. `eyebrow` labels use the plain font.
- [x] **Green only for "on":** Count pills are plain text. The Starred filter is green only when on. Cover placeholders (`CoverCardBanner.tsx`) are neutral; a collection tint adds only a faint wash. Favicon tiles have no border.
- [x] **Note previews:** The note card body fades out with a mask, not a hard cut.

**Still to check in Chrome:** one light theme (Warm Paper) and one Sharp theme (Gruvbox Warm), and Smart Reorganize (needs Chrome's built-in AI).

### Milestone K — Script First, AI Optional (do before H) — Shipped
Goal: Stash works fully and fast on any computer with scripts only. Chrome's built-in AI (Gemini Nano) is an optional bonus that the user turns on. Nano needs a strong computer, and today price capture waits up to 12 s for it.

**Found (2026-12-01):**
- A switch already exists: `settings.enableOnDeviceAi` (Settings → AI rules, "Use On-Device AI fallback when available"). Its default is **on** (`DEFAULT_SETTINGS` in `src/lib/types/stash.ts`).
- It is obeyed only by the categorizer, Nano pre-warm, Triage and Side Panel price capture. These ignore it and call Nano by themselves: Auto-Tag (`src/lib/tagging/auto-tagger.ts`), Smart Reorganize (`src/lib/reorganize/engine.ts`), the icon picker (`src/lib/icons/aiIconPicker.ts`, `CollectionAppearancePopover.tsx`) and the Health Check tie-breaker (`src/lib/health/nano-tiebreaker.ts`). `src/lib/jobs/background-sweeps.ts:247` turns the switch on by itself.
- Price capture (`src/lib/product/product-extractor.ts`): scripts read only JSON-LD and meta tags. The page's visible price text goes only to Nano. Amazon has no JSON-LD or meta price, so without Nano it always fails, and with Nano it is slow and not reliable. Halfords captures a wrong or broken result (to find out what exactly).

**Plan:**
- [x] **K1 — One switch, off by default:** `enableOnDeviceAi` is `false` in `DEFAULT_SETTINGS`; a value the user saved stays. Settings → AI & Rules: "Chrome's built-in AI (optional)" with a status badge (Ready / Needs download / Downloading / Not supported). Turning the switch on when the model is `downloadable` starts the download from that click. The switch is disabled when the computer is not supported. Only the user's own click (switch or "Download the AI model") turns it on; `background-sweeps.ts` turns it on only after that user-started download.
- [x] **K2 — Every AI feature obeys the switch:**
  - Smart Reorganize: AI only. When the switch is off, the scope step shows "Smart Reorganize uses Chrome's built-in AI. It is off in Settings." with a **Turn on AI** button (opens AI & Rules). Library Tools shows "AI off".
  - Health Check: the Nano tie-breaker runs only when the switch is on.
  - Collection icons (new collection, Library Tools → Auto-Icon, palette menu → **Suggest**): AI when on, else word matching against the icon catalog (`src/lib/icons/keyword-icon-picker.ts`). There was no script path before.
  - Library Tools: Auto-Icon and Auto-Tag work without AI; their text says which engine runs.
- [x] **K3 — Faster, script-first price capture:**
  - The in-tab collector returns `priceCandidates`: the Amazon price box (`#corePriceDisplay_desktop_feature_div .priceToPay`, `.a-price` in `#corePrice_feature_div` / `#apex_desktop`), `#priceblock_*`, `[itemprop="price"]` (`content` first), `current-price` / `sale-price` / `price-now` elements. Basket, cart, header, footer, recommendation and carousel areas are skipped.
  - `parseVisiblePrice` (pure) takes the first clear amount (£ $ € and GBP/USD/EUR, thousands, decimal comma) and skips unit prices ("/kg", "per") and "was / RRP / save / from" amounts.
  - Order (`parseStage1Product`): visible price → JSON-LD → meta. **Halfords bug:** its JSON-LD keeps the old price during a sale (£14.99 while the page shows £11.99), and the first `[class*="price"]` on the page was the basket (£0.00). **Amazon:** no JSON-LD or meta price at all; the price box now gives it (checked live: ELEGOO PLA → £12.99, Stanley toolbox at Halfords → £11.99).
  - `stripStoreSuffix` cuts the shop name off titles without AI ("… : Amazon.co.uk: Business…", "… | Halfords UK").
  - The Side Panel shows the script result at once. When AI is on, `refineCapturedProduct` runs after (5 s timeout), never blocks Save, and only fills the title, spec or price the user has not changed.
- [x] **K4 — Script Auto-Tag:** `src/lib/tagging/rule-tagger.ts`: the user's own tags whose word is in the title or path first, then a site map (github.com → code, youtube.com → video, amazon.* → shopping…), then title/path words (tutorial, recipe, react…), plus docs. / blog / .pdf from the URL. Same clean-up and 3-tag cap as AI tags (`sanitizeGeneratedTags`, now in `tag-helpers.ts`). Used on save, per collection and for Auto-Tag All when AI is off or not ready, and when the AI returns nothing. The Tier 1 rule engine maps links to collections, not tags, so it is not reused.
- [x] **K5 — Check:** All 4 gates green (361 tests). Web preview: AI panel, Library Tools, Auto-Tag All with rules, palette **Suggest**. Checked in Chrome by the user (2026-12-01): Auto-Tag without AI is instant; Smart Reorganize shows the AI-off hint; prices captured from Amazon UK, Halfords, Argos and Creality. Note: a Side Panel that was open during `pnpm dev` keeps old code until it is closed and opened again. Not checked yet: the AI-on flows on a computer with Gemini Nano.

**Done when:** with AI off, nothing calls Nano; Amazon and Halfords prices are captured by scripts; Auto-Tag works with rules; all 4 gates green.

### Milestone L — Script Auto-Categorize (do before H) — Shipped
Goal: Auto-Categorize suggests a collection for a new site without AI.

**Found (2026-12-01):** Without AI, `categorizeLink` has only the user's rules (none by default) and Library Memory (same site ≥ 70% in one collection, a collection named like the site, or the full collection name in the title). A site you never saved, a big multi-topic site (YouTube, GitHub, Amazon…), or a title without the collection name gets no suggestion.

**Plan:**
- [x] **L1 — Word matcher** (`src/lib/categorizer/keyword-matcher.ts`, Tier 1.75, after Library Memory, before Nano). Page words: title, URL path, script tags (`suggestRuleTags`), and the site name unless it is a big multi-topic site. Collection words: name (4 points), description (2 points), and the titles, tags and paths of its links (1 point per link, 2 when the word is one of the link's tags, at most 4 per word, divided by the number of collections whose links use the word). Stop words and plain numbers are ignored. Inbox, catch-all names (Misc, Unsorted…) and tab sessions are never a target. A page's own saved copy does not vote. Suggests only when the best score is ≥ 2 and ≥ 1.5 × the next. The index is built once per library change, so Auto-Categorize on a session stays fast.
- [x] **L2 — Wiring:** `categorizeLink` (Triage) and the Side Panel instant path. With AI on, a clear word match wins and the AI only adds tags (same as Library Memory). Badge "Best guess" in the Side Panel picker and on Triage rows; Library Memory matches now show "Matched" in Triage too.
- [x] **L3 — Shared words helper** (`src/lib/utils/words.ts`) used by the matcher and the icon picker; "news", "series" and similar stay as they are.
- [x] **L4 — Check:** all 4 gates green (373 tests). Web preview: a saved demo session put "CSS-Tricks: A Complete Guide to Flexbox" into Dev Docs as "Best guess"; Hacker News, Weather and GitHub got no guess. Chrome (user, 2026-12-01): an Argos treadmill with no fitness collection stayed in the session (correct). Also fixed: Auto-Categorize kept its first result for a session, so turning the AI on needed a page refresh; it now runs again when the AI setting changes. Not checked yet: the AI-on run on a computer with Gemini Nano.

**Done when:** with AI off, a recipe page, a YouTube video and a filament product go to the matching collection, and unclear pages get no guess.

### Milestone H (v1.36.0) — Store Promo Video (Remotion)
- [ ] **Separate `promo/` workspace** with its own `package.json`. It is never in the extension build or zip. It is excluded from the root `tsconfig` and has no ESLint or Prettier (Biome only).
- [ ] **Real components, demo data:** Scenes render actual Stash components with a fixed demo library fixture, so the video matches the shipped UI. Chrome APIs are replaced with fakes.
- [ ] **Script from the catalog:** Scene order and captions come from Feature Catalog entries marked for the promo. There is no voice-over; captions only.
- [ ] **Output:** `pnpm --dir promo render` writes `promo/out/stash-promo.mp4` (1280×720, 30–45 s). The same scenes export the 1280×800 store screenshots. After a UI change, run the render command again.
- [ ] **Store:** Upload the MP4 to YouTube as unlisted, and add the link to the Chrome Web Store listing.
- [ ] **License note:** Remotion is free for individuals and very small companies. Check its license before commercial use.

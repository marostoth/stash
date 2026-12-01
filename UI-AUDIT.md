# Stash UI Audit: Typography & Sizing

Date: 2026-11-30 · Version: 1.30.0 · Method: the web preview (`pnpm preview:web`), with
measurements taken from the live page (computed styles and real element sizes) at
1024, 1440 and 1920 px wide, plus a scan of every class name in `src/`.

## Short answer

Your feeling is right. Nothing is badly broken, but there is **no system** for type
and size. Every component chose its own numbers. Three root causes explain most of it.

## Root causes

### 1. The fonts are not bundled (biggest visible effect)

The theme asks for **Inter** and **JetBrains Mono**
(`src/lib/themes/presets.ts:13-16`, `src/styles/globals.css`), but the extension has
no font files. Nobody gets them unless they installed them by hand.

- This PC has neither font. Stash falls back to **Segoe UI** and **Consolas**.
- On a Mac it falls back to **SF Pro** and **SF Mono / Menlo**.
- So Stash looks different on every computer. The sizes were tuned on screenshots
  that may have used a different font than the one you see.
- `font-mono` is used 247 times, so the fallback mono font matters a lot.

**Fix:** ship Inter (variable, woff2) and JetBrains Mono (woff2) inside the extension
(`public/fonts/`, `@font-face` in `globals.css`). About 300–400 KB. No network
needed, MV3-safe.

### 2. No type scale

- **15 different font sizes** in the code: 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12,
  12.5, 13, 13.5, 14, 15, 16 and 20 px.
- **10 different sizes on the Main board at once** (one screen).
- **~200 uses below 11 px** (176 × 10 px, 18 × 9 px, plus 8.5 / 9.5 / 10.5 px).
  Text under 11 px is hard to read, worst of all in a monospace font.
- Half-pixel sizes (10.5, 11.5, 12.5, 13.5) render blurry or get rounded
  differently by each browser and font.

| Size  | Uses in code | Where |
|-------|-------------:|-------|
| 12 px (`text-xs`) | 185 | menus, top bar, descriptions |
| 10 px | 176 | counts, badges, sidebar domains, eyebrows |
| 11 px | 138 | domains, buttons, labels |
| 13 px | 22 | settings labels, note titles |
| 14 px (`text-sm`) | 19 | link titles, collection titles |
| 9 px | 18 | price chips, side panel |
| 8.5 – 13.5 px halves | 15 | scattered |

**Fix:** six named steps, defined once as Tailwind tokens, and a codemod that maps
every old size to its nearest step:

| Token | Size / line | Use |
|-------|-------------|-----|
| `text-micro` | 10 / 14 | counts and keycaps only (mono) |
| `text-meta` | 11 / 16 | domains, tags, eyebrow labels |
| `text-ui` | 12 / 16 | buttons, menus, descriptions |
| `text-body` | 13 / 20 | note text, setting labels |
| `text-title` | 14 / 20 | card and collection titles |
| `text-heading` | 16 / 24 | dialog and panel headings |

### 3. No control-size scale

- Buttons and inputs on screen come in **9 heights**: 20, 21, 22, 24, 25, 28, 31,
  32 and 36 px.
- 177 hand-made `<button>` elements, 123 shared `<Button>`. The shared one only
  has 32 and 36 px sizes, so most small buttons set their own height.
- Example: card action buttons are 25 px, the other icon buttons next to them are
  24 px.

**Fix:** three heights: 24 px (icon buttons), 28 px (toolbar and menu rows), 32 px
(main buttons and inputs). Add an `icon` size to `<Button>` and move the hand-made
icon buttons onto it over time.

## Specific problems (with where to fix them)

| # | What you see | Cause | File |
|---|--------------|-------|------|
| A | Shopping table headers: **Item, Store, Price** are not in capitals, but **SPEC / NOTE, TAGS, QTY** are. | The sortable headers are `<button>`s. Browsers reset `text-transform` on buttons, so `uppercase` on the parent does not reach them. This can hit any `uppercase` row that holds buttons. | `details-view.tsx:131`; fix once in `globals.css` (`button { text-transform: inherit; }`) |
| B | Short link titles leave an empty line before the domain. The site icon sits ~6 px lower than the title line. | Title keeps room for 2 lines (`min-h-[2.35rem]`); the icon is placed against that taller box. | `link-card.tsx:372` |
| C | The same note has **3 title styles**: 13 px bold on the board, 11.5 px medium in the Notes Space, and link titles beside it are 14 px medium. | Each view picks its own size. | `note-card.tsx:365-370` |
| D | **Bug:** hover a card, then press a number key to switch Space. The link preview of the old card stays on screen over the new Space. | `setActiveSpaceId` does not close the preview; the card unmounts, so its pointer-leave never fires. | `src/store/ui-store.ts:144` |
| E | Small capital "eyebrow" labels look different everywhere: Settings sidebar 10 px mono, Open Tabs title 11 px mono (wider spacing), menu "Move to Space" 11 px **sans**, table headers 10 px mono (narrower spacing). | No shared style. | `settings-modal.tsx:228`, `open-tabs-sidebar.tsx:151`, `ui/dropdown-menu.tsx` (`DropdownMenuLabel`), `details-view.tsx:131` |
| F | In Settings, a card heading ("Tour & Tips") and the row label under it ("Guided tour") look the same. | Both 13 px; only weight differs (600 vs 500). | `settings/*` section cards |
| G | Domains are 11 px on board cards but 10 px in the Open Tabs list. | Each list picks its own size. | `open-tab-row.tsx:143` |
| H | At 1024 px wide the board gets 3 narrow columns: titles wrap and are cut ("Chrome Extensions…"), and the Space bar shows a scroll line under the pills. | Open Tabs sidebar stays wide; card minimum width is small. | `workbench-board.tsx`, `space-bar.tsx` |
| I | "Was £219" price chips are 9 px. | Smallest size in the app. | `details-inline-cells.tsx:328` |
| J | Theme cards show internal words: "dark · ambient-glow · 6px". | Debug-style labels. | `themes-panel.tsx:370` |

## What looked fine

- Settings General page: clear and consistent (12 / 13 / 15 px).
- Icons: almost all 14 px (`h-3.5`), with 12 and 16 px used with purpose.
- Menus: one row height (28 px) and one text size (12 px).
- 1440 and 1920 px layouts: no clipping or overflow.

## Not covered

- The Side Panel (it is a separate page; the preview does not show it yet).
- Light themes and their contrast.
- Theme Studio, Health Check, Triage, Reorganize screens.
- Real favicons and link preview images (the preview has no network).

## Recommendation

Do this **before Milestone H** (the promo video), because the video will film the
UI. As one milestone, in this order:

1. Bundle the fonts (biggest change, lowest risk).
2. Fix bugs A and D.
3. Add the type tokens and run the size codemod; fix B, C, E, F, G, I.
4. Add the control-height scale and the `icon` button size.
5. Check every screen again in the web preview, then you check in Chrome.

---

## After Milestone I (2026-12-01)

Measured again in the web preview: board (Main, Home, Shopping, Notes), every Settings
tab, menus, the tour, the Side Panel (`?panel`), and the Clean Light theme, at 1024,
1440 and 1920 px.

| Measure | Before | After |
|---------|--------|-------|
| Fonts on this PC | Segoe UI + Consolas (fallbacks) | Inter + JetBrains Mono (bundled) |
| Font sizes in code | 15 | 6 tokens (+ `text-xl` hero, `0.9em` inline code) |
| Font sizes on screen (all screens) | 10 on the board alone | 6: 10, 11, 12, 13, 14, 16 |
| Text under 10 px | 23 uses (8.5, 9, 9.5 px) | 0 |
| 10 px text | 176 uses | 80 (chips, counts, keycaps only) |
| Control heights | 9 (20–36 px) | 24 / 28 / 32, plus small in-row widgets |
| Link card: icon vs first title line | 6 px off | 0 px |
| Columns at 1024 px | 3 × ~215 px | 2 × 326 px |

| Problem | Status |
|---------|--------|
| A — sort headers not in capitals | Fixed (`button, select { text-transform: inherit }`) |
| B — link card gap and icon offset | Fixed |
| C — 3 note title styles | Fixed: one style, same as link titles |
| D — preview stuck after Space switch | Fixed + unit test |
| E — 4 eyebrow label styles | Fixed: one `eyebrow` utility, 42 places |
| F — flat Settings hierarchy | Fixed: card headings 14 px, row labels 13 px |
| G — domain sizes differ | Fixed: 11 px everywhere |
| H — 1024 px squeeze, Space bar scroll line | Fixed: board-width columns, faded edges, wheel scroll |
| I — 9 px price chips | Fixed: 10 px |
| J — internal words on theme cards | Fixed: "Dark · Ambient Glow · Standard" |

**Found and fixed on the way**
- tailwind-merge read the new size names as colors and dropped them, so some
  buttons became 16 px. `cn()` now knows the six names (tested).
- Toasts used the library's own system font. They now use Inter.

**Still open (not type or size)**
- Clean Light: muted grey text is about 4.4:1 contrast, just under the 4.5:1
  guideline for small text. A theme color tweak, not part of this milestone.
- Not measured: Theme Studio editor, Health Check, Triage, Reorganize screens
  (they use the same tokens now, and the guard test covers their code).

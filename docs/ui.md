# UI guide

How every screen looks, reads and behaves. Written down on 2026-12-03 from the existing screens; changed only with
the owner's yes. Screens use only what is named here.
Last checked: 2026-12-03.

## Kit
- **Component kit:** our own components in `src/components/ui/`, in the shadcn style on Radix ([decision 0001](decisions/0001-tech-stack.md)): button, input, switch, dialog, dropdown menu, tooltip (`<Tip>`), key chord, mini Markdown, rolling numbers, error boundary. Toasts: Sonner.
- **Icons:** Lucide only.
- A second kit only with the owner's yes, written as a decision; then list here which area uses which.
- Use a kit component before making your own. A paid add-on needs the owner's yes.
- A component the kit lacks is made once, in `src/components/ui/`, and reused. Never copied.
- These components are our own code. They are not generated, so no add command changes them.

## Look (design tokens)
Screens use these names, never raw values. Theme values live in `src/lib/themes/presets.ts`; `src/lib/themes/theme-engine.ts`
puts them on the page; `src/styles/globals.css` maps them to Tailwind names. Values below: the default theme, Oscilloscope.

| Token (Tailwind name) | Value | Used for |
| --- | --- | --- |
| `accent` | #00D68F | the main action, and anything that is "on" |
| `accent-fg` | #06150F | text on an accent button |
| `canvas` | #0E1013 | page background |
| `panel` | #15181D | Side Panel, sidebar, dialogs, menus |
| `card` / `card-hover` | #1D2128 / #242A33 | cards, inputs / the same under the pointer |
| `elevated` | from card and text | parts that float above a card |
| `border` / `hairline` | #262B34 / from text | borders / very thin lines |
| `fg` | #ECEFF4 | body text |
| `fg-muted` | #8B949E | secondary text, hints |
| `danger` / `warning` | #F87171 / #FBBF24 | messages and states only |

- **Fonts:** Inter for text; JetBrains Mono only for keycaps, the brand, the Markdown editor, error details, rules and the Shortcuts page. Both are inside the extension.
- **Text sizes:** six only (`src/lib/ui/type-scale.test.ts` checks this): `text-micro` 10 (counts, keycaps, price chips), `text-meta` 11 (domains, tags, small labels), `text-ui` 12 (buttons, menus, descriptions), `text-body` 13 (notes, setting labels), `text-title` 14 (card titles), `text-heading` 16 (collection names, dialog titles). `text-xl` only on the welcome screen. Inline code is `0.9em`.
- **Control heights:** 24 px (icon buttons), 28 px (toolbar and menu rows), 32 px (main buttons and inputs). Small widgets inside table rows are the only exception.
- **Spacing:** 32 px page edge, 40 px between collections, 14 px inside the Open Tabs sidebar.
- **Corners:** theme tokens only: `rounded-inner`, `rounded-control`, `rounded-card`, `rounded-pill`; `rounded-full` for dots, avatars and switches (`src/lib/ui/shape-focus.test.ts` checks this).
- **Calm:** no border on chips and rows at rest, no line under collection headers, accent colour only for "on" and the main action ([decision 0010](decisions/0010-calm-by-default.md)).
- **Light or dark:** both. 12 built-in themes, and users can add their own.

## Contrast
Every text colour on every background it sits on must reach 4.5 : 1 in all 12 built-in themes.
`src/lib/themes/contrast.test.ts` checks this in `pnpm test` (the owner's choice, 2026-12-03).

| Text | Background |
| --- | --- |
| `fg` | `canvas`, `card`, `panel` |
| `fg-muted` | `canvas`, `card`, `panel` |
| `accent` | `canvas`, `card` |
| `accent-fg` | `accent` |

Opacity on muted text (`text-fg-muted/NN`) is only for icons, drag handles, dashes and switched-off parts.

## Words
- **Tone:** short, friendly, plain. New text uses sentence case. Older titles, such as "Create First Collection", may use capitals.
- **Buttons say what happens:** "Save Session", "Create First Collection", never "OK" or "Submit".
- **One name per thing:** the same word on every screen. Names come from the feature catalog and `docs/glossary.md`.
- **Dates, numbers, money:** dates follow the user's browser; sessions are named like "Session — Nov 25, 14:30". Prices use the item's currency; the default is GBP.

## States (every screen that loads or lists data)
- **Empty:** what is missing and the one action that fills it ("No collections in Work yet", New Collection).
- **Loading:** a skeleton of the board (`src/components/workbench/workbench-skeleton.tsx`). Never a blank screen.
- **Error:** a toast in plain words. A failed save says "Your last change was not saved". A crash shows the error screen with an emergency backup. Keep what the user typed.
- **Done:** a short toast after an action that changes data, with Undo after a delete.

## Screens and navigation
One row per screen. A new screen gets a row in the spec that adds it.

| Screen | What it is for | Reached from |
| --- | --- | --- |
| Board (New Tab) | collections, cards, search, Spaces, Open Tabs | a new Chrome tab |
| Details view | the same links as a table, with prices | Space bar → Details |
| Notes Space | all notes from all Spaces | Space bar → Notes |
| Side Panel | save the page, browse the library | Stash icon in Chrome, Alt+Shift+S |
| Settings | General, Shortcuts, Appearance, Effects, Sounds, AI & Rules, Library Tools, Backup & Import | gear button |
| Quick Edit | edit one link | pencil on a card ([spec 001](../specs/001-card-actions-on-hover.md)) |
| Move menu | move a card up, down, or to another collection or Space | M on a card, or the Move button on hover ([spec 003](../specs/003-keyboard-move.md)) |
| Auto-Categorize | review where session links go | session header |
| Smart Reorganize | suggest new collections | Settings → Library Tools |
| Health Check | dead links and clutter | Settings → Library Tools |
| Theme Studio | make a theme | Settings → Appearance |
| Welcome | first steps for an empty library | empty board |

- **Navigation:** the top bar (search, + Collection, theme, Open Tabs, Settings), then the Space bar (Spaces on the left, filters and views on the right).
- **Sizes:** the board is checked at 1024, 1440 and 1920 px wide; the Side Panel down to 320 px. There is no phone version: Chrome extensions do not run in Chrome on phones.

## Accessibility (the basics)
- Everything works with the keyboard. There is one focus ring for all controls, set in `src/styles/globals.css`; components do not add their own.
- One Tab stop for the board: Tab enters on the last card used (the first card at the start), arrow keys move between cards, letter keys run card actions (spec 002; the owner's yes, 2026-12-11).
- Every drag has a keyboard way (Alt+Up / Alt+Down, M for the move menu) and a click way (a menu), as WCAG 2.5.7 asks (spec 003; the owner's yes, 2026-12-11).
- Every input has a label; every icon-only button has a text label and a `<Tip>` tooltip.
- Motion Off and the system's "reduce motion" setting are respected.
- Colour is never the only signal (an error also has an icon or words).

# Stash — Manual Release Checks

Automated gates (`pnpm check`, `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`) cover data safety, old-version upgrades and large-library speed. These manual checks cover what only a real browser can show. Do them before each store release.

## 1. Upgrade over real data

1. Keep your normal Chrome profile with the **store version** of Stash and your real library.
2. Export a JSON backup first (Settings → Backup & Import → Export).
3. Load the new build over it: `chrome://extensions` → Developer mode → **Load unpacked** → `.output/chrome-mv3`, or update the existing unpacked folder and click **Reload**.
4. Open a New Tab. Check:
   - Every Space, collection and link is still there.
   - Old "notes" saved as links with no URL now show as **note cards** with their text.
   - Your theme, sounds and settings are unchanged.

## 2. Same item open in two places

Open the same Space in **two New Tabs** and also open the **Side Panel** (`Alt+Shift+S`).

1. **Checklist ticks:** In tab A, tick box 1 of a note. In tab B, tick box 3 of the same note within a second. Both ticks must stay.
2. **Edit form:** In tab A, open Quick Edit on a link and start typing. In tab B, rename a collection. Tab A must keep your typing.
3. **Card note:** Open a card note popover in tab A and only read it. In the Side Panel, edit that same note and save. Close the popover in tab A. The Side Panel edit must stay.
4. **Delete + Undo:** Delete a link in tab A. It must vanish in tab B and the Side Panel. Click **Undo** in tab A. It must come back everywhere.
5. **Drag:** Drag a card to another collection in tab A. Tab B must show it moved after a moment.

## 3. Large library

1. Run `pnpm make:large-library`. It writes `stash-large-library.json` (2,000 links + 200 notes in 3 "Load Test" Spaces).
2. Settings → Backup & Import → import that file with **Merge**.
3. Check:
   - Switching to a "Load Test" Space feels instant.
   - Search (`/`) types without lag.
   - Dragging cards stays smooth.
   - The Notes Space opens quickly.
   - The Side Panel list scrolls smoothly.
4. Clean up: restore the backup you exported in section 1 with **Replace**. (Deleting the "Load Test" Spaces alone is not enough: their 42 collections move to your first Space.)

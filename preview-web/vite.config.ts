/**
 * Web preview: runs the real Stash New Tab page as a normal website.
 * `pnpm preview:web`, then open http://localhost:5199
 *
 * WxtVitest() gives the same setup the unit tests use: the `@/` alias,
 * WXT auto-imports, and `wxt/browser` pointed at the in-memory fake browser.
 * `fake-chrome.ts` then fills in the Chrome APIs the fake does not cover.
 */
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

export default defineConfig({
  // Relative to the repo root, where `pnpm preview:web` runs.
  root: 'preview-web',
  plugins: [react(), tailwindcss(), WxtVitest()],
  server: {
    port: 5199,
    strictPort: true,
  },
});

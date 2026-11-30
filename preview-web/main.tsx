/**
 * Web preview of the Stash New Tab page: the real app on fake Chrome APIs
 * and a demo library. Data lives in memory: reload the page to reset it.
 *
 * URL options:
 *   (none)  demo library, tour already done
 *   ?tour   demo library, guided tour starts like on a first install
 *   ?empty  empty library, like a first install before any links
 */
import './fake-chrome';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StashErrorBoundary } from '@/components/ui/error-boundary';
import { TipProvider } from '@/components/ui/tooltip';
import { Workbench } from '@/components/workbench/workbench';
import { DEFAULT_SPACE_ID } from '@/lib/types/stash';
import './preview.css';
import packageJson from '../package.json';
import { DEMO_COLLECTIONS, DEMO_LINKS, DEMO_SPACES } from './demo-library';

/** Writes raw values the same way WXT versioned items store them. */
async function seedStorage(): Promise<void> {
  const params = new URLSearchParams(window.location.search);
  const empty = params.has('empty');
  const tour = empty || params.has('tour');

  const values: Record<string, unknown> = {
    stash_spaces: empty ? [] : DEMO_SPACES,
    stash_active_space_id: DEFAULT_SPACE_ID,
    stash_collections: empty ? [] : DEMO_COLLECTIONS,
    stash_links: empty ? [] : DEMO_LINKS,
    stash_onboarding: {
      tourPending: tour,
      tourCompletedVersion: tour ? null : packageJson.version,
      tipsSeen: [],
      whatsNewFrom: null,
    },
  };
  const withMeta: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    withMeta[key] = value;
    withMeta[`${key}$`] = { v: 1 };
  }
  await browser.storage.local.set(withMeta);
}

async function start(): Promise<void> {
  await seedStorage();
  const rootElement = document.getElementById('root');
  if (!rootElement) return;
  createRoot(rootElement).render(
    <StrictMode>
      <StashErrorBoundary scope="Stash">
        <TipProvider>
          <Workbench />
        </TipProvider>
      </StashErrorBoundary>
    </StrictMode>,
  );
}

void start();

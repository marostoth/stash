import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { validateExportBundle } from '@/lib/import-export/bundle';
import { selectNotesSpaceSnapshot } from '@/lib/notes/notes-space';
import { findLibraryViolations } from '@/lib/storage/library-invariants';
import { stashRepo } from '@/lib/storage/repo';
import type { LinkItem, StashExportBundle } from '@/lib/types/stash';
import { groupAndFilterCollections } from '@/lib/utils/search';

/**
 * Large-library sanity: 2,000 links + 200 notes. Budgets are deliberately
 * generous (they catch accidental O(n²) work, not small slowdowns), and each
 * timing takes the best of several runs to avoid noisy failures.
 */

const LINKS = 2000;
const NOTES = 200;
const NOW = '2026-11-30T12:00:00.000Z';

function buildLargeBundle(): StashExportBundle {
  const spaces = [0, 1, 2].map((s) => ({
    id: `space-${s}`,
    name: `Space ${s}`,
    order: s,
    createdAt: NOW,
    updatedAt: NOW,
  }));
  const collections = Array.from({ length: 42 }, (_, c) => ({
    id: `col-${c}`,
    name: `Collection ${c}`,
    color: 'blue' as const,
    spaceId: `space-${c % 3}`,
    order: c,
    collapsed: false,
    createdAt: NOW,
    updatedAt: NOW,
  }));
  const links: LinkItem[] = [];
  for (let i = 0; i < LINKS + NOTES; i += 1) {
    const isNote = i >= LINKS;
    links.push({
      id: `item-${i}`,
      collectionId: `col-${i % 42}`,
      ...(isNote ? { kind: 'note' as const } : {}),
      url: isNote ? '' : `https://site${i % 97}.example.com/page/${i}`,
      title: isNote ? `Note ${i}` : `Example page ${i} docs`,
      note: isNote ? '- [ ] first\n- [x] done' : '',
      ...(!isNote && i % 9 === 0 ? { cardNote: 'follow up' } : {}),
      tags: ['dev', i % 2 === 0 ? 'docs' : 'video'],
      ...(i % 11 === 0 ? { starred: true } : {}),
      order: Math.floor(i / 42),
      createdAt: NOW,
      updatedAt: NOW,
    });
  }
  return {
    app: 'stash',
    schemaVersion: 1,
    exportedAt: NOW,
    spaces,
    collections,
    links,
    rules: [],
    settings: {} as StashExportBundle['settings'],
    customThemes: [],
  };
}

async function bestOf(runs: number, task: () => unknown): Promise<number> {
  let best = Number.POSITIVE_INFINITY;
  for (let r = 0; r < runs; r += 1) {
    const start = performance.now();
    await task();
    best = Math.min(best, performance.now() - start);
  }
  return best;
}

describe('large library (2,000 links + 200 notes)', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('imports, stays consistent, and keeps hot paths fast', async () => {
    const validated = validateExportBundle(buildLargeBundle());
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const stats = await stashRepo.restoreBundle(validated.bundle, 'replace');
    expect(stats.addedLinks).toBe(LINKS + NOTES);
    const snap = await stashRepo.getSnapshot();
    expect(findLibraryViolations(snap)).toEqual([]);

    const searchMs = await bestOf(5, () =>
      groupAndFilterCollections(snap.collections, snap.links, 'docs page', {
        activeSpaceId: 'space-0',
        searchAllSpaces: true,
      }),
    );
    const notesMs = await bestOf(5, () =>
      selectNotesSpaceSnapshot(snap.collections, snap.links, snap.spaces, {
        searchQuery: 'note',
      }),
    );
    const addMs = await bestOf(3, () =>
      stashRepo.addLink({
        collectionId: 'col-1',
        url: `https://new.example.com/${Math.random()}`,
        title: 'New',
      }),
    );
    const tickMs = await bestOf(3, () =>
      stashRepo.setChecklistLine(`item-${LINKS}`, 'note', 0, true),
    );

    expect(searchMs, 'search across all Spaces').toBeLessThan(150);
    expect(notesMs, 'Notes Space snapshot').toBeLessThan(150);
    expect(addMs, 'add a link').toBeLessThan(300);
    expect(tickMs, 'tick a checklist box').toBeLessThan(300);
  });
});

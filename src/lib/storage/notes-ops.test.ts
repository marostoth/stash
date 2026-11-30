import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { rankAndBuildOmniboxSuggestions } from '@/lib/background/omnibox-handler';
import { detectClutter } from '@/lib/health/clutter';
import { buildUniqueScanTargets } from '@/lib/health/scanner';
import { buildAiAuditPrompt } from '@/lib/import-export/ai-audit-prompt';
import { buildNetscapeBookmarksHtml } from '@/lib/import-export/bookmarks-html-export';
import {
  buildExportBundle,
  mergeBundleIntoSnapshot,
  prepareReplaceSnapshot,
  validateExportBundle,
} from '@/lib/import-export/bundle';
import { buildLibraryDigest } from '@/lib/reorganize/digest';
import { buildReorganizationPlan } from '@/lib/reorganize/plan';
import { stashRepo } from '@/lib/storage/repo';
import { wakeUpCollectionInTabGroup } from '@/lib/tabs/tab-actions';
import { isEligibleForAutoTag } from '@/lib/tagging/auto-tagger';
import {
  createDefaultSpace,
  DEFAULT_SETTINGS,
  type LinkItem,
} from '@/lib/types/stash';
import { findCrossSpaceDuplicates } from '@/lib/utils/duplicates';
import { summarizePrices } from '@/lib/utils/price-math';
import { matchesSearchQuery } from '@/lib/utils/search';
import { formatShoppingListMarkdown } from '@/lib/utils/shopping-export';

describe('Standalone Note Cards (kind: "note") persistence, backups & URL guards', () => {
  beforeEach(() => {
    fakeBrowser.reset();
    vi.restoreAllMocks();
  });

  it('persists multiple standalone notes in the same collection, supports move/restore, and keeps strict URL validation for links', async () => {
    const colA = await stashRepo.createCollection({ name: 'Notes Space' });
    const colB = await stashRepo.createCollection({ name: 'Archive' });

    const note1 = await stashRepo.addLink({
      collectionId: colA.id,
      kind: 'note',
      url: '',
      title: 'Checklist',
      note: '- [ ] One\n- [x] Two',
      tags: ['tasks'],
    });
    expect(note1.ok).toBe(true);
    if (!note1.ok) return;
    expect(note1.link.kind).toBe('note');
    expect(note1.link.url).toBe('');

    // Second note in same collection must not collide as a duplicate on url === ''
    const note2 = await stashRepo.addLink({
      collectionId: colA.id,
      kind: 'note',
      url: '',
      title: 'Second Note',
      note: 'More thoughts',
    });
    expect(note2.ok).toBe(true);
    if (!note2.ok) return;

    // Regular link still strictly rejects empty / non-http(s) URLs
    const badLink = await stashRepo.addLink({
      collectionId: colA.id,
      url: 'javascript:alert(1)',
      title: 'Bad',
    });
    expect(badLink.ok).toBe(false);

    // Move note2 to colB and then move note1 to colB too (no duplicate collision)
    const move2 = await stashRepo.moveOrReorderLink(note2.link.id, colB.id);
    const move1 = await stashRepo.moveOrReorderLink(note1.link.id, colB.id);
    expect(move2.ok).toBe(true);
    expect(move1.ok).toBe(true);

    // Delete & Undo restore note1 while note2 is already in colB
    expect(await stashRepo.deleteLink(note1.link.id)).toBe(true);
    const restored = await stashRepo.restoreLink(note1.link);
    expect(restored?.id).toBe(note1.link.id);
    expect(restored?.kind).toBe('note');
  });

  it('round-trips kind: "note" through JSON backup export, validation, and merge while rejecting invalid regular links', async () => {
    const space = createDefaultSpace('2026-11-28T10:00:00.000Z');
    const col = await stashRepo.createCollection({ name: 'Work' });
    const noteRes = await stashRepo.addLink({
      collectionId: col.id,
      kind: 'note',
      url: '',
      title: 'Architecture Notes',
      note: '## Goals\n- [ ] Ship v1.29',
    });
    const linkRes = await stashRepo.addLink({
      collectionId: col.id,
      url: 'https://example.com/guide',
      title: 'Guide',
      note: 'Attached card note',
    });
    expect(noteRes.ok && linkRes.ok).toBe(true);

    const snapshot = await stashRepo.getSnapshot();
    const bundle = buildExportBundle(snapshot, '2026-11-28T10:00:00.000Z');
    const validated = validateExportBundle(JSON.parse(JSON.stringify(bundle)));
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    expect(validated.bundle.links).toHaveLength(2);
    const parsedNote = validated.bundle.links.find((l) => l.kind === 'note');
    expect(parsedNote?.url).toBe('');
    expect(parsedNote?.note).toContain('- [ ] Ship v1.29');

    // Merge another note into the same collection without URL collision
    const extraNote: LinkItem = {
      id: 'extra-note-id',
      collectionId: col.id,
      kind: 'note',
      url: '',
      title: 'Imported Note',
      note: 'Hello',
      tags: [],
      order: 2,
      createdAt: '2026-11-28T10:05:00.000Z',
      updatedAt: '2026-11-28T10:05:00.000Z',
    };
    const merged = mergeBundleIntoSnapshot(snapshot, {
      ...validated.bundle,
      spaces: [space],
      links: [...validated.bundle.links, extraNote],
      settings: DEFAULT_SETTINGS,
    });
    expect(merged.stats.addedLinks).toBe(1);
    expect(merged.snapshot.links.filter((l) => l.kind === 'note')).toHaveLength(
      2,
    );
  });

  it('skips kind: "note" items across Wake Up, Health Check, HTML export, Omnibox, duplicates, prices, and auto-tag', async () => {
    const space = createDefaultSpace('2026-11-28T10:00:00.000Z');
    const col = await stashRepo.createCollection({ name: 'Mixed' });
    const noteA: LinkItem = {
      id: 'note-a',
      collectionId: col.id,
      kind: 'note',
      url: '',
      title: 'Meeting Notes',
      note: '- [ ] Follow up',
      tags: [],
      order: 0,
      createdAt: '2026-11-28T10:00:00.000Z',
      updatedAt: '2026-11-28T10:00:00.000Z',
    };
    const noteB: LinkItem = {
      ...noteA,
      id: 'note-b',
      title: 'Scratchpad',
      order: 1,
    };
    const realLink: LinkItem = {
      id: 'link-1',
      collectionId: col.id,
      url: 'https://example.com/docs',
      title: 'Docs',
      note: '',
      tags: [],
      product: { price: 19.99, currency: 'GBP', source: 'manual' },
      order: 2,
      createdAt: '2026-11-28T10:00:00.000Z',
      updatedAt: '2026-11-28T10:00:00.000Z',
    };
    const allItems = [noteA, noteB, realLink];

    // 1. Wake Up only opens the real link (skips both notes)
    const createTabSpy = vi
      .spyOn(fakeBrowser.tabs, 'create')
      .mockResolvedValue({ id: 42 } as never);
    vi.spyOn(fakeBrowser.tabs, 'group').mockResolvedValue(7 as never);
    const openedCount = await wakeUpCollectionInTabGroup(col, allItems);
    expect(openedCount).toBe(1);
    expect(createTabSpy).toHaveBeenCalledTimes(1);
    expect(createTabSpy).toHaveBeenCalledWith({
      url: 'https://example.com/docs',
      active: false,
    });

    // 2. Health Check clutter & scanner skip notes cleanly
    expect(detectClutter(allItems)).toEqual([]);
    expect(buildUniqueScanTargets(allItems.map((l) => l.url))).toHaveLength(1);

    // 3. Netscape HTML bookmark export excludes notes
    const html = buildNetscapeBookmarksHtml([space], [col], allItems);
    expect(html).toContain('https://example.com/docs');
    expect(html).not.toContain('Meeting Notes');
    expect(html).not.toContain('HREF=""');

    // 4. Omnibox search excludes notes
    const omnibox = rankAndBuildOmniboxSuggestions(
      [col],
      allItems,
      'Meeting',
      6,
      [space],
    );
    expect(omnibox).toEqual([]);

    // 5. Cross-space duplicates, price math, and auto-tag exclude notes
    expect(findCrossSpaceDuplicates(allItems, [col], [space])).toEqual([]);
    expect(summarizePrices([noteA, noteB])).toEqual([]);
    expect(isEligibleForAutoTag(noteA)).toBe(false);
    expect(isEligibleForAutoTag(realLink)).toBe(true);

    // 6. External AI backup prompt instructs preserving standalone notes & cardNote
    const prompt = buildAiAuditPrompt('audit', {
      linkCount: 3,
      collectionCount: 1,
    });
    expect(prompt).toContain('"kind": "note"');
    expect(prompt).toContain('`cardNote`');

    // 7. Shopping Markdown export skips standalone notes
    const shoppingMd = formatShoppingListMarkdown({
      title: 'Shopping',
      groups: [{ name: col.name, links: allItems }],
      defaultCurrency: 'GBP',
    });
    expect(shoppingMd).toContain('Docs');
    expect(shoppingMd).not.toContain('Meeting Notes');
    expect(shoppingMd).not.toContain('Scratchpad');

    // 8. Smart Reorganize digest skips notes and planner preserves multiple notes untouched
    const digest = buildLibraryDigest(allItems);
    expect(digest.totalLinks).toBe(1);
    const reorgPlan = buildReorganizationPlan(
      { collections: [col], links: allItems },
      { mode: 'full' },
      [{ id: 'cat-docs', name: 'Documentation', description: 'Docs' }],
      { [realLink.id]: 'Documentation' },
      true,
    );
    expect(
      reorgPlan.nextState.links.filter((l) => l.kind === 'note'),
    ).toHaveLength(2);
    expect(reorgPlan.summary.deduplicatedLinks).toBe(0);
  });

  it('persists dedicated cardNote separately from note ("Why I saved this"), round-trips backups, and matches search', async () => {
    const col = await stashRepo.createCollection({ name: 'Docs' });

    const created = await stashRepo.addLink({
      collectionId: col.id,
      url: 'https://react.dev/reference',
      title: 'React Docs',
      note: 'Official API reference',
      cardNote: '## Setup\n- [ ] Check useLayoutEffect\n- [x] Verify portals',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(created.link.note).toBe('Official API reference');
    expect(created.link.cardNote).toBe(
      '## Setup\n- [ ] Check useLayoutEffect\n- [x] Verify portals',
    );

    // Updating cardNote leaves "Why I saved this" subtitle (`note`) untouched
    const updated = await stashRepo.updateLink(created.link.id, {
      cardNote: '## Setup\n- [x] Check useLayoutEffect\n- [x] Verify portals',
    });
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    expect(updated.link.note).toBe('Official API reference');
    expect(updated.link.cardNote).toContain('- [x] Check useLayoutEffect');

    // Search matches terms inside cardNote as well as note/title
    expect(matchesSearchQuery(updated.link, col.name, 'uselayouteffect')).toBe(
      true,
    );
    expect(matchesSearchQuery(updated.link, col.name, 'official')).toBe(true);
    expect(matchesSearchQuery(updated.link, col.name, 'nonexistent')).toBe(
      false,
    );

    // JSON backup export + validation preserves both note and cardNote
    const snapshot = await stashRepo.getSnapshot();
    const bundle = buildExportBundle(snapshot, '2026-11-28T10:00:00.000Z');
    const validated = validateExportBundle(JSON.parse(JSON.stringify(bundle)));
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;
    const restored = validated.bundle.links.find(
      (l) => l.id === created.link.id,
    );
    expect(restored?.note).toBe('Official API reference');
    expect(restored?.cardNote).toContain('- [x] Check useLayoutEffect');

    // Clearing cardNote removes it cleanly without touching note
    const cleared = await stashRepo.updateLink(created.link.id, {
      cardNote: '   ',
    });
    expect(cleared.ok).toBe(true);
    if (!cleared.ok) return;
    expect(cleared.link.cardNote).toBeUndefined();
    expect(cleared.link.note).toBe('Official API reference');
  });

  it('keeps every standalone note in a collection during a JSON Replace Restore', async () => {
    const col = await stashRepo.createCollection({ name: 'Ideas' });
    for (const title of ['Note A', 'Note B', 'Note C']) {
      const res = await stashRepo.addLink({
        collectionId: col.id,
        kind: 'note',
        url: '',
        title,
        note: title.toLowerCase(),
      });
      expect(res.ok).toBe(true);
    }
    await stashRepo.addLink({
      collectionId: col.id,
      url: 'https://example.com/a',
      title: 'Link',
    });

    const bundle = buildExportBundle(
      await stashRepo.getSnapshot(),
      '2026-11-30T12:00:00.000Z',
    );
    // Duplicate real link URL inside the same collection is still dropped.
    const link = bundle.links.find((l) => l.kind !== 'note');
    expect(link).toBeDefined();
    if (!link) return;
    bundle.links.push({ ...link, id: 'dup-link', order: 99 });

    const preview = prepareReplaceSnapshot(bundle);
    expect(preview.stats.skippedLinks).toBe(1);
    expect(
      preview.snapshot.links.filter((l) => l.kind === 'note'),
    ).toHaveLength(3);

    await stashRepo.restoreBundle(bundle, 'replace');
    const restoredNotes = (await stashRepo.getLinks()).filter(
      (l) => l.kind === 'note',
    );
    expect(restoredNotes.map((n) => n.title).sort()).toEqual([
      'Note A',
      'Note B',
      'Note C',
    ]);
  });

  it('restores a deleted standalone note from Trash when another note already exists in that collection', async () => {
    const col = await stashRepo.createCollection({ name: 'Journal' });
    const keep = await stashRepo.addLink({
      collectionId: col.id,
      kind: 'note',
      url: '',
      title: 'Stays',
      note: 'kept',
    });
    const gone = await stashRepo.addLink({
      collectionId: col.id,
      kind: 'note',
      url: '',
      title: 'Deleted',
      note: 'bring me back',
    });
    expect(keep.ok && gone.ok).toBe(true);
    if (!gone.ok) return;

    await stashRepo.deleteLink(gone.link.id);
    const entryId = (await stashRepo.getTrash())[0]?.id;
    expect(entryId).toBeDefined();
    if (!entryId) return;

    const restored = await stashRepo.restoreTrashEntry(entryId);
    expect(restored?.restoredCount).toBe(1);
    const titles = (await stashRepo.getLinks()).map((l) => l.title).sort();
    expect(titles).toEqual(['Deleted', 'Stays']);
    expect(await stashRepo.getTrash()).toHaveLength(0);
  });

  it('keeps checklist ticks from two tabs that tick different boxes at once', async () => {
    const col = await stashRepo.createCollection({ name: 'Groceries' });
    const res = await stashRepo.addLink({
      collectionId: col.id,
      kind: 'note',
      url: '',
      title: 'List',
      note: '- [ ] Milk\n- [ ] Eggs\n- [ ] Bread',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // Both "tabs" act on the same stale copy at the same moment.
    await Promise.all([
      stashRepo.setChecklistLine(res.link.id, 'note', 0, true),
      stashRepo.setChecklistLine(res.link.id, 'note', 2, true),
    ]);
    // Same box ticked twice stays ticked (idempotent, not flipped back).
    await stashRepo.setChecklistLine(res.link.id, 'note', 0, true);

    const saved = (await stashRepo.getLinks()).find(
      (l) => l.id === res.link.id,
    );
    expect(saved?.note).toBe('- [x] Milk\n- [ ] Eggs\n- [x] Bread');

    // A line that is no longer a checklist line is left alone.
    await stashRepo.updateLink(res.link.id, { note: 'Plain text now' });
    await stashRepo.setChecklistLine(res.link.id, 'note', 0, true);
    const plain = (await stashRepo.getLinks()).find(
      (l) => l.id === res.link.id,
    );
    expect(plain?.note).toBe('Plain text now');
  });
});

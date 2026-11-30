import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { buildExportBundle } from '@/lib/import-export/bundle';
import type { StashSnapshot } from '@/lib/storage/repo';
import { stashRepo } from '@/lib/storage/repo';
import { DEFAULT_SPACE_ID, type LinkItem } from '@/lib/types/stash';
import { duplicateUrlKey } from '@/lib/utils/link-duplicates';

/**
 * Randomized data-safety suite: runs hundreds of seeded random library
 * actions against the real repository (in-memory WXT storage) and checks
 * invariants after every step. A failure prints the seed + recent actions so
 * it can be replayed exactly.
 */

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const STEPS_PER_SEED = 140;
const URL_POOL = [
  'https://example.com',
  'https://example.com/',
  'https://EXAMPLE.com/docs',
  'https://example.com/docs/',
  'https://wxt.dev',
  'https://github.com/a/b',
  'https://github.com/a/b?tab=readme',
];

/** Deterministic PRNG (mulberry32). */
function createRng(seed: number) {
  let a = seed >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (max: number): number => Math.floor(next() * max);
  const pick = <T>(items: readonly T[]): T | undefined =>
    items.length > 0 ? items[int(items.length)] : undefined;
  return { next, int, pick };
}

type Rng = ReturnType<typeof createRng>;

function contentOf(link: LinkItem) {
  return {
    collectionId: link.collectionId,
    kind: link.kind ?? 'link',
    url: link.url,
    title: link.title,
    note: link.note,
    cardNote: link.cardNote ?? '',
    tags: [...link.tags].sort(),
    checked: link.checked === true,
    starred: link.starred === true,
  };
}

/** Structural invariants that must hold after every single action. */
function findViolations(snap: StashSnapshot): string[] {
  const problems: string[] = [];
  const spaceIds = new Set(snap.spaces.map((s) => s.id));
  const collectionIds = new Set(snap.collections.map((c) => c.id));

  if (collectionIds.size !== snap.collections.length) {
    problems.push('duplicate collection ids');
  }
  const linkIds = new Set(snap.links.map((l) => l.id));
  if (linkIds.size !== snap.links.length) problems.push('duplicate link ids');

  for (const col of snap.collections) {
    const spaceId = col.spaceId ?? DEFAULT_SPACE_ID;
    if (!spaceIds.has(spaceId)) {
      problems.push(`collection ${col.name} points to missing space`);
    }
  }

  const keysByCollection = new Map<string, Set<string>>();
  const ordersByCollection = new Map<string, number[]>();
  for (const link of snap.links) {
    if (!collectionIds.has(link.collectionId)) {
      problems.push(`orphan link "${link.title}" (${link.id})`);
    }
    if (link.kind === 'note' && link.url !== '') {
      problems.push(`note ${link.id} has a url`);
    }
    const key = duplicateUrlKey(link);
    if (key !== null) {
      const keys = keysByCollection.get(link.collectionId) ?? new Set();
      if (keys.has(key)) {
        problems.push(`duplicate url ${key} in ${link.collectionId}`);
      }
      keys.add(key);
      keysByCollection.set(link.collectionId, keys);
    }
    const orders = ordersByCollection.get(link.collectionId) ?? [];
    orders.push(link.order);
    ordersByCollection.set(link.collectionId, orders);
  }

  for (const [colId, orders] of ordersByCollection) {
    if (new Set(orders).size !== orders.length) {
      problems.push(`repeated link order in ${colId}: ${orders.join(',')}`);
    }
  }
  return problems;
}

interface RunState {
  rng: Rng;
  deletedSnapshots: LinkItem[];
  log: string[];
}

async function randomItem(rng: Rng): Promise<LinkItem | undefined> {
  return rng.pick(await stashRepo.getLinks());
}

async function randomCollectionId(rng: Rng): Promise<string | undefined> {
  return rng.pick(await stashRepo.getCollections())?.id;
}

/** Ids allowed to disappear in a step: only explicit delete actions. */
type StepResult = { mayRemove: boolean };

async function runRandomStep(state: RunState): Promise<StepResult> {
  const { rng, log } = state;
  const roll = rng.int(20);

  switch (roll) {
    case 0:
    case 1: {
      const collectionId = await randomCollectionId(rng);
      const url = rng.pick(URL_POOL) ?? URL_POOL[0];
      if (!collectionId || !url) return { mayRemove: false };
      const res = await stashRepo.addLink({ collectionId, url, title: url });
      log.push(`addLink ${url} -> ${res.ok ? 'ok' : res.reason}`);
      return { mayRemove: false };
    }
    case 2: {
      const collectionId = await randomCollectionId(rng);
      if (!collectionId) return { mayRemove: false };
      const res = await stashRepo.addLink({
        collectionId,
        kind: 'note',
        url: '',
        title: `Note ${rng.int(1000)}`,
        note: '- [ ] item',
      });
      log.push(`addNote -> ${res.ok ? 'ok' : res.reason}`);
      return { mayRemove: false };
    }
    case 3: {
      const item = await randomItem(rng);
      const targetCol = await randomCollectionId(rng);
      if (!item || !targetCol) return { mayRemove: false };
      const patch =
        item.kind === 'note'
          ? { note: `edited ${rng.int(100)}`, collectionId: targetCol }
          : {
              url: rng.pick(URL_POOL),
              cardNote: rng.next() < 0.5 ? 'card note' : '',
              collectionId: targetCol,
            };
      const res = await stashRepo.updateLink(item.id, patch);
      log.push(`updateLink ${item.id} -> ${res.ok ? 'ok' : res.reason}`);
      return { mayRemove: false };
    }
    case 4:
    case 5: {
      const item = await randomItem(rng);
      const targetCol = await randomCollectionId(rng);
      if (!item || !targetCol) return { mayRemove: false };
      const res = await stashRepo.moveOrReorderLink(
        item.id,
        targetCol,
        rng.int(6),
      );
      log.push(`move ${item.id} -> ${res.ok ? 'ok' : res.reason}`);
      return { mayRemove: false };
    }
    case 6: {
      const item = await randomItem(rng);
      if (!item) return { mayRemove: false };
      await stashRepo.deleteLink(item.id);
      state.deletedSnapshots.push(item);
      log.push(`deleteLink ${item.id}`);
      return { mayRemove: true };
    }
    case 7: {
      const snapshot = state.deletedSnapshots.pop();
      if (!snapshot) return { mayRemove: false };
      const restored = await stashRepo.restoreLink(snapshot);
      log.push(`undo ${snapshot.id} -> ${restored ? 'ok' : 'skipped'}`);
      return { mayRemove: false };
    }
    case 8: {
      const entry = rng.pick(await stashRepo.getTrash());
      if (!entry) return { mayRemove: false };
      const res = await stashRepo.restoreTrashEntry(entry.id);
      log.push(`restoreTrash ${entry.kind} -> ${res?.restoredCount ?? 'null'}`);
      return { mayRemove: false };
    }
    case 9: {
      const col = await stashRepo.createCollection({
        name: `Col ${rng.int(1000)}`,
      });
      log.push(`createCollection ${col.id}`);
      return { mayRemove: false };
    }
    case 10: {
      const cols = await stashRepo.getCollections();
      const col = rng.pick(cols);
      if (!col || cols.length <= 1) return { mayRemove: false };
      await stashRepo.deleteCollection(col.id);
      log.push(`deleteCollection ${col.id}`);
      return { mayRemove: true };
    }
    case 11: {
      const links = await stashRepo.getLinks();
      const ids = links.filter(() => rng.next() < 0.4).map((l) => l.id);
      const targetCol = await randomCollectionId(rng);
      if (!targetCol) return { mayRemove: false };
      const res = await stashRepo.moveLinksToCollection(ids, targetCol);
      log.push(`bulkMove ${ids.length} -> moved ${res.movedCount}`);
      return { mayRemove: false };
    }
    case 12: {
      const links = await stashRepo.getLinks();
      const ids = links.filter(() => rng.next() < 0.3).map((l) => l.id);
      await stashRepo.setLinksChecked(ids, rng.next() < 0.5);
      log.push(`setChecked ${ids.length}`);
      return { mayRemove: false };
    }
    case 13: {
      const links = await stashRepo.getLinks();
      const ids = links.filter(() => rng.next() < 0.25).map((l) => l.id);
      const removed = await stashRepo.deleteLinks(ids);
      state.deletedSnapshots.push(...removed);
      log.push(`bulkDelete ${ids.length}`);
      return { mayRemove: true };
    }
    case 14: {
      const spaces = await stashRepo.getSpaces();
      if (spaces.length < 2) {
        const space = await stashRepo.createSpace({ name: 'Work' });
        log.push(`createSpace ${space.id}`);
        return { mayRemove: false };
      }
      const colId = await randomCollectionId(rng);
      const space = rng.pick(spaces);
      if (!colId || !space) return { mayRemove: false };
      await stashRepo.moveCollectionToSpace(colId, space.id);
      log.push(`moveCollectionToSpace ${colId} -> ${space.id}`);
      return { mayRemove: false };
    }
    case 17: {
      // Bulk Undo of several deleted items at once.
      const batch = state.deletedSnapshots.splice(-3);
      if (batch.length === 0) return { mayRemove: false };
      const restored = await stashRepo.restoreLinks(batch);
      log.push(`bulkUndo ${batch.length} -> ${restored.length}`);
      return { mayRemove: false };
    }
    case 18: {
      // Deleting a Space moves its collections, it never deletes links.
      const spaces = await stashRepo.getSpaces();
      const space = rng.pick(spaces);
      if (!space || spaces.length < 2) return { mayRemove: false };
      const res = await stashRepo.deleteSpace(space.id);
      log.push(`deleteSpace ${space.id} -> ${res.deleted}`);
      return { mayRemove: false };
    }
    case 19: {
      const res = await stashRepo.importBookmarkFolders([
        {
          name: rng.next() < 0.5 ? 'Inbox' : 'Imported',
          links: URL_POOL.filter(() => rng.next() < 0.5).map((url) => ({
            url,
            title: url,
          })),
        },
      ]);
      log.push(`importBookmarks ${JSON.stringify(res)}`);
      return { mayRemove: false };
    }
    case 15: {
      // Export -> Replace restore must give back the exact same library.
      const before = await stashRepo.getSnapshot();
      await stashRepo.restoreBundle(buildExportBundle(before), 'replace');
      const after = await stashRepo.getSnapshot();
      log.push('roundTripReplace');
      const beforeById = new Map(before.links.map((l) => [l.id, l]));
      expect(after.links.length, 'replace round trip link count').toBe(
        before.links.length,
      );
      for (const link of after.links) {
        const original = beforeById.get(link.id);
        expect(original, `round trip lost/added ${link.id}`).toBeDefined();
        if (original) expect(contentOf(link)).toEqual(contentOf(original));
      }
      expect(after.collections.map((c) => c.id).sort()).toEqual(
        before.collections.map((c) => c.id).sort(),
      );
      return { mayRemove: false };
    }
    default: {
      // Merging your own export must change nothing.
      const before = await stashRepo.getSnapshot();
      const stats = await stashRepo.restoreBundle(
        buildExportBundle(before),
        'merge',
      );
      log.push(`mergeOwnExport added ${stats.addedLinks}`);
      expect(stats.addedLinks, 'merge own export added links').toBe(0);
      expect(stats.addedCollections, 'merge own export added cols').toBe(0);
      expect((await stashRepo.getLinks()).length).toBe(before.links.length);
      return { mayRemove: false };
    }
  }
}

describe('data safety under random library actions', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it.each(SEEDS)('keeps the library consistent (seed %i)', async (seed) => {
    const state: RunState = {
      rng: createRng(seed),
      deletedSnapshots: [],
      log: [],
    };
    await stashRepo.createCollection({ name: 'Inbox' });
    await stashRepo.createCollection({ name: 'Reading' });

    for (let step = 0; step < STEPS_PER_SEED; step += 1) {
      const beforeIds = new Set((await stashRepo.getLinks()).map((l) => l.id));
      const { mayRemove } = await runRandomStep(state);
      const snap = await stashRepo.getSnapshot();
      const context = `seed ${seed}, step ${step}\n${state.log.slice(-6).join('\n')}`;

      expect(findViolations(snap), context).toEqual([]);

      if (!mayRemove) {
        const afterIds = new Set(snap.links.map((l) => l.id));
        const lost = [...beforeIds].filter((id) => !afterIds.has(id));
        expect(lost, `items vanished without a delete\n${context}`).toEqual([]);
      } else {
        // Anything deleted must be recoverable from Trash.
        const trash = await stashRepo.getTrash();
        const trashedIds = new Set(
          trash.flatMap((e) =>
            e.kind === 'link' ? [e.link.id] : e.links.map((l) => l.id),
          ),
        );
        const afterIds = new Set(snap.links.map((l) => l.id));
        const unrecoverable = [...beforeIds].filter(
          (id) => !afterIds.has(id) && !trashedIds.has(id),
        );
        expect(unrecoverable, `deleted but not in Trash\n${context}`).toEqual(
          [],
        );
      }
    }
  });
});

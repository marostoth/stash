import { linksStorage } from '@/lib/storage/items';
import type {
  AddLinkInput,
  AddLinkResult,
  MoveLinkResult,
  UpdateLinkInput,
  UpdateLinkResult,
} from '@/lib/storage/repo-types';
import { pruneEmptyAutoInboxesInStorage } from '@/lib/storage/spaces-ops';
import { isStashableUrl } from '@/lib/tabs/session-filter';
import type { LinkItem, ProductMeta } from '@/lib/types/stash';
import { findDuplicateLinkInList } from '@/lib/utils/link-duplicates';
import { setMarkdownCheckboxLine } from '@/lib/utils/mini-markdown';
import {
  insertLinkAtIndexInList,
  type MoveLinkListResult,
  moveOrReorderLinkInList,
} from '@/lib/utils/ordering';
import {
  extractDomain,
  normalizeTags,
  sanitizeFaviconUrl,
} from '@/lib/utils/url';

export {
  addTagsToLinksInStorage,
  moveLinksToCollectionInStorage,
  setLinksCheckedInStorage,
  setLinksStarredInStorage,
} from '@/lib/storage/links-batch-ops';

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeProductMeta(
  raw: ProductMeta | null | undefined,
  previous?: ProductMeta,
): ProductMeta | undefined {
  if (!raw) return undefined;
  const store = raw.store?.trim() || undefined;
  const spec = raw.spec?.trim() || undefined;
  const price =
    typeof raw.price === 'number' &&
    Number.isFinite(raw.price) &&
    raw.price >= 0
      ? Math.round(raw.price * 100) / 100
      : undefined;
  const explicitPreviousPrice =
    typeof raw.previousPrice === 'number' &&
    Number.isFinite(raw.previousPrice) &&
    raw.previousPrice >= 0
      ? Math.round(raw.previousPrice * 100) / 100
      : undefined;
  const priorStoredPrice =
    typeof previous?.price === 'number' &&
    Number.isFinite(previous.price) &&
    previous.price >= 0
      ? Math.round(previous.price * 100) / 100
      : undefined;

  let previousPrice: number | undefined;
  if (price !== undefined) {
    if (
      priorStoredPrice !== undefined &&
      Math.abs(price - priorStoredPrice) >= 0.01
    ) {
      previousPrice = priorStoredPrice;
    } else if (explicitPreviousPrice !== undefined) {
      previousPrice =
        Math.abs(price - explicitPreviousPrice) >= 0.01
          ? explicitPreviousPrice
          : undefined;
    } else if (
      typeof previous?.previousPrice === 'number' &&
      Number.isFinite(previous.previousPrice) &&
      Math.abs(price - previous.previousPrice) >= 0.01
    ) {
      previousPrice = Math.round(previous.previousPrice * 100) / 100;
    }
  }

  const currency =
    typeof raw.currency === 'string' &&
    /^[a-zA-Z]{3}$/.test(raw.currency.trim())
      ? raw.currency.trim().toUpperCase()
      : undefined;
  const orderQty =
    typeof raw.orderQty === 'number' &&
    Number.isFinite(raw.orderQty) &&
    raw.orderQty >= 1
      ? Math.floor(raw.orderQty)
      : undefined;
  const priceIsEstimate = raw.priceIsEstimate === true ? true : undefined;

  if (
    store === undefined &&
    spec === undefined &&
    price === undefined &&
    orderQty === undefined
  ) {
    return undefined;
  }

  return {
    ...(store !== undefined ? { store } : {}),
    ...(price !== undefined ? { price } : {}),
    ...(previousPrice !== undefined ? { previousPrice } : {}),
    ...(currency !== undefined ? { currency } : {}),
    ...(priceIsEstimate ? { priceIsEstimate: true } : {}),
    ...(spec !== undefined ? { spec } : {}),
    ...(orderQty !== undefined ? { orderQty } : {}),
    source: raw.source,
    ...(raw.capturedAt ? { capturedAt: raw.capturedAt } : {}),
  };
}

export async function addLinkInStorage(
  input: AddLinkInput,
  targetIndex?: number,
): Promise<AddLinkResult> {
  const isNote = input.kind === 'note';
  const trimmedUrl = isNote ? '' : input.url.trim();
  if (!isNote && !isStashableUrl(trimmedUrl)) {
    return { ok: false, reason: 'invalid_url' };
  }

  const existing = await linksStorage.getValue();
  if (!isNote) {
    const duplicate = findDuplicateLinkInList(
      existing,
      input.collectionId,
      trimmedUrl,
    );
    if (duplicate) {
      return { ok: false, reason: 'duplicate', existingLink: duplicate };
    }
  }

  const timestamp = nowIso();
  const product = isNote ? undefined : normalizeProductMeta(input.product);
  const trimmedCardNote = !isNote ? input.cardNote?.trim() : undefined;
  const created: LinkItem = {
    id: crypto.randomUUID(),
    collectionId: input.collectionId,
    ...(isNote ? { kind: 'note' as const } : {}),
    url: trimmedUrl,
    title: isNote
      ? (input.title?.trim() ?? '')
      : input.title?.trim() || extractDomain(trimmedUrl),
    note: input.note?.trim() ?? '',
    ...(trimmedCardNote ? { cardNote: trimmedCardNote } : {}),
    tags: normalizeTags(input.tags ?? []),
    ...(input.tagsLocked === true ? { tagsLocked: true } : {}),
    ...(input.starred === true ? { starred: true } : {}),
    ...(input.checked === true ? { checked: true } : {}),
    ...(!isNote && input.pinnedToDock === true ? { pinnedToDock: true } : {}),
    ...(product ? { product } : {}),
    faviconUrl: isNote ? undefined : sanitizeFaviconUrl(input.faviconUrl),
    order: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const nextLinks = insertLinkAtIndexInList(existing, created, targetIndex);
  const persisted = nextLinks.find((item) => item.id === created.id) ?? created;
  await linksStorage.setValue(nextLinks);
  return { ok: true, link: persisted };
}

export async function updateLinkInStorage(
  id: string,
  patch: UpdateLinkInput,
): Promise<UpdateLinkResult> {
  const existing = await linksStorage.getValue();
  const current = existing.find((item) => item.id === id);
  if (!current) return { ok: false, reason: 'not_found' };

  const targetCollectionId = patch.collectionId ?? current.collectionId;
  const nextKind = patch.kind ?? current.kind;
  const isNote = nextKind === 'note';
  const targetUrl = isNote
    ? ''
    : patch.url !== undefined
      ? patch.url.trim()
      : current.url;
  if (!isNote && patch.url !== undefined && !isStashableUrl(targetUrl)) {
    return { ok: false, reason: 'invalid_url' };
  }

  if (!isNote) {
    const duplicate = findDuplicateLinkInList(
      existing,
      targetCollectionId,
      targetUrl,
      id,
    );
    if (duplicate) {
      return { ok: false, reason: 'duplicate', existingLink: duplicate };
    }
  }

  let nextOrder = patch.order ?? current.order;
  if (
    patch.collectionId !== undefined &&
    patch.collectionId !== current.collectionId &&
    patch.order === undefined
  ) {
    const targetMax = existing
      .filter((item) => item.collectionId === targetCollectionId)
      .reduce((max, item) => Math.max(max, item.order), -1);
    nextOrder = targetMax + 1;
  }

  const nextTagsLocked =
    patch.tagsLocked !== undefined
      ? patch.tagsLocked
        ? true
        : undefined
      : current.tagsLocked;

  const nextStarred =
    patch.starred !== undefined
      ? patch.starred
        ? true
        : undefined
      : current.starred;

  const nextChecked =
    patch.checked !== undefined
      ? patch.checked
        ? true
        : undefined
      : current.checked;

  const nextPinnedToDock =
    patch.pinnedToDock !== undefined
      ? patch.pinnedToDock
        ? true
        : undefined
      : current.pinnedToDock;

  const nextProduct =
    patch.product !== undefined
      ? normalizeProductMeta(patch.product, current.product)
      : current.product;

  const nextCardNote = isNote
    ? undefined
    : patch.cardNote !== undefined
      ? patch.cardNote.trim() || undefined
      : current.cardNote;

  const updated: LinkItem = {
    ...current,
    ...(isNote ? { kind: 'note' as const } : { kind: undefined }),
    collectionId: targetCollectionId,
    url: targetUrl,
    title:
      patch.title !== undefined
        ? isNote
          ? patch.title.trim()
          : patch.title.trim() || extractDomain(targetUrl)
        : current.title,
    note: patch.note !== undefined ? patch.note.trim() : current.note,
    cardNote: nextCardNote,
    tags: patch.tags !== undefined ? normalizeTags(patch.tags) : current.tags,
    tagsLocked: nextTagsLocked,
    starred: nextStarred,
    checked: nextChecked,
    pinnedToDock: isNote ? undefined : nextPinnedToDock,
    product: isNote ? undefined : nextProduct,
    faviconUrl: isNote
      ? undefined
      : patch.faviconUrl !== undefined
        ? sanitizeFaviconUrl(patch.faviconUrl)
        : current.faviconUrl,
    order: nextOrder,
    updatedAt: nowIso(),
  };

  const nextLinks = existing.map((item) => (item.id === id ? updated : item));
  await linksStorage.setValue(nextLinks);
  if (current.collectionId !== targetCollectionId) {
    await pruneEmptyAutoInboxesInStorage([current.collectionId], nextLinks);
  }
  return { ok: true, link: updated };
}

export async function applyAutoTagsInStorage(
  id: string,
  tags: readonly string[],
): Promise<LinkItem | null> {
  const cleaned = normalizeTags(tags).slice(0, 3);
  if (cleaned.length === 0) return null;

  const existing = await linksStorage.getValue();
  const current = existing.find((item) => item.id === id);
  if (!current || current.tagsLocked || current.tags.length > 0) {
    return null;
  }

  const updated: LinkItem = {
    ...current,
    tags: cleaned,
    updatedAt: nowIso(),
  };
  await linksStorage.setValue(
    existing.map((item) => (item.id === id ? updated : item)),
  );
  return updated;
}

export async function moveOrReorderLinkInStorage(
  linkId: string,
  targetCollectionId: string,
  targetIndex?: number,
): Promise<MoveLinkResult> {
  const existing = await linksStorage.getValue();
  const previousCollectionId = existing.find(
    (item) => item.id === linkId,
  )?.collectionId;
  const result: MoveLinkListResult = moveOrReorderLinkInList(
    existing,
    linkId,
    targetCollectionId,
    targetIndex,
    nowIso(),
  );
  if (!result.ok) return result;
  await linksStorage.setValue(result.links);
  if (previousCollectionId && previousCollectionId !== targetCollectionId) {
    await pruneEmptyAutoInboxesInStorage([previousCollectionId], result.links);
  }
  return { ok: true, link: result.link };
}

/**
 * Ticks / unticks one checklist line against the LATEST stored text (inside
 * the storage lock), so ticks from two tabs or the Side Panel never overwrite
 * each other with stale full-text copies.
 */
export async function setChecklistLineInStorage(
  id: string,
  field: 'note' | 'cardNote',
  lineIndex: number,
  checked: boolean,
): Promise<LinkItem | null> {
  const existing = await linksStorage.getValue();
  const current = existing.find((item) => item.id === id);
  if (!current) return null;
  const before = current[field] ?? '';
  const after = setMarkdownCheckboxLine(before, lineIndex, checked);
  if (after === before) return current;
  const updated: LinkItem = { ...current, [field]: after, updatedAt: nowIso() };
  await linksStorage.setValue(
    existing.map((item) => (item.id === id ? updated : item)),
  );
  return updated;
}

export async function markLinkOpenedInStorage(id: string): Promise<void> {
  const existing = await linksStorage.getValue();
  let changed = false;
  const timestamp = nowIso();
  const next = existing.map((item) => {
    if (item.id !== id) return item;
    changed = true;
    return { ...item, lastOpenedAt: timestamp };
  });
  if (changed) await linksStorage.setValue(next);
}

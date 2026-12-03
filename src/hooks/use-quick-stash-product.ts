import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  buildProductMetaFromDraft,
  createProductFormDraft,
  type ProductFormDraft,
} from '@/components/workbench/product-fields-section';
import {
  captureProductFromTab,
  getOriginPermissionPattern,
  type ProductCaptureOutcome,
  refineCapturedProduct,
} from '@/lib/product/product-extractor';
import { stashRepo } from '@/lib/storage/repo';
import type { UpdateLinkInput } from '@/lib/storage/repo-types';
import type { OpenTabInfo } from '@/lib/tabs/session-filter';
import type { LinkItem, ProductMeta } from '@/lib/types/stash';
import { duplicateUrlKey } from '@/lib/utils/link-duplicates';
import { cleanProductUrl } from '@/lib/utils/product-url';
import { normalizeUrlForComparison } from '@/lib/utils/url';

interface UseQuickStashProductOptions {
  activeTab: OpenTabInfo | null;
  links: readonly LinkItem[];
  selectedCollectionId: string;
  enableOnDeviceAi: boolean;
  defaultCurrency: string;
}

/** One product page: a jump inside the page (#reviews) is not a new product. */
export function productPageKey(canonicalUrl: string): string {
  return canonicalUrl.replace(/#(?![/!]).*$/, '');
}

/**
 * The saved copy of a page. The same page may be in many collections: the copy
 * in the chosen one wins, clean link first. Notes (url '') never match.
 */
export function findStashedLink(
  links: readonly LinkItem[],
  canonicalUrl: string,
  rawUrl: string,
  collectionId: string,
): LinkItem | undefined {
  const normCanonical = normalizeUrlForComparison(canonicalUrl);
  const normRaw = normalizeUrlForComparison(rawUrl);
  const copies = links.filter((item) => {
    const norm = duplicateUrlKey(item);
    return norm !== null && (norm === normCanonical || norm === normRaw);
  });
  const inChosen = copies.filter((item) => item.collectionId === collectionId);
  return (
    inChosen.find((item) => duplicateUrlKey(item) === normCanonical) ??
    inChosen[0] ??
    copies[0]
  );
}

/** A fresh capture never erases the spec or quantity the user saved. */
export function keepSavedFields(
  captured: ProductMeta,
  saved: ProductMeta | undefined,
): ProductMeta {
  const spec = captured.spec ?? saved?.spec;
  const orderQty = captured.orderQty ?? saved?.orderQty;
  return {
    ...captured,
    ...(spec ? { spec } : {}),
    ...(orderQty ? { orderQty } : {}),
  };
}

/** Fills only empty fields; the AI price comes with its currency and source. */
export function fillDraftFromRefined(
  draft: ProductFormDraft,
  refined: ProductCaptureOutcome,
): ProductFormDraft {
  const { price, currency, source, capturedAt, spec } = refined.product;
  const takePrice = !draft.priceRaw && price !== undefined;
  return {
    ...draft,
    spec: draft.spec || spec || '',
    ...(takePrice
      ? {
          priceRaw: price.toFixed(2),
          currency: currency ?? draft.currency,
          source: source ?? draft.source,
          capturedAt: capturedAt ?? draft.capturedAt,
        }
      : {}),
  };
}

/**
 * What the AI step may still add to an already saved link. `latest` is read
 * after the AI answered, so edits made meanwhile win. Null means no change.
 */
export function buildRefinedLinkPatch(
  latest: LinkItem,
  scriptResult: ProductCaptureOutcome,
  refined: ProductCaptureOutcome,
  expectedTitle: string,
): UpdateLinkInput | null {
  const patch: UpdateLinkInput = {};
  if (latest.title === expectedTitle && refined.title !== latest.title) {
    patch.title = refined.title;
  }
  if (!scriptResult.foundPrice && refined.foundPrice) {
    patch.product = {
      ...keepSavedFields(refined.product, latest.product),
      ...(latest.product?.spec ? { spec: latest.product.spec } : {}),
    };
  } else if (refined.product.spec && latest.product && !latest.product.spec) {
    patch.product = { ...latest.product, spec: refined.product.spec };
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

/**
 * Manages canonical product URL cleaning, preloaded optional host permission
 * state, synchronous permission request on click, 2-stage extraction, and
 * manual product fields state for the Side Panel Quick-Stash card.
 */
export function useQuickStashProduct({
  activeTab,
  links,
  selectedCollectionId,
  enableOnDeviceAi,
  defaultCurrency,
}: UseQuickStashProductOptions) {
  const [titleOverride, setTitleOverride] = useState('');
  const [hasHostPermission, setHasHostPermission] = useState(false);
  const [extractingProduct, setExtractingProduct] = useState(false);
  const [extractNotice, setExtractNotice] = useState<string | null>(null);
  const [productOpen, setProductOpen] = useState(false);
  const [productDraft, setProductDraft] = useState<ProductFormDraft>(() =>
    createProductFormDraft(undefined, defaultCurrency),
  );

  const canonicalUrl = useMemo(
    () => (activeTab ? cleanProductUrl(activeTab.url) : ''),
    [activeTab],
  );
  const originPattern = useMemo(
    () => (activeTab ? getOriginPermissionPattern(activeTab.url) : null),
    [activeTab],
  );
  const pageKey = productPageKey(canonicalUrl);
  const pageKeyRef = useRef(pageKey);
  pageKeyRef.current = pageKey;

  const existingStashedLink = useMemo(() => {
    if (!activeTab) return undefined;
    return findStashedLink(
      links,
      canonicalUrl,
      activeTab.url,
      selectedCollectionId,
    );
  }, [activeTab, canonicalUrl, links, selectedCollectionId]);

  // Preload host permission state so click handler can call permissions.request synchronously
  useEffect(() => {
    setHasHostPermission(false);
    setExtractNotice(null);
    setTitleOverride('');
    setProductOpen(false);
    setProductDraft(createProductFormDraft(undefined, defaultCurrency));
    if (
      !pageKey ||
      !originPattern ||
      typeof browser === 'undefined' ||
      !browser.permissions?.contains
    ) {
      return;
    }
    let active = true;
    void browser.permissions
      .contains({ permissions: ['scripting'], origins: [originPattern] })
      .then((granted) => {
        if (active) setHasHostPermission(Boolean(granted));
      })
      .catch(() => {
        if (active) setHasHostPermission(false);
      });
    return () => {
      active = false;
    };
  }, [pageKey, originPattern, defaultCurrency]);

  const handleExtractProduct = () => {
    if (!activeTab || extractingProduct) return;

    const startedOn = pageKey;
    // A slow result must not fill the form of another product page.
    const isSamePage = () => pageKeyRef.current === startedOn;

    const runExtraction = async (granted: boolean) => {
      if (!granted) {
        if (!isSamePage()) return;
        setExtractNotice("Couldn't auto-detect price — enter manually below");
        setProductOpen(true);
        return;
      }

      setExtractingProduct(true);
      setExtractNotice(null);
      let scriptResult: ProductCaptureOutcome | null = null;
      try {
        // Scripts only: fast, and the same on every computer.
        scriptResult = await captureProductFromTab({
          tabId: activeTab.id,
          url: activeTab.url,
          fallbackTitle: activeTab.title,
          enableOnDeviceAi: false,
          defaultCurrency,
        });
        await applyResult(scriptResult);
      } finally {
        setExtractingProduct(false);
      }

      // Optional AI polish afterwards; it never blocks Save.
      if (!enableOnDeviceAi || !scriptResult?.ok) return;
      const refined = await refineCapturedProduct(
        scriptResult,
        activeTab.title,
        defaultCurrency,
      );
      if (!refined) return;
      await saveRefined(scriptResult, refined);
      if (!isSamePage()) return;
      // Keep anything the user already typed.
      const firstTitle = scriptResult.title;
      setTitleOverride((current) =>
        current === firstTitle ? refined.title : current,
      );
      setProductDraft((current) => fillDraftFromRefined(current, refined));
      if (refined.foundPrice && !scriptResult.foundPrice) {
        setExtractNotice(null);
      }
    };

    const applyResult = async (result: ProductCaptureOutcome) => {
      const mergedProduct = keepSavedFields(
        result.product,
        existingStashedLink?.product,
      );
      if (isSamePage()) {
        setTitleOverride(result.title);
        setProductDraft(createProductFormDraft(mergedProduct, defaultCurrency));
        setProductOpen(true);
        if (!result.foundPrice) {
          setExtractNotice("Couldn't auto-detect price — enter manually below");
        }
      }

      if (result.foundPrice && existingStashedLink) {
        const saved = await stashRepo.updateLink(existingStashedLink.id, {
          title: result.title,
          url: result.cleanUrl,
          product: mergedProduct,
        });
        if (saved.ok) toast.success('Updated price from tab');
        else toast.error('Could not update price');
      }
    };

    const saveRefined = async (
      scriptResult: ProductCaptureOutcome,
      refined: ProductCaptureOutcome,
    ) => {
      if (!existingStashedLink) return;
      if (!scriptResult.foundPrice && !refined.foundPrice) return;
      const latest = (await stashRepo.getLinks()).find(
        (item) => item.id === existingStashedLink.id,
      );
      if (!latest) return;
      const patch = buildRefinedLinkPatch(
        latest,
        scriptResult,
        refined,
        scriptResult.foundPrice
          ? scriptResult.title
          : existingStashedLink.title,
      );
      if (!patch) return;
      const saved = await stashRepo.updateLink(latest.id, patch);
      if (scriptResult.foundPrice) return;
      if (saved.ok) toast.success('Updated price from tab');
      else toast.error('Could not update price');
    };

    if (!originPattern) {
      void runExtraction(false);
      return;
    }

    // CRITICAL: request optional scripting + host permission synchronously before any await
    if (
      !hasHostPermission &&
      typeof browser !== 'undefined' &&
      browser.permissions?.request
    ) {
      void browser.permissions
        .request({ permissions: ['scripting'], origins: [originPattern] })
        .then((granted) => {
          setHasHostPermission(Boolean(granted));
          return runExtraction(Boolean(granted));
        })
        .catch(() => runExtraction(false));
      return;
    }

    void runExtraction(true);
  };

  const productMeta = useMemo(
    () => buildProductMetaFromDraft(productDraft),
    [productDraft],
  );

  return {
    canonicalUrl,
    existingStashedLink,
    titleOverride,
    extractingProduct,
    extractNotice,
    productOpen,
    setProductOpen,
    productDraft,
    setProductDraft,
    productMeta,
    handleExtractProduct,
  };
}

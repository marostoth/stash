import { useEffect, useMemo, useState } from 'react';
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
import type { OpenTabInfo } from '@/lib/tabs/session-filter';
import type { LinkItem } from '@/lib/types/stash';
import { duplicateUrlKey } from '@/lib/utils/link-duplicates';
import { cleanProductUrl } from '@/lib/utils/product-url';
import { normalizeUrlForComparison } from '@/lib/utils/url';

interface UseQuickStashProductOptions {
  activeTab: OpenTabInfo | null;
  links: readonly LinkItem[];
  enableOnDeviceAi: boolean;
  defaultCurrency: string;
}

/**
 * Manages canonical product URL cleaning, preloaded optional host permission
 * state, synchronous permission request on click, 2-stage extraction, and
 * manual product fields state for the Side Panel Quick-Stash card.
 */
export function useQuickStashProduct({
  activeTab,
  links,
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

  const existingStashedLink = useMemo(() => {
    if (!activeTab) return undefined;
    const normCanonical = normalizeUrlForComparison(canonicalUrl);
    const normRaw = normalizeUrlForComparison(activeTab.url);
    // Notes (url '') must never count as "already stashed".
    return links.find((item) => {
      const norm = duplicateUrlKey(item);
      return norm !== null && (norm === normCanonical || norm === normRaw);
    });
  }, [activeTab, canonicalUrl, links]);

  // Preload host permission state so click handler can call permissions.request synchronously
  useEffect(() => {
    setHasHostPermission(false);
    setExtractNotice(null);
    setTitleOverride('');
    setProductOpen(false);
    setProductDraft(createProductFormDraft(undefined, defaultCurrency));
    if (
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
  }, [originPattern, defaultCurrency]);

  const handleExtractProduct = () => {
    if (!activeTab || extractingProduct) return;

    const runExtraction = async (granted: boolean) => {
      if (!granted) {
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
        await applyResult(scriptResult, existingStashedLink !== undefined);
      } finally {
        setExtractingProduct(false);
      }

      // Optional AI polish afterwards; it never blocks Save.
      if (!enableOnDeviceAi || !scriptResult?.ok) return;
      const firstTitle = scriptResult.title;
      const refined = await refineCapturedProduct(
        scriptResult,
        activeTab.title,
        defaultCurrency,
      );
      if (!refined) return;
      // Keep anything the user already typed.
      setTitleOverride((current) =>
        current === firstTitle ? refined.title : current,
      );
      setProductDraft((current) => ({
        ...current,
        spec: current.spec || refined.product.spec || '',
        priceRaw:
          current.priceRaw ||
          (typeof refined.product.price === 'number'
            ? refined.product.price.toFixed(2)
            : ''),
      }));
      if (refined.foundPrice && !scriptResult.foundPrice) {
        setExtractNotice(null);
      }
    };

    const applyResult = async (
      result: ProductCaptureOutcome,
      isExisting: boolean,
    ) => {
      setTitleOverride(result.title);
      const mergedProduct = existingStashedLink?.product?.orderQty
        ? {
            ...result.product,
            orderQty: existingStashedLink.product.orderQty,
          }
        : result.product;
      setProductDraft(createProductFormDraft(mergedProduct, defaultCurrency));
      setProductOpen(true);

      if (!result.foundPrice) {
        setExtractNotice("Couldn't auto-detect price — enter manually below");
      } else if (isExisting && existingStashedLink) {
        await stashRepo.updateLink(existingStashedLink.id, {
          title: result.title,
          url: result.cleanUrl,
          product: mergedProduct,
        });
        toast.success('Updated price from tab');
      }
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

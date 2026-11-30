import { useEffect, useRef, useState } from 'react';
import { stashRepo } from '@/lib/storage/repo';
import type { ProductMeta } from '@/lib/types/stash';
import {
  createDebouncedWriter,
  type DebouncedWriter,
} from '@/lib/utils/coalesce';

const QTY_SAVE_DEBOUNCE_MS = 250;

/**
 * Shopping-list quantity stepper state: updates the shown quantity instantly,
 * saves it after a short pause (flushed on unmount), and always merges into
 * the latest stored product data.
 */
export function useDebouncedOrderQty(
  linkId: string,
  product: ProductMeta | undefined,
) {
  const qty =
    typeof product?.orderQty === 'number' && product.orderQty >= 1
      ? Math.floor(product.orderQty)
      : 1;
  const [displayQty, setDisplayQty] = useState(qty);
  const productRef = useRef<ProductMeta | undefined>(product);
  productRef.current = product;
  const qtyWriterRef = useRef<DebouncedWriter<number> | null>(null);

  useEffect(() => {
    setDisplayQty(qty);
  }, [qty]);

  useEffect(() => {
    const writer = createDebouncedWriter<number>((nextQty) => {
      const latestProduct = productRef.current;
      if (!latestProduct) return;
      void stashRepo.updateLink(linkId, {
        product: {
          ...latestProduct,
          orderQty: nextQty,
        },
      });
    }, QTY_SAVE_DEBOUNCE_MS);
    qtyWriterRef.current = writer;
    return () => {
      writer.flush();
      qtyWriterRef.current = null;
    };
  }, [linkId]);

  /** Steps the quantity by `delta`, clamped to 1–999. */
  const changeQty = (delta: number) => {
    setDisplayQty((prev) => {
      const nextQty = Math.max(1, Math.min(999, prev + delta));
      if (nextQty !== prev) {
        qtyWriterRef.current?.schedule(nextQty);
      }
      return nextQty;
    });
  };

  return { displayQty, changeQty };
}

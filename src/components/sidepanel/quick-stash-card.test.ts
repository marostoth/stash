import { describe, expect, it } from 'vitest';
import {
  fillBlanksFromSaved,
  keepOrDefaultCollection,
} from '@/components/sidepanel/quick-stash-card';
import type { ProductMeta } from '@/lib/types/stash';

const saved: ProductMeta = {
  store: 'Keychron',
  price: 89,
  previousPrice: 99,
  currency: 'USD',
  priceIsEstimate: true,
  spec: 'Brown switches',
  orderQty: 2,
  source: 'extracted',
  capturedAt: '2026-12-01T00:00:00.000Z',
};

const typed = (fields: Partial<ProductMeta>): ProductMeta => ({
  ...fields,
  source: 'manual',
  capturedAt: '2026-12-03T00:00:00.000Z',
});

describe('fillBlanksFromSaved', () => {
  it('keeps the saved store, spec and quantity when only a price is typed', () => {
    expect(
      fillBlanksFromSaved(typed({ price: 79, currency: 'GBP' }), saved),
    ).toEqual(
      typed({
        store: 'Keychron',
        price: 79,
        currency: 'GBP',
        spec: 'Brown switches',
        orderQty: 2,
      }),
    );
  });

  it('keeps the saved price with its currency when only a spec is typed', () => {
    expect(fillBlanksFromSaved(typed({ spec: 'Red switches' }), saved)).toEqual(
      { ...saved, spec: 'Red switches' },
    );
  });

  it('lets typed values win over saved ones', () => {
    const all = typed({
      store: 'Amazon',
      price: 70,
      currency: 'GBP',
      spec: 'Blue',
      orderQty: 1,
    });
    expect(fillBlanksFromSaved(all, saved)).toEqual(all);
  });

  it('keeps the saved price and spec when only a store is typed after Clear', () => {
    expect(fillBlanksFromSaved(typed({ store: 'Amazon' }), saved)).toEqual({
      ...saved,
      store: 'Amazon',
    });
  });

  it('changes nothing for a link with no saved product', () => {
    const form = typed({ price: 79, currency: 'GBP' });
    expect(fillBlanksFromSaved(form, undefined)).toEqual(form);
  });
});

describe('keepOrDefaultCollection', () => {
  it('keeps a collection that was matched a moment earlier', () => {
    expect(keepOrDefaultCollection('col-autoglym', 'col-first')).toBe(
      'col-autoglym',
    );
  });

  it('uses the first collection when nothing is chosen yet', () => {
    expect(keepOrDefaultCollection('', 'col-first')).toBe('col-first');
  });
});

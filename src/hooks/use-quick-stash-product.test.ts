import { describe, expect, it } from 'vitest';
import { createProductFormDraft } from '@/components/workbench/product-fields-section';
import {
  buildRefinedLinkPatch,
  fillDraftFromRefined,
  findStashedLink,
  keepSavedFields,
  productPageKey,
} from '@/hooks/use-quick-stash-product';
import type { ProductCaptureOutcome } from '@/lib/product/product-extractor';
import type { LinkItem, ProductMeta } from '@/lib/types/stash';

/** A product read by the scripts, unless the test says otherwise. */
const meta = (fields: Partial<ProductMeta>): ProductMeta => ({
  source: 'extracted',
  ...fields,
});

const capture = (
  fields: Partial<ProductMeta>,
  overrides: Partial<ProductCaptureOutcome> = {},
): ProductCaptureOutcome => ({
  ok: true,
  cleanUrl: 'https://shop.example/a',
  title: 'Short title',
  foundPrice: fields.price !== undefined,
  product: meta(fields),
  ...overrides,
});

const savedLink = (fields: Partial<ProductMeta>): LinkItem => ({
  id: 'l1',
  collectionId: 'c1',
  url: 'https://shop.example/a',
  title: 'Long script title',
  note: '',
  tags: [],
  order: 0,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  product: meta(fields),
});

describe('keepSavedFields', () => {
  it('keeps the saved spec and quantity when the page gives none', () => {
    expect(
      keepSavedFields(
        meta({ store: 'Shop', price: 45, currency: 'GBP' }),
        meta({ price: 50, spec: '18V, my notes', orderQty: 2 }),
      ),
    ).toEqual(
      meta({
        store: 'Shop',
        price: 45,
        currency: 'GBP',
        spec: '18V, my notes',
        orderQty: 2,
      }),
    );
  });

  it('changes nothing for a link with no saved product', () => {
    expect(keepSavedFields(meta({ price: 45 }), undefined)).toEqual(
      meta({ price: 45 }),
    );
  });
});

describe('fillDraftFromRefined', () => {
  it('takes the AI price together with its currency and source', () => {
    const draft = createProductFormDraft(meta({ store: 'Shop' }), 'GBP');
    expect(
      fillDraftFromRefined(
        draft,
        capture({ price: 50, currency: 'USD', spec: '1kg', source: 'ai' }),
      ),
    ).toMatchObject({
      priceRaw: '50.00',
      currency: 'USD',
      spec: '1kg',
      source: 'ai',
    });
  });

  it('keeps what is already in the form', () => {
    const draft = createProductFormDraft(
      { price: 20, currency: 'EUR', spec: 'mine', source: 'extracted' },
      'GBP',
    );
    expect(
      fillDraftFromRefined(
        draft,
        capture({ price: 50, currency: 'USD', spec: '1kg', source: 'ai' }),
      ),
    ).toEqual(draft);
  });
});

describe('buildRefinedLinkPatch', () => {
  const script = capture(
    { store: 'Shop', price: 45, currency: 'GBP', source: 'extracted' },
    { title: 'Long script title' },
  );

  it('adds the AI title and spec to a link the script just updated', () => {
    expect(
      buildRefinedLinkPatch(
        savedLink({ price: 45, currency: 'GBP', orderQty: 2 }),
        script,
        capture({ price: 45, currency: 'GBP', spec: '1kg' }),
        'Long script title',
      ),
    ).toEqual({
      title: 'Short title',
      product: meta({ price: 45, currency: 'GBP', orderQty: 2, spec: '1kg' }),
    });
  });

  it('keeps a title or spec the user changed while the AI worked', () => {
    expect(
      buildRefinedLinkPatch(
        {
          ...savedLink({ price: 45, currency: 'GBP', spec: 'mine' }),
          title: 'My own title',
        },
        script,
        capture({ price: 45, currency: 'GBP', spec: '1kg' }),
        'Long script title',
      ),
    ).toBeNull();
  });

  it('saves the AI price when the scripts found none', () => {
    const noPrice = capture(
      { store: 'Shop', currency: 'GBP', source: 'manual' },
      { title: 'Long script title' },
    );
    expect(
      buildRefinedLinkPatch(
        savedLink({ price: 30, currency: 'GBP', spec: 'mine', orderQty: 2 }),
        noPrice,
        capture({ price: 50, currency: 'USD', source: 'ai', store: 'Shop' }),
        'Long script title',
      ),
    ).toEqual({
      title: 'Short title',
      product: {
        price: 50,
        currency: 'USD',
        source: 'ai',
        store: 'Shop',
        spec: 'mine',
        orderQty: 2,
      },
    });
  });
});

describe('productPageKey', () => {
  it('differs between two products on the same site', () => {
    expect(productPageKey('https://shop.example/a')).not.toBe(
      productPageKey('https://shop.example/b'),
    );
    expect(productPageKey('https://shop.example/#/a')).not.toBe(
      productPageKey('https://shop.example/#/b'),
    );
  });

  it('ignores a jump inside the same page', () => {
    expect(productPageKey('https://shop.example/a#reviews')).toBe(
      productPageKey('https://shop.example/a'),
    );
  });
});

describe('findStashedLink', () => {
  const copy = (id: string, collectionId: string, url: string): LinkItem => ({
    ...savedLink({}),
    id,
    collectionId,
    url,
  });
  const clean = 'https://shop.example/item';
  const tracked = 'https://shop.example/item?utm_source=x';

  it('takes the copy in the chosen collection, not the first copy', () => {
    const links = [copy('other', 'col-a', clean), copy('mine', 'col-b', clean)];
    expect(findStashedLink(links, clean, clean, 'col-b')?.id).toBe('mine');
  });

  it('prefers the clean link when a collection holds both forms', () => {
    const links = [copy('t', 'col-a', tracked), copy('c', 'col-a', clean)];
    expect(findStashedLink(links, clean, tracked, 'col-a')?.id).toBe('c');
  });

  it('falls back to a copy elsewhere, so the page still counts as stashed', () => {
    const links = [copy('other', 'col-a', clean)];
    expect(findStashedLink(links, clean, tracked, 'col-b')?.id).toBe('other');
    expect(findStashedLink(links, clean, tracked, '')?.id).toBe('other');
  });

  it('never matches a note', () => {
    const note: LinkItem = { ...copy('n', 'col-a', ''), kind: 'note' };
    expect(findStashedLink([note], '', '', 'col-a')).toBeUndefined();
  });
});

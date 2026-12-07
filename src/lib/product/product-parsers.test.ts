import { describe, expect, it } from 'vitest';
import {
  parseJsonLdProduct,
  parseMetaProduct,
  parsePriceNumber,
  parseStage1Product,
  parseVisiblePrice,
  type RawProductSignals,
  stripStoreSuffix,
} from '@/lib/product/product-parsers';

describe('parseJsonLdProduct', () => {
  it('extracts name, price, and currency from nested @graph Product/Offer JSON-LD', () => {
    const graphJson = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebPage', name: 'Storefront' },
        {
          '@type': 'Product',
          name: 'Bambu PLA Matte Charcoal 1kg',
          offers: {
            '@type': 'AggregateOffer',
            lowPrice: '16.99',
            priceCurrency: 'GBP',
          },
        },
      ],
    });

    const parsed = parseJsonLdProduct(['{ invalid json', graphJson]);
    expect(parsed).toEqual({
      title: 'Bambu PLA Matte Charcoal 1kg',
      price: 16.99,
      currency: 'GBP',
      source: 'extracted',
    });
  });

  it('supports array offers and numeric prices', () => {
    const productJson = JSON.stringify({
      '@type': ['Product'],
      name: 'M3 Socket Head Screws 100pk',
      offers: [{ '@type': 'Offer', price: 8.5, priceCurrency: 'USD' }],
    });

    expect(parseJsonLdProduct([productJson])).toEqual({
      title: 'M3 Socket Head Screws 100pk',
      price: 8.5,
      currency: 'USD',
      source: 'extracted',
    });
  });
});

describe('parseMetaProduct', () => {
  it('extracts OpenGraph and product meta price tags', () => {
    expect(
      parseMetaProduct({
        'og:title': 'Stainless Calipers',
        'og:price:amount': '24.95',
        'og:price:currency': 'gbp',
      }),
    ).toEqual({
      title: 'Stainless Calipers',
      price: 24.95,
      currency: 'GBP',
      source: 'extracted',
    });

    expect(
      parseMetaProduct({
        'product:price:amount': '€19,50',
        'product:price:currency': 'EUR',
      }),
    ).toEqual({
      title: undefined,
      price: 19.5,
      currency: 'EUR',
      source: 'extracted',
    });
  });
});

describe('parsePriceNumber', () => {
  it('reads comma thousands, not a decimal comma', () => {
    expect(parsePriceNumber('1,299')).toBe(1299);
    expect(parsePriceNumber('12,999')).toBe(12999);
    expect(parsePriceNumber('1,299,000')).toBe(1299000);
    expect(parsePriceNumber('1,299.00')).toBe(1299);
  });

  it('reads European and Swiss thousands', () => {
    expect(parsePriceNumber('1.299,00')).toBe(1299);
    expect(parsePriceNumber('1 299,00')).toBe(1299);
    expect(parsePriceNumber("1'299.50")).toBe(1299.5);
    expect(parsePriceNumber('1.299.000,00')).toBe(1299000);
  });

  it('keeps plain decimals, and the dot in machine-written prices', () => {
    expect(parsePriceNumber('19,50')).toBe(19.5);
    expect(parsePriceNumber('24.99')).toBe(24.99);
    expect(parsePriceNumber('1299.0000')).toBe(1299);
    expect(parsePriceNumber('99.000')).toBe(99);
    expect(parsePriceNumber('0,500')).toBe(0.5);
    expect(parsePriceNumber('1299,-')).toBe(1299);
    expect(parsePriceNumber('24.99 - 30.00')).toBe(24.99);
    expect(parsePriceNumber('abc')).toBeUndefined();
  });
});

describe('parseVisiblePrice', () => {
  it('reads thousands without pence (UK and US shops)', () => {
    expect(parseVisiblePrice(['£1,299'])).toEqual({
      price: 1299,
      currency: 'GBP',
    });
    expect(parseVisiblePrice(['$12,999'])).toEqual({
      price: 12999,
      currency: 'USD',
    });
  });

  it('reads European prices over 999', () => {
    const eur = { price: 1299, currency: 'EUR' };
    for (const text of [
      '1.299,00 €',
      '€ 1.299,00',
      '€1.299',
      '1.299 €',
      '1 299,00 €',
      '1 299 €',
      '€ 1 299,00',
      '€1,299.00',
      '1299,00 €',
    ]) {
      expect(parseVisiblePrice([text]), text).toEqual(eur);
    }
  });

  it('never starts reading in the middle of a number', () => {
    expect(parseVisiblePrice(['1.2345 €'])).toEqual({});
  });

  it('does not join a price with text stuck to it', () => {
    expect(parseVisiblePrice(['£11.995 stars'])).toEqual({
      price: 11.99,
      currency: 'GBP',
    });
    expect(parseVisiblePrice(['£5 100g pack'])).toEqual({
      price: 5,
      currency: 'GBP',
    });
  });

  it('skips old prices written with a colon or dash', () => {
    expect(parseVisiblePrice(['RRP: £99.99 Now £79.99'])).toEqual({
      price: 79.99,
      currency: 'GBP',
    });
    expect(parseVisiblePrice(['Was: £20.00 Now £15.00'])).toEqual({
      price: 15,
      currency: 'GBP',
    });
    expect(parseVisiblePrice(['Save - £5 £15'])).toEqual({
      price: 15,
      currency: 'GBP',
    });
  });

  it('reads the sale price, not the "reduced from" price (Halfords)', () => {
    expect(parseVisiblePrice(['£11.99Reduced from £14.99'])).toEqual({
      price: 11.99,
      currency: 'GBP',
    });
  });

  it('reads the Amazon price box, where the price shows twice', () => {
    expect(parseVisiblePrice(['£24.99£24.99'])).toEqual({
      price: 24.99,
      currency: 'GBP',
    });
  });

  it('skips unit prices and "was" / "RRP" amounts', () => {
    expect(parseVisiblePrice(['£2.50/kg', 'Was £20.00 Now £15.00'])).toEqual({
      price: 15,
      currency: 'GBP',
    });
    expect(parseVisiblePrice(['RRP £30 £24'])).toEqual({
      price: 24,
      currency: 'GBP',
    });
  });

  it('reads plain numbers from itemprop content and thousands', () => {
    expect(parseVisiblePrice(['11.99'])).toEqual({ price: 11.99 });
    expect(parseVisiblePrice(['$1,299.00'])).toEqual({
      price: 1299,
      currency: 'USD',
    });
    expect(parseVisiblePrice(['24,99 €'])).toEqual({
      price: 24.99,
      currency: 'EUR',
    });
  });

  it('keeps Canadian and Australian dollars apart from US dollars', () => {
    const cases: Array<[string, string]> = [
      ['CA$50', 'CAD'],
      ['C$50', 'CAD'],
      ['A$50', 'AUD'],
      ['AU$50', 'AUD'],
      ['US$50', 'USD'],
      ['Now ca$50', 'CAD'],
    ];
    for (const [text, currency] of cases) {
      expect(parseVisiblePrice([text]), text).toEqual({ price: 50, currency });
    }
    expect(parseVisiblePrice(['PA$50'])).toEqual({
      price: 50,
      currency: 'USD',
    });
  });

  it('returns nothing for zero, empty or text without a price', () => {
    expect(parseVisiblePrice(['£0.00', '', 'Out of stock'])).toEqual({});
  });
});

describe('parseStage1Product', () => {
  const signals = (
    overrides: Partial<RawProductSignals>,
  ): RawProductSignals => ({
    url: 'https://shop.example/item',
    title: 'Page title',
    jsonLdBlocks: [],
    metaTags: {},
    pageTextSlice: '',
    ...overrides,
  });

  it('prefers the visible price over an old JSON-LD price', () => {
    const jsonLd = JSON.stringify({
      '@type': 'Product',
      name: 'Stanley 19" Toolbox',
      offers: { '@type': 'Offer', price: 14.99, priceCurrency: 'GBP' },
    });
    expect(
      parseStage1Product(
        signals({
          jsonLdBlocks: [jsonLd],
          priceCandidates: ['£11.99Reduced from £14.99'],
        }),
        'Fallback',
      ),
    ).toEqual({
      title: 'Stanley 19" Toolbox',
      price: 11.99,
      currency: 'GBP',
      source: 'extracted',
    });
  });

  it('falls back to JSON-LD, then meta, then nothing', () => {
    const jsonLd = JSON.stringify({
      '@type': 'Product',
      name: 'Kettle',
      offers: { price: '30.00', priceCurrency: 'GBP' },
    });
    expect(
      parseStage1Product(signals({ jsonLdBlocks: [jsonLd] }), 'F'),
    ).toMatchObject({ price: 30, currency: 'GBP' });
    expect(
      parseStage1Product(
        signals({ metaTags: { 'og:price:amount': '9.50' } }),
        'F',
      ),
    ).toMatchObject({ price: 9.5, source: 'extracted' });
    expect(parseStage1Product(signals({ title: '' }), 'Fallback')).toEqual({
      title: 'Fallback',
      price: undefined,
      currency: undefined,
      source: undefined,
    });
  });
});

describe('stripStoreSuffix', () => {
  it('cuts the shop name off Amazon and Halfords titles', () => {
    expect(
      stripStoreSuffix(
        'ELEGOO PLA Filament 1.75mm Black 1KG : Amazon.co.uk: Business, Industry & Science',
        'https://www.amazon.co.uk/dp/B0CD7BTN37',
      ),
    ).toBe('ELEGOO PLA Filament 1.75mm Black 1KG');
    expect(
      stripStoreSuffix(
        "Stanley 19'' Toolbox with Metal Latches | Halfords UK",
        'https://www.halfords.com/tools/x-481814.html',
      ),
    ).toBe("Stanley 19'' Toolbox with Metal Latches");
  });

  it('keeps titles that do not end with the shop name', () => {
    expect(
      stripStoreSuffix(
        'Bosch 18V Drill - Body Only',
        'https://www.screwfix.com/p/1',
      ),
    ).toBe('Bosch 18V Drill - Body Only');
    expect(stripStoreSuffix(' Plain ', 'not a url')).toBe('Plain');
  });
});

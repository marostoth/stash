import { normalizeCurrencyCode } from '@/lib/utils/price-math';

export interface RawProductSignals {
  url: string;
  title: string;
  jsonLdBlocks: string[];
  metaTags: Record<string, string>;
  pageTextSlice: string;
  /**
   * Price texts the shop shows to the buyer, best place first (Amazon price
   * box, `itemprop="price"`, "current price" elements).
   */
  priceCandidates?: string[];
}

export interface ParsedProductDraft {
  title?: string;
  store?: string;
  price?: number;
  currency?: string;
  spec?: string;
  source?: 'extracted' | 'ai';
}

/** First number in a text; spaces and apostrophes only between thousands. */
const FIRST_NUMBER = /\d(?:[\d.,]|[\s'’](?=\d{3}(?!\d)))*/;

/** Turns "1,299.00", "1.299,00", "1 299,00" or "19,50" into a JS number text. */
function normalizeSeparators(token: string, dotThousands: boolean): string {
  const digits = token.replace(/[\s'’]/g, '').replace(/[.,]+$/, '');
  const lastDot = digits.lastIndexOf('.');
  const lastComma = digits.lastIndexOf(',');

  // Both signs: the last one is the decimal sign, the other is thousands.
  if (lastDot >= 0 && lastComma >= 0) {
    return lastComma > lastDot
      ? digits.replace(/\./g, '').replace(',', '.')
      : digits.replace(/,/g, '');
  }
  if (/^[1-9]\d{0,2}(?:,\d{3})+$/.test(digits)) {
    return digits.replace(/,/g, '');
  }
  // One dot and 3 digits: a decimal in machine data, thousands on euro pages.
  const dotGroups = dotThousands
    ? /^[1-9]\d{0,2}(?:\.\d{3})+$/
    : /^[1-9]\d{0,2}(?:\.\d{3}){2,}$/;
  if (dotGroups.test(digits)) return digits.replace(/\./g, '');
  return digits.replace(',', '.');
}

export function parsePriceNumber(
  raw: unknown,
  { dotThousands = false }: { dotThousands?: boolean } = {},
): number | undefined {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0
      ? Math.round(raw * 100) / 100
      : undefined;
  }
  if (typeof raw !== 'string') return undefined;
  const token = FIRST_NUMBER.exec(raw)?.[0];
  if (!token) return undefined;
  const value = Number.parseFloat(normalizeSeparators(token, dotThousands));
  if (!Number.isFinite(value) || value < 0) return undefined;
  return Math.round(value * 100) / 100;
}

function hasProductType(typeValue: unknown): boolean {
  if (typeof typeValue === 'string') {
    return typeValue.toLowerCase().includes('product');
  }
  if (Array.isArray(typeValue)) {
    return typeValue.some(
      (item) =>
        typeof item === 'string' && item.toLowerCase().includes('product'),
    );
  }
  return false;
}

function collectProductNodes(
  node: unknown,
  out: Array<Record<string, unknown>>,
): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectProductNodes(item, out);
    return;
  }
  const obj = node as Record<string, unknown>;
  if (hasProductType(obj['@type'])) {
    out.push(obj);
  }
  if (Array.isArray(obj['@graph'])) {
    for (const item of obj['@graph']) collectProductNodes(item, out);
  }
}

function extractOfferPrice(offers: unknown): {
  price?: number;
  currency?: string;
} {
  if (!offers || typeof offers !== 'object') return {};
  if (Array.isArray(offers)) {
    for (const entry of offers) {
      const found = extractOfferPrice(entry);
      if (found.price !== undefined) return found;
    }
    return {};
  }
  const obj = offers as Record<string, unknown>;
  const price =
    parsePriceNumber(obj.price) ??
    parsePriceNumber(obj.lowPrice) ??
    parsePriceNumber(obj.highPrice);
  const currency =
    typeof obj.priceCurrency === 'string' && obj.priceCurrency.trim()
      ? normalizeCurrencyCode(obj.priceCurrency)
      : undefined;

  if (price !== undefined) {
    return { price, currency };
  }
  if (obj.offers) {
    return extractOfferPrice(obj.offers);
  }
  return { currency };
}

/**
 * Pure parser extracting product title, brand/store, price, and currency from
 * `<script type="application/ld+json">` strings (including nested `@graph`).
 */
export function parseJsonLdProduct(
  jsonLdBlocks: readonly string[],
): ParsedProductDraft {
  const productNodes: Array<Record<string, unknown>> = [];

  for (const rawBlock of jsonLdBlocks) {
    const trimmed = rawBlock.trim();
    if (!trimmed) continue;
    try {
      const parsed: unknown = JSON.parse(trimmed);
      collectProductNodes(parsed, productNodes);
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  for (const node of productNodes) {
    const title =
      typeof node.name === 'string' && node.name.trim()
        ? node.name.trim()
        : undefined;
    const offer = extractOfferPrice(node.offers);
    if (offer.price !== undefined || title) {
      return {
        title,
        price: offer.price,
        currency: offer.currency,
        source: offer.price !== undefined ? 'extracted' : undefined,
      };
    }
  }

  return {};
}

/**
 * Pure parser extracting product price/currency/title from OpenGraph & product meta tags.
 */
export function parseMetaProduct(
  metaTags: Readonly<Record<string, string>>,
): ParsedProductDraft {
  const lower = new Map<string, string>();
  for (const [k, v] of Object.entries(metaTags)) {
    if (v?.trim()) {
      lower.set(k.toLowerCase(), v.trim());
    }
  }

  const price =
    parsePriceNumber(lower.get('product:price:amount')) ??
    parsePriceNumber(lower.get('og:price:amount')) ??
    parsePriceNumber(lower.get('price'));

  const rawCurrency =
    lower.get('product:price:currency') ??
    lower.get('og:price:currency') ??
    lower.get('pricecurrency');

  const currency = rawCurrency ? normalizeCurrencyCode(rawCurrency) : undefined;
  const title = lower.get('og:title');

  return {
    title,
    price,
    currency,
    source: price !== undefined ? 'extracted' : undefined,
  };
}

const CURRENCY_BY_SYMBOL: Readonly<Record<string, string>> = {
  '£': 'GBP',
  $: 'USD',
  US$: 'USD',
  CA$: 'CAD',
  C$: 'CAD',
  AU$: 'AUD',
  A$: 'AUD',
  '€': 'EUR',
};
/** "CA$50" is Canadian, not US: the letters before "$" name the dollar. */
const DOLLAR = String.raw`\b(?:US|CA|C|AU|A)\$|\$`;

/** Clear in any currency: "1.299,00", "1 299,00", "1,299", "1'299.50". */
const CLEAR_THOUSANDS = [
  String.raw`\d{1,3}(?:[.'’]\d{3})+,\d{2}(?!\d)`,
  String.raw`\d{1,3}(?: \d{3})+[.,]\d{2}(?!\d)`,
  String.raw`\d{1,3}(?:[,'’]\d{3})+(?!\d)(?:\.\d{1,2})?`,
].join('|');
const SIMPLE = String.raw`\d+(?:[.,]\d{1,2})?`;
const AMOUNT = `${CLEAR_THOUSANDS}|${SIMPLE}`;
/** Euro shops also write "1.299" and "1 299" without cents. */
const EURO_BEFORE = String.raw`${CLEAR_THOUSANDS}|\d{1,3}(?:\.\d{3})+(?!\d)|${SIMPLE}`;
const EURO_AFTER = String.raw`${CLEAR_THOUSANDS}|\d{1,3}(?:[. ]\d{3})+(?!\d)|${SIMPLE}`;
/** An amount never starts in the middle of a longer number. */
const NUMBER_START = String.raw`(?<!\d)(?<!\d[.,'’])`;
const MONEY_PATTERN = new RegExp(
  [
    String.raw`(£|${DOLLAR}|\b(?:GBP|USD)\b)\s?(${AMOUNT})`,
    String.raw`(€|\bEUR\b)\s?(${EURO_BEFORE})`,
    String.raw`${NUMBER_START}(${AMOUNT})\s?(£|\b(?:GBP|USD)\b)`,
    String.raw`${NUMBER_START}(${EURO_AFTER})\s?(€|\bEUR\b)`,
  ].join('|'),
  'gi',
);
const PLAIN_NUMBER = /^\s*(\d+(?:[.,]\d{1,2})?)\s*$/;
/** "£2.50/kg", "£1 per 100g": unit prices, not the item price. */
const UNIT_AFTER = /^\s*(?:\/|per\b)/i;
/** "was £20", "RRP: £20", "save - £5", "from £14.99": not what you pay now. */
const NOT_NOW_BEFORE = /\b(?:was|rrp|save|saving|from)\s*[:–—-]?\s*$/i;

function toCurrency(token: string | undefined): string | undefined {
  if (!token) return undefined;
  return (
    CURRENCY_BY_SYMBOL[token.toUpperCase()] ?? normalizeCurrencyCode(token)
  );
}

/**
 * Pure parser for the price the buyer sees on the page. Takes the first clear
 * amount from the best candidate, and skips unit prices and "was/RRP/save"
 * amounts. Used before JSON-LD, which some shops leave at the old price.
 */
export function parseVisiblePrice(candidates: readonly string[]): {
  price?: number;
  currency?: string;
} {
  for (const raw of candidates) {
    const text = raw.replace(/\s+/g, ' ').trim();
    if (!text) continue;

    const plain = PLAIN_NUMBER.exec(text);
    if (plain) {
      const price = parsePriceNumber(plain[1]);
      if (price !== undefined && price > 0) return { price };
      continue;
    }

    for (const match of text.matchAll(MONEY_PATTERN)) {
      const start = match.index ?? 0;
      const after = text.slice(start + match[0].length);
      const before = text.slice(Math.max(0, start - 16), start);
      if (UNIT_AFTER.test(after) || NOT_NOW_BEFORE.test(before)) continue;
      const currency = toCurrency(match[1] ?? match[3] ?? match[6] ?? match[8]);
      const price = parsePriceNumber(
        match[2] ?? match[4] ?? match[5] ?? match[7],
        { dotThousands: currency === 'EUR' },
      );
      if (price === undefined || price <= 0) continue;
      return { price, currency };
    }
  }
  return {};
}

/**
 * Stage 1 (scripts only): the visible page price wins, because some shops
 * leave JSON-LD at the old price during a sale (Halfords). Then JSON-LD, then
 * meta tags.
 */
export function parseStage1Product(
  signals: RawProductSignals,
  fallbackTitle: string,
): ParsedProductDraft {
  const ld = parseJsonLdProduct(signals.jsonLdBlocks);
  const meta = parseMetaProduct(signals.metaTags);
  const visible = parseVisiblePrice(signals.priceCandidates ?? []);
  const price = visible.price ?? ld.price ?? meta.price;
  const currency =
    visible.price !== undefined
      ? (visible.currency ?? ld.currency ?? meta.currency)
      : (ld.currency ?? meta.currency);
  return {
    title: stripStoreSuffix(
      ld.title ?? meta.title ?? (signals.title || fallbackTitle),
      signals.url,
    ),
    price,
    currency,
    source: price !== undefined ? 'extracted' : undefined,
  };
}

/**
 * Cuts the shop's own name off a page title: "Toolbox | Halfords UK" →
 * "Toolbox", "Filament : Amazon.co.uk: Business…" → "Filament". Only cuts
 * at a separator followed by the shop's domain word, so product names stay.
 */
export function stripStoreSuffix(title: string, pageUrl: string): string {
  let host = '';
  try {
    host = new URL(pageUrl).hostname.toLowerCase();
  } catch {
    return title.trim();
  }
  const parts = host.replace(/^www\./, '').split('.');
  // "amazon.co.uk" → "amazon", "shop.halfords.com" → "halfords".
  const word = parts.find(
    (part, index) =>
      index < parts.length - 1 &&
      part.length >= 3 &&
      !['www', 'shop', 'store', 'co', 'com', 'uk'].includes(part),
  );
  if (!word) return title.trim();
  // Host words are only letters, digits and "-", so they are safe in a RegExp.
  const suffix = new RegExp(
    String.raw`\s+[|:–—-]\s*(?:www\.)?${word}\b.*$`,
    'i',
  );
  const cut = title.replace(suffix, '').trim();
  return cut || title.trim();
}

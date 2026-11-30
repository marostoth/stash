/**
 * Fixed demo library for the web preview (and later the promo video).
 * Generic, made-up content only: no real people, accounts or records.
 */
import type {
  Collection,
  LinkItem,
  ProductMeta,
  Space,
  TabGroupColor,
} from '@/lib/types/stash';
import { DEFAULT_SPACE_ID } from '@/lib/types/stash';

const NOW = new Date('2026-11-30T09:00:00.000Z');

function daysAgo(days: number): string {
  return new Date(NOW.getTime() - days * 86_400_000).toISOString();
}

export const DEMO_SPACES: Space[] = [
  {
    id: DEFAULT_SPACE_ID,
    name: 'Main',
    icon: 'layers',
    order: 0,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(1),
  },
  {
    id: 'space-home',
    name: 'Home',
    icon: 'home',
    order: 1,
    createdAt: daysAgo(40),
    updatedAt: daysAgo(2),
  },
  {
    id: 'space-shopping',
    name: 'Shopping',
    icon: 'shopping-bag',
    order: 2,
    viewMode: 'details',
    createdAt: daysAgo(30),
    updatedAt: daysAgo(1),
  },
];

function collection(
  id: string,
  name: string,
  spaceId: string,
  order: number,
  color: TabGroupColor,
  extra: Partial<Collection> = {},
): Collection {
  return {
    id,
    name,
    spaceId,
    order,
    color,
    collapsed: false,
    createdAt: daysAgo(30 - order),
    updatedAt: daysAgo(1),
    ...extra,
  };
}

export const DEMO_COLLECTIONS: Collection[] = [
  collection('col-dev', 'Dev Docs', DEFAULT_SPACE_ID, 0, 'blue', {
    icon: 'code',
  }),
  collection('col-design', 'Design Inspiration', DEFAULT_SPACE_ID, 1, 'pink', {
    icon: 'palette',
    viewMode: 'cover',
  }),
  collection('col-reading', 'Reading List', DEFAULT_SPACE_ID, 2, 'green', {
    icon: 'book-open',
  }),
  collection('col-recipes', 'Recipes', 'space-home', 0, 'orange'),
  collection('col-trip', 'Weekend Trip', 'space-home', 1, 'cyan'),
  collection('col-desk', 'Desk Setup', 'space-shopping', 0, 'purple'),
  collection('col-groceries', 'Groceries', 'space-shopping', 1, 'yellow'),
];

let order = 0;
function link(
  collectionId: string,
  title: string,
  url: string,
  extra: Partial<LinkItem> = {},
): LinkItem {
  order += 1;
  return {
    id: `demo-${order}`,
    collectionId,
    kind: 'link',
    url,
    title,
    note: '',
    tags: [],
    order,
    createdAt: daysAgo(order % 9),
    updatedAt: daysAgo(order % 4),
    ...extra,
  };
}

function note(collectionId: string, title: string, body: string): LinkItem {
  return link(collectionId, title, '', { kind: 'note', note: body });
}

function product(
  store: string,
  price: number,
  extra: Partial<ProductMeta> = {},
): ProductMeta {
  return { store, price, currency: 'GBP', source: 'manual', ...extra };
}

export const DEMO_LINKS: LinkItem[] = [
  link('col-dev', 'React documentation', 'https://react.dev/learn', {
    tags: ['react', 'docs'],
    starred: true,
  }),
  link(
    'col-dev',
    'TypeScript Handbook',
    'https://www.typescriptlang.org/docs/handbook/intro.html',
    {
      tags: ['typescript'],
    },
  ),
  link(
    'col-dev',
    'MDN Web Docs: CSS Grid',
    'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout',
    {
      tags: ['css'],
      cardNote: 'Use **grid-template-areas** for the board layout.',
    },
  ),
  link(
    'col-dev',
    'Chrome Extensions overview',
    'https://developer.chrome.com/docs/extensions',
    {
      tags: ['chrome', 'docs'],
    },
  ),
  link('col-dev', 'Vite guide', 'https://vite.dev/guide/', {
    tags: ['tooling'],
  }),
  note(
    'col-dev',
    'Release checklist',
    '- [x] Run the four gates\n- [x] Update BLUEPRINT\n- [ ] Upload the zip\n- [ ] Tag the release',
  ),
  link(
    'col-design',
    'Dribbble: dashboard shots',
    'https://dribbble.com/tags/dashboard',
    {
      tags: ['ui'],
      starred: true,
    },
  ),
  link('col-design', 'Refactoring UI tips', 'https://www.refactoringui.com/', {
    tags: ['ui', 'tips'],
  }),
  link('col-design', 'Coolors palette generator', 'https://coolors.co/', {
    tags: ['color'],
  }),
  link('col-design', 'Google Fonts', 'https://fonts.google.com/', {
    tags: ['type'],
  }),
  link(
    'col-reading',
    'Local-first software',
    'https://www.inkandswitch.com/local-first/',
    {
      tags: ['essay'],
      note: 'Why apps should keep data on your own device.',
    },
  ),
  link(
    'col-reading',
    'The Pragmatic Engineer',
    'https://blog.pragmaticengineer.com/',
    {
      checked: true,
    },
  ),
  link(
    'col-reading',
    'Smashing Magazine',
    'https://www.smashingmagazine.com/',
    {},
  ),
  note(
    'col-reading',
    'Book ideas',
    'Ask for recommendations on:\n- calm UI design\n- small, fast tools',
  ),
  link(
    'col-recipes',
    'Easy weeknight pasta',
    'https://www.bbcgoodfood.com/recipes/collection/easy-pasta-recipes',
    {
      tags: ['dinner'],
      starred: true,
    },
  ),
  link(
    'col-recipes',
    'Sourdough starter guide',
    'https://www.kingarthurbaking.com/recipes/sourdough-starter-recipe',
    {
      tags: ['baking'],
      cardNote: 'Feed it every 12 hours. Keep it warm.',
    },
  ),
  link(
    'col-recipes',
    'Vegetable curry',
    'https://www.bbcgoodfood.com/recipes/vegetable-curry-recipe',
    {
      tags: ['dinner'],
    },
  ),
  note(
    'col-trip',
    'Packing list',
    '- [x] Boots\n- [ ] Rain jacket\n- [ ] Camera\n- [ ] Snacks',
  ),
  link(
    'col-trip',
    'Lake District walks',
    'https://www.lakedistrict.gov.uk/visiting/things-to-do/walking',
    {
      tags: ['walks'],
    },
  ),
  link('col-trip', 'Train times', 'https://www.nationalrail.co.uk/', {}),
  link(
    'col-desk',
    'Ergonomic desk chair',
    'https://www.ikea.com/gb/en/cat/office-chairs-20652/',
    {
      product: product('IKEA', 189, { previousPrice: 219, spec: 'Black mesh' }),
      starred: true,
    },
  ),
  link('col-desk', 'Mechanical keyboard', 'https://www.keychron.com/', {
    product: product('Keychron', 89, { spec: 'Brown switches' }),
  }),
  link(
    'col-desk',
    'Monitor light bar',
    'https://www.benq.eu/en-uk/lighting.html',
    {
      product: product('BenQ', 109, { previousPrice: 99 }),
    },
  ),
  link('col-desk', 'Desk mat', 'https://www.amazon.co.uk/', {
    product: product('Amazon', 18.5, { spec: '90 × 40 cm' }),
    checked: true,
  }),
  link('col-groceries', 'Oat milk', 'https://www.tesco.com/groceries/', {
    product: product('Tesco', 1.85, { orderQty: 3 }),
  }),
  link('col-groceries', 'Coffee beans', 'https://www.waitrose.com/', {
    product: product('Waitrose', 7.5, { orderQty: 2 }),
  }),
  link('col-groceries', 'Bananas', 'https://www.tesco.com/groceries/', {
    product: product('Tesco', 0.95),
    checked: true,
  }),
];

/** Fake open tabs for the Open Tabs sidebar. */
export const DEMO_OPEN_TABS: {
  title: string;
  url: string;
  pinned?: boolean;
}[] = [
  { title: 'Stash', url: 'chrome://newtab/', pinned: true },
  { title: 'Hacker News', url: 'https://news.ycombinator.com/' },
  {
    title: 'CSS-Tricks: A Complete Guide to Flexbox',
    url: 'https://css-tricks.com/snippets/css/a-guide-to-flexbox/',
  },
  { title: 'Weather forecast', url: 'https://www.metoffice.gov.uk/' },
  { title: 'GitHub', url: 'https://github.com/' },
];

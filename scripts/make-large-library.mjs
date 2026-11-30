// Writes a large Stash JSON backup for manual speed testing in Chrome.
//
//   pnpm make:large-library            -> ./stash-large-library.json
//   pnpm make:large-library out.json   -> ./out.json
//
// Import it with Settings -> Backup & Import -> Merge. Everything it adds lives
// in Spaces named "Load Test …", so you can delete those Spaces afterwards.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const LINKS = 2000;
const NOTES = 200;
const SPACES = 3;
const COLLECTIONS_PER_SPACE = 14;
const COLORS = [
  'grey',
  'blue',
  'red',
  'yellow',
  'green',
  'pink',
  'purple',
  'cyan',
  'orange',
];
const TAGS = [
  'dev',
  'docs',
  'video',
  'shop',
  'recipe',
  'tool',
  'read-later',
  'design',
];
const now = new Date().toISOString();

const spaces = [];
const collections = [];
for (let s = 0; s < SPACES; s += 1) {
  const space = {
    id: `load-space-${s}`,
    name: `Load Test ${s + 1}`,
    order: 100 + s,
    createdAt: now,
    updatedAt: now,
  };
  spaces.push(space);
  for (let c = 0; c < COLLECTIONS_PER_SPACE; c += 1) {
    collections.push({
      id: `load-col-${s}-${c}`,
      name: `Load ${s + 1}.${c + 1}`,
      color: COLORS[(s + c) % COLORS.length],
      spaceId: space.id,
      order: collections.length,
      collapsed: c % 4 === 3,
      createdAt: now,
      updatedAt: now,
    });
  }
}

const links = [];
const orderByCollection = new Map();
const nextOrder = (collectionId) => {
  const order = orderByCollection.get(collectionId) ?? 0;
  orderByCollection.set(collectionId, order + 1);
  return order;
};

for (let i = 0; i < LINKS; i += 1) {
  const col = collections[i % collections.length];
  const priced = i % 7 === 0;
  links.push({
    id: `load-link-${i}`,
    collectionId: col.id,
    url: `https://site${i % 97}.example.com/page/${i}`,
    title: `Example page ${i} about ${TAGS[i % TAGS.length]}`,
    note: i % 5 === 0 ? `Why I saved #${i}` : '',
    ...(i % 9 === 0 ? { cardNote: `- [ ] follow up ${i}\n- [x] skimmed` } : {}),
    tags: [TAGS[i % TAGS.length], TAGS[(i * 3) % TAGS.length]],
    ...(i % 11 === 0 ? { starred: true } : {}),
    ...(priced && i % 2 === 0 ? { checked: true } : {}),
    ...(priced
      ? {
          product: {
            store: `Store ${i % 5}`,
            price: Math.round((5 + (i % 300)) * 100) / 100,
            currency: 'GBP',
            source: 'manual',
          },
        }
      : {}),
    order: nextOrder(col.id),
    createdAt: now,
    updatedAt: now,
  });
}

for (let n = 0; n < NOTES; n += 1) {
  const col = collections[(n * 5) % collections.length];
  links.push({
    id: `load-note-${n}`,
    collectionId: col.id,
    kind: 'note',
    url: '',
    title: `Note ${n}`,
    note: `Plan for ${n}\n\n- [ ] first\n- [ ] second\n- [x] done`,
    tags: [],
    order: nextOrder(col.id),
    createdAt: now,
    updatedAt: now,
  });
}

const bundle = {
  app: 'stash',
  schemaVersion: 1,
  exportedAt: now,
  spaces,
  collections,
  links,
  rules: [],
  settings: {},
  customThemes: [],
};

const out = resolve(process.argv[2] ?? 'stash-large-library.json');
writeFileSync(out, JSON.stringify(bundle));
console.log(
  `Wrote ${links.length} items (${NOTES} notes) in ${collections.length} collections to ${out}`,
);

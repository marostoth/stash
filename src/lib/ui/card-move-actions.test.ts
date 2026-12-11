import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { stashRepo } from '@/lib/storage/repo';
import {
  moveCardTo,
  stepCard,
  stepCollection,
} from '@/lib/ui/card-move-actions';
import { sortByOrder } from '@/lib/utils/ordering';

async function titlesIn(collectionId: string): Promise<string[]> {
  const links = await stashRepo.getLinks();
  return sortByOrder(links.filter((l) => l.collectionId === collectionId)).map(
    (l) => l.title,
  );
}

async function addCard(collectionId: string, title: string) {
  const result = await stashRepo.addLink({
    collectionId,
    url: `https://${title.toLowerCase()}.example.com`,
    title,
  });
  if (!result.ok) throw new Error('add failed');
  return result.link;
}

describe('moving cards and collections without a drag (spec 003)', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('moves a card one place up, then down, and says its new place', async () => {
    const reading = await stashRepo.createCollection({ name: 'Reading' });
    await addCard(reading.id, 'A');
    const b = await addCard(reading.id, 'B');
    await addCard(reading.id, 'C');

    expect(await stepCard(b.id, 'up')).toEqual({ place: 1, total: 3 });
    expect(await titlesIn(reading.id)).toEqual(['B', 'A', 'C']);

    expect(await stepCard(b.id, 'down')).toEqual({ place: 2, total: 3 });
    expect(await titlesIn(reading.id)).toEqual(['A', 'B', 'C']);
  });

  it('moves nothing up from the top, or down from the bottom', async () => {
    const reading = await stashRepo.createCollection({ name: 'Reading' });
    const a = await addCard(reading.id, 'A');
    const b = await addCard(reading.id, 'B');

    expect(await stepCard(a.id, 'up')).toBeNull();
    expect(await stepCard(b.id, 'down')).toBeNull();
    expect(await titlesIn(reading.id)).toEqual(['A', 'B']);
  });

  it('moves a card to a collection in another Space and names both', async () => {
    const home = await stashRepo.createSpace({ name: 'Home' });
    const reading = await stashRepo.createCollection({ name: 'Reading' });
    const recipes = await stashRepo.createCollection({
      name: 'Recipes',
      spaceId: home.id,
    });
    const a = await addCard(reading.id, 'A');

    const result = await moveCardTo(a.id, recipes.id);

    expect(result).toEqual({ ok: true, message: 'Moved to Recipes in Home' });
    expect(await titlesIn(recipes.id)).toEqual(['A']);
    expect(await titlesIn(reading.id)).toEqual([]);
  });

  it('names only the collection when it is in the same Space', async () => {
    const reading = await stashRepo.createCollection({ name: 'Reading' });
    const shopping = await stashRepo.createCollection({ name: 'Shopping' });
    const a = await addCard(reading.id, 'A');

    expect(await moveCardTo(a.id, shopping.id)).toEqual({
      ok: true,
      message: 'Moved to Shopping',
    });
  });

  it('keeps the card in place when the target already has the same link', async () => {
    const reading = await stashRepo.createCollection({ name: 'Reading' });
    const shopping = await stashRepo.createCollection({ name: 'Shopping' });
    const a = await addCard(reading.id, 'A');
    await addCard(shopping.id, 'A');

    expect(await moveCardTo(a.id, shopping.id)).toEqual({
      ok: false,
      message: 'Already in Shopping',
    });
    expect(await titlesIn(reading.id)).toEqual(['A']);
  });

  it('moves a collection one place in its Space and says its new place', async () => {
    const x = await stashRepo.createCollection({ name: 'X' });
    const y = await stashRepo.createCollection({ name: 'Y' });
    await stashRepo.createCollection({ name: 'Z' });

    expect(await stepCollection(y.id, 'up')).toEqual({ place: 1, total: 3 });
    const names = sortByOrder(await stashRepo.getCollections()).map(
      (c) => c.name,
    );
    expect(names).toEqual(['Y', 'X', 'Z']);
    expect(await stepCollection(y.id, 'up')).toBeNull();
    expect(await stepCollection(x.id, 'down')).toEqual({
      place: 3,
      total: 3,
    });
  });
});

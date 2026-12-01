import { pickCollectionIcon } from '@/lib/icons/aiIconPicker';
import { isValidCatalogIcon } from '@/lib/icons/catalog';
import { pickIconByKeywords } from '@/lib/icons/keyword-icon-picker';
import { stashRepo } from '@/lib/storage/repo';

/**
 * Non-blocking background helper: picks a matching icon after a collection is
 * created (Gemini Nano when the user turned AI on, else word matching), then re-reads storage to confirm the collection still
 * exists and still has no icon set before persisting (never overwrites manual picks).
 */
export async function autoAssignCollectionIconIfEmpty(
  collectionId: string,
  title: string,
  sampleLinkTitles?: readonly string[],
): Promise<string | null> {
  try {
    const { enableOnDeviceAi } = await stashRepo.getSettings();
    const fromAi = enableOnDeviceAi
      ? await pickCollectionIcon(title, sampleLinkTitles)
      : null;
    const suggested = fromAi ?? pickIconByKeywords(title, sampleLinkTitles);
    if (!suggested || !isValidCatalogIcon(suggested)) {
      return null;
    }

    const latestCollections = await stashRepo.getCollections();
    const target = latestCollections.find((c) => c.id === collectionId);
    if (!target || target.icon) {
      return null;
    }

    await stashRepo.updateCollection(collectionId, { icon: suggested });
    return suggested;
  } catch {
    return null;
  }
}

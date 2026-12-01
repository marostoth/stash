import { matchByKeywords } from '@/lib/categorizer/keyword-matcher';
import { matchFromLibraryMemory } from '@/lib/categorizer/library-matcher';
import {
  categorizeWithNano,
  type NanoCategorizerSession,
} from '@/lib/categorizer/nano-engine';
import { evaluateTier1Rules } from '@/lib/categorizer/rules-engine';
import type {
  CategorizationSuggestion,
  CategorizationTarget,
} from '@/lib/categorizer/types';
import type {
  CategorizationRule,
  Collection,
  LinkItem,
  Space,
} from '@/lib/types/stash';

export interface CategorizeLinkOptions {
  rules: readonly CategorizationRule[];
  collections: readonly Collection[];
  links?: readonly LinkItem[];
  spaces?: readonly Space[];
  enableOnDeviceAi: boolean;
  /** When true, still ask Nano for tags/summary even on a Library Memory match, keeping collectionId locked */
  enrichLibraryMatchWithNano?: boolean;
  /** Optional pre-warmed base Nano session for fast cloned batch triage */
  nanoSession?: NanoCategorizerSession | null;
  signal?: AbortSignal;
}

export async function categorizeLink(
  target: CategorizationTarget,
  options: CategorizeLinkOptions,
): Promise<CategorizationSuggestion> {
  const validCollectionIds = new Set(options.collections.map((c) => c.id));

  // Tier 1: Instant local rules (0ms, always available)
  const ruleSuggestion = evaluateTier1Rules(
    target,
    options.rules,
    validCollectionIds,
  );
  if (ruleSuggestion) {
    return ruleSuggestion;
  }

  const spaceNamesById =
    options.spaces && options.spaces.length > 0
      ? new Map(options.spaces.map((s) => [s.id, s.name]))
      : undefined;

  const aiReady = () => options.enableOnDeviceAi && !options.signal?.aborted;
  const askNano = () =>
    options.nanoSession
      ? options.nanoSession.categorize(
          target,
          options.collections,
          options.signal,
          spaceNamesById,
        )
      : categorizeWithNano(
          target,
          options.collections,
          options.signal,
          spaceNamesById,
        );

  // Tier 1.5: Instant Library Memory (existing domain affinity + collection name match)
  const libraryHit = matchFromLibraryMemory(
    target,
    options.collections,
    options.links ?? [],
  );
  if (libraryHit) {
    const nanoEnrich =
      options.enrichLibraryMatchWithNano && aiReady() ? await askNano() : null;
    return {
      source: 'library',
      collectionId: libraryHit.collectionId,
      matchedLibraryReason: libraryHit.reason,
      tags: nanoEnrich?.tags ?? [],
      summaryNote: nanoEnrich?.summaryNote,
    };
  }

  // Tier 1.75: shared words with each collection's links (no AI). A word
  // match is only a guess, so when the AI is on, the AI chooses first.
  const keywordHit = matchByKeywords(
    target,
    options.collections,
    options.links ?? [],
  );

  // Tier 2: Optional Chrome On-Device AI (Gemini Nano)
  const nanoSuggestion = aiReady() ? await askNano() : null;
  if (nanoSuggestion?.collectionId) {
    return nanoSuggestion;
  }

  if (keywordHit) {
    // An existing collection beats an AI idea for a new one; keep AI tags.
    return {
      source: 'library',
      collectionId: keywordHit.collectionId,
      matchedLibraryReason: keywordHit.reason,
      tags: nanoSuggestion?.tags ?? [],
      summaryNote: nanoSuggestion?.summaryNote,
    };
  }

  return nanoSuggestion ?? { source: 'none', tags: [] };
}

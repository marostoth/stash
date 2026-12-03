import {
  checkNanoAvailability,
  NANO_AVAILABILITY_OPTIONS,
} from '@/lib/categorizer/nano-engine';
import {
  clampDeterministicSampling,
  getLanguageModel,
  resolveDeterministicSampling,
  stripJsonFences,
} from '@/lib/categorizer/nano-helpers';
import type {
  LanguageModelParams,
  LanguageModelSession,
} from '@/lib/categorizer/types';
import { stashRepo } from '@/lib/storage/repo';
import { suggestRuleTags } from '@/lib/tagging/rule-tagger';
import {
  extractTopExistingTags,
  filterEligibleLinks,
  isEligibleForAutoTag,
  sanitizeGeneratedTags,
} from '@/lib/tagging/tag-helpers';
import type { LinkItem } from '@/lib/types/stash';
import { extractDomain } from '@/lib/utils/url';

export {
  extractTopExistingTags,
  filterEligibleLinks,
  isEligibleForAutoTag,
  sanitizeGeneratedTags,
};

export type AutoTagEngine = 'ai' | 'rules';

/**
 * AI only when the user turned it on and Chrome's model is ready; otherwise
 * fast local rules, so Auto-Tag works on every computer.
 */
export async function resolveAutoTagEngine(): Promise<AutoTagEngine> {
  const settings = await stashRepo.getSettings();
  if (!settings.enableOnDeviceAi || !getLanguageModel()) return 'rules';
  return (await checkNanoAvailability()) === 'available' ? 'ai' : 'rules';
}

/** Rule tags for one link, cleaned and capped like AI tags. */
export function ruleTagsFor(
  link: LinkItem,
  collectionName: string,
  ownTags: readonly string[],
): string[] {
  return sanitizeGeneratedTags(suggestRuleTags(link, ownTags), collectionName);
}

export const AUTO_TAG_SINGLE_TIMEOUT_MS = 12_000;

export const AUTO_TAG_RESPONSE_CONSTRAINT: Record<string, unknown> = {
  type: 'object',
  properties: {
    tags: {
      type: 'array',
      items: { type: 'string', maxLength: 32 },
      maxItems: 3,
    },
  },
  required: ['tags'],
};

export interface AutoTagProgress {
  current: number;
  total: number;
  tagged: number;
}

export interface AutoTagSweepResult {
  status: 'completed' | 'canceled' | 'unavailable' | 'error';
  tagged: number;
  skipped: number;
  total: number;
}

export interface AutoTagLifecycleHooks {
  onLinkStart?: (linkId: string) => void;
  onLinkEnd?: (linkId: string, tags: string[] | null) => void;
  timeoutMs?: number;
}

export interface BatchAutoTagOptions extends AutoTagLifecycleHooks {
  /** Which path to use; resolved from Settings when left out. */
  engine?: AutoTagEngine;
  collectionId?: string;
  signal?: AbortSignal;
  onProgress?: (progress: AutoTagProgress) => void;
}

export function parseAutoTagResponse(
  rawText: string,
  collectionName?: string,
): string[] {
  try {
    const parsed = JSON.parse(stripJsonFences(rawText)) as { tags?: unknown };
    if (!parsed || !Array.isArray(parsed.tags)) return [];
    const stringTags = parsed.tags.filter(
      (item): item is string => typeof item === 'string',
    );
    return sanitizeGeneratedTags(stringTags, collectionName);
  } catch {
    return [];
  }
}

export function clampDeterministicParams(
  params: LanguageModelParams | null | undefined,
): { temperature: number; topK: number } {
  return clampDeterministicSampling(params);
}

function buildTaggingInitialPrompts(
  existingTags: readonly string[],
): Array<{ role: 'system' | 'user' | 'assistant'; content: string }> {
  const vocabLine =
    existingTags.length > 0
      ? `Existing user tag vocabulary (reuse matching tags first): ${existingTags.join(', ')}`
      : 'Existing user tag vocabulary: (none yet)';

  return [
    {
      role: 'system',
      content: [
        'You generate 1-3 concise lowercase tags for a saved web bookmark and return strict JSON: {"tags": [...]}.',
        'Rules:',
        '1. Reuse matching tags from the existing user tag vocabulary before inventing new ones.',
        '2. NEVER duplicate the exact collectionName as a tag.',
        '3. Keep tags short, lowercase, specific, and kebab-case for multi-word terms (max 3 tags, no # prefix).',
        vocabLine,
      ].join('\n'),
    },
    {
      role: 'user',
      content: JSON.stringify({
        title: 'Build extensions with coding agents | Chrome for Developers',
        domain: 'developer.chrome.com',
        url: 'https://developer.chrome.com/docs/extensions',
        collectionName: 'Dev',
      }),
    },
    {
      role: 'assistant',
      content: JSON.stringify({
        tags: ['chrome', 'extensions', 'docs'],
      }),
    },
  ];
}

function buildLinkPromptPayload(
  link: LinkItem,
  collectionName: string,
): string {
  return JSON.stringify({
    title: link.title,
    domain: extractDomain(link.url),
    url: link.url,
    collectionName,
  });
}

function raceWithAbortTimeout<T>(
  work: Promise<T>,
  controller: AbortController,
  timeoutMs: number,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort();
      reject(new Error('Auto-tag timed out'));
    }, timeoutMs);

    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

/**
 * Trigger A — Non-blocking single-link auto-tagging after manual save.
 * Enforces a 12-second AbortController timeout so a stalled Nano session can
 * never hang indefinitely, and guarantees `onLinkEnd` runs in `finally`.
 */
export async function autoTagSingleLink(
  linkId: string,
  hooks?: AutoTagLifecycleHooks,
): Promise<string[] | null> {
  const settings = await stashRepo.getSettings();
  if (!settings.autoTagOnSave) return null;

  const engine = await resolveAutoTagEngine();
  const lm = getLanguageModel();

  const snapshot = await stashRepo.getSnapshot();
  const targetLink = snapshot.links.find((item) => item.id === linkId);
  if (!targetLink || !isEligibleForAutoTag(targetLink)) return null;

  const collectionName =
    snapshot.collections.find((c) => c.id === targetLink.collectionId)?.name ??
    '';
  const existingTags = extractTopExistingTags(snapshot.links, 50);

  if (engine === 'rules' || !lm) {
    const tags = ruleTagsFor(targetLink, collectionName, existingTags);
    if (tags.length === 0) return null;
    hooks?.onLinkStart?.(linkId);
    let applied: string[] | null = null;
    try {
      const updated = await stashRepo.applyAutoTagsIfEligible(linkId, tags);
      applied = updated ? updated.tags : null;
      return applied;
    } catch {
      return null;
    } finally {
      hooks?.onLinkEnd?.(linkId, applied);
    }
  }
  const timeoutMs = hooks?.timeoutMs ?? AUTO_TAG_SINGLE_TIMEOUT_MS;
  const controller = new AbortController();

  const sessionHolder: { current: LanguageModelSession | null } = {
    current: null,
  };
  let appliedTags: string[] | null = null;
  hooks?.onLinkStart?.(linkId);
  try {
    // A failed or slow AI counts as an empty answer, so the rules still run.
    const rawText = await raceWithAbortTimeout(
      (async () => {
        const sampling = await resolveDeterministicSampling(lm);
        const created = await lm.create({
          ...NANO_AVAILABILITY_OPTIONS,
          ...sampling,
          signal: controller.signal,
          initialPrompts: buildTaggingInitialPrompts(existingTags),
        });
        if (controller.signal.aborted) {
          created.destroy();
          throw new Error('Auto-tag timed out');
        }
        sessionHolder.current = created;
        return created.prompt(
          buildLinkPromptPayload(targetLink, collectionName),
          {
            responseConstraint: AUTO_TAG_RESPONSE_CONSTRAINT,
            signal: controller.signal,
          },
        );
      })(),
      controller,
      timeoutMs,
    ).catch(() => '');

    const aiTags = parseAutoTagResponse(rawText, collectionName);
    const tags =
      aiTags.length > 0
        ? aiTags
        : ruleTagsFor(targetLink, collectionName, existingTags);
    if (tags.length === 0) return null;

    const updated = await stashRepo.applyAutoTagsIfEligible(linkId, tags);
    appliedTags = updated ? updated.tags : null;
    return appliedTags;
  } catch {
    return null;
  } finally {
    controller.abort();
    sessionHolder.current?.destroy();
    hooks?.onLinkEnd?.(linkId, appliedTags);
  }
}

/**
 * Trigger B — On-demand batch sweep using one base LanguageModel session cloned
 * per eligible link for fast, isolated tagging with clean abort support.
 */
export async function runBatchAutoTagSweep(
  options: BatchAutoTagOptions = {},
): Promise<AutoTagSweepResult> {
  const { collectionId, signal, onProgress, onLinkStart, onLinkEnd } = options;

  const engine = options.engine ?? (await resolveAutoTagEngine());
  const lm = getLanguageModel();
  if (engine === 'rules' || !lm) return runRuleAutoTagSweep(options);

  const snapshot = await stashRepo.getSnapshot();
  const eligible = filterEligibleLinks(snapshot.links, collectionId);
  if (eligible.length === 0) {
    return { status: 'completed', tagged: 0, skipped: 0, total: 0 };
  }

  const collectionNameById = new Map(
    snapshot.collections.map((c) => [c.id, c.name]),
  );
  const existingTags = extractTopExistingTags(snapshot.links, 50);

  let baseSession: LanguageModelSession | null = null;
  let tagged = 0;
  let skipped = 0;

  try {
    try {
      const sampling = await resolveDeterministicSampling(lm);
      baseSession = await lm.create({
        ...NANO_AVAILABILITY_OPTIONS,
        ...sampling,
        signal,
        initialPrompts: buildTaggingInitialPrompts(existingTags),
      });
    } catch {
      // The AI cannot start: the rules tag the whole list (or stop on cancel).
      return await runRuleAutoTagSweep(options);
    }

    for (let i = 0; i < eligible.length; i++) {
      if (signal?.aborted) {
        return {
          status: 'canceled',
          tagged,
          skipped,
          total: eligible.length,
        };
      }

      const link = eligible[i];
      if (!link) continue;

      onProgress?.({ current: i + 1, total: eligible.length, tagged });

      const collectionName = collectionNameById.get(link.collectionId) ?? '';
      let itemSession: LanguageModelSession | null = null;
      let isClone = false;
      let appliedTags: string[] | null = null;
      onLinkStart?.(link.id);

      try {
        let rawText = '';
        try {
          if (typeof baseSession.clone === 'function') {
            itemSession = await baseSession.clone({ signal });
            isClone = true;
          } else {
            itemSession = baseSession;
          }
          rawText = await itemSession.prompt(
            buildLinkPromptPayload(link, collectionName),
            {
              responseConstraint: AUTO_TAG_RESPONSE_CONSTRAINT,
              signal,
            },
          );
        } catch {
          // The AI failed on this link: the rules below tag it.
        }

        if (signal?.aborted) {
          return {
            status: 'canceled',
            tagged,
            skipped,
            total: eligible.length,
          };
        }

        const aiTags = parseAutoTagResponse(rawText, collectionName);
        const tags =
          aiTags.length > 0
            ? aiTags
            : ruleTagsFor(link, collectionName, existingTags);
        if (tags.length === 0) {
          skipped += 1;
          continue;
        }

        const updated = await stashRepo.applyAutoTagsIfEligible(link.id, tags);
        if (updated) {
          appliedTags = updated.tags;
          tagged += 1;
        } else {
          skipped += 1;
        }
      } catch {
        if (signal?.aborted) {
          return {
            status: 'canceled',
            tagged,
            skipped,
            total: eligible.length,
          };
        }
        skipped += 1;
      } finally {
        if (isClone) {
          itemSession?.destroy();
        }
        onLinkEnd?.(link.id, appliedTags);
      }
    }

    return {
      status: signal?.aborted ? 'canceled' : 'completed',
      tagged,
      skipped,
      total: eligible.length,
    };
  } catch {
    return {
      status: signal?.aborted ? 'canceled' : 'error',
      tagged,
      skipped,
      total: eligible.length,
    };
  } finally {
    baseSession?.destroy();
  }
}

/** Batch Auto-Tag with rules only: instant, no model, same result shape. */
async function runRuleAutoTagSweep(
  options: BatchAutoTagOptions,
): Promise<AutoTagSweepResult> {
  const { collectionId, signal, onProgress, onLinkStart, onLinkEnd } = options;
  const snapshot = await stashRepo.getSnapshot();
  const eligible = filterEligibleLinks(snapshot.links, collectionId);
  const collectionNameById = new Map(
    snapshot.collections.map((c) => [c.id, c.name]),
  );
  const ownTags = extractTopExistingTags(snapshot.links, 50);
  let tagged = 0;
  let skipped = 0;

  for (let i = 0; i < eligible.length; i++) {
    if (signal?.aborted) {
      return { status: 'canceled', tagged, skipped, total: eligible.length };
    }
    const link = eligible[i];
    if (!link) continue;
    onProgress?.({ current: i + 1, total: eligible.length, tagged });

    const tags = ruleTagsFor(
      link,
      collectionNameById.get(link.collectionId) ?? '',
      ownTags,
    );
    if (tags.length === 0) {
      skipped += 1;
      continue;
    }
    let applied: string[] | null = null;
    onLinkStart?.(link.id);
    try {
      const updated = await stashRepo.applyAutoTagsIfEligible(link.id, tags);
      applied = updated ? updated.tags : null;
      if (applied) tagged += 1;
      else skipped += 1;
    } catch {
      skipped += 1;
    } finally {
      onLinkEnd?.(link.id, applied);
    }
  }

  return { status: 'completed', tagged, skipped, total: eligible.length };
}

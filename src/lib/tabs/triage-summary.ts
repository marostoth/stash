export interface TriageApplyCounts {
  movedCount: number;
  deletedCount: number;
  skippedDuplicates: number;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/** The toast text after "Apply" in Auto-Categorize. */
export function describeTriageResult({
  movedCount,
  deletedCount,
  skippedDuplicates,
}: TriageApplyCounts): { tone: 'success' | 'info'; message: string } {
  const kept =
    skippedDuplicates > 0
      ? ` (${plural(skippedDuplicates, 'duplicate')} kept)`
      : '';
  if (movedCount > 0 && deletedCount > 0) {
    return {
      tone: 'success',
      message: `Categorized ${plural(movedCount, 'link')} · deleted ${deletedCount}${kept}`,
    };
  }
  if (movedCount > 0) {
    return {
      tone: 'success',
      message: `Categorized ${plural(movedCount, 'link')}${kept}`,
    };
  }
  if (deletedCount > 0) {
    return {
      tone: 'success',
      message: `Deleted ${plural(deletedCount, 'link')} from session`,
    };
  }
  if (skippedDuplicates > 0) {
    return {
      tone: 'info',
      message: `${plural(skippedDuplicates, 'link')} already existed in the destination collection.`,
    };
  }
  return { tone: 'info', message: 'No links were changed.' };
}

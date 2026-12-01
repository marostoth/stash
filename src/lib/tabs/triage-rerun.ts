/** The session and AI setting that an Auto-Categorize run used. */
export interface TriageRunKey {
  collectionId: string;
  aiOn: boolean;
}

export interface TriageRunInput {
  last: TriageRunKey | null;
  next: TriageRunKey;
  /** The last run was cancelled (React dev mode mounts twice and cancels). */
  lastRunCancelled: boolean;
  /** The user changed a row (destination, delete mark, or Apply to All). */
  rowsEdited: boolean;
}

/**
 * - `run`: analyze the session (again).
 * - `skip`: keep the current rows.
 * - `offer`: the AI setting changed, but the user already edited rows. Keep
 *   their edits and let them choose "Run again".
 */
export type TriageRunDecision = 'run' | 'skip' | 'offer';

export function decideTriageRun({
  last,
  next,
  lastRunCancelled,
  rowsEdited,
}: TriageRunInput): TriageRunDecision {
  if (lastRunCancelled || !last || last.collectionId !== next.collectionId) {
    return 'run';
  }
  if (last.aiOn === next.aiOn) return 'skip';
  return rowsEdited ? 'offer' : 'run';
}

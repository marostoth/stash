import { describe, expect, it } from 'vitest';
import { decideTriageRun } from '@/lib/tabs/triage-rerun';
import { describeTriageResult } from '@/lib/tabs/triage-summary';

const aiOff = { collectionId: 'col-1', aiOn: false };
const aiOn = { collectionId: 'col-1', aiOn: true };

describe('decideTriageRun', () => {
  it('runs the first time and for a new session', () => {
    const base = { lastRunCancelled: false, rowsEdited: false };
    expect(decideTriageRun({ ...base, last: null, next: aiOff })).toBe('run');
    expect(
      decideTriageRun({
        ...base,
        last: aiOff,
        next: { collectionId: 'col-2', aiOn: false },
      }),
    ).toBe('run');
  });

  it('keeps the rows for the same session and AI setting', () => {
    expect(
      decideTriageRun({
        last: aiOff,
        next: aiOff,
        lastRunCancelled: false,
        rowsEdited: true,
      }),
    ).toBe('skip');
  });

  it('runs again after a cancelled run', () => {
    expect(
      decideTriageRun({
        last: aiOff,
        next: aiOff,
        lastRunCancelled: true,
        rowsEdited: false,
      }),
    ).toBe('run');
  });

  it('runs again when the AI setting changes and no row was edited', () => {
    expect(
      decideTriageRun({
        last: aiOff,
        next: aiOn,
        lastRunCancelled: false,
        rowsEdited: false,
      }),
    ).toBe('run');
  });

  it('keeps edited rows and offers "Run again" when the AI setting changes', () => {
    expect(
      decideTriageRun({
        last: aiOff,
        next: aiOn,
        lastRunCancelled: false,
        rowsEdited: true,
      }),
    ).toBe('offer');
  });
});

describe('describeTriageResult', () => {
  it('writes the same messages as before', () => {
    expect(
      describeTriageResult({
        movedCount: 2,
        deletedCount: 1,
        skippedDuplicates: 1,
      }),
    ).toEqual({
      tone: 'success',
      message: 'Categorized 2 links · deleted 1 (1 duplicate kept)',
    });
    expect(
      describeTriageResult({
        movedCount: 0,
        deletedCount: 1,
        skippedDuplicates: 0,
      }),
    ).toEqual({ tone: 'success', message: 'Deleted 1 link from session' });
    expect(
      describeTriageResult({
        movedCount: 0,
        deletedCount: 0,
        skippedDuplicates: 0,
      }),
    ).toEqual({ tone: 'info', message: 'No links were changed.' });
  });
});

# 0006 Scripts first, AI optional

Status: accepted
Date: 2026-12-01
Kind: product
Replaces: none

## Context
Written down on 2026-12-03 from Milestones K and L in the archived [plan](../archive/kickoff/PLAN.md) and the last commit before the move (`13c5a29`). Chrome's
built-in AI needs a strong computer. Waiting for it made price capture slow.

## Decision
- Every daily feature works fully and fast without AI. Smart Reorganize is the one feature that needs AI.
- One switch (`enableOnDeviceAi`) controls all AI. It is **off** by default. Only the user's own click turns it on.
- AI runs on the device only. Saving a link never waits for it. If it is missing or fails, the script result is used.
- Every AI session is closed after use.
- Order for choosing a collection:
  1. The user's rules.
  2. Library memory (the same site is already mostly in one collection, or the name matches).
  3. The AI, if it is on.
  4. A word match with saved links ("Best guess").
  With AI on, the AI chooses before the word match.

## Consequences
Easier: Stash works on any computer, and prices and tags appear at once.
Harder: each AI feature needs a script version too.

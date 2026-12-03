# 0011 Every feature can be found without a secret move

Status: accepted
Date: 2026-11-30
Kind: product
Replaces: none

## Context
Written down on 2026-12-03 from Milestones E to G in the archived [plan](../archive/kickoff/PLAN.md). Many features were hidden behind hover,
right-click or keys.

## Decision
- Every feature has a button, a menu item, a place in Chrome, or an automatic cue. Arrow-key movement and Esc are the only keyboard-only features.
- The words for features (name, summary, where to find it, keys) have one home in code: `src/lib/discovery/feature-catalog.ts`. Tooltips, the tour, tips, What's New and the Shortcuts page read from it. Tests check it.
- A change to a screen updates the catalog in the same change.
- [features.md](../features.md) is the map for planning work. The catalog is the text that users see.

## Consequences
Easier: new users find things, and help text stays true.
Harder: each new feature needs a catalog entry.

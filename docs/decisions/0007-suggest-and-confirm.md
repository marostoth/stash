# 0007 Suggest a place, then the user confirms

Status: accepted
Date: 2026-11-25
Kind: product
Replaces: none

## Context
Written down on 2026-12-03 from `SPEC.md` section 2. A link that lands in an unexpected collection feels lost.

## Decision
- In the Side Panel, Stash picks a suggested collection first, and the user saves it or changes it.
- Auto-Categorize on a session shows one review window for all links. Nothing moves before the user accepts.
- Two fast paths save at once, because the user asked for speed: the `Alt+Shift+D` shortcut and right-click "Stash this link". They use a matching rule, else the collection named Inbox, else the first collection.
- Tags may be added without asking (a setting, on by default). They never move a link.

## Consequences
Easier: users trust where links go.
Harder: a fully automatic sorter would need a new decision.

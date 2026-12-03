# 0009 Themes are data, and screens use tokens only

Status: accepted
Date: 2026-12-01
Kind: technical
Replaces: none

## Context
Written down on 2026-12-03. Themes as tokens date from 2026-11-25. The fixed text sizes, heights, corners, focus ring and contrast
date from 2026-12-01 (Milestones I and J in the archived [plan](../archive/kickoff/PLAN.md)). Measured reason: 15 font sizes and 9 button heights, with no system ([audit](../archive/kickoff/UI-AUDIT.md)).

## Decision
- A theme is plain data (JSON): colours, corners and fonts. It is applied as CSS variables on the page.
- Screens use token names, never raw values. The list is in [the UI guide](../ui.md).
- Users can make, import and export their own themes.
- Fonts are inside the extension, so Stash looks the same on every computer.
- Text reaches a contrast of 4.5 : 1 in every built-in theme. A test holds this.

## Consequences
Easier: 12 themes and user themes work on every screen without extra code.
Harder: a one-off size or colour is not allowed.

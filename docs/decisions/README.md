# Decisions

A decision is a short note about one big choice and the reason for it. Product choices
("the app is a desktop web app, not an extension") and technical choices ("React for the UI")
both live here. Write one when a choice is hard to undo, touches many files, or sets a rule
("we never do X").

Rules:
- One decision per file: `NNNN-short-name.md`. Numbers go up by 1; never reuse one.
- Never edit an accepted decision to change it. Write a new one that replaces it, and set the
  old one's status to `replaced by NNNN`. Small fixes (a typo, a broken link) are fine.
- When one is replaced, follow "Decisions and retiring old ones" in `constitution.md`.
- The folder is the index: file names say the number and the title. No separate list.
- Keep each one to one or two pages, in the standard sections below (Context, Decision, Consequences), as in Michael Nygard's ADR format.

Statuses: `proposed` (waiting on the owner), `accepted`, `replaced by NNNN`.

## Template

```md
# NNNN Title

Status: accepted
Date: YYYY-MM-DD
Kind: product | technical
Replaces: NNNN (or "none")

## Context
What problem do we have? What did we know then? Who asked (the owner's words or a link)?

## Decision
What do we do? Plain, short sentences.

## Consequences
What gets easier? What gets harder? What would make us revisit this?
```

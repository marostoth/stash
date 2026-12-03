# 0002 Everything stays on the device

Status: accepted
Date: 2026-11-25
Kind: product
Replaces: none

## Context
Written down on 2026-12-03 from the old rules file (section 1), `SPEC.md` and `PRIVACY.md`. Stash is a
public, free extension. People trust it with their whole bookmark library.

## Decision
- No server, no accounts, no sign-in, no tracking and no analytics.
- The library stays in the browser on the user's device.
- The only web requests go from the browser straight to sites the user has saved: site icons, and (only when the user turns them on or starts them) Visual Previews and the Library Health Check. Cookies are not sent with previews and health checks.
- The user can export the whole library at any time.

## Consequences
Easier: privacy is simple to explain, and there is nothing to host or pay for.
Harder: no sync between computers, except by backup file.
Sending data to another app (the Trace idea, row 1 in [ideas](../ideas.md)) would change this rule. It needs a new
decision first, and an update to `PRIVACY.md` and the store privacy answers in the same change.

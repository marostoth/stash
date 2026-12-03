# Stash — Product

What the product is today, in one or two pages.
This page is kept current: when a decision changes the product, this page changes in the same edit.
Details live in specs and decisions; this page links to them and does not repeat them.
Last checked: 2026-12-03.

## What it is
Stash is a free Chrome extension for people who save many links and keep many tabs open.
It replaces the New Tab page with a visual board of link collections, and adds a Side Panel for saving a page while browsing.
It solves two problems: bookmarks that nobody finds again, and too many open tabs.

## What it is NOT
- Not a cloud service. No server, no accounts, no sync, no tracking. (2026-11-25, [decision 0002](decisions/0002-local-first-no-server.md))
- Not ADOS (also called Life OS), and not Trace. Those are other apps. Their features do not belong here. (2026-11-25, owner confirmed on 2026-12-03 that Trace and ADOS are two different things, [decision 0003](decisions/0003-scope-stash-only.md))
- Not an AI product. AI is an optional extra that runs on the device. (2026-12-01, [decision 0006](decisions/0006-script-first-ai-optional.md))
- Not a website. The web preview is a test tool for developers. (2026-11-30)
- Not connected to any other app today. Sending data to Trace is an open idea, not built. (2026-12-03, row 1 in [ideas](ideas.md))

## Form and platform
A Chrome extension (Manifest V3). The stack is [decision 0001](decisions/0001-tech-stack.md).
It is listed publicly on the Chrome Web Store (id `dplechafagddelmdjcgliojekehbdkdc`). The store text is in [STORE_LISTING.md](../STORE_LISTING.md) and the privacy text in [PRIVACY.md](../PRIVACY.md).

## Design principles
- **Everything stays on the device** (2026-11-25, [0002](decisions/0002-local-first-no-server.md)): the user owns the library.
- **Stash only** (2026-11-25, [0003](decisions/0003-scope-stash-only.md)): no features from other apps.
- **Never lose data** (2026-11-25 and 2026-11-30, [0004](decisions/0004-local-storage-one-repository.md) and [0005](decisions/0005-old-data-keeps-working.md)): one storage layer, Undo, and old backups still load.
- **Scripts first, AI optional** (2026-12-01, [0006](decisions/0006-script-first-ai-optional.md)): fast on any computer.
- **Suggest, then confirm** (2026-11-25, [0007](decisions/0007-suggest-and-confirm.md)): links do not land in surprising places.
- **Ask for permissions only when needed** (2026-11-25, [0008](decisions/0008-ask-for-permissions-when-needed.md)).
- **Themes are data** (2026-12-01, [0009](decisions/0009-themes-are-data.md)): screens use tokens only.
- **Calm by default** (2026-11-30, [0010](decisions/0010-calm-by-default.md)): quiet motion, sound off.
- **Every feature can be found** (2026-11-30, [0011](decisions/0011-every-feature-can-be-found.md)).

## Related projects
- **Trace:** another app of the owner. Stash may send data to it later (row 1 in [ideas](ideas.md)).
- **ADOS (Life OS):** another app of the owner. An optional bridge is parked (row 2 in [ideas](ideas.md)).

## Main parts today
Built before specs existed; the history is in the archived [plan](archive/kickoff/PLAN.md). The full list is in [features.md](features.md).
- **The board** (New Tab): Spaces, collections, link cards, search and filters, Grid and Details views.
- **Tabs and sessions:** the Open Tabs rail, Save Session, Wake Up.
- **Notes:** note cards, card notes and the Notes Space.
- **Shopping:** prices, quantities, totals and lists.
- **Side Panel and Chrome:** Quick Stash, address bar search, right-click saving.
- **Library:** backup, import, rules, tags, health check, duplicates, Recently Deleted.
- **Look and feel:** themes, backdrops, motion and sounds.

## Open questions
- What exactly will Stash send to Trace, when, and who starts it? (2026-12-03, row 1 in [ideas](ideas.md))

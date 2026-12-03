# 0005 Old libraries and old backups keep working

Status: accepted
Date: 2026-11-30
Kind: technical
Replaces: none

## Context
Written down on 2026-12-03. The backup format dates from 2026-11-25. Version 1.30.0 added upgrade tests with
real data shapes from versions 1.0.0 to 1.29.2.

## Decision
- The backup file says `app: "stash"` and `schemaVersion: 1`. Import checks both before it changes anything.
- Every item has a fixed id, and every date is ISO-8601 text.
- New fields are optional, so old backups still load. Old fields that the app no longer uses stay readable.
- A change of shape raises the storage version, with a tested upgrade. Links are at version 2. All other keys are at version 1.
- Import offers Merge or Replace. Replace warns when the file looks cut short.
- Deletes have Undo and stay in Recently Deleted for 7 days (at most 200 entries).
- A backup holds Spaces, collections, links, rules, settings and custom themes. It does not hold Recently Deleted, custom sounds, wallpaper, page previews, the open Space or tour progress.

## Consequences
Easier: users can always go back to an old file.
Harder: fields can be added, but hardly ever removed or renamed.

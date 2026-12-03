# 0008 Ask for permissions only when needed

Status: accepted
Date: 2026-11-25
Kind: product
Replaces: none

## Context
Written down on 2026-12-03 from `SPEC.md` section 5, `BLUEPRINT.md` section 1 and `wxt.config.ts`. Scary install warnings
drive people away, and the Chrome Web Store checks each permission.

## Decision
- Asked at install: `storage`, `unlimitedStorage`, `tabs`, `tabGroups`, `sidePanel`, `contextMenus`.
- Asked only when the user clicks a feature that needs it: `bookmarks` (import), `scripting` (read a product page), and access to web pages (Visual Previews, Library Health Check, product details).
- A new permission needs a reason in `PRIVACY.md` and `STORE_LISTING.md` in the same change.

## Consequences
Easier: a short install warning and simple store reviews.
Harder: a feature may need one extra click the first time.

# Spec template

File name: `specs/NNN-short-kebab-name.md` (numbers go up by 1; never reuse one).
Statuses: `draft` → `approved` → `built`, or `dropped` (with one line on why), or `replaced by NNN`.
When the docs check says a spec is too long, split the feature into two specs.
A built spec is history: never rewritten. A newer spec that changes its rule says so in its header.

---

# Spec NNN — [Plain-English title]

- **Status:** `draft`
- **Date:** YYYY-MM-DD (approved: YYYY-MM-DD, built: YYYY-MM-DD)
- **Area:** [one area: a heading in `docs/features.md`]
- **Follows decisions:** [links to the decisions this spec relies on, or "none"]
- **Closes ideas:** [idea numbers from `docs/ideas.md`, or "none"]
- **Changes the rules of:** [older spec numbers, or "none"]
- **Planned size:** [N] sessions: the time this is worth, agreed at approval (the time-box in `constitution.md`). When built, add "actual: N".

## Before approval
- **Owner's answers:** each design question asked, and the owner's answer, one line each.
- **Assumed:** each choice the agent made without asking, one line each (or "nothing").
- **Clashes:** with the core principles in `constitution.md`, then `docs/product.md` ("What it is NOT"), the accepted decisions, `docs/retired.md` and `docs/features.md` (or "No clashes").
- Anything not settled yet is written `[Open: the question]`. The docs check fails on an `approved` spec that still has one.

## 0. Already exists?
- Searched: `docs/features.md` (with "Also called"), `specs/` (newest first), `docs/ideas.md`, unmerged branches, the code. Name the words searched, including other names for the thing.
- Found: [nothing | what exists, with links]. If something exists, say how this spec extends it.

## 1. Goal (1–2 sentences)
What the owner or user can do once this is built, and why it matters.

## 2. Out of scope
- Extras we are deliberately NOT building in this spec.

## 3. Why these numbers *(only if this spec adds or changes domain numbers)*
- Each number with a tag: `S` (sourced), `E` (estimated) or `G` (guess), and a source or reason.
- Missing or paywalled sources asked from the owner.

## 4. Data changes
- New saved fields, files, or a `schemaVersion` change (if any).

## 4b. Screens *(only if this spec adds or changes a screen)*
- Which screen (a row in `docs/ui.md`; a new screen adds its row) and how the user gets there.
- A rough sketch of each screen in boxes, phone width first:
  ```text
  [ Title                ]
  [ Search........ ] [+] 
  [ item          ›      ]
  ```
- Kit components used, and any new one (why the kit and our own lack it).
- Empty, loading and error states: the exact words.

## 5. Acceptance checks (automated tests; for core logic, written before the code)
Each check is one plain sentence in the Given / When / Then form
(https://martinfowler.com/bliki/GivenWhenThen.html): **Given** how things start, **when** one
thing happens, **then** what must be true. One check becomes one automated test.
- [ ] Normal case: Given [how things start], when [one action], then [the expected result].
- [ ] Edge case or failure recovery: Given ..., when ..., then ....

## 6. Owner walkthrough (how you try it yourself)
- [ ] Step-by-step actions and what "working" looks like.
- [ ] For screens: screenshots at desktop and phone width, including the empty and error states.

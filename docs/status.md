# Status

The front page: where the project is and what comes next.
Update it at every approve, build and session end. Short rows only; details live in specs.
Finished items move to `docs/archive/YYYY-MM-DD/status.md` at each tidy-up.
Last update: 2026-12-03.

## Handoff (rewritten at the end of every session; read first)
- **Done:** Step 1 (take stock) and step 2 (tidy up, branch `setup/tidy-up`) of the move to project template 1.12.
- **Half-done:** The move. Step 3 (switch on) is not started. The old rules file `AGENTS.md` still applies, but where it disagrees with `docs/`, `docs/` wins. Its links to `SPEC.md` and `PLAN.md` now mean `docs/archive/kickoff/`.
- **Next:** After the owner says **merge** for step 2, start step 3 from `master`, using the answers below and the template's `First Message.md`, part B.

## Now

| | |
| --- | --- |
| **Version** | 1.35.0 in `package.json` (plus Milestone L and two fixes). The last tagged release is v1.30.0 (2026-11-30). |
| **Working on** | Moving the project to the template, step 2 of 3 (2026-12-03) |
| **Waiting on you** | Review and **merge** step 2. Tell us which version is live in the store (not checked). |
| **Last real-world check** | none yet, after spec 000 (the docs check counts specs built after it) |
| **Last tidy-up** | 2026-12-03 |

## Owner's answers for step 3 (2026-12-03)
They move into `AGENTS.md` and the checks in step 3; then this section goes.
1. Trace and ADOS are two different things.
2. The main branch keeps the name `master`. The template's rules about `main` mean `master` here.
3. Full Project mode, with CI (GitHub runs the checks on each pull request).
4. Pure data files and test files are exempt from the 500-line limit. Note the date in the check.
5. Contrast is checked by the existing test `src/lib/themes/contrast.test.ts` (12 themes), inside `check`. The docs check does not repeat it.
6. New tunable numbers go in `src/config/`. Old ones move there only when they are touched.
7. The promo video stays next, and gets a spec first.
8. The note about Python commands that hang on this computer moves from the AI tool's memory to "Pitfalls" in `AGENTS.md`.

## Next, in order
1. Step 3 of the move: rules and checks — added 2026-12-03
2. Store promo video [idea 3] — added 2026-11-30

## Still to check in Chrome
- Warm Paper (light) and Gruvbox Warm (sharp corners) after the calm board change — added 2026-12-01
- The AI features with AI on, on a computer that has Gemini Nano: Auto-Categorize, price capture, Smart Reorganize — added 2026-12-01
- The hand checks in [TESTING.md](../TESTING.md) before the next store release — added 2026-11-30

## Done in this version
- 2026-12-01 — AI chooses before word guesses, and edits in the Auto-Categorize window are kept (`13c5a29`)
- 2026-12-01 — Auto-Categorize works without AI (Milestone L)
- 2026-12-01 — Scripts first, AI optional (Milestone K), version 1.35.0

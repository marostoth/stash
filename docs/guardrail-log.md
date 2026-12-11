# Guardrail log

One line each time a guardrail acts, newest last, so the "template health" review
(`docs/reviews.md`) can count what the rules really do. The format lives here, so writing a line
needs no other file: `- YYYY-MM-DD | guardrail | result | what happened, in a few words`.
- **Result:** `caught` (it stopped, changed or added something: a refused push, a parked idea, a
  booked swing, a spec cut at its time-box, a cap set, a review with a must or should fix,
  ending with where its findings went: `ideas 27–29`, `spec 12` or `fixed`);
  `clean` (it ran when due and found nothing); `skipped` (the owner went past it: a review
  skipped, a time-box extended, a swing started early, a force-push said yes to).
- **Guardrail:** one of these names, so lines can be counted: docs check, push guard, review: NAME
  (for example "review: backup test"), look before you build, one spec at a time, idea parked, big
  swing, time-box, spending cap, backup push, live data, add-on check, secret, stop and ask, rule
  yes, fast lane, template update, template health. A guardrail not on the list gets a short new name.

The hooks add their own lines when they refuse a commit or a push; commit those with the next
commit. The agent adds the rest, in the same change as the work. Passes are not logged. Old lines
move to `docs/archive/YYYY-MM-DD/guardrail-log.md` at each tidy-up.

- 2026-12-05 | template update | clean | 1.15 to 1.26
- 2026-12-05 | template update | clean | 1.26 to 1.27
- 2026-12-05 | review: UX audit | caught | 1 broken, 9 quick wins, 1 spec, 3 later
- 2026-12-05 | template update | clean | 1.27 to 1.28
- 2026-12-05 | template update | clean | 1.28 to 1.29
- 2026-12-07 | review: check for updates | caught | no holes; 3 licences outside the list need the owner's yes; fixed: the owner said yes
- 2026-12-07 | review: backup test | clean | backup of 2026-12-03 restored in full in a test copy, 18 ms
- 2026-12-07 | rule yes | caught | the owner asked: handoff in the same pull request as the work
- 2026-12-07 | push guard | caught | a push was stopped: the check failed
- 2026-12-07 | push guard | caught | a push was stopped: the check failed
- 2026-12-07 | template update | clean | 1.29 to 1.30
- 2026-12-07 | add-on check | caught | the owner said yes to 3 licences outside the list: lightningcss, tslib, graceful-fs
- 2026-12-07 | fast lane | caught | Auto-Tag speed needs a new storage step, past 3 files; moved to its own batch (idea 44)
- 2026-12-07 | template update | clean | 1.30 to 1.31
- 2026-12-07 | review: security review | caught | 0 must, 3 should, 1 could; fixed S1 and S2; ideas 49 and 50
- 2026-12-10 | fast lane | caught | batch C needs 5 code files, past 3; split into C1 (idea 33) and C2 (idea 36)
- 2026-12-10 | template update | clean | 1.31 to 1.34
- 2026-12-11 | template update | clean | 1.34 to 1.35
- 2026-12-11 | look before you build | caught | the arrow spotlight and the skipped drag Tab stop already existed; spec 002 extends them
- 2026-12-11 | rule yes | caught | docs/ui.md: one Tab stop per card became one for the board, after the owner's yes
- 2026-12-11 | look before you build | caught | the storage moves and the bulk bar's "Move to..." already existed; spec 003 reuses them
- 2026-12-11 | rule yes | caught | docs/ui.md: every drag has a keyboard way and a click way, after the owner's yes
- 2026-12-11 | lint | caught | a src/lib test used screen code, and a second getCollections; both fixed
- 2026-12-11 | add-on check | clean | @dnd-kit/dom 0.5.3: MIT, 2026-10-31, same maintainer, already installed
- 2026-12-11 | idea parked | caught | Alt+Left on a card blocks Chrome Back: idea 51

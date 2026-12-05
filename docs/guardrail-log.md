# Guardrail log

One line each time a guardrail acts, newest last, so the "template health" review can count what
the rules really do. Format, results and names: "Template health" in `docs/reviews.md`.
The hooks add their own lines when they refuse a commit or a push; commit those with the next
commit. The agent adds the rest, in the same change as the work. Old lines move to
`docs/archive/YYYY-MM-DD/guardrail-log.md` at each tidy-up.

- 2026-12-05 | template update | clean | 1.15 to 1.26

# Reviews

The menu of checks the owner can ask for by name, and the go-live list.
Say the phrase in quotes; the agent runs that review and reports in the format at the end.
"Automatic" means it runs without being asked; every review can also be asked for at any time.
Or just say **"let's audit"**: the agent shows this menu, numbered, recommends one or two for now
(following "Suggested order" below), and you pick by number.

## The menu

| Say | What it checks | When |
| --- | --- | --- |
| **"Check it against the spec"** | Does the build do every acceptance check and walkthrough step in the spec, and nothing the spec rules out? | Automatic before a spec is set to `built`. |
| **"Fresh eyes on spec NNN"** or **"fresh eyes on the build"** | A new session with no chat history reads only the files. Two lists: against the spec and `docs/product.md`; against `constitution.md`, `AGENTS.md` and the decisions. | Offered for big or risky specs (`constitution.md`, workflow step 4). |
| **"Code review"** | Bugs, unclear code, copies of the same logic, things built "for later" that no spec needs, missing tests, and the code rules in `constitution.md` and lint (config, file sizes, the UI uses the core). If the AI tool has its own review command, the agent uses it and reports in this format. | About every 5 built specs, at the tidy-up. On request after a big spec. |
| **"Security review"** | The OWASP Top 10:2025 (https://top10.owasp.org/2025/0x00_2025-Introduction/), the industry list of the most common web app risks, one by one for this app. A risk that cannot apply says why in one line. Plus secrets in files, and what personal data is stored, why, and how users delete or download it. | Part of the launch review. Also when a spec adds sign-in, user data, payments or a new outside service, and otherwise every 3 months. |
| **"Screen review"** | `docs/ui.md` (kit and tokens, words, states, phone and desktop width), and accessibility to WCAG 2.2 level AA (https://www.w3.org/TR/WCAG22/), the standard for accessible web pages: the smoke test's scan (axe), plus what a scan cannot see, checked by hand. On the real build with real-sized data, as in "UX audit" (below). Screenshots as evidence. | The docs check covers raw colours and contrast on every commit. The full review after a big screen change, once it has settled. |
| **"Check for updates"** | Add-ons that are out of date, have known holes, or no longer pass the add-on check in `constitution.md` (the OpenSSF guide: no longer looked after, or a licence that changed). For each big update: what changes and how much work it is. | Monthly. Dependabot alerts warn on their own in between (on from kickoff). |
| **"Speed check"** | Measured, never guessed: web pages against Google's Core Web Vitals (https://web.dev/vitals/), at phone and desktop width, naming the tool and what it can and cannot measure. Also slow database queries and large downloads. Numbers before and after any fix. | After a big screen change, once it has settled, or when something feels slow. |
| **"Health check"** | Rules added or changed since the last tidy-up, each with its date and source, for the owner to keep or drop. Contradictions: `AGENTS.md`, `docs/product.md`, `docs/status.md` and `docs/features.md` against the latest decisions and built specs, and the feature map against the code. Stale ideas. Rules no longer followed, no longer wanted, now enforced by a check, or now done by the model unprompted (shown by a run without the rule that behaves the same, never assumed): propose to retire or merge them. | Automatic as step 1 of the tidy-up every 5 built specs, and when the project moves to a newer model: its "Last run" cell names the model it ran on, and the first session on a newer one sets "Next due" to today. At least every 3 months, so a quiet stretch with no tidy-up still gets one. On request after a long break. |
| **"Still worth it?"** | Direction, not code: is the project still heading where the owner wants? The agent prepares one short screen: the specs built since the last check (planned and actual size), what real use showed (the real-world log), and the top of "Next". Then it asks, one at a time: is "What it is" in `docs/product.md` still what you want? Is the top of "Next" still the most useful thing? Is anything no longer worth finishing, or worth cutting down? Time already spent is never a reason on its own to go on. Any change to `docs/product.md`, "Next" or `docs/ideas.md` needs the owner's yes, as usual. | Every 5 built specs, right after the real-world check (`constitution.md`). On request after a long break. |
| **"Backup test"** | Only for a project that keeps saved data (a database, saved files, or data kept in the browser). A backup counts only once a restore has worked (NCSC: https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security/backing-up-your-data; CISA: https://www.cisa.gov/back-business-data): restore the newest backup or export into a separate copy, never over the real data, and show that it holds what it should and how long the restore took. No backup or export at all is a must-fix finding. | Every 3 months, after a spec that changes how data is saved (a `schemaVersion` raise), and in the launch review. A project with no saved data writes "not needed: no saved data" in its row. |
| **"Launch review"** | Which items of "Before going live" (below) are done, plus a security review, a screen review and a backup test. | When the owner says **go live**, or a spec would let people other than the owner use the app. Again before each big release. |
| **"UX audit"** | The agent uses the running app like a demanding new user and critiques the whole product and its UX, with standard expert methods (a cognitive walkthrough and the 10 usability heuristics): friction, clunky routes to a feature, weak buttons and controls, confusing flows, slowness, styling that costs a lot for little value, gaps, and new feature ideas. **"Re-check the UX audit"** checks the fixed findings again, before and after. Steps and report in "UX audit" (below). | About every 5 built specs, at the tidy-up, before going live, or when the app feels clunky. The re-check after the kept findings are fixed. |
| **"Template health"** | How well the template's own guardrails work here, measured from `docs/guardrail-log.md`: which ones catch things, which never fire (candidates to cut), and which keep being skipped (too annoying, or in the wrong place). It ends with one question: does working this way feel right? It proposes changes and makes none. Steps and report in "Template health" (below). | Monthly. Across several projects when the owner names them. |

## Suggested order
A common-sense order, not an industry rule: fix what is broken, then polish, then measure. The agent
proposes reviews in this order, skipping ones that are recent and still true, and departs from it
only with a one-line reason.
1. **Check it against the spec, and fresh eyes:** does it work at all? These run with every spec anyway.
2. **Still worth it?:** settle the direction before spending time on anything below.
3. **Security review and backup test:** close real risks, and make sure saved data can come back.
4. **Code review and health check:** clean the base before building more on it. The health check
   moves to first when rules were added since the last tidy-up.
5. **UX audit:** find what is clunky; its fixes often change screens.
6. **Screen review and speed check:** measure once the screens have settled, so the work is not
   done twice.
7. **Launch review:** last, right before others use the app.

"Check for updates" and "template health" can run at any time.

The first reply of every session names the reviews that are due (the "Reviews" table in
`docs/status.md`). Before starting a new spec, the agent raises each overdue review and recommends running it first, in the order above. It never
blocks the work: the owner decides. If the owner skips one, the agent adds "skipped YYYY-MM-DD" to
its "Last run" cell, and it stays due, so it is raised again before the next spec.

## How every review is done
- The format and depth are fixed. Words like "thorough", "deep", "critical" or "urgent" change
  nothing. To go further, name another review or a narrower part ("security review of sign-in").
- A review only reads, runs and reports. It changes nothing but its own row in the "Reviews" table
  of `docs/status.md` (the date it ran, and when it is next due, from the "When" column) and its
  one line in `docs/guardrail-log.md`. The owner picks what to fix; a fix is a Fast Lane change or
  a spec. After the owner's answer, every finding not fixed now and not dropped becomes a `later`
  row in `docs/ideas.md`, so it never lives only in a chat or a handoff.
- Never "no problems found" without the list of what was checked.
- A review that skips a part its row asks for (it did not finish, left out part of the code or app,
  or did not run a named tool) writes "partial YYYY-MM-DD" in its "Last run" cell, names the gaps
  under "Not checked", and stays due, like a skipped one.

## Report format
1. **Scope:** what was checked and how (files, screens, commands, tools).
2. **Findings**, most serious first, in three groups:
   - **Must fix:** something breaks, data can be lost, or private data can leak.
   - **Should fix:** works, but will cause trouble later or confuses users.
   - **Could fix:** small polish.
   Each finding is one line: what, where (file, screen or page), the evidence (test output, a
   screenshot, a measured number, a line of code) and the suggested fix.
3. **Not checked:** what was left out, and why.
4. **Verdict** in one line: "OK to go on" or "fix the must-fix items first".

## UX audit
The other reviews ask "is it built right?". This one asks "is it the right thing, and is it nice
to use?". It may question the owner's own choices (a rule in `docs/ui.md`, a decision, a feature),
because that is its job.
- **Use the running app** like a demanding new user, at the sizes people use it (a web page: phone
  and desktop width; a browser extension: its own panels), with browser tools or a headless browser
  such as Playwright. Use the real build when a tool can open it (Playwright can load an unpacked
  Chrome extension: https://playwright.dev/docs/chrome-extensions). If only a stand-in runs (a
  preview with fake data), say so in "Scope" and list what it cannot show under "Not checked".
  Never from the code alone: if no tool can open the app, say so in one line and stop. Best in a
  fresh session, with no chat history, like a new user.
- **Cold first, then everything.** Knowing only the first lines of `docs/product.md`, do the one to
  three main jobs a user comes for. Then reach and use every row of `docs/features.md`. The report
  counts them ("reached 24 of 61 rows") and lists the rows not reached under "Not checked".
- **Methods:** a cognitive walkthrough (https://www.nngroup.com/articles/cognitive-walkthroughs/)
  and the 10 usability heuristics (https://www.nngroup.com/articles/ten-usability-heuristics/),
  naming the heuristic each problem breaks. Two more lenses: the cost of looks (a style that costs a lot for little value: report the cost and a plainer option, and
  leave the taste to the owner); gaps and ideas that fit "What it is" in `docs/product.md` (an idea
  that needs a paid service says so, with a rough cost). Slowness you notice is a finding;
  measuring it is the speed check's job.
- **Match with open work.** Before the report, compare each finding with what is already open
  (the handoff and "Next" in `docs/status.md`, `docs/ideas.md`) and with recent fixes in the same
  place (the git log). Mark it **new**, **already open** (name the item) or **came back** (name the
  fix that did not hold).
- **Rate:** a problem gets a severity from 0 to 4
  (https://www.nngroup.com/papers/heuristic/severityrating.html), an idea a value (High, Medium or
  Low), and every finding an effort: Small (a Fast Lane fix), Medium (one spec) or Large (several
  specs or a new decision). Severity or value against effort is an impact-effort matrix
  (https://www.nngroup.com/articles/prioritization-matrices/).
- Watching real people use the app is the gold standard, and the agent cannot do it: every report
  says so under "Not checked".

**Its report** uses the report format above, with these groups instead of must, should and could:
**Broken** (a bug found on the way, first), **Quick wins** (severity 2 to 4, or a high or medium
value idea, with small effort), **Worth a spec** (severity 3 or 4, or a high value idea, with
medium or large effort), **Maybe later** (the rest). Each finding is one line: what, where (the
screen and the route to it), the heuristic it breaks, the evidence (a screenshot saved at the width
it names, a step count, a measured time), severity or value, effort, its mark (new, already open or
came back), and the suggested change. A finding that would change a
rule in `docs/ui.md`, a decision or `docs/product.md` names it. The verdict names the three changes
to make first. The report and its screenshots are saved as a frozen record in
`docs/archive/YYYY-MM-DD/ux-audit/`, the only thing it writes before the owner's answer. Then one
question: which findings to keep. Only after the owner's answer, each kept finding becomes a row
in `docs/ideas.md` (answer `later`, "Where": a link to the record); nothing else changes. Each is
later built as a Fast Lane fix or a spec, as usual.

**Re-check** ("re-check the UX audit"), when the kept findings are fixed: the agent repeats only
their steps, takes the same screenshots, and shows each before and after side by side, marked
fixed, better or still there. It changes nothing.

## Template health
Do the template's rules catch real mistakes? Measured from the log, not from memory.

**The log.** `docs/guardrail-log.md` gets one line each time a guardrail acts. Its line format,
results and guardrail names are at the top of that file.

**Steps.**
1. **Gather.** This project's log and its archived copies (`docs/archive/*/guardrail-log.md`). If
   the owner names other projects (folders or GitHub repos), read their logs too, and write
   nothing there. A rule cannot fire before the template version that added it (`CHANGELOG.md`
   in the template). A log under a month old gives early signs only: say so.
2. **Count** for each guardrail: caught, clean and skipped, and the date it last acted.
3. **Report** in the report format above, with these groups instead of must, should and could:
   - **Working:** guardrails that caught things, each with its count and one real example.
   - **Never fires:** no line in the last 3 months, or since the rule was added: a candidate to cut
     or merge (Google's SRE book puts monitoring rules used less than once a quarter up for removal:
     https://sre.google/sre-book/monitoring-distributed-systems/). A guard against a rare, costly
     mistake (a leaked secret, live data, a force-push, a lost backup) is meant to be quiet: keep it.
   - **Keeps getting skipped:** skipped more often than it caught, or 3 times in a row. An alert
     people learn to ignore protects nobody (the same SRE chapter: "every page should be
     actionable"). Suggest a softer rule, a better moment, or a check in its place.
   - **Gaps:** mistakes that no guardrail caught (the Pitfalls in `AGENTS.md`, fix commits, notes
     in the handoff), each a candidate for a new guardrail. Ask also: what must this project learn
     from outside itself (a newer template version, a new model, a warning about an add-on), and
     what tells it? "Nothing, someone must remember" is a gap.
   - **Not checked:** how it feels to work this way, and anything that acted but was not logged.
4. **Proposals**, one line each: keep, change, cut or add, with why. It changes nothing. A shared
   rule changes in the template, with the owner's yes, and reaches projects by an update; a rule
   for one project goes through "Rules need a clear yes" (`constitution.md`).
5. **One question:** "Does working with the template feel right? Yes, or what bugs you?" Its line
   in the log keeps the answer: `template health | caught` (proposals made) or `clean` (none),
   then the owner's answer in a few words.

## Before going live
Nothing here is needed while the project is in development. The launch review reports which items
are done. The missing ones become one spec (`go-live`), built like any other; when it is built,
write the launch date in `docs/status.md`.

1. **Error alerts.** Sentry's free plan, so errors arrive by email instead of going unseen. The owner
   creates the account (about 10 minutes); the agent adds the SDK (Laravel: `sentry/sentry-laravel`;
   React: `@sentry/react`) and keeps the key in `.env`. One test error proves it works.
2. **Undo a bad release.** Write the steps in `docs/architecture.md` (a Small Tool: in `README.md`)
   under "Roll back", and try them once. Netlify: publish the last good deploy from the Deploys list.
   Laravel Cloud: redeploy the last good commit (or use its rollback, where offered). Rolling back
   code does not roll back the database. From the launch on, each release gets a version tag on
   `main` (`v1.2.0`) and three plain lines for users (GitHub release notes, or the store's "What's
   new"); roll back to the last good tag. Write these release steps there too.
3. **Backups, only if the app has a server database.** Turn on the database's automatic backups
   (Laravel Cloud) and restore one once, to prove it works (the backup test). A browser-only app
   instead tests its export and import of saved data once (the backup test does this too).
4. **Security basics.** Dependabot alerts and security updates are on for the repo (since kickoff).
   Two-step login (2FA) is on for every account the app uses: GitHub, the host, Sentry, the store.
   Every paid service or API has a monthly spending limit or alert (set when it was added; the
   review checks each one is still there). If the app has sign-in, it uses
   the stack's built-in authentication (Laravel: the starter kit or Filament), never a home-made one.
   The agent never holds the keys to live data: building and testing use a separate test copy, and
   the live database's keys live only on the host.
5. **Privacy (UK), only if the app stores other people's data.** A short privacy page in plain words:
   what is stored, why, how long, and who to contact. Users can download their data and delete their
   account (and its data) themselves. The owner checks on the ICO website whether the data
   protection fee applies. A browser extension in the Chrome Web Store needs a privacy policy and
   the "Privacy practices" form if it handles any user data, even data kept only on the device; the
   form, the policy and what the extension does must match.
6. **Licence, only if the code goes public.** A private repo needs none. Before making it public,
   the owner picks: MIT (anyone may reuse it) or no licence (nobody may).

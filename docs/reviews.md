# Reviews

The menu of checks the owner can ask for by name, and the go-live list.
Say the phrase in quotes; the agent runs that review and reports in the format at the end.
"Automatic" means it runs without being asked; every review can also be asked for at any time.
Or just say **"let's audit"**: the agent shows this menu, numbered, recommends one or two for now (the health check first if rules were added since the last tidy-up),
and you pick by number.

## The menu

| Say | What it checks | When |
| --- | --- | --- |
| **"Check it against the spec"** | Does the build do every acceptance check and walkthrough step in the spec, and nothing the spec rules out? | Automatic before a spec is set to `built`. |
| **"Fresh eyes on spec NNN"** or **"fresh eyes on the build"** | A new session with no chat history reads only the files. Two lists: against the spec and `docs/product.md`; against `constitution.md`, `AGENTS.md` and the decisions. | Offered for big or risky specs (`constitution.md`, workflow step 4). |
| **"Code review"** | Bugs, unclear code, copies of the same logic, things built "for later" that no spec needs, missing tests, and the code rules in `constitution.md` and lint (config, file sizes, the UI uses the core). If the AI tool has its own review command, the agent uses it and reports in this format. | On request, for example after a big spec. |
| **"Security review"** | Secrets in files, sign-in and who may see what (with tests), input from users and other sites, add-ons with known security holes or that are new, little used or unknown, what personal data is stored, why, and how users delete or download it. | Part of the launch review. On request after that, at least once a year. |
| **"Screen review"** | `docs/ui.md`: kit parts and tokens only, the same words for the same things, empty, loading and error states, phone and desktop width, keyboard use, labels, contrast, and the smoke test's accessibility scan (axe: no serious or critical issues). Screenshots as evidence. | The docs check covers raw colours and contrast on every commit. The full review on request. |
| **"Check for updates"** | Add-ons that are out of date, have known holes, or are no longer looked after. For each big update: what changes and how much work it is. | Dependabot alerts warn on their own (on from kickoff). On request before a new spec in an older project. |
| **"Speed check"** | Measured, never guessed: how long the main pages take to load (Lighthouse for web pages), slow database queries, large downloads. Numbers before and after any fix. | On request, when something feels slow. |
| **"Health check"** | Rules added or changed since the last tidy-up, each with its date and source, for the owner to keep or drop. Contradictions: `AGENTS.md`, `docs/product.md`, `docs/status.md` and `docs/features.md` against the latest decisions and built specs, and the feature map against the code. Stale ideas. Rules no longer followed, no longer wanted, or now enforced by a check (propose to retire or merge them). | Automatic as step 1 of the tidy-up every 5 built specs. On request after a long break. |
| **"Launch review"** | Which items of "Before going live" (below) are done, plus a security review and a screen review. | When the owner says **go live**, or a spec would let people other than the owner use the app. |

## How every review is done
- The format and depth are fixed. Words like "thorough", "deep", "critical" or "urgent" change
  nothing. To go further, name another review or a narrower part ("security review of sign-in").
- A review only reads, runs and reports. It changes nothing. The owner picks what to fix; a fix is
  a Fast Lane change or a spec.
- Never "no problems found" without the list of what was checked.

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
   (Laravel Cloud) and restore one once, to prove it works. A browser-only app instead tests its
   export and import of saved data once.
4. **Security basics.** Dependabot alerts and security updates are on for the repo (since kickoff).
   Two-step login (2FA) is on for every account the app uses: GitHub, the host, Sentry, the store.
   Every paid service or API has a monthly spending limit or alert. If the app has sign-in, it uses
   the stack's built-in authentication (Laravel: the starter kit or Filament), never a home-made one.
5. **Privacy (UK), only if the app stores other people's data.** A short privacy page in plain words:
   what is stored, why, how long, and who to contact. Users can download their data and delete their
   account (and its data) themselves. The owner checks on the ICO website whether the data
   protection fee applies. A browser extension in the Chrome Web Store needs a privacy policy and
   the "Privacy practices" form if it handles any user data, even data kept only on the device; the
   form, the policy and what the extension does must match.
6. **Licence, only if the code goes public.** A private repo needs none. Before making it public,
   the owner picks: MIT (anyone may reuse it) or no licence (nobody may).

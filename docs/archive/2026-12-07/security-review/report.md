# Security review — 2026-12-07

Frozen record (`docs/reviews.md`, "Security review"). Branch `master` at `20e9d87`, with pull
requests 22 and 23 still open.

## 1. Scope
- **How:** the code read file by file where each risk lives; searches over `src/` for unsafe HTML,
  `eval`, links, network calls and message handlers; the manifest in `wxt.config.ts`; `pnpm audit`;
  a pattern scan of every tracked file and of the git history for keys and tokens; the GitHub
  security settings of the repository (`gh api`); `PRIVACY.md`.
- **The list:** the OWASP Top 10:2025 (https://top10.owasp.org/2025/0x00_2025-Introduction/), read
  on 2026-12-07, one by one below. Then secrets in files and personal data.

## 2. Findings

### Must fix
None.

### Should fix
| # | What, where | Evidence | Suggested fix |
| --- | --- | --- | --- |
| S1 | "Replace All" import deletes the whole library with no safety copy and no Undo. The AI audit card tells users to import an AI-edited file with Replace All. OWASP A08 / A06 | `src/lib/storage/backup-ops.ts` lines 58–60 build the new library from the file alone; `src/components/settings/backup-import-panel.tsx` lines 121–150 report skipped items, but items the file left out are gone | Before Replace All, keep a copy of the current library (download it, or keep it for Undo) and say so |
| S2 | Visual Previews (off by default, opt-in) takes a screenshot of every page the user opens, not only saved links. It skips incognito, sign-in, checkout and password-manager pages, but not, for example, a webmail inbox or a bank's account page. `PRIVACY.md` says only "cached page thumbnails". Personal data | `src/entrypoints/background.ts` lines 30–35 call `scheduleTabScreenshotCapture` for every finished active tab; `src/lib/previews/worker-capture.ts` lines 75–112 do not check that the page is saved; filter in `src/lib/previews/capture-guard.ts` | Capture only pages saved in Stash, or say plainly in the setting and in `PRIVACY.md` that every opened page is captured |
| S3 | GitHub secret scanning and push protection are off. The repository is public. OWASP A03 | `gh api repos/marostoth/stash`: `secret_scanning: disabled` | The owner turns on Secret Protection in the repository's GitHub settings (free for public repositories) |

### Could fix
| # | What, where | Evidence | Suggested fix |
| --- | --- | --- | --- |
| C1 | CI add-on actions are pinned by version tag, not by commit hash, so a moved tag could change what runs. OWASP A03 | `.github/workflows/check.yml`: `actions/checkout@v7`, `pnpm/action-setup@v6`, `actions/setup-node@v7`. The job can only read the code (`permissions: contents: read`) | Pin each action to a commit hash; Dependabot keeps them current |

### The ten risks, one by one
- **A01 Broken Access Control:** checked. No accounts and no server. No content scripts, no
  `externally_connectable`, no web-accessible files, so web pages cannot message the extension. The
  two message handlers (`background.ts`, `scanner.ts`) check the message type and shape. Bookmarks,
  scripting and all-site access are optional and asked for at the user's click.
- **A02 Security Misconfiguration:** checked. The manifest keeps Chrome's default MV3 content
  security policy (no `eval`, no remote code). No `innerHTML`, `dangerouslySetInnerHTML`, `eval` or
  `new Function` in `src/`.
- **A03 Software Supply Chain Failures:** `pnpm audit`: no known vulnerabilities. Lockfile in git.
  Dependabot alerts and security updates are on. CI reads only. Findings S3 and C1.
- **A04 Cryptographic Failures:** does not apply in the usual way: Stash stores no passwords, keys
  or tokens and does no cryptography. Data stays in Chrome's local storage, protected by the
  computer's user account like every extension's data.
- **A05 Injection:** checked. Every link on screen and every note link goes through `toSafeHref`
  (`http`/`https` only); tabs open only `http`/`https` (`isStashableUrl`); backup import refuses
  other URLs (`bundle-parsers.ts` line 232); favicons refuse SVG and script URLs; bookmark files are
  read without the DOM; React escapes all text.
- **A06 Insecure Design:** page text can try to steer Chrome's built-in AI, but its answers only
  suggest tags and prices, which are cleaned and capped (`sanitizeGeneratedTags`). Finding S1.
- **A07 Authentication Failures:** does not apply: no accounts, no sign-in, no server.
- **A08 Software or Data Integrity Failures:** checked. Backups are validated before a restore
  (`validateExportBundle`); updates come only through the Chrome Web Store; no remote code. Finding S1.
- **A09 Security Logging and Alerting Failures:** does not apply in the usual way: there is no
  server and nothing to watch. Failures are shown to the user as messages.
- **A10 Mishandling of Exceptional Conditions:** checked. Save and restore failures show a message;
  a crash screen offers a raw backup download (`error-boundary.tsx`); background jobs recover after
  a storage error (pull request 7). Silent failures are only in optional picture capture.

### Secrets in files
Checked: no keys or tokens in any tracked file or in the git history (patterns for Google, AWS,
OpenAI, GitHub and Slack keys, and private keys). `.env` is git-ignored and never committed.

### Personal data
- **What and where:** links, titles, notes, tags, prices, settings, own sounds and wallpapers, the
  7-day Recently Deleted bin, and, only with Visual Previews on, up to 200 page pictures. All only
  in this Chrome profile (`chrome.storage.local`, IndexedDB), as decision 0002 sets.
- **Why:** it is the product: the user's own saved links and notes.
- **Download:** JSON backup and HTML bookmarks file (Settings → Backup & Import).
- **Delete:** delete items, empty Recently Deleted, "Clear Cache" for pictures, or remove the
  extension. Requests to outside sites happen only on the user's choice (Health Check, Visual
  Previews, Detect Price), without cookies (`credentials: 'omit'`). The AI audit card has the user
  give the library to an outside AI (Gemini, Claude, ChatGPT) by hand; the card names them.

## 3. Not checked
- No scanning tool against the running extension, and no penetration test.
- Real Chrome: the permission prompts and the security policy at run time.
- The store's data-use answers against `PRIVACY.md`.
- Hostile pages against Chrome's built-in AI (no Gemini Nano here).
- The code inside the add-ons themselves (only `pnpm audit` and the add-on check).

## 4. Verdict
OK to go on. No must-fix items; S1 (Replace All without a safety copy) is the first to fix.

/*
 * Docs check. Runs in `pnpm check` and before every commit. It fails when:
 *  1. A phrase from docs/retired.md is in a living file (case ignored), unless the line ends with
 *     `<!-- retired-ok -->` (in code: a comment with `retired-ok`). Not living: docs/archive/,
 *     docs/decisions/, docs/retired.md, *-log.md, docs/research/, and built, replaced or dropped specs.
 *  2. A relative link in a living doc points to a missing file. A target must contain `.` or `/`.
 *  3. A doc is too long: constitution.md 150 lines, AGENTS.md 100, others 200. Skipped: built, replaced
 *     and dropped specs, docs/archive/, docs/research/, and files that say in their first 5 lines that
 *     a script makes them.
 *  4. A spec or decision has no valid `Status:` line.
 *  5. `[TBD` is left in AGENTS.md, docs/ui.md or a file in .githooks/, or `[Open:` in an approved spec.
 *  6. A built spec is not linked from docs/features.md, a `done` idea has no link, or a code path in
 *     docs/features.md does not exist.
 *  7. A file looks like it holds a secret, or `.env` is not git-ignored.
 *  8. A screen file (React, CSS, HTML) holds a raw colour, or a style that sets a named colour, unless
 *     the line has `ui-ok` and the reason. Skipped: the token file src/styles/globals.css. Our
 *     src/components/ui/ is hand-written, not generated, so it is checked too.
 *  9. Contrast: checked in all 12 themes by src/lib/themes/contrast.test.ts, not here
 *     (the owner's yes, 2026-12-03).
 * 10. The first line of AGENTS.md does not link constitution.md, or a rule line has no date.
 * It warns (never fails) about code files over 300 lines, without blank lines and comments. Lint
 * (biome.json) fails above 500. Pure data files and tests have no limit (the owner's yes, 2026-12-03).
 * It also warns, never fails, when the hooks are off in this copy of the project:
 * `git config core.hooksPath` is not `.githooks` (git never copies that setting with a clone, so a
 * new computer or a cloud session starts with no hooks). The warning gives the command that turns
 * them on: `git config core.hooksPath .githooks`. It is skipped when the `CI` environment variable
 * is set. An agent that sees it turns the hooks on and says so in its report.
 * It also prints `upkeep:` lines, never fails on them (skipped when `CI` is set): a "Next due" date
 * in the Reviews table of docs/status.md is past, or a "Last run" cell starts with "partial"; a
 * `review: NAME | caught` line in docs/guardrail-log.md does not say where its findings went ("idea", "spec" or "fixed"); the
 * Handoff's Half-done or Next line, or the "Working on" or "Waiting on you" row, names a pull
 * request (or its branch) that the main branch has merged; remote branches merged into origin/HEAD;
 * a newer template is out: the highest `vX.Y` tag of TEMPLATE_REPO is above the "Template version"
 * of constitution.md (number by number: 1.40 is above 1.9). It asks git at most once a day, with a
 * 5-second limit, and keeps the day and the answer in a file in the git folder (never committed).
 * Offline or without a sign-in it notes the day and prints nothing.
 * The other git lines read the last `git fetch`.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const TEMPLATE_REPO = 'https://github.com/marostoth/project-template';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const errors = [];
const fail = (rule, file, text) => errors.push(`[${rule}] ${file}: ${text}`);
const linesOf = (text) => text.replace(/\n$/, '').split('\n');

const TEXT_FILE =
  /\.(md|ts|tsx|js|mjs|css|html|json|ya?ml|txt|env)$|^\.[a-z]+$|hooks\//;
const texts = new Map();
for (const file of git('ls-files', '-co', '--exclude-standard').split('\n')) {
  if (TEXT_FILE.test(file) && existsSync(file)) {
    texts.set(file, readFileSync(file, 'utf8').replaceAll('\r\n', '\n'));
  }
}

const STATUS = /^[-*\s]*\**Status:\**\s*[*`]*(.+?)[*`]*\s*$/m;
const statusOf = (file) => STATUS.exec(texts.get(file) ?? '')?.[1] ?? '';
const isSpec = (file) => /^specs\/\d+.*\.md$/.test(file);
const isDecision = (file) => /^docs\/decisions\/\d+.*\.md$/.test(file);
const isFinished = (file) =>
  isSpec(file) && /^(built|dropped|replaced)/.test(statusOf(file));
const isLiving = (file) =>
  !/^docs\/(archive|decisions|research)\/|^docs\/retired\.md$|-log\.md$/.test(
    file,
  ) && !isFinished(file);

// 1. Retired words
const retired = linesOf(texts.get('docs/retired.md') ?? '')
  .map((line) => /^\| ([^|]+?) \|/.exec(line)?.[1])
  .filter((word) => word && word !== 'Retired phrase' && !/^-+$/.test(word));
for (const [file, text] of texts) {
  if (!isLiving(file)) continue;
  for (const [i, line] of linesOf(text).entries()) {
    if (line.includes('retired-ok')) continue;
    for (const word of retired) {
      if (line.toLowerCase().includes(word.toLowerCase())) {
        fail(1, `${file}:${i + 1}`, `retired words "${word}"`);
      }
    }
  }
}

for (const [file, text] of texts) {
  if (!file.endsWith('.md') || file.startsWith('docs/archive/')) continue;
  const lines = linesOf(text);

  // 2. Links
  if (isLiving(file) || isDecision(file)) {
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const path = decodeURI(target.split('#')[0]);
      if (!/[./]/.test(path) || /^[a-z]+:/i.test(path)) continue;
      if (!existsSync(join(dirname(file), path))) {
        fail(2, file, `broken link ${target}`);
      }
    }
  }

  // 3. Size
  const limit = { 'constitution.md': 150, 'AGENTS.md': 100 }[file] ?? 200;
  const generated = /generated by|made by a script/i.test(
    lines.slice(0, 5).join('\n'),
  );
  const skipSize =
    isFinished(file) || generated || file.startsWith('docs/research/');
  if (!skipSize && lines.length > limit) {
    fail(3, file, `${lines.length} lines, the limit is ${limit}`);
  }

  // 4. Status
  const note = '(\\s*[(,—-].*)?$';
  if (isSpec(file)) {
    const valid = new RegExp(
      `^(draft|approved|built|dropped|replaced by (spec )?\\d+)\\b[\`*]*${note}`,
    );
    if (!valid.test(statusOf(file))) fail(4, file, 'no valid status');
    if (/^approved/.test(statusOf(file)) && text.includes('[Open:')) {
      fail(5, file, 'an approved spec still has an open point');
    }
    const features = texts.get('docs/features.md') ?? '';
    if (
      /^built/.test(statusOf(file)) &&
      !features.includes(file.split('/')[1])
    ) {
      fail(6, file, 'a built spec is not linked from docs/features.md');
    }
  }
  if (isDecision(file)) {
    const valid = new RegExp(
      `^(proposed|accepted|replaced by (decision )?\\d+)\\b[\`*]*${note}`,
    );
    if (!valid.test(statusOf(file))) fail(4, file, 'no valid status');
  }
}

// 5. Placeholders
for (const [file, text] of texts) {
  if (!/^(AGENTS\.md$|docs\/ui\.md$|\.githooks\/)/.test(file)) continue;
  if (text.includes('[TBD')) fail(5, file, '[TBD is left');
}

// 6. Ideas and code paths
for (const line of linesOf(texts.get('docs/ideas.md') ?? '')) {
  if (/^\|.*\| *done *\|/.test(line) && !/\]\(/.test(line)) {
    fail(6, 'docs/ideas.md', `a done idea has no link: ${line.slice(0, 50)}`);
  }
}
const CODE_PATH = /`((?:src|scripts|preview-web|public)\/[^`\s]*)`/g;
for (const [, path] of (texts.get('docs/features.md') ?? '').matchAll(
  CODE_PATH,
)) {
  if (!existsSync(path)) fail(6, 'docs/features.md', `no such path ${path}`);
}

// 7. Secrets
const SECRET =
  /-----BEGIN [A-Z ]*PRIVATE KEY|\b(sk-[\w-]{20,}|gh[pousr]_\w{30,}|github_pat_\w{30,}|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|xox[abprs]-[\w-]{10,})|\b(password|api_?key|secret|token)\b["']?\s*[:=]\s*["'][^"'\s]{8,}["']|^\s*\w*(PASSWORD|API_?KEY|SECRET|TOKEN)=\S{4,}/im;
for (const [file, text] of texts) {
  const at = SECRET.exec(text);
  if (at) {
    const line = linesOf(text.slice(0, at.index)).length;
    fail(7, `${file}:${line}`, 'looks like a secret');
  }
}
try {
  git('check-ignore', '-q', '.env');
} catch {
  fail(7, '.gitignore', '.env is not git-ignored');
}

// 8. Colours
const RAW_COLOUR =
  /(?<![&\w])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b|\b(?:rgba?|hsla?|oklch)\(/i;
const NAMED_STYLE =
  /(?:color|background|fill|stroke)\w*:\s*['"]?(?:white|black|red|green|blue|gr[ae]y|yellow|orange|purple|pink)\b/i;
for (const [file, text] of texts) {
  const isScreen =
    /^(src|preview-web)\/.*\.(tsx|css|html)$/.test(file) &&
    !/\.test\.tsx$/.test(file) &&
    file !== 'src/styles/globals.css';
  if (!isScreen) continue;
  for (const [i, line] of linesOf(text).entries()) {
    if (line.includes('ui-ok')) continue;
    if (RAW_COLOUR.test(line) || NAMED_STYLE.test(line)) {
      fail(8, `${file}:${i + 1}`, `raw colour: ${line.trim().slice(0, 70)}`);
    }
  }
}

// 10. AGENTS.md
const agents = linesOf(texts.get('AGENTS.md') ?? '');
if (!agents[0]?.includes('](constitution.md)')) {
  fail(10, 'AGENTS.md', 'the first line does not link constitution.md');
}
let section = '';
for (const line of agents) {
  if (line.startsWith('## ')) section = line;
  const isRule = /^## (Project rules|Pitfalls)/.test(section);
  const placeholder = /^- [([].*[)\]]$/.test(line);
  if (isRule && line.startsWith('- ') && !placeholder) {
    if (!/\d{4}-\d{2}-\d{2}/.test(line)) {
      fail(10, 'AGENTS.md', `a rule has no date: ${line.slice(0, 60)}`);
    }
  }
}

// Warnings and the real-world counter
const long = [...texts]
  .filter(([f]) => /^(src|scripts|preview-web)\/.*\.(tsx?|mjs|css)$/.test(f))
  .filter(([f]) => !/\.test\.tsx?$|feature-catalog\.ts$/.test(f))
  .map(([f, text]) => {
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '').split('\n');
    return [f, code.filter((l) => l.trim() && !/^\s*\/\//.test(l)).length];
  })
  .filter(([, count]) => count > 300)
  .sort((a, b) => b[1] - a[1]);
for (const [file, count] of long) {
  console.log(`warning: ${file} has ${count} lines of code`);
}
const last = Number(
  /Last real-world check.*?after spec (\d+)/.exec(
    texts.get('docs/status.md') ?? '',
  )?.[1] ?? 0,
);
const built = [...texts.keys()].filter(
  (f) =>
    isSpec(f) && /^built/.test(statusOf(f)) && Number(/\d+/.exec(f)) > last,
).length;
console.log(
  `${built} specs built since the last real-world check${built >= 5 ? ': time for a real-world check' : ''}`,
);
if (!process.env.CI) {
  let hooksPath = '';
  try {
    hooksPath = git('config', 'core.hooksPath').trim();
  } catch {
    // Not set: git exits with 1, so the hooks are off.
  }
  if (hooksPath !== '.githooks') {
    console.log(
      'warning: the git hooks are off in this copy. Turn them on: git config core.hooksPath .githooks',
    );
  }
  for (const line of upkeep()) console.log(`upkeep: ${line}`);
}

// Upkeep: chores nobody else would notice. Printed only, never a failure.
function upkeep() {
  const out = [];
  const today = new Date().toISOString().slice(0, 10);
  const status = linesOf(texts.get('docs/status.md') ?? '');
  const reviewsAt = status.findIndex((l) => l.startsWith('## Reviews'));
  for (const line of reviewsAt < 0 ? [] : status.slice(reviewsAt)) {
    const cells = line.split('|').map((c) => c.trim());
    const due = /^(\d{4}-\d{2}-\d{2})/.exec(cells[3] ?? '')?.[1];
    if (due && due < today) out.push(`${cells[1]} is overdue (due ${due})`);
    if (/^partial\b/i.test(cells[2] ?? '')) {
      out.push(`${cells[1]} is partial (${cells[2]}): it stays due`);
    }
  }
  for (const line of linesOf(texts.get('docs/guardrail-log.md') ?? '')) {
    const m =
      /^- (\d{4}-\d{2}-\d{2}) \| (review: [^|]+?) \| caught \|(.*)$/.exec(line);
    if (m && !/idea|spec|fixed/i.test(m[3])) {
      out.push(
        `${m[2]} (${m[1]}): the log line does not say where its findings went`,
      );
    }
  }
  const template = newerTemplate(today);
  if (template) out.push(template);
  let head = '';
  try {
    head = git('rev-parse', '--abbrev-ref', 'origin/HEAD').trim();
  } catch {
    return [
      ...out,
      'origin/HEAD is missing. Set it: git remote set-head origin --auto',
    ];
  }
  const merged = [];
  for (const subject of git('log', '--format=%s', head).split('\n')) {
    const m =
      /^Merge pull request #(\d+) from [^/]+\/(\S+)/.exec(subject) ??
      /\(#(\d+)\)$/.exec(subject);
    if (m) merged.push({ number: m[1], branch: m[2] });
  }
  const watched = status.filter((l) =>
    /^- \*\*(Half-done|Next):\*\*|^\| \*\*(Working on|Waiting on you)\*\* \|/.test(
      l,
    ),
  );
  for (const { number, branch } of merged) {
    const pr = new RegExp(
      `#${number}\\b|\\bPR ${number}\\b|pull request ${number}\\b`,
      'i',
    );
    if (watched.some((l) => pr.test(l) || (branch && l.includes(branch)))) {
      out.push(
        `docs/status.md still waits on pull request ${number}, which is merged`,
      );
    }
  }
  const main = head.replace(/^origin\//, '');
  const gone = git('branch', '-r', '--merged', head)
    .split('\n')
    .map((b) => b.trim())
    .filter(
      (b) => b && !b.includes('->') && b !== head && b !== `origin/${main}`,
    );
  if (gone.length > 0) {
    out.push(`${gone.length} merged branch(es) to delete: ${gone.join(', ')}`);
  }
  return out;
}

// True when version a is above version b, number by number.
function isAbove(a, b) {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

// "template X.Y is out" when the template has a newer version tag; asks git once a day.
function newerTemplate(today) {
  const ours = /Template version: (\d+(?:\.\d+)*)/.exec(
    texts.get('constitution.md') ?? '',
  )?.[1];
  if (!ours) return '';
  const file = join(
    git('rev-parse', '--git-common-dir').trim(),
    'template-check',
  );
  let [day, latest = ''] = existsSync(file)
    ? readFileSync(file, 'utf8').split('\n')
    : [];
  if (day !== today) {
    latest = '';
    try {
      const tags = execFileSync(
        'git',
        ['ls-remote', '--tags', '--refs', TEMPLATE_REPO, 'refs/tags/v*'],
        {
          encoding: 'utf8',
          timeout: 5000,
          stdio: ['ignore', 'pipe', 'ignore'],
          env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
        },
      );
      for (const m of tags.matchAll(/refs\/tags\/v(\d+(?:\.\d+)*)$/gm)) {
        if (!latest || isAbove(m[1], latest)) latest = m[1];
      }
    } catch {
      // Offline, no sign-in or a wrong address: note the day, print nothing.
    }
    writeFileSync(file, `${today}\n${latest}\n`);
  }
  return latest && isAbove(latest, ours)
    ? `template ${latest} is out (this project is on ${ours}): say "update to the latest template"`
    : '';
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  console.error(`docs check: ${errors.length} problem(s)`);
  process.exit(1);
}
console.log('docs check: OK');

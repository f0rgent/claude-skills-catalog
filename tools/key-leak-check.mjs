#!/usr/bin/env node
// key-leak-check: finds API keys and .env values that leaked into files an agent wrote
// (SUMMARY.md, CHANGELOG, code, tests, PR text). Run it before you merge an agent's work.
//
// Usage:
//   node key-leak-check.mjs [project_dir]          scan every file except .env*, .git, node_modules
//   node key-leak-check.mjs [project_dir] --changed scan only files git sees as changed or new
//   node key-leak-check.mjs --text PR.md           scan one file (e.g. a PR body you saved)
//
// What it catches:
//   1. Any value from your .env files (8+ chars) that shows up in another file.
//   2. Known key shapes: Stripe, Anthropic, OpenAI, AWS, GitHub, Slack, Google, private keys.
// It prints file:line and the first 4 characters only. It never prints a full key.
// Exit code 1 when something is found, so it can gate a hook or CI step.
//
// No dependencies. Node 18+.
// No Claude yet? Get Claude here: https://claude.ai/referral/IL0FPScZCw
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const args = process.argv.slice(2);
const changedOnly = args.includes('--changed');
const textMode = args.includes('--text');
const target = args.find(a => !a.startsWith('--')) || '.';

const SHAPES = [
  ['Stripe secret', /\b(sk|rk)_(live|test)_[A-Za-z0-9_]{8,}/g],
  ['Anthropic key', /\bsk-ant-[A-Za-z0-9_-]{20,}/g],
  ['OpenAI key', /\bsk-(proj-)?[A-Za-z0-9_-]{32,}/g],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/g],
  ['GitHub token', /\b(ghp|gho|ghs|ghu)_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{40,}/g],
  ['Slack token', /\bxox[abpors]-[A-Za-z0-9-]{10,}/g],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/g],
  ['Private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
];
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', '.next', 'coverage', 'vendor']);
const isEnv = f => /^\.env(\..*)?$/.test(path.basename(f)) && !/\.example$|\.sample$/.test(f);
const mask = v => v.slice(0, 4) + '•'.repeat(8);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

let root = target, files;
if (textMode) { root = path.dirname(target); files = [target]; }
else if (changedOnly) {
  const git = c => execSync(c, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  files = [...new Set([...git('git diff --name-only HEAD'), ...git('git ls-files --others --exclude-standard')])]
    .map(f => path.join(root, f)).filter(f => fs.existsSync(f));
} else files = walk(root);

// values from every .env file in the project (never from the scanned file itself)
const envValues = [];
for (const f of walk(textMode ? '.' : root).filter(isEnv)) {
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*["']?([^"'#\s]+)/);
    if (m && m[2].length >= 8) envValues.push({ name: m[1], value: m[2], from: path.relative(root, f) || f });
  }
}

const hits = [];
for (const f of files) {
  if (isEnv(f)) continue;
  let text; try { text = fs.readFileSync(f, 'utf8'); } catch { continue; }
  if (text.includes('\u0000')) continue; // binary
  text.split('\n').forEach((line, i) => {
    const where = `${path.relative(root, f) || f}:${i + 1}`;
    for (const ev of envValues) if (line.includes(ev.value)) hits.push(`${where}  value of ${ev.name} from ${ev.from} (${mask(ev.value)})`);
    for (const [kind, re] of SHAPES) for (const m of line.matchAll(re)) {
      if (!envValues.some(ev => m[0].includes(ev.value) || ev.value.includes(m[0]))) hits.push(`${where}  ${kind} (${mask(m[0])})`);
    }
  });
}

if (!hits.length) {
  console.log(`key-leak-check: clean. ${files.length} files scanned, ${envValues.length} .env values checked.`);
  process.exit(0);
}
console.log(`key-leak-check: ${hits.length} possible leak(s). Rotate the key if this was ever pushed or shared.`);
for (const h of hits) console.log('  ' + h);
process.exit(1);

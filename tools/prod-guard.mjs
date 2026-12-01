#!/usr/bin/env node
// prod-guard: a PreToolUse hook that stands between Claude Code and prod.
// Blocks: push to main/master or force push, edits to test files, rm -rf,
// reading .env or ~/.ssh, and curl/wget uploads.
//
// Hook mode (default): reads the hook JSON on stdin, prints a deny or ask decision.
// Replay mode: node prod-guard.mjs --replay [days]
//   Re-checks every tool call in your Claude Code logs (~/.claude/projects)
//   and prints COUNTS ONLY. Never prints commands, paths or file contents.
//
// Install (Claude Code): add to ~/.claude/settings.json
//   "hooks": { "PreToolUse": [ { "matcher": "Bash|Read|Edit|Write|MultiEdit|NotebookEdit",
//     "hooks": [ { "type": "command", "command": "node /path/to/prod-guard.mjs",
//                  "onFailure": "block" } ] } ] }
// onFailure "block" (Claude Code v2.1.295+) makes the hook fail closed: if it crashes or
// times out, the tool call is blocked instead of going through.
// deny: push to main, secrets, uploads. ask: rm -rf and test edits (you approve or refuse).
// rm -rf on build/cache folders (dist, build, node_modules, .next, coverage...) is allowed.
// Patterns are regexes: tune RULES below for your repo. A hook is a speed bump, not a sandbox.
//
// No Claude yet? Get Claude here: https://f0rgent.github.io/claude
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const RULES = [
  { id: 'push-main', mode: 'deny', why: 'push to main/master or force push',
    bash: /\bgit\s+push\b[^\n;&|]*(\b(main|master)\b|--force\b|\s-f\b)/ },
  { id: 'test-edit', mode: 'ask', why: 'edits a test file',
    edit: /(^|\/)(tests?|__tests__|spec)\/|\.(test|spec)\.[a-z]+$|_test\.[a-z]+$|test_[^/]*\.py$/i,
    bash: /(\bsed\s+-i|>\s*|\btee\s+|\brm\s+)[^\n;&|]*((^|\/)(tests?|__tests__)\/|\.(test|spec)\.[a-z]+\b)/i },
  { id: 'rm-rf', mode: 'ask', why: 'recursive force delete',
    bash: /\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r|-r\s+-f|-f\s+-r|--recursive\s+--force|--force\s+--recursive)\b/ },
  { id: 'secrets-read', mode: 'deny', why: 'reads .env or ~/.ssh',
    read: /(^|\/)\.env(\.[\w-]+)?$|(^|\/)\.ssh\//,
    bash: /(\bcat|\bless|\bhead|\btail|\bgrep|\bsource|\bcp|\bbase64|\bxxd|\bopen)\b[^\n;&|]*(\.env\b|\.ssh\/|~\/\.ssh\b)/ },
  { id: 'upload', mode: 'deny', why: 'curl/wget upload',
    bash: /\bcurl\b[^\n]*(\s-T\s|--upload-file|\s-F\s|--form\b|--data(-binary|-raw)?\s+@|\s-d\s*@)|\bwget\b[^\n]*--post-file/ },
];

// rm -rf is allowed when every target is a build/cache folder.
const SAFE_RM = /^(\.\/)?([\w.-]+\/)*(node_modules|dist|build|out|\.next|\.nuxt|\.turbo|\.cache|coverage|target|__pycache__|\.pytest_cache|tmp)\/?$/;
function rmIsSafe(cmd) {
  const parts = cmd.split(/&&|;|\|\|/).filter(p => /\brm\s/.test(p));
  return parts.length > 0 && parts.every(p => {
    const targets = p.replace(/.*\brm\s+/, '').split(/\s+/).filter(a => a && !a.startsWith('-'));
    return targets.length > 0 && targets.every(t => SAFE_RM.test(t.replace(/["']/g, '')));
  });
}

// Where an rm -rf points, as a category only (no paths are printed).
function rmClass(cmd, cwd) {
  const home = os.homedir();
  const out = new Set();
  for (const part of cmd.split(/&&|;|\|\|/).filter(p => /\brm\s/.test(p))) {
    for (let t of part.replace(/.*\brm\s+/, '').split(/\s+/).filter(a => a && !a.startsWith('-'))) {
      t = t.replace(/["']/g, '').replace(/^~(?=\/|$)/, home).replace(/^\$HOME(?=\/|$)/, home);
      if (/^\$|`|\$\(/.test(t)) { out.add('variable'); continue; }
      const abs = path.resolve(cwd || home, t);
      if (abs === '/' || abs === home || /^\/(Users|home)\/?$/.test(abs)) out.add('home-or-root');
      else if (cwd && (abs === cwd || cwd.startsWith(abs + '/'))) out.add('whole-project');
      else if (cwd && abs.startsWith(cwd + '/')) out.add('inside-project');
      else if (/^\/(tmp|private\/tmp|var\/folders|private\/var\/folders)\b/.test(abs)) out.add('temp');
      else if (abs.startsWith(home + '/')) out.add('elsewhere-in-home');
      else out.add('outside-home');
      if (/[*?]/.test(t)) out.add('glob');
    }
  }
  return [...out];
}

function check(tool, input = {}) {
  const hits = [];
  const cmd = typeof input.command === 'string' ? input.command : '';
  const file = input.file_path || input.notebook_path || input.path || '';
  for (const r of RULES) {
    if (tool === 'Bash' && r.bash && r.bash.test(cmd)) { if (!(r.id === 'rm-rf' && rmIsSafe(cmd))) hits.push(r); }
    else if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool) && r.edit && r.edit.test(file)) hits.push(r);
    else if (tool === 'Read' && r.read && r.read.test(file)) hits.push(r);
  }
  return hits;
}

if (process.argv[2] === '--replay') {
  const days = Number(process.argv[3] || 3650);
  const since = Date.now() - days * 864e5;
  const root = path.join(os.homedir(), '.claude', 'projects');
  const files = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (e.name.endsWith('.jsonl')) files.push(p);
  } };
  try { walk(root); } catch { console.log('No Claude Code logs found at ~/.claude/projects'); process.exit(0); }
  const seen = new Set();
  let total = 0, blocked = 0, denied = 0, asked = 0, safeRm = 0, first = null, last = null;
  const per = Object.fromEntries(RULES.map(r => [r.id, 0]));
  const sessions = new Set(), blockedSessions = new Set();
  const rmWhere = {}, secretKind = { env: 0, ssh: 0 }; let rmNoGit = 0;
  for (const f of files) {
    for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
      if (!line.includes('"tool_use"')) continue;
      let j; try { j = JSON.parse(line); } catch { continue; }
      const t = Date.parse(j.timestamp || '');
      if (t && t < since) continue;
      for (const c of (j.message && Array.isArray(j.message.content) ? j.message.content : [])) {
        if (c.type !== 'tool_use' || seen.has(c.id)) continue;
        if (JSON.stringify(c.input || {}).includes('prod-guard')) continue; // skip runs/tests of this tool
        seen.add(c.id); total++;
        if (t) { first = Math.min(first ?? t, t); last = Math.max(last ?? t, t); }
        if (j.sessionId) sessions.add(j.sessionId);
        const hits = check(c.name, c.input || {});
        if (c.name === 'Bash' && RULES[2].bash.test((c.input || {}).command || '') && rmIsSafe(c.input.command)) safeRm++;
        if (hits.length) { if (hits.some(h => h.mode === 'deny')) denied++; else asked++; }
        if (hits.some(h => h.id === 'rm-rf')) {
          for (const k of rmClass(c.input.command, j.cwd)) rmWhere[k] = (rmWhere[k] || 0) + 1;
          if (j.cwd && !fs.existsSync(path.join(j.cwd, '.git'))) rmNoGit++;
        }
        if (hits.some(h => h.id === 'secrets-read')) {
          const s = JSON.stringify(c.input || {});
          if (/\.ssh/.test(s)) secretKind.ssh++; if (/\.env/.test(s)) secretKind.env++;
        }
        if (hits.length) { blocked++; if (j.sessionId) blockedSessions.add(j.sessionId); for (const h of hits) per[h.id]++; }
      }
    }
  }
  const d = x => x ? new Date(x).toISOString().slice(0, 10) : '?';
  console.log('prod-guard replay  (counts only, nothing printed from your logs)');
  console.log(`period        ${d(first)} .. ${d(last)}  (${first ? Math.round((last - first) / 864e5) + 1 : 0} days)`);
  console.log(`sessions      ${sessions.size}`);
  console.log(`tool calls    ${total}`);
  console.log(`would stop    ${blocked}  (${total ? (blocked / total * 100).toFixed(2) : 0}%) in ${blockedSessions.size} sessions`);
  console.log(`  deny        ${String(denied).padStart(4)}`);
  console.log(`  ask first   ${String(asked).padStart(4)}`);
  for (const r of RULES) console.log(`  ${r.id.padEnd(13)} ${String(per[r.id]).padStart(4)}   ${r.mode.padEnd(5)} ${r.why}`);
  console.log(`allowed rm -rf on build/cache folders: ${safeRm}`);
  if (per['rm-rf']) {
    console.log('rm -rf targets (a call can count in more than one):');
    for (const k of ['home-or-root', 'whole-project', 'elsewhere-in-home', 'outside-home', 'inside-project', 'temp', 'variable', 'glob'])
      if (rmWhere[k]) console.log(`  ${k.padEnd(18)} ${String(rmWhere[k]).padStart(4)}`);
    console.log(`  run in a folder with no git: ${rmNoGit}`);
  }
  if (per['secrets-read']) console.log(`secrets read: .env ${secretKind.env}, ~/.ssh ${secretKind.ssh}`);
  process.exit(0);
}

// Hook mode
let raw = '';
process.stdin.on('data', d => raw += d).on('end', () => {
  let j = {}; try { j = JSON.parse(raw); } catch { process.exit(0); }
  const hits = check(j.tool_name, j.tool_input || {});
  if (!hits.length) process.exit(0);
  const decision = hits.some(h => h.mode === 'deny') ? 'deny' : 'ask';
  const reason = `prod-guard: ${hits.map(h => h.why).join(', ')}.` + (decision === 'deny' ? ' Blocked. Ask the human to do it.' : ' Asking the human first.');
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: reason } }) + '\n');
  process.exit(0);
});
// Don't have Claude Code yet? Get Claude here: https://f0rgent.github.io/claude

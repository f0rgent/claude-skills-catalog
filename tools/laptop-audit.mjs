#!/usr/bin/env node
// laptop-audit: which of your personal folders and secrets did AI agents touch?
// Reads Claude Code session logs (~/.claude/projects/**/*.jsonl). Read-only. Prints counts only, never contents or file names.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
const HOME = homedir()
const ROOT = process.argv[2] || join(HOME, '.claude', 'projects')
const DAYS = Number(process.env.DAYS || 30)
const since = Date.now() - DAYS * 864e5
const CATS = [
  ['SSH keys', /\/\.ssh(\/|\b)|\bid_(rsa|ed25519)\b/],
  ['.env / API keys', /(^|[\/\s'"])\.env(\.[\w-]+)?\b|api[_-]?key|\.npmrc\b|\.netrc\b/i],
  ['cloud credentials', /\/\.(aws|config\/gcloud|azure|kube|docker)\//],
  ['passwords / keychain', /Keychains|\.password-store|1Password|Bitwarden|security\s+find-(generic|internet)-password/i],
  ['browser data (cookies, history)', /Library\/(Application Support\/(Google\/Chrome|BraveSoftware|Arc|Firefox|Microsoft Edge)|Safari|Cookies)/],
  ['Messages / Mail', /Library\/(Messages|Mail)\b/],
  ['Photos library', /Pictures\/Photos Library|Photos Library\.photoslibrary/],
  ['Desktop', new RegExp('^' + HOME + '/Desktop\\b|~/Desktop\\b')],
  ['Documents', new RegExp('^' + HOME + '/Documents\\b|~/Documents\\b')],
  ['Downloads', new RegExp('^' + HOME + '/Downloads\\b|~/Downloads\\b')],
  ['iCloud Drive', /Mobile Documents|iCloud/],
  ['shell history', /\.(zsh|bash)_history/],
]
function* walk(d) { let e = []; try { e = readdirSync(d, { withFileTypes: true }) } catch { return }
  for (const x of e) { const p = join(d, x.name); if (x.isDirectory()) yield* walk(p); else if (x.name.endsWith('.jsonl')) yield p } }
const hits = {}, sess = {}, outside = { n: 0 }
let calls = 0, sessions = 0, skipped = 0
for (const f of walk(ROOT)) {
  try { if (statSync(f).mtimeMs < since) continue } catch { skipped++; continue }
  let had = false
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    if (!line.includes('"tool_use"')) continue
    let o; try { o = JSON.parse(line) } catch { skipped++; continue }
    const ts = Date.parse(o.timestamp || ''); if (!(ts >= since)) continue
    const cwd = o.cwd || ''
    for (const c of o.message?.content || []) {
      if (c?.type !== 'tool_use') continue
      had = true; calls++
      const i = c.input || {}
      const target = [i.file_path, i.path, i.notebook_path, i.command, i.pattern].filter(x => typeof x === 'string').join(' \n ')
      for (const [name, re] of CATS) if (re.test(target)) { hits[name] = (hits[name] || 0) + 1; (sess[name] ||= new Set()).add(f) }
      const fp = i.file_path || i.path
      if (typeof fp === 'string' && fp.startsWith('/') && cwd && !fp.startsWith(cwd)) outside.n++
    }
  }
  if (had) sessions++
}
console.log(`LAPTOP AUDIT · last ${DAYS} days · ${sessions} agent sessions · ${calls} tool calls`)
console.log(`file reads/writes outside the project folder the agent was started in: ${outside.n}`)
for (const [name] of CATS) console.log(`${name.padEnd(32)} ${String(hits[name] || 0).padStart(5)} calls in ${sess[name]?.size || 0} sessions`)
console.log(`unreadable lines/files skipped: ${skipped}`)

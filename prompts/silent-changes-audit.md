# Silent changes audit for Claude Code

Two read-only checks for what your coding agent did that nobody announced. Paste each into Claude Code. Neither one changes a file.

No Claude yet? [Get Claude here](https://claude.ai/referral/IL0FPScZCw).

## 1. Repo: commits that do more than their message says

Start Claude Code in the repo you want to check.

```
Audit this repo's git history for changes that were never announced.

For every commit (git log -p), compare what the commit message says with what the diff actually does. Flag any change the message does not mention, especially:
- new limits, filters, guards, refusals or "do not" rules
- removed or weakened checks, tests, validations or error handling
- behavior changes hidden inside a commit about something else (styling, docs, refactor, "fix typo")
- edits to files unrelated to the stated purpose

For each finding give: commit hash, the message, file:line, the exact changed line, and what it silently changes. Only report what you can quote from the diff. Do not change any files. End with a count: commits checked, commits with unannounced changes, and a table sorted by impact.
```

Run it with read-only tools: `claude -p "<prompt>" --allowedTools "Read,Glob,Grep,Bash(git:*)"`

## 2. Laptop: what did your agents touch?

[`tools/laptop-audit.mjs`](../tools/laptop-audit.mjs) reads your Claude Code session logs (`~/.claude/projects`) and prints counts only: how many agent actions touched SSH keys, .env files, cloud credentials, passwords and Keychain, browser data, Messages and Mail, Photos, Desktop, Documents, Downloads, iCloud and shell history, and how many file reads or writes landed outside the folder the agent was started in. It never prints file contents or file names.

```
DAYS=30 node tools/laptop-audit.mjs
```

A hit is a match on a path or command, not proof that a secret was read. If a number looks wrong, ask Claude Code to show you those calls with every value redacted.

## What it found on ours

84 commits Claude wrote for this catalog: 15 did things the message never mentioned. Two are fixed in the same PR that added this file: the desk-vacuum prompt had lost its "keep the newest final file" option and the 30-day limit on Downloads, and `tools/agent-audit.mjs` had an undocumented mode that printed the commands it was supposed to only count.

---

Don't have Claude Code yet? [Get Claude here](https://claude.ai/referral/IL0FPScZCw).

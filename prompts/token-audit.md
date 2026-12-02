# Token audit: see where your Claude Code tokens go, then stop the re-reading

I ran a script over 45 days of my own Claude Code logs (69 sessions, 5,413 model calls).

- At API prices it would have cost **$586**. Claude actually writing anything: **$61**.
- The other $525 was Claude reading context: $360 re-reading cached history, $164 writing new context into the cache.
- 669 tokens read for every 1 written. My average step carried 336K tokens of old history.
- Last 7 days alone: $304, more than half of the 45.
- Biggest source of tool output: the browser. On X, one screenshot is about 1,600 tokens for 3 posts; the same page as text is about 900 tokens for 12 posts.

Why: on every step, the agent re-reads the whole session from the top. The longer the session, the more every step costs. By step 200, step 1 has been read 200 times.

No Claude yet? [Get Claude here](https://claude.ai/referral/IL0FPScZCw).

## 1. See your own number (30 seconds)

Download [`tools/token_audit.py`](../tools/token_audit.py) (Python 3, no installs) and run:

```
python3 token_audit.py --days 45
python3 token_audit.py --days 7
```

It reads `~/.claude/projects/**/*.jsonl` on your machine and prints counts only: sessions, tokens in/out, the read-to-write ratio, average context per call, repeated file reads, screenshots, which tools put the most output into context, and the API-equivalent cost split into re-reading, new context and writing. Nothing is printed from your logs and nothing leaves your machine.

## 2. Paste into CLAUDE.md

```
SESSION RULES
- Keep ./handoff.md current after each finished step: goal, last command + result (1 line), done, next, open questions. Max 20 lines. Overwrite it, never append history.
- When context passes ~150K tokens or a task is done, update handoff.md and tell me: "Run /clear, then say continue."
- At session start, if handoff.md exists, read only it and continue from "next". Don't re-read files marked done unless they changed.
- grep before reading. Read only the lines you need. Never read the same file twice in a session.
- Command output and logs: tail/head/grep, never the full thing.
- Browser: page text or find the element first. Screenshot only to check layout, at half size. Long browsing goes to a subagent that returns only the result.
- No recaps of what I already know.
```

Also turn off MCP connectors you don't use daily: their tool descriptions ride along on every call.

## Limits

- "At API prices" is an API-equivalent number (official per-token prices, cache reads and writes priced separately). A subscription bill is different.
- I have not measured the savings yet. On a short single coding task the rules changed nothing (about 300K tokens with or without them, 3 runs each): Claude already greps there. The cost is in long sessions and browser work. I'll rerun the audit after 7 days with the rules on and post the before/after.
- Tool output sizes are estimated (characters / 4, about 1,500 tokens per image).

---

Don't have Claude Code yet? [Get Claude here](https://claude.ai/referral/IL0FPScZCw).

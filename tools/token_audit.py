#!/usr/bin/env python3
"""token-audit: where do your Claude Code tokens go?

Reads your local Claude Code session logs (~/.claude/projects/**/*.jsonl),
prints counts only. Nothing leaves your machine, no file contents are printed.

usage: python3 token_audit.py [--days 45] [--root ~/.claude/projects]

No Claude yet? Get Claude here: https://claude.ai/referral/IL0FPScZCw
"""
import argparse, json, os, glob, time, collections, datetime

ap = argparse.ArgumentParser()
ap.add_argument("--days", type=int, default=45)
ap.add_argument("--root", default=os.path.expanduser("~/.claude/projects"))
a = ap.parse_args()
cut = time.time() - a.days * 86400

def ts(d):
    t = d.get("timestamp")
    if not t: return None
    try: return datetime.datetime.fromisoformat(t.replace("Z", "+00:00")).timestamp()
    except Exception: return None

U = collections.Counter()          # usage sums
M = collections.defaultdict(collections.Counter)  # per-model usage
tool_calls = collections.Counter() # calls per tool
tool_chars = collections.Counter() # result size (chars) per tool
reads = collections.Counter()      # (session, file) -> read count
images = 0
ctx = []                           # context size per model call
sessions = set(); first = last = None
pending = {}                       # tool_use_id -> tool name
seen_msg = set()

for f in glob.glob(os.path.join(a.root, "**", "*.jsonl"), recursive=True):
    if os.path.getmtime(f) < cut: continue
    sid = os.path.basename(f)
    try: fh = open(f, encoding="utf-8", errors="ignore")
    except Exception: continue
    for line in fh:
        try: d = json.loads(line)
        except Exception: continue
        t = ts(d)
        if t is None or t < cut: continue
        m = d.get("message") or {}
        if d.get("type") == "assistant":
            mid = m.get("id")
            u = m.get("usage") or {}
            if mid and mid not in seen_msg and u:
                seen_msg.add(mid)
                for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens"):
                    U[k] += u.get(k) or 0
                    M[m.get("model", "?")][k] += u.get(k) or 0
                cc = u.get("cache_creation") or {}
                M[m.get("model", "?")]["w1h"] += cc.get("ephemeral_1h_input_tokens") or 0
                ctx.append((u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0) + (u.get("cache_read_input_tokens") or 0))
                sessions.add(sid); first = min(first or t, t); last = max(last or t, t)
            for c in m.get("content") or []:
                if isinstance(c, dict) and c.get("type") == "tool_use":
                    name = c.get("name", "?")
                    if name.startswith("mcp__"): name = "mcp:" + name.split("__")[1]
                    pending[c.get("id")] = name
                    tool_calls[name] += 1
                    if name == "Read":
                        p = (c.get("input") or {}).get("file_path")
                        if p: reads[(sid, p)] += 1
        elif d.get("type") == "user":
            for c in m.get("content") or [] if isinstance(m.get("content"), list) else []:
                if isinstance(c, dict) and c.get("type") == "tool_result":
                    name = pending.get(c.get("tool_use_id"), "?")
                    body = c.get("content")
                    n = 0
                    if isinstance(body, str): n = len(body)
                    elif isinstance(body, list):
                        for b in body:
                            if isinstance(b, dict):
                                if b.get("type") == "image": images += 1; n += 6000  # ~1.5K tokens per image, rough
                                else: n += len(b.get("text") or "")
                    tool_chars[name] += n

calls = len(ctx)
if not calls:
    print("no sessions found in", a.root); raise SystemExit
total_in = U["input_tokens"] + U["cache_creation_input_tokens"] + U["cache_read_input_tokens"]
re_reads = sum(v - 1 for v in reads.values() if v > 1)
all_reads = sum(reads.values())
tool_tok = {k: v // 4 for k, v in tool_chars.items()}
tt = sum(tool_tok.values()) or 1
big = sum(1 for c in ctx if c > 100_000)

print("token-audit  (counts only, nothing printed from your logs)")
print(f"period        {datetime.date.fromtimestamp(first)} .. {datetime.date.fromtimestamp(last)}")
print(f"sessions      {len(sessions)}")
print(f"model calls   {calls}")
print(f"tokens in     {total_in:,}  (re-sent from cache {U['cache_read_input_tokens']*100//max(total_in,1)}%)")
print(f"tokens out    {U['output_tokens']:,}  ({U['output_tokens']*100//max(total_in+U['output_tokens'],1)}% of all tokens)")
print(f"ratio         {total_in//max(U['output_tokens'],1):,} tokens read for every 1 token written")
print(f"avg context   {sum(ctx)//calls:,} tokens per call; {big} calls over 100K ({big*100//calls}%)")
print(f"file reads    {all_reads}  (same file read again in the same session: {re_reads}, {re_reads*100//max(all_reads,1)}%)")
print(f"screenshots   {images}")
print("tool output that went into context (est. tokens, share):")
for k, v in sorted(tool_tok.items(), key=lambda x: -x[1])[:8]:
    print(f"  {k:28s} {v:>12,}  {v*100//tt:>3}%  ({tool_calls[k]} calls)")

# API-equivalent cost (USD per 1M tokens: input, output, cache read). Cache writes: 1.25x input (5 min), 2x input (1 h).
PRICES = {"opus-5-5": (4, 20, 0.20), "fable-5-2": (8, 40, 0.20), "sonnet-5-5": (2, 10, 0.10), "haiku-5-5": (0.10, 0.50, 0.01),
          "opus-5": (5, 25, 0.50), "fable-5-1": (10, 50, 0.25), "fable-5": (10, 50, 0.25), "sonnet-5": (2, 10, 0.20)}
cost = collections.Counter(); unknown = 0
for model, c in M.items():
    pr = next((v for k, v in sorted(PRICES.items(), key=lambda x: -len(x[0])) if model.endswith(k)), None)
    if not pr:
        unknown += c["output_tokens"]; continue
    pin, pout, pread = pr
    w1 = c["w1h"]; w5 = c["cache_creation_input_tokens"] - w1
    cost["reading old context"] += c["cache_read_input_tokens"] * pread / 1e6
    cost["loading new context"] += (c["input_tokens"] * pin + w5 * pin * 1.25 + w1 * pin * 2) / 1e6
    cost["writing"] += c["output_tokens"] * pout / 1e6
tot = sum(cost.values())
if tot:
    print(f"API-equivalent cost   ${tot:,.0f}")
    rd = cost["reading old context"] + cost["loading new context"]
    print(f"  {'reading context':22s} ${rd:>8,.0f}  {rd*100/tot:>3.0f}%")
    for k, label in (("reading old context", "  old history"), ("loading new context", "  new context")):
        print(f"  {label:22s} ${cost[k]:>8,.0f}  {cost[k]*100/tot:>3.0f}%")
    print(f"  {'writing':22s} ${cost['writing']:>8,.0f}  {cost['writing']*100/tot:>3.0f}%")
    if unknown: print("  (some models have no price in the table and are left out)")

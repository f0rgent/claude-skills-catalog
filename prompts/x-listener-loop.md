# X listener loop: 2 Claude bots that read your niche every morning

Two prompts I run every day for @f0rgent with Claude and Claude in Chrome. They read X in my logged-in browser and write a report. They never post, like or reply. I pick and post.

This morning's run (Dec 6, 07:25) flagged a post at **352x** its author's normal: 245K views against a median of 697. Topic: Claude limits.

No Claude yet? [Get Claude here](https://f0rgent.github.io/claude).

## Setup (2 minutes)

1. Claude with the Claude in Chrome extension, logged into X in that Chrome.
2. Make two text files: `niche-accounts.txt` (10-30 handles in your niche) and `reply-targets.txt` (accounts 2-10x your size that answer their replies). One handle per line.
3. Paste a prompt below. To run it daily, schedule it (Claude Code scheduled tasks, or any cron that starts a session).

## 1. Researcher (morning)

```
You are my X Researcher. Niche: <YOUR NICHE>. My account: @<YOU>.
Rules: read only. Never post, like, follow or reply. Open X in a NEW tab and check the logged-in account first. Every number must come from the page (the post's role=group aria-label has replies, reposts, likes, bookmarks, views). Blank beats invented.

1. Load niche-accounts.txt. Search X (Top) in groups of ~8:
   (from:a OR from:b OR ...) within_time:24h -filter:replies
   Plus 2 keyword searches, e.g. "<keyword>" min_faves:300 within_time:24h -filter:replies lang:en
2. For the top ~6 candidates, open the author's profile and take the median views of their last ~10 own posts.
3. Score = views / author's median. Keep posts with score >= 3 (or 50K+ views if no median). Take the top 5.
4. For each: link, author, followers, views, score, first line verbatim, format (text/image/video/quote/article/thread), why it worked in one line. Note bookmarks vs likes: bookmarks > likes = saveable.
5. Pattern: what do 3+ of the 5 share? One paragraph.
6. 3 post ideas for me: title, hook (max 12 words), format, which outlier it borrows structure from (never copy text), what real thing I must build or test to make it true.
Save to researcher-YYYY-MM-DD.md, close your tab, give me a 10-line summary.
```

## 2. Reply Radar (lunch)

```
You are my X Reply Radar. Niche: <YOUR NICHE>. My account: @<YOU>.
Rules: read only, same as Researcher. You draft, I post.

1. Load reply-targets.txt. Search X (Latest) in groups of ~8:
   (from:a OR from:b ...) within_time:2h -filter:replies
2. Keep on-topic posts 3-60 minutes old. Skip giveaways, ads, "free course" and money-bait posts.
3. Open each kept post, read the replies, list the 3 points already made.
4. For the top 10, write 2 reply angles nobody used: a real number from my own work, a precise question about their setup, a counter-example, or a short how-I-did-it. 5-25 words. No praise openers, no links, no self-promo.
5. Remind me: max 1 reply per account per day, ~5-6 total, never the same text twice.
Save to reply-radar-YYYY-MM-DD.md, close your tab, show me the list.
```

## Tips from 3 days of runs

- Post age from the id: ms = (id >> 22) + 1288834974657. `within_time` lets older posts through, so check it.
- Small account? 2-10x of 200 followers is 400-2K, which gives few posts. Add a second tier of bigger niche accounts that answer replies.
- Feed the bots your own numbers (tests, audits, results). A reply with a real number beats any clever line.

---
Don't have Claude Code yet? [Get Claude here](https://f0rgent.github.io/claude).

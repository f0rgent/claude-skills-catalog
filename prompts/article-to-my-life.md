# Article to my life: turn any article into a plan that fits you

A viral prompt says: "Based on everything you know about me, give me 10 specific ways I can apply this article to my life."

I ran it on a fresh Claude chat with no memory. Twice. Both times the first line was some version of "I don't know anything about you", followed by 10 tips that work "for almost anyone". The AI can't tailor advice to a person it knows nothing about.

This prompt fixes that. The AI first says what it actually knows about you, then asks 7 fixed questions (goal, normal day, free hours, the step you keep putting off, money, past attempts, what can't change), and only then builds the plan from your answers. In a test with a sample person (office job, wants $1,000/month from freelance design, 14 finished projects never posted, 4h of screen time a day), it called out the contradictions, used the bus commute for outreach, priced a single offer and picked one first action: post 3 projects this week.

Works with any article and any AI. Paste the article text under the prompt, because some AIs can't open X links.

No Claude yet? [Get Claude here](https://f0rgent.github.io/claude).

## The prompt

```
Read this article. Don't summarize it. Turn it into a plan for MY life.

1. First, list what you actually know about me (memory, past chats, anything I shared). If you know nothing, say so. Don't guess.
2. Ask me these questions, adapted to the article, all at once. Then stop and wait for my answers:
- What do I want to get in 12 months? (one concrete result)
- What does my normal day look like, hour by hour?
- How many free hours a week do I really have?
- What step toward that goal do I know I should take, but keep putting off?
- How much money can I put into this each month?
- What did I try before, and why did I stop?
- What can't change in my life right now?
3. After I answer, give me 10 actions. For each one:
- the idea from the article it comes from (one line)
- what exactly I do, based on my answers
- a first step I can do today in 15 minutes or less
- how I'll know in 7 days if it works
4. If the article says to think something through myself, don't answer it for me. Turn it into a question I answer.
5. Name the 3 parts of the article that don't fit me, so I can skip them.
6. Pick the ONE action to start with if I only do one.

Be blunt. No pep talk. If my answers contradict my goal, say so.

Article: [paste here]
```

## Why each step is there

- Step 1 stops the AI from pretending it knows you.
- Step 2 gets the facts a plan needs. Answer honestly: real free hours, real screen time, real money.
- Step 3 turns ideas into things you do today, with a way to check after a week.
- Step 4 keeps the thinking the author wants you to do yourself. Dan Koe's "How to fix your entire life in 1 day" says the morning questions should not be outsourced to AI.
- Step 5 and 6 cut the plan down to what you'll actually do.

---

Don't have Claude Code yet? [Get Claude here](https://f0rgent.github.io/claude).

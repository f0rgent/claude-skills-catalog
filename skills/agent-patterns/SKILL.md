---
name: agent-patterns
description: Use when planning any multi-step agent task in Claude Code (build, research, audit, content, video): pick one of 10 agent team patterns and assign Opus, Sonnet or Haiku per role to cut tokens without losing quality.
---

# Agent patterns for Claude

No Claude yet? [Get Claude here](https://f0rgent.github.io/claude).

10 ways to split work between agents (pattern names from Google Cloud's agent design patterns), mapped to Claude models. The idea: the expensive model only thinks, cheaper models type and check.

## Roles and models

| Role | Model | Use for |
|---|---|---|
| Planner / judge | Opus | breaking down the task, hard decisions, final review |
| Worker | Sonnet | writing code, drafts, edits, research reading |
| Checker / router | Haiku | running tests, format checks, classifying, short summaries, fan-out grunt work |

In Claude Code: subagents in `.claude/agents/*.md` with `model: opus | sonnet | haiku` in the frontmatter, or the Agent/Task tool with a `model` argument. Main session stays the planner.

## Pick a pattern

Start at 1. Move down the list only when the simpler pattern fails.

1. **Single agent.** One model, one loop, tools. Default for anything under ~30 min of work. Use Sonnet; Opus only if it keeps getting it wrong.
2. **Sequential.** Fixed pipeline, one agent per stage (plan → write → check). Use when the steps never change. Opus plans, Sonnet writes, Haiku checks.
3. **Parallel.** Fan out independent pieces at once, then gather. Use for N files, N sources, N variants. Haiku or Sonnet workers, Opus (or Sonnet) merges.
4. **Loop.** Repeat until a check passes or a limit hits (max iterations always set). Sonnet does, Haiku runs the check (tests, linter, word count).
5. **Review and critique.** One writes, another tries to break it. Sonnet writes, Opus critiques once. Use for anything public or irreversible.
6. **Iterative refinement.** Loop of write → score → rewrite until score ≥ target. Sonnet rewrites, Haiku scores against a written rubric, Opus sets the rubric.
7. **Coordinator.** A router reads the request and sends it to the right specialist. Haiku routes, specialists are Sonnet. Use when requests vary in type.
8. **Hierarchical decomposition.** Big goal → sub-goals → tasks, each layer delegates down. Opus at the top, Sonnet leads, Haiku workers. Only for multi-hour jobs.
9. **Swarm.** Several experts debate until they converge (our advisor council is this pattern). Use for decisions, not for typing code. Costs the most per answer.
10. **Human in the loop.** The agent stops at a checkpoint and waits for a person (publish, pay, delete, merge, send). Always on for irreversible steps.

## Rules that save tokens

- Give every subagent only the files and facts it needs, not the whole chat.
- Ask subagents for short structured output (JSON or a 5-line summary), not essays.
- Haiku runs anything mechanical: tests, grep, formatting, scoring with a clear rubric.
- Opus never types boilerplate. If Opus is writing more than it is deciding, move that work to Sonnet.
- Set a max iterations number on every loop (default 3).
- Measure: log tokens and cost per run (`claude -p ... --output-format json` gives `usage` and `total_cost_usd`). Keep a pattern only if it beats the single-agent baseline on cost or quality.

## Before starting a task, write 3 lines

```
Pattern: <number + name>
Roles: <who does what, which model>
Stop: <the check that ends it + max iterations + human checkpoint if any>
```

Don't have Claude Code yet? [Get Claude here](https://f0rgent.github.io/claude).

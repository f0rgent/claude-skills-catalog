# agent-patterns bench

The test behind the results card: one task (an X analytics CSV parser + report, see SPEC.md), 20 hidden checks (hidden_test.py), three setups in Claude Code.

| Setup | Cost | Time | Checks |
|---|---|---|---|
| Sonnet alone | $0.18 | 26 s | 20/20 |
| Opus alone | $0.46 | 56 s | 20/20 |
| Opus plans → Sonnet codes → Haiku checks (5 calls) | $0.63 | 87 s | 20/20 |

Cost = `total_cost_usd` from `claude -p --output-format json`, list price. Team run: Opus plan $0.29, Sonnet code $0.20, Haiku test $0.007, Sonnet fix $0.13, Haiku retest $0.004.

Why the team costs more: each extra call re-reads ~27K tokens of setup before it writes a line. A team pays off on big jobs, not on a 30-minute task.

Run it: `./run.sh <empty-dir> <model> p_single.txt out.json` (prompts: p_single, p_plan, p_impl, p_check, p_fix), then `python3 hidden_test.py` in that dir.

Don't have Claude Code yet? [Get Claude here](https://f0rgent.github.io/claude).

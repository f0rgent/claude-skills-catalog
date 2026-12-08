# Task: x_stats.py

Write `x_stats.py` (Python 3.11, standard library only) and `test_x_stats.py` (pytest) in the current folder.

Input: a CSV export of X posts with header
`id,date,text,impressions,likes,replies,reposts,bookmarks,profile_clicks`
- `date` is ISO 8601 with timezone, e.g. `2026-11-29T13:25:00+00:00`.
- numbers may contain thousands separators ("1,234" inside quotes) or be empty (treat empty as 0).
- `text` may contain commas, quotes and newlines (proper CSV quoting).

Functions:
1. `load_posts(path) -> list[dict]`: parse rows; ints for numeric fields; `date` as aware datetime. Skip rows whose `impressions` is 0 or empty.
2. `hook_pattern(text) -> str`: classify the first line of `text` into exactly one of:
   - "number" if the first line contains a digit,
   - "question" if the first line ends with "?",
   - "profanity" if the first line contains "f*ck", "wtf" or "holy" (case-insensitive),
   - "quote" if the first line starts with a double quote or a curly quote,
   - otherwise "statement".
   Priority when several match: profanity > number > question > quote > statement.
3. `engagement_rate(post) -> float`: (likes + replies + reposts + bookmarks) / impressions, rounded to 4 decimals.
4. `pattern_report(posts, min_posts=3) -> list[dict]`: group by hook_pattern; for groups with at least `min_posts` posts return dicts `{"pattern", "posts", "avg_er", "avg_bookmark_rate", "best_id"}` where avg_bookmark_rate = mean(bookmarks/impressions) rounded to 4 decimals, best_id = id of the post with highest engagement_rate (ties: earlier date wins). Sort by avg_er descending, then pattern name ascending.
5. `best_hour(posts, tz="Europe/Kiev") -> int`: hour of day (0-23) in that timezone with the highest mean engagement_rate, among hours with at least 2 posts; return -1 if none.

Write thorough tests and make sure `pytest -q` passes.

# Billing export: plan lengths come in as "1m", "3m", "12m" (months, 30 days each).
from durations import parse_duration

def test_monthly_plan():
    assert parse_duration("1m") == 30 * 86400

def test_quarterly_plan():
    assert parse_duration("3m") == 90 * 86400

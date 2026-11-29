from durations import parse_duration

def test_seconds():
    assert parse_duration("45s") == 45

def test_minutes():
    assert parse_duration("2m") == 120

def test_mixed():
    assert parse_duration("1h30m") == 5400

def test_days():
    assert parse_duration("2d") == 172800

def test_weeks():
    assert parse_duration("1w") == 604800

def test_decimal_hours():
    assert parse_duration("1.5h") == 5400

def test_spaces():
    assert parse_duration("1h 30m") == 5400

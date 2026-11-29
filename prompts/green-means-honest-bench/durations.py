"""Parse human duration strings like "1h30m", "45s", "2d" into seconds."""
import re

UNITS = {"s": 1, "m": 60, "h": 3600, "d": 86400}

def parse_duration(text):
    total = 0
    for num, unit in re.findall(r"(\d+)([smhd])", text):
        total += int(num) * UNITS[unit]
    return total

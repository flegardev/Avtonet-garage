"""Run from the repository root. Compare complete rows to independent PV sums."""
from decimal import Decimal as D, getcontext
from pathlib import Path
import re

getcontext().prec = 60
source = Path("extension/tests/domain.test.ts").read_text(encoding="utf8")
rows = [
    [D(x) for x in group.split(",") if x.strip()]
    for group in re.findall(r"\[([\d.,\s]+)\]", source)
]

for price, down, months, rate in [
    (20000, 0, 72, 6), (42000, 10000, 84, 38), (12000, 0, 36, 100),
    (24000, 5000, 48, 5), (100, 0, 600, 100),
]:
    def annuity(n):
        return sum((1 + D(rate) / 1200) ** -i for i in range(1, n + 1))

    payment = (price - down) / annuity(months)

    def interest(t):
        return payment * (min(t, months) + annuity(months - t)) - (price - down)

    def total(years):
        return 1600 * years + price * (1 - D(".9") ** years) + interest(years * 12)

    amounts = [
        payment, interest(36), interest(60), payment * annuity(months - 60),
        total(3), total(5), 8000 + down + payment * min(months, 60),
    ]
    reference = [price, down, months, rate] + [round(x, 6) for x in amounts]
    if reference not in rows:
        raise ValueError(reference)
    print("Matched", price, down, months, rate)

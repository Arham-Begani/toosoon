"""
A second program that answers the same question a different way.

src/check.ts works out the first allowed date and compares. This one never
computes an allowed date. It asks, for a given day, "is every condition met?"
and walks forward one day at a time until the answer is yes. The rules below
were typed in separately from the same ministry pages, not read from
src/rules.ts, so a typing mistake in either file shows up as a disagreement.

    python3 check/second_opinion.py 100000 cases.jsonl
"""
import json
import random
import sys
from datetime import date, timedelta

ONE = timedelta(days=1)


def is_month_end(d):
    return (d + ONE).month != d.month


def months_completed(start, on, kind):
    """Completed calendar months, counted, not added."""
    n = (on.year - start.year) * 12 + on.month - start.month
    if on.day < start.day and not (kind == "kind" and is_month_end(on)):
        n -= 1
    return n


def weeks_old(n):
    return lambda c, on, k: (on - c["birth"]).days >= 7 * n


def months_old(n):
    return lambda c, on, k: months_completed(c["birth"], on, k) >= n


def days_since(n, *names):
    """At least n days since the latest of these doses that is on the card."""
    def rule(c, on, k):
        got = [c["given"][x] for x in names if x in c["given"]]
        return not got or (on - got[-1]).days >= n
    return rule


def months_since(n, *names):
    def rule(c, on, k):
        got = [c["given"][x] for x in names if x in c["given"]]
        return not got or months_completed(got[-1], on, k) >= n
    return rule


def apart_from(*names):
    """Live injections: same day, or 28 days after the other one."""
    def rule(c, on, k):
        return all(not (0 < (on - c["given"][x]).days < 28) for x in names if x in c["given"])
    return rule


RULES = {
    "BCG": [], "HEPB0": [], "OPV0": [],
    "OPV1": [weeks_old(6)], "PENTA1": [weeks_old(6)], "ROTA1": [weeks_old(6)],
    "FIPV1": [weeks_old(6)], "PCV1": [weeks_old(6)],
    "OPV2": [days_since(28, "OPV1")], "PENTA2": [days_since(28, "PENTA1")], "ROTA2": [days_since(28, "ROTA1")],
    "OPV3": [days_since(28, "OPV1", "OPV2")], "PENTA3": [days_since(28, "PENTA1", "PENTA2")],
    "ROTA3": [days_since(28, "ROTA1", "ROTA2")],
    "FIPV2": [weeks_old(14), days_since(28, "FIPV1")],
    "PCV2": [days_since(56, "PCV1")],
    "MR1": [months_old(9), apart_from("JE1", "JE2")],
    "PCVB": [months_old(9), days_since(56, "PCV1", "PCV2")],
    "FIPV3": [months_old(9), days_since(28, "FIPV1", "FIPV2")],
    "JE1": [months_old(9), apart_from("MR1", "MR2")],
    "DPTB1": [months_old(16), months_since(6, "PENTA3")],
    "OPVB": [months_old(16), months_since(6, "OPV1", "OPV2", "OPV3")],
    "MR2": [months_old(16), months_since(1, "MR1"), apart_from("JE1", "JE2")],
    "JE2": [months_old(16), months_since(3, "JE1"), apart_from("MR1", "MR2")],
    "DPTB2": [months_old(60), months_since(6, "DPTB1")],
}


def ok(name, card, on, kind):
    return all(rule(card, on, kind) for rule in RULES[name])


def days_too_soon(name, card):
    """Walk forward from the day it was given until every rule is satisfied."""
    on = card["given"][name]
    # Only doses given on an earlier day can hold this one back.
    c = {"birth": card["birth"], "given": {k: v for k, v in card["given"].items() if v < on}}
    n = 0
    while not ok(name, c, on + n * ONE, "kind"):
        n += 1
    return n


VISIT_AGES = [
    (0, ["BCG", "HEPB0", "OPV0"]),
    (42, ["OPV1", "PENTA1", "ROTA1", "FIPV1", "PCV1"]),
    (70, ["OPV2", "PENTA2", "ROTA2"]),
    (98, ["OPV3", "PENTA3", "ROTA3", "FIPV2", "PCV2"]),
    (275, ["MR1", "PCVB", "FIPV3", "JE1"]),
    (500, ["DPTB1", "OPVB", "MR2", "JE2"]),
    (1830, ["DPTB2"]),
]


def random_card(rng):
    birth = date(2019, 1, 1) + rng.randrange(0, 2500) * ONE
    if rng.random() < 0.25:  # month ends are where calendar arithmetic goes wrong
        while birth.day < 28:
            birth += ONE
    given, last = {}, birth - ONE
    # Some families start late and catch up, so the gap decides and not the age.
    late = rng.choice([0, 0, 0, rng.randrange(150, 700), rng.randrange(150, 700), rng.randrange(1200, 1600)])
    for age, names in VISIT_AGES[: rng.randrange(1, 8)]:
        wobble = rng.choice([rng.randrange(-3, 4), rng.randrange(-30, 31), rng.randrange(0, 90)])
        when = birth + (age + wobble + (late if age else 0)) * ONE
        if late and given and rng.random() < 0.8:
            gap = rng.choice([28, 56, 30, 91, 183])
            when = last + (gap + rng.randrange(-3, 4)) * ONE
        when = max(when, last + ONE)
        for n in names:
            if rng.random() < 0.15:
                continue
            d = when + (rng.randrange(0, 40) * ONE if rng.random() < 0.15 else 0 * ONE)
            given[n] = d
        if given:
            last = max(given.values())
    return {"birth": birth, "given": given}


def main():
    count, path = int(sys.argv[1]), sys.argv[2]
    rng = random.Random(20261227)
    flagged = 0
    with open(path, "w") as f:
        for _ in range(count):
            card = random_card(rng)
            early = {}
            for name in card["given"]:
                n = days_too_soon(name, card)
                if n:
                    early[name] = n
            flagged += bool(early)
            f.write(json.dumps({
                "birth": card["birth"].isoformat(),
                "given": {k: v.isoformat() for k, v in card["given"].items()},
                "early": early,
            }, separators=(",", ":")) + "\n")
    print(f"{count} made-up cards, {flagged} with at least one dose too soon")


if __name__ == "__main__":
    main()

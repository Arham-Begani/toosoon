# TooSoon

A parent types the dates from their child's paper vaccine card. TooSoon says whether any dose was given
before India's national schedule allows it, and the first day the next one can be given.

It gives the family a question to take to the nurse. It does not give medical advice.

**Status, 27 December 2026:** the rules and the checks on them are done. The screen people will use starts
on 28 December. See [BUILD-LOG.md](BUILD-LOG.md).

## Why

Vaccine programmes count the children who missed a dose. A dose given too early is easy to miss, because
the box on the card is filled in.

In a 2015 survey across Tamil Nadu, 1,991 children aged 12 to 23 months had cards showing every vaccine.
For 228 of them (11.5%), at least one dose was mistimed
([Murhekar and others, 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5555068/)). Among those 228:

| What the card showed | Children |
|---|---|
| Measles vaccine before 270 days of age | 137 |
| Two pentavalent doses less than 28 days apart | 103 |
| First pentavalent dose before 42 days of age | 48 |

The health ministry's own guidance says why the gap matters: a shorter one may not let the body make
enough antibodies (FAQ, page 280).

## How it decides

There is no AI in the answer. Every number about vaccines lives in [`src/rules.ts`](src/rules.ts), next to
the government page it came from:

| Rule | Read from |
|---|---|
| Earliest ages: 6 weeks, 14 weeks, 9 months, 16 months, 5 years | Medical Officers' handbook, pages 19 and 20 |
| At least 4 weeks between doses of the same vaccine | Ministry FAQ, page 280 |
| Pentavalent never before 6 weeks | Ministry FAQ, page 284 |
| Measles and JE injections the same day, or 28 days apart | Ministry FAQ, page 289 |
| An early measles dose does not replace the nine-month one | Ministry FAQ, page 289 |
| 2 months between pneumococcal doses, 6 months before a booster | Health workers' FAQ, question 49 |
| Second fractional polio injection only with the third pentavalent dose | Health workers' FAQ, page 55 |
| Never restart a series because a dose was late | Health workers' FAQ, question 22 |

**Where the sources disagree.** Tamil Nadu's health directorate wrote in December 2022 that a third
fractional polio injection at 9 to 12 months starts in January 2023. The national list published in March
2026 does not show it. TooSoon checks that dose only if the family's card has a box for it.

**Where the sources are silent.** A child born on 31 May has no "31 February". Looking back, TooSoon uses
28 February, so the past never raises a false alarm. Looking ahead it uses 1 March, so nobody is sent a day
early.

## How it was checked

```
npm install
npm test
```

- **By hand.** Dates worked out on a wall calendar, in [`test/by-hand.test.ts`](test/by-hand.test.ts).
- **A second program.** [`check/second_opinion.py`](check/second_opinion.py) has the rules typed in
  separately and works a different way: it walks forward one day at a time until every condition is met. On
  100,000 made-up cards with 1,298,962 doses, the two programs disagreed on none. Repeat it with
  `npm run check:second-opinion`.
- **Would a wrong number be noticed?** Each of the 31 timing rules is made one day or month shorter, then
  longer. The tests catch all 62 changes.

These checks show the arithmetic follows the rules as written here. They do not show that a nurse agrees
with how the rules were read, and no health worker has reviewed them yet.

## Privacy

Every card in this repository is made up. No real child's dates are used anywhere.

## How it was made

Built by Arham Begani with Claude (Anthropic), which wrote the code, both checking programs and this page
under his direction. The two programs share an author, so they guard against typing and logic mistakes, not
against a shared misreading of a source. Libraries: Vite, TypeScript, Vitest.

MIT licence.

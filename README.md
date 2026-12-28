# TooSoon

Type the dates from a child's paper vaccine card. See if any dose was given before India's national schedule
allows it, and the first day the next one can be given.

**[Open TooSoon](https://toosoon-card.vercel.app)** | [Watch the film, 2 minutes](https://toosoon-card.vercel.app/film.mp4) | [One-page business brief](https://toosoon-card.vercel.app/brief.pdf)

It gives the family a question for the nurse. It does not give medical advice.

![Typing dates from the card. Each visit becomes a dot. One lands left of the line, seven days too soon.](docs/page/type.gif)

One line runs down the page: the first day the schedule allows a dose. Left of it is too soon. Right of it is
fine, however late.

## Why

Vaccine programmes count the children who missed a dose. A dose given too early is easy to miss, because the
box on the card is filled in.

In a 2015 survey across Tamil Nadu, 1,991 children aged 12 to 23 months had cards showing every vaccine. For 228
of them (11.5%), at least one dose was mistimed
([Murhekar and others, 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5555068/)). Among those 228:

| What the card showed | Children |
|---|---|
| Measles vaccine before 270 days of age | 137 |
| Two pentavalent doses less than 28 days apart | 103 |
| First pentavalent dose before 42 days of age | 48 |

Across India, 3.6% of 48,928 children with measles vaccine got it at least three days early
([Debnath and others, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11927836/), survey of 2019 to 2021).

## What it does

- **One date per visit.** Five or six dates cover a baby's card. If one vaccine was given on another day, it
  gets its own box.
- **Checks the next visit too.** A late dose moves the one after it, but the date already written on the card
  stays put. Pull the ring to the line to find the first day that works for every vaccine.
- **Writes the question.** A slip for the nurse, with the ministry's page number, in English, Hindi or Kannada.
  Print it, save it as a picture, or send it.
- **Holds the card's photo beside the boxes.** Nothing reads it. One misread digit would be a false alarm.
- **Stays on the phone.** No login, no server, nothing sent. After the first visit it opens without internet.

## How it decides

There is no AI in the answer. Every number about vaccines lives in [`src/rules.ts`](src/rules.ts), next to
the government page it came from. The same table is on the site.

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
npm test          # 97 tests
npm run dev
```

- **By hand.** Dates worked out on a wall calendar, in [`test/by-hand.test.ts`](test/by-hand.test.ts).
- **A second program.** [`check/second_opinion.py`](check/second_opinion.py) has the rules typed in
  separately and works a different way: it walks forward one day at a time until every condition is met. On
  100,000 made-up cards with 1,298,962 doses, the two programs disagreed on none. Repeat it with
  `npm run check:second-opinion`.
- **Would a wrong number be noticed?** Each of the 31 timing rules is made one day or month shorter, then
  longer. The tests catch all 62 changes.
- **Like a person.** [`check/like_a_user.py`](check/like_a_user.py) types, clicks and drags on the finished page
  at laptop and phone size: 63 checks, including no accessibility faults found by axe, nothing sent to any other
  site, and opening offline.

**What this doesn't show.** The checks prove the arithmetic follows the rules as written here. They don't prove a
nurse agrees with how the rules were read. As of 28 December 2026 no health worker has reviewed TooSoon and no
family has tried it. The Hindi and Kannada wording was translated by AI and says so on the page.

## What was new for VentureForge

VentureForge opened on Monday 28 December 2026 at 6:30 am in India. The rules and their tests were written the day
before. Everything else is new: the page, the slip, the photo panel, the languages, offline use, the film and the
business brief. [BUILD-LOG.md](BUILD-LOG.md) and the commits show which is which.

## Privacy

Every card in this repository, on the site and in the film is made up. No real child's dates are used anywhere.

## How it was made

Built by Arham Begani with Claude (Anthropic), which wrote the code, both checking programs, the wording and the
film under his direction. The two programs share an author, so they guard against typing and logic mistakes, not
against a shared misreading of a source. The film's voice is Kokoro, an open-source AI voice, and its music was
written in code. Fonts: Anek by Ek Type and Kalam by the Indian Type Foundry, both under the Open Font License.
Libraries: Vite, TypeScript, Vitest.

MIT licence.

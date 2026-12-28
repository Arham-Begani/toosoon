# Build log

Times are Indian Standard Time.

## Sunday 27 December 2026

Started from an empty folder at 10:43 am.

- `src/dates.ts`, `src/rules.ts`, `src/check.ts`: calendar arithmetic, the rules with their sources, and the check.
- `check/second_opinion.py`: a second program that answers the same question another way.
- `test/`: hand-worked dates, the comparison of the two programs, and the nudge test.

The nudge test failed the first time. It showed that the made-up cards never reached 13 of the changes, all in
rules for children catching up late, so the card generator was widened until they did.

**Everything above was made before VentureForge opened (Monday 28 December, 6:30 am). It is not new work for
that event.** On Sunday evening's push no screen, wording or design existed, only notes on what to build.

## Monday 28 December 2026: VentureForge opens at 6:30 am

Everything from here on is new work for VentureForge.

- `src/view.ts`: turns typed dates into what the screen shows, with 11 tests. One date per visit covers all its
  vaccines, a future date on the last visit is a plan, and an early measles dose is still due.
- `src/main.ts`, `src/marks.ts`, `src/style.css`: the page. One line runs down it, and every dose is drawn by how
  many days it is from its first allowed day. Left of the line is too soon.
- `src/slip.ts`: the questions for the nurse, on screen, on paper and as a picture to send.
- `src/photo.ts`, `src/made-up-photo.ts`: a photo of the card beside the boxes. Nothing reads it.
- `src/i18n.ts`: English, Hindi and Kannada.
- `src/fonts/`: Anek and Kalam, cut from 1.5 MB to 0.45 MB.
- `vite.config.ts`: a service worker, so the page opens without internet after the first visit.
- `check/like_a_user.py`: 31 checks with real typing, clicks and drags, on a laptop and a phone size.
- `public/brief.pdf`: the one-page business brief.
- `public/film.mp4`: a two-minute film of the real page, with typed dates, a real drag and no staged results. The title
  cards and the two charts are drawn in code from the survey's numbers and the 100,000-card comparison.

import { addMonths, type Day } from './dates';
import type { Typed } from './view';

/**
 * Three made-up children. Their dates move with today, so "tomorrow" is always
 * tomorrow. No real child's card was used.
 */
export const SAMPLES: ((today: Day) => Typed)[] = [
  // First visit a week early. Second visit late, so the third date on the card is now too near.
  (today) => {
    const birth = today + 1 - 105;
    return { birth, visits: { birth, w6: birth + 35, w10: birth + 82, w14: today + 1 }, own: {} };
  },
  // Measles-rubella dose at eight months, joined with a well-timed start.
  (today) => {
    const birth = addMonths(today, -13, 'earlier') + 3;
    return {
      birth,
      visits: { birth, w6: birth + 43, w10: birth + 72, w14: birth + 101, m9: addMonths(birth, 8, 'earlier') + 9 },
      own: {},
    };
  },
  // Everything on or after its day.
  (today) => {
    const birth = today + 1 - 280;
    return { birth, visits: { birth, w6: birth + 44, w10: birth + 75, w14: birth + 107, m9: today + 1 }, own: {} };
  },
];

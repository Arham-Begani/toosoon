import { describe, expect, it } from 'vitest';
import { addMonths, day, iso, readDate } from '../src/dates';
import { D } from './helpers';

describe('dates', () => {
  it('rejects dates that do not exist', () => {
    expect(day(2026, 6, 31)).toBeNull();
    expect(day(2026, 2, 29)).toBeNull();
    expect(day(2028, 2, 29)).not.toBeNull();
    expect(day(2026, 13, 1)).toBeNull();
  });

  it('reads dates the way they are written on a card, day first', () => {
    for (const t of ['19/10/26', '19-10-2026', '19.10.26', '19 10 26', '191026', '19102026', ' 19/10/26 ']) {
      expect(iso(readDate(t)!), t).toBe('2026-10-19');
    }
    for (const t of ['', '19/10', '31/06/26', '10/19/26', 'soon', '1910']) expect(readDate(t), t).toBeNull();
  });

  it('nine months is not a fixed number of days', () => {
    const nine = (s: string) => addMonths(D(s), 9, 'later') - D(s);
    expect(nine('2026-06-01')).toBe(273);
    expect(nine('2026-01-01')).toBe(273);
    expect(nine('2026-04-05')).toBe(275);
    expect(nine('2026-02-10')).toBe(273);
    expect(nine('2026-03-10')).toBe(275);
    expect(nine('2026-05-20')).toBe(276);
  });

  it('gives both readings when the day does not exist in the later month', () => {
    expect(iso(addMonths(D('2025-05-31'), 9, 'earlier'))).toBe('2026-02-28');
    expect(iso(addMonths(D('2025-05-31'), 9, 'later'))).toBe('2026-03-01');
    expect(iso(addMonths(D('2027-05-31'), 9, 'earlier'))).toBe('2028-02-29');
    expect(iso(addMonths(D('2026-10-31'), 16, 'earlier'))).toBe('2028-02-29');
  });
});

import { describe, expect, it } from 'vitest';
import { view, type Typed } from '../src/view';
import { D, iso } from './helpers';

const today = D('2026-12-27');
const typed = (birth: string, visits: Record<string, string>, own: Record<string, string | null> = {}): Typed => ({
  birth: D(birth),
  visits: Object.fromEntries(Object.entries(visits).map(([k, v]) => [k, D(v)])),
  own: Object.fromEntries(Object.entries(own).map(([k, v]) => [k, v === null ? null : D(v)])),
});

describe('what the screen shows', () => {
  const sample = typed('2026-09-14', { birth: '2026-09-14', w6: '2026-10-19', w10: '2026-12-05', w14: '2026-12-28' });

  it('puts one mark on a visit when every vaccine has the same answer', () => {
    const v = view(sample, today);
    const w6 = v.rows[1]!;
    expect(w6.marks).toHaveLength(1);
    expect(w6.marks[0]).toMatchObject({ kind: 'early', offset: -7 });
    expect(w6.marks[0]!.doses).toEqual(['OPV1', 'PENTA1', 'ROTA1', 'FIPV1', 'PCV1']);
    expect(v.rows[2]!.marks[0]).toMatchObject({ kind: 'ok', offset: 19 });
  });

  it('treats a future date on the last visit as a plan, not as a mistake', () => {
    const v = view(sample, today);
    expect(v.misread).toEqual([]);
    expect(v.planned!.row).toBe('w14');
    expect(v.planned!.soon.map((n) => n.dose)).toEqual(['OPV3', 'PENTA3', 'ROTA3', 'FIPV2']);
    expect(v.planned!.open.map((n) => n.dose)).toEqual(['PCV2']);
    expect(iso(v.planned!.allOpen)).toBe('2027-01-02');
    expect(v.rows[3]!.marks.map((m) => [m.kind, m.offset])).toEqual([['plan-soon', -5], ['plan-ok', 14]]);
  });

  it('a future date before the last visit is a misreading', () => {
    const v = view(typed('2026-09-14', { w6: '2027-10-26', w10: '2026-12-05' }), today);
    expect(v.misread.map((m) => m.doses[0])).toEqual(['OPV1']);
    expect(v.planned).toBeNull();
  });

  it('says when the next visit opens if nothing is planned', () => {
    const v = view(typed('2026-09-14', { birth: '2026-09-14', w6: '2026-10-26', w10: '2026-12-05' }), today);
    expect(v.next!.row).toBe('w14');
    expect(iso(v.next!.opens)).toBe('2027-01-02');
    expect(v.rows[3]!.state).toBe('next');
  });

  it('puts an early measles dose first when it is still due', () => {
    const v = view(typed('2025-11-30', { birth: '2025-11-30', w6: '2026-01-12', w10: '2026-02-10', w14: '2026-03-11', m9: '2026-08-08' }), today);
    expect(v.early[0]!.doses).toEqual(['MR1', 'PCVB']);
    expect(v.next).toMatchObject({ row: 'm9', whole: false });
    expect(v.next!.doses.map((n) => n.dose)).toEqual(['MR1']);
  });

  it('starts at the birth visit when only the birthday is known', () => {
    const v = view(typed('2026-12-26', {}), today);
    expect(v.next!.row).toBe('birth');
  });

  it('carries a vaccine missed earlier into the next visit', () => {
    const v = view(typed('2026-09-14', { birth: '2026-09-14', w6: '2026-10-26', w10: '2026-12-05', w14: '2027-01-04' }, { ROTA1: null, ROTA2: null }), today);
    expect(v.planned!.open.map((n) => n.dose)).toContain('ROTA1');
    expect(v.planned!.open.map((n) => n.dose)).not.toContain('ROTA3');
  });

  it('lets one vaccine have its own date', () => {
    const v = view(typed('2026-09-14', { w6: '2026-10-26' }, { PCV1: '2026-10-20' }), today);
    expect(v.rows[1]!.marks.map((m) => [m.kind, m.offset, m.doses.length])).toEqual([['early', -6, 1], ['ok', 0, 4]]);
  });

  it('leaves out district-only vaccines until the card has one', () => {
    const base = { birth: '2025-09-14', w6: '2025-10-26', w10: '2025-11-24', w14: '2025-12-22', m9: '2026-06-15' };
    expect(view(typed('2025-09-14', base), today).rows[4]!.marks[0]!.doses).toEqual(['MR1', 'PCVB']);
    expect(view(typed('2025-09-14', base, { JE1: '2026-06-15' }), today).rows[4]!.marks[0]!.doses).toEqual(['MR1', 'PCVB', 'JE1']);
  });

  it('shows nothing to check before a birthday is typed', () => {
    const v = view({ birth: null, visits: {}, own: {} }, today);
    expect(v.rows.every((r) => r.state === 'empty')).toBe(true);
  });

  it('finishes quietly when every box is filled', () => {
    const v = view(
      typed('2020-01-06', { birth: '2020-01-06', w6: '2020-02-17', w10: '2020-03-16', w14: '2020-04-13', m9: '2020-10-06', m16: '2021-05-10', y5: '2025-01-06' }),
      today,
    );
    expect(v.early).toEqual([]);
    expect(v.next).toBeNull();
    expect(v.planned).toBeNull();
  });
});

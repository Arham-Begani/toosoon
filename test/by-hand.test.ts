import { describe, expect, it } from 'vitest';
import { audit, plan, visitAnswer } from '../src/check';
import { card, D, early, iso } from './helpers';

/**
 * Dates worked out by hand from a wall calendar and the ministry's pages,
 * before the code was run on them.
 */
describe('doses already on the card', () => {
  it('six weeks is day 42, and day 41 is one day too soon', () => {
    // Born Monday 14 September 2026. Six Mondays later is 26 October.
    expect(early(card('2026-09-14', { PENTA1: '2026-10-26' }))).toEqual({});
    expect(early(card('2026-09-14', { PENTA1: '2026-10-25' }))).toEqual({ PENTA1: 1 });
    expect(early(card('2026-09-14', { PENTA1: '2026-10-19', OPV1: '2026-10-19' }))).toEqual({ OPV1: 7, PENTA1: 7 });
  });

  it('two doses of the same vaccine need 28 days between them', () => {
    const base = { PENTA1: '2026-10-26' };
    expect(early(card('2026-09-14', { ...base, PENTA2: '2026-11-23' }))).toEqual({});
    expect(early(card('2026-09-14', { ...base, PENTA2: '2026-11-22' }))).toEqual({ PENTA2: 1 });
    expect(early(card('2026-09-14', { ...base, PENTA2: '2026-11-16' }))).toEqual({ PENTA2: 7 });
  });

  it('a late dose moves the next one, whatever date was already written on the card', () => {
    // Second dose came two weeks late, on 7 December. The third was pencilled in for 21 December.
    const c = { PENTA1: '2026-10-26', PENTA2: '2026-12-07', PENTA3: '2026-12-21' };
    expect(early(card('2026-09-14', c))).toEqual({ PENTA3: 14 });
  });

  it('a late dose is never reported as a problem', () => {
    const c = { PENTA1: '2027-01-04', PENTA2: '2027-03-15', PENTA3: '2027-06-21', MR1: '2027-11-01' };
    expect(audit(card('2026-09-14', c), D('2027-12-01'))).toEqual([]);
  });

  it('measles at nine completed months, not at 270 days', () => {
    // Born 5 April 2026. 270 days later is 31 December; nine months is 5 January 2027.
    expect(early(card('2026-04-05', { MR1: '2026-12-31' }))).toEqual({ MR1: 5 });
    expect(early(card('2026-04-05', { MR1: '2027-01-05' }))).toEqual({});
  });

  it('gives the family the benefit of the doubt at a month end', () => {
    expect(early(card('2025-05-31', { MR1: '2026-02-28' }))).toEqual({});
    expect(early(card('2025-05-31', { MR1: '2026-02-27' }))).toEqual({ MR1: 1 });
  });

  it('pneumonia vaccine needs eight weeks, not four', () => {
    expect(early(card('2026-09-14', { PCV1: '2026-10-26', PCV2: '2026-11-30' }))).toEqual({ PCV2: 21 });
    expect(early(card('2026-09-14', { PCV1: '2026-10-26', PCV2: '2026-12-21' }))).toEqual({});
  });

  it('measles and JE vaccines go on the same day or 28 days apart', () => {
    const born = '2025-01-10';
    expect(early(card(born, { MR1: '2025-11-03', JE1: '2025-11-03' }))).toEqual({});
    expect(early(card(born, { MR1: '2025-11-03', JE1: '2025-11-17' }))).toEqual({ JE1: 14 });
    expect(early(card(born, { MR1: '2025-11-03', JE1: '2025-12-01' }))).toEqual({});
  });

  it('reports the reason that holds the dose back longest first', () => {
    const f = audit(card('2026-09-14', { FIPV1: '2026-12-07', FIPV2: '2026-12-14' }), D('2027-01-01'))[0]!;
    if (f.kind !== 'early') throw new Error('expected an early dose');
    expect(iso(f.opens)).toBe('2027-01-04');
    expect(f.reasons.map((r) => r.kind)).toEqual(['gap', 'age']);
  });
});

describe('dates that cannot be right', () => {
  it('asks for a second look instead of calling them early', () => {
    const today = D('2026-12-27');
    const kinds = (g: Parameters<typeof card>[1]) =>
      audit(card('2026-09-14', g), today).map((f) => (f.kind === 'misread' ? f.why : f.kind));
    expect(kinds({ BCG: '2025-09-14' })).toEqual(['before-birth']);
    expect(kinds({ PENTA1: '2027-10-26' })).toEqual(['future']);
    expect(kinds({ PENTA1: '2026-10-26', PENTA2: '2026-10-26' })).toEqual(['before-earlier-dose']);
  });

  it('does not let a misread date spoil the check of the next dose', () => {
    const f = audit(card('2026-09-14', { PENTA1: '2025-10-26', PENTA2: '2026-11-23' }), D('2026-12-27'));
    expect(f).toHaveLength(1);
  });
});

describe('the next visit', () => {
  const sample = card('2026-09-14', {
    BCG: '2026-09-14', HEPB0: '2026-09-14', OPV0: '2026-09-14',
    OPV1: '2026-10-26', PENTA1: '2026-10-26', ROTA1: '2026-10-26', FIPV1: '2026-10-26', PCV1: '2026-10-26',
    OPV2: '2026-12-05', PENTA2: '2026-12-05', ROTA2: '2026-12-05',
  });

  it('splits the visit into what is allowed and what is not, and finds one day for all of it', () => {
    const a = visitAnswer(sample, D('2026-12-28'))!;
    expect(a.visit).toBe('w14');
    expect(a.soon.map((n) => [n.dose, n.wait])).toEqual([['OPV3', 5], ['PENTA3', 5], ['ROTA3', 5], ['FIPV2', 5]]);
    expect(a.open.map((n) => n.dose)).toEqual(['PCV2']);
    expect(iso(a.allOpen)).toBe('2027-01-02');
  });

  it('says yes on the first allowed day', () => {
    const a = visitAnswer(sample, D('2027-01-02'))!;
    expect(a.soon).toEqual([]);
    expect(a.open).toHaveLength(5);
  });

  it('keeps the second polio injection with the third pentavalent dose', () => {
    const c = card('2026-01-05', { FIPV1: '2026-02-16', PENTA1: '2026-02-16', OPV1: '2026-02-16', ROTA1: '2026-02-16', PCV1: '2026-02-16' });
    expect(plan(c, D('2026-06-01')).map((n) => n.dose)).not.toContain('FIPV2');
  });

  it('still counts the nine-month measles dose as due after one given at eight months', () => {
    const c = card('2026-01-05', { MR1: '2026-09-07' });
    const mr = plan(c, D('2026-10-05')).find((n) => n.dose === 'MR1')!;
    expect(mr.again).toBe(true);
    expect(mr.wait).toBe(0);
    const late = card('2026-01-05', { MR1: '2026-09-28' });
    expect(iso(plan(late, D('2026-10-05')).find((n) => n.dose === 'MR1')!.opens)).toBe('2026-10-26');
  });

  it('sends nobody a day early at a month end', () => {
    const c = card('2025-05-31', {});
    expect(iso(plan(c, D('2026-02-28')).find((n) => n.dose === 'MR1')!.opens)).toBe('2026-03-01');
  });

  it('does not offer vaccines the programme no longer starts after the first birthday', () => {
    const a = visitAnswer(card('2025-09-14', {}), D('2026-12-28'))!;
    expect(a.closed.map((n) => n.dose)).toEqual(['BCG', 'PENTA1', 'ROTA1', 'FIPV1', 'PCV1']);
    expect(a.doses.map((n) => n.dose)).toContain('MR1');
  });

  it('answers nothing when every dose is done', () => {
    const c = card('2018-01-01', {
      BCG: '2018-01-01', OPVB: '2019-06-01', PENTA3: '2018-04-10', ROTA3: '2018-04-10', FIPV2: '2018-04-10',
      PCVB: '2018-10-05', MR2: '2019-06-01', DPTB2: '2023-02-01',
    });
    expect(visitAnswer(c, D('2026-12-28'), new Set())).toBeNull();
  });
});

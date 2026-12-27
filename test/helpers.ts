import { fromIso, iso, type Day } from '../src/dates';
import { audit, type Card, type Finding } from '../src/check';
import type { DoseId } from '../src/rules';

export const D = (s: string): Day => {
  const d = fromIso(s);
  if (d === null) throw new Error(`Not a date: ${s}`);
  return d;
};

export function card(birth: string, given: Partial<Record<DoseId, string>>): Card {
  return {
    birth: D(birth),
    given: Object.fromEntries(Object.entries(given).map(([k, v]) => [k, D(v!)])) as Card['given'],
  };
}

export const FAR = D('2099-01-01');

export const early = (c: Card): Record<string, number> =>
  Object.fromEntries(
    audit(c, FAR)
      .filter((f): f is Extract<Finding, { kind: 'early' }> => f.kind === 'early')
      .map((f) => [f.dose, f.days]),
  );

export { iso };

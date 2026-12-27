import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { DOSES, LIVE_PAIR } from '../src/rules';
import { card, early } from './helpers';

/**
 * Would we notice a wrong number? Each rule in rules.ts is made one day (or one
 * month) shorter and longer in turn, and the second program's cards must catch it.
 */
const cases = readFileSync(new URL('../check/cases.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const parsed = cases.map((c) => ({ card: card(c.birth, c.given), early: JSON.stringify(Object.entries(c.early).sort()) }));
const caught = () => parsed.some((c) => JSON.stringify(Object.entries(early(c.card)).sort()) !== c.early);

const nudges: { name: string; get: () => number; set: (n: number) => void }[] = [];
for (const d of DOSES) {
  for (const key of ['age', 'gap', 'after'] as const) {
    const span = d[key];
    if (!span) continue;
    const unit = 'days' in span ? 'days' : 'months';
    // Rules are shared objects, so each dose gets its own copy before it is nudged.
    const own = { ...span } as unknown as Record<string, number>;
    (d as unknown as Record<string, unknown>)[key] = own;
    nudges.push({ name: `${d.id} ${key}`, get: () => own[unit]!, set: (n) => void (own[unit] = n) });
  }
}
nudges.push({ name: 'MR and JE apart', get: () => LIVE_PAIR.days, set: (n) => void (LIVE_PAIR.days = n) });

let undo = () => {};
afterEach(() => undo());

describe(`${nudges.length} timing rules, each nudged both ways`, () => {
  it('passes with the rules as written', () => expect(caught()).toBe(false));
  for (const n of nudges) {
    for (const by of [-1, 1]) {
      it(`${n.name} ${by > 0 ? '+' : ''}${by}`, () => {
        const was = n.get();
        undo = () => n.set(was);
        n.set(was + by);
        expect(caught()).toBe(true);
      });
    }
  }
});

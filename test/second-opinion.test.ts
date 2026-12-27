import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { card, early } from './helpers';

/** Every made-up card is checked by this code and by check/second_opinion.py. They must agree on every day. */
const file = process.env.CASES ?? new URL('../check/cases.jsonl', import.meta.url);
const lines = readFileSync(file, 'utf8').trim().split('\n');

it(`agrees with the second program on ${lines.length} cards`, { timeout: 120_000 }, () => {
  const wrong: string[] = [];
  let doses = 0;
  for (const line of lines) {
    const c = JSON.parse(line);
    doses += Object.keys(c.given).length;
    const mine = early(card(c.birth, c.given));
    const keys = (o: object) => JSON.stringify(Object.entries(o).sort());
    if (keys(mine) !== keys(c.early)) wrong.push(`${line} -> ${JSON.stringify(mine)}`);
  }
  console.log(`${lines.length} cards, ${doses} doses, ${wrong.length} disagreements`);
  expect(wrong.slice(0, 3)).toEqual([]);
});

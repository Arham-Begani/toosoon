import type { Day } from './dates';
import { add, audit, plan, reasons, type Card, type Finding, type Next, type Reason } from './check';
import { DOSE, DOSES, VISITS, type DoseId, type Visit } from './rules';

/** What the family has typed. One date per visit covers every vaccine in it, unless a vaccine has its own. */
export interface Typed {
  birth: Day | null;
  visits: Partial<Record<Visit, Day>>;
  /** A vaccine with its own date, or null for one that is not on the card. */
  own: Partial<Record<DoseId, Day | null>>;
}

export type Kind = 'early' | 'ok' | 'misread' | 'plan-soon' | 'plan-ok';

/** Vaccines on the same day with the same answer share one mark. */
export interface Mark {
  kind: Kind;
  doses: DoseId[];
  on: Day;
  /** First day the schedule allows. */
  opens: Day;
  /** Days from the line: below zero is too soon. */
  offset: number;
  reason?: Reason;
  misread?: Extract<Finding, { kind: 'misread' }>;
}

export interface Row {
  visit: Visit;
  /** The one date for the visit, if there is one. */
  date: Day | null;
  state: 'given' | 'planned' | 'next' | 'empty';
  marks: Mark[];
}

export interface Planned {
  row: Visit;
  on: Day;
  soon: Next[];
  open: Next[];
  /** First day when everything due is allowed in one trip. */
  allOpen: Day;
}

export interface View {
  rows: Row[];
  early: Mark[];
  misread: Mark[];
  planned: Planned | null;
  /** When no date is planned: what is due next and from when. */
  next: { row: Visit; doses: Next[]; opens: Day; /** Every vaccine of that visit, not just a missed one. */ whole: boolean } | null;
  closed: Next[];
  given: number;
}

/** Up to this many days early is described as close, never as fine. */
export const CLOSE = 4;

export function dateOf(t: Typed, id: DoseId): Day | null {
  const own = t.own[id];
  if (own !== undefined) return own;
  const d = DOSE[id];
  return d.local ? null : (t.visits[d.visit] ?? null);
}

function groupKey(m: Omit<Mark, 'doses'>): string {
  // Doses that are in time need no telling apart. The mark shows the closest one.
  return m.kind === 'ok' || m.kind === 'plan-ok' ? `${m.kind}|${m.on}` : `${m.kind}|${m.on}|${m.opens}|${m.misread?.why ?? ''}`;
}

function group(items: (Omit<Mark, 'doses'> & { dose: DoseId })[]): Mark[] {
  const out = new Map<string, Mark>();
  for (const { dose, ...m } of items) {
    const k = groupKey(m);
    const at = out.get(k);
    if (at) {
      at.doses.push(dose);
      if (m.offset < at.offset) Object.assign(at, { offset: m.offset, opens: m.opens });
    } else out.set(k, { ...m, doses: [dose] });
  }
  return [...out.values()].sort((a, b) => a.offset - b.offset);
}

export function view(t: Typed, today: Day): View {
  const rows: Row[] = VISITS.map((visit) => ({ visit, date: t.visits[visit] ?? null, state: 'empty', marks: [] }));
  const empty: View = { rows, early: [], misread: [], planned: null, next: null, closed: [], given: 0 };
  if (t.birth === null) return empty;

  // The last visit with a future date is a plan. Everything else on the card has happened.
  const lastTyped = [...VISITS].reverse().find((v) => DOSES.some((d) => d.visit === v && dateOf(t, d.id) !== null));
  const isPlan = lastTyped !== undefined && (t.visits[lastTyped] ?? -Infinity) > today;

  const card: Card = { birth: t.birth, given: {} };
  for (const d of DOSES) {
    const on = dateOf(t, d.id);
    if (on === null || (isPlan && d.visit === lastTyped && on > today)) continue;
    card.given[d.id] = on;
  }

  const found = audit(card, today);
  const good: Card = { birth: card.birth, given: { ...card.given } };
  for (const f of found) if (f.kind === 'misread') delete good.given[f.dose];

  for (const row of rows) {
    const items = DOSES.filter((d) => d.visit === row.visit && card.given[d.id] !== undefined).map((d) => {
      const on = card.given[d.id]!;
      const f = found.find((x) => x.dose === d.id);
      if (f?.kind === 'misread') return { dose: d.id, kind: 'misread' as const, on, opens: on, offset: 0, misread: f };
      if (f) return { dose: d.id, kind: 'early' as const, on, opens: f.opens, offset: -f.days, reason: f.reasons[0]! };
      const opens = Math.max(card.birth, ...reasons(d, good, 'earlier', on).map((r) => r.opens));
      return { dose: d.id, kind: 'ok' as const, on, opens, offset: on - opens };
    });
    if (items.length) {
      row.state = 'given';
      row.marks = group(items);
    }
  }

  const lastGiven = Math.max(-1, ...rows.map((r, i) => (r.state === 'given' ? i : -1)));
  const target = isPlan ? VISITS.indexOf(lastTyped!) : lastGiven + 1;
  const row = rows[target];
  const base = { rows, given: Object.keys(card.given).length };
  const early = rows.flatMap((r) => r.marks.filter((m) => m.kind === 'early'));
  const misread = rows.flatMap((r) => r.marks.filter((m) => m.kind === 'misread'));

  const local = new Set(DOSES.filter((d) => d.local && t.own[d.id] != null).map((d) => d.id));
  const on = isPlan ? t.visits[lastTyped!]! : today;
  const all = plan(good, on, local);
  const closed = all.filter((n) => n.closed);
  // Due at this visit: its own vaccines, anything still missing from before it, and anything already allowed.
  const due = all.filter((n) => !n.closed && (VISITS.indexOf(n.visit) <= target || n.wait <= 0));

  if (!row || !due.length) return { ...base, early, misread, planned: null, next: null, closed };

  if (isPlan) {
    row.state = 'planned';
    row.marks = group(
      due.map((n) => ({
        dose: n.dose,
        kind: n.wait > 0 ? ('plan-soon' as const) : ('plan-ok' as const),
        on,
        opens: n.opens,
        offset: -n.wait,
        reason: n.reasons[0],
      })),
    );
    const soon = due.filter((n) => n.wait > 0);
    const open = due.filter((n) => n.wait <= 0);
    const allOpen = Math.max(on, ...soon.map((n) => n.opens));
    return { ...base, early, misread, closed, next: null, planned: { row: row.visit, on, soon, open, allOpen } };
  }

  // Something may still be missing from an earlier visit. That comes first.
  const from = due.reduce((a, n) => Math.min(a, VISITS.indexOf(n.visit)), target);
  const first = VISITS[from]!;
  const doses = due.filter((n) => n.visit === first);
  const opens = Math.max(...doses.map((n) => n.opens));
  if (rows[from]!.state === 'empty') rows[from]!.state = 'next';
  const whole = DOSES.filter((d) => d.visit === first && !d.local).length === doses.filter((n) => !DOSE[n.dose].local).length;
  return { ...base, early, misread, closed, planned: null, next: { row: first, doses, opens, whole } };
}

/** Age in whole days on a date. */
export const ageOn = (birth: Day, on: Day): number => on - birth;

export { add };

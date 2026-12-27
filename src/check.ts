import { addMonths, type Day } from './dates';
import { DOSE, DOSES, LIVE_PAIR, type Dose, type DoseId, type Ref, type Span, type Visit } from './rules';

export interface Card {
  birth: Day;
  given: Partial<Record<DoseId, Day>>;
}

/** Why a date is held back: the child's age, the dose before, or the other live injection. */
export type Reason =
  | { kind: 'age'; span: Span; from: Day; opens: Day; ref: Ref }
  | { kind: 'gap'; span: Span; from: Day; prev: DoseId; opens: Day; ref: Ref }
  | { kind: 'live'; span: Span; from: Day; other: DoseId; opens: Day; ref: Ref };

export type Finding =
  /** The date cannot be right as typed. Check the card or the typing first. */
  | { kind: 'misread'; dose: DoseId; given: Day; why: 'before-birth' | 'future' | 'before-earlier-dose'; than?: DoseId }
  /** The date is earlier than the schedule allows. */
  | { kind: 'early'; dose: DoseId; given: Day; opens: Day; days: number; reasons: Reason[] };

export type Rounding = 'earlier' | 'later';

/**
 * Two readings of "nine months" for a child born on the 29th, 30th or 31st.
 * Looking back we take the earlier date, so the past never raises a false alarm.
 * Looking ahead we take the later one, so nobody is sent a day early.
 */
const LOOKING_BACK: Rounding = 'earlier';
const LOOKING_AHEAD: Rounding = 'later';

export function add(from: Day, span: Span, r: Rounding): Day {
  return 'days' in span ? from + span.days : addMonths(from, span.months, r);
}

/** The latest dose recorded before `d` in its own series. Polio at birth does not count towards the gap. */
function previous(d: Dose, given: Card['given']): Dose | undefined {
  return DOSES.filter((o) => o.series === d.series && o.n < d.n && o.n > 0 && given[o.id] !== undefined).sort(
    (a, b) => b.n - a.n,
  )[0];
}

/** Every rule that holds back this dose, with the first day each one allows. */
export function reasons(d: Dose, card: Card, r: Rounding, at?: Day): Reason[] {
  const out: Reason[] = [];
  if (d.age) out.push({ kind: 'age', span: d.age, from: card.birth, opens: add(card.birth, d.age, r), ref: d.age.ref });

  const prev = previous(d, card.given);
  if (d.gap && prev) {
    const from = card.given[prev.id]!;
    out.push({ kind: 'gap', span: d.gap, from, prev: prev.id, opens: add(from, d.gap, r), ref: d.gap.ref });
  }

  if (d.after) {
    const from = card.given[d.after.dose];
    if (from !== undefined) {
      out.push({ kind: 'gap', span: d.after, from, prev: d.after.dose, opens: add(from, d.after, r), ref: d.after.ref });
    }
  }

  if (LIVE_PAIR.series.includes(d.series)) {
    for (const o of DOSES) {
      if (o.series === d.series || !LIVE_PAIR.series.includes(o.series)) continue;
      const from = card.given[o.id];
      // Only an earlier injection on a different day can hold this one back.
      if (from === undefined || at === undefined || from >= at) continue;
      out.push({ kind: 'live', span: { days: LIVE_PAIR.days }, from, other: o.id, opens: from + LIVE_PAIR.days, ref: LIVE_PAIR.ref });
    }
  }
  return out;
}

/** Checks the dates already on the card. An empty list means nothing was given too soon. */
export function audit(card: Card, today: Day): Finding[] {
  const out: Finding[] = [];
  const good: Card = { birth: card.birth, given: {} };

  for (const d of DOSES) {
    const given = card.given[d.id];
    if (given === undefined) continue;
    if (given < card.birth) {
      out.push({ kind: 'misread', dose: d.id, given, why: 'before-birth' });
      continue;
    }
    if (given > today) {
      out.push({ kind: 'misread', dose: d.id, given, why: 'future' });
      continue;
    }
    const before = DOSES.filter((o) => o.series === d.series && o.n < d.n && good.given[o.id] !== undefined)
      .sort((a, b) => b.n - a.n)
      .find((o) => good.given[o.id]! >= given);
    if (before) {
      out.push({ kind: 'misread', dose: d.id, given, why: 'before-earlier-dose', than: before.id });
      continue;
    }
    good.given[d.id] = given;
  }

  for (const d of DOSES) {
    const given = good.given[d.id];
    if (given === undefined) continue;
    const broken = reasons(d, good, LOOKING_BACK, given).filter((r) => r.opens > given);
    if (!broken.length) continue;
    broken.sort((a, b) => b.opens - a.opens);
    const opens = broken[0]!.opens;
    out.push({ kind: 'early', dose: d.id, given, opens, days: opens - given, reasons: broken });
  }
  return out;
}

/** "Within 15 days" includes the fifteenth day. "Before one year" does not include the birthday. */
function tooLateToStart(birth: Day, by: Span, on: Day): boolean {
  const limit = add(birth, by, LOOKING_AHEAD);
  return 'days' in by ? on > limit : on >= limit;
}

export interface Next {
  dose: DoseId;
  visit: Visit;
  /** First day the schedule allows this dose. */
  opens: Day;
  reasons: Reason[];
  /** Days from the planned visit until it opens. Zero or less means it is allowed on that day. */
  wait: number;
  /** The programme no longer starts this series at the child's age. */
  closed: boolean;
  /** The card has this dose, but it was given before nine months, so it is still due. */
  again: boolean;
}

/** The next missing dose of every series, and whether the planned day is too soon for it. */
export function plan(card: Card, on: Day, local: ReadonlySet<DoseId> = new Set()): Next[] {
  const out: Next[] = [];
  const seen = new Set<string>();

  for (const d of DOSES) {
    if (seen.has(d.series)) continue;
    const has = card.given[d.id] !== undefined;
    const earlyMr = d.id === 'MR1' && has && card.given.MR1! < add(card.birth, d.age!, LOOKING_BACK);
    if (has && !(earlyMr && card.given.MR2 === undefined)) continue;
    // A later dose on the card means this one was written elsewhere or missed. That is a question, not a date.
    if (DOSES.some((o) => o.series === d.series && o.n > d.n && card.given[o.id] !== undefined)) continue;
    if (d.local && !local.has(d.id)) continue;
    // The booster waits until the first three doses are done.
    if (d.after && card.given[d.after.dose] === undefined) continue;
    const started = DOSES.some((o) => o.series === d.series && o.n > 0 && card.given[o.id] !== undefined);
    const closed = !started && !!d.startBy && tooLateToStart(card.birth, d.startBy, on);
    // A birth dose that was not given in its first days is simply no longer due.
    if (closed && d.n === 0 && d.id !== 'BCG') continue;

    const rs = reasons(d, card, LOOKING_AHEAD, on);
    if (d.together && card.given[d.together.dose] === undefined) {
      const partner = DOSE[d.together.dose];
      const before = DOSES.find((o) => o.series === partner.series && o.n === partner.n - 1)!;
      // The partner dose is not next yet, so neither is this one.
      if (card.given[before.id] === undefined) continue;
      rs.push(...reasons(partner, card, LOOKING_AHEAD, on));
    }
    seen.add(d.series);
    if (earlyMr) {
      const from = card.given.MR1!;
      rs.push({ kind: 'gap', span: { days: 28 }, from, prev: 'MR1', opens: from + 28, ref: DOSE.PENTA2.gap!.ref });
    }
    const opens = Math.max(card.birth, ...rs.map((r) => r.opens));
    out.push({
      dose: d.id,
      visit: d.visit,
      opens,
      reasons: rs.filter((r) => r.opens > on).sort((a, b) => b.opens - a.opens),
      wait: opens - on,
      closed,
      again: earlyMr,
    });
  }
  return out;
}

export interface VisitAnswer {
  visit: Visit;
  doses: Next[];
  /** Allowed on the planned day. */
  open: Next[];
  /** Not allowed yet. */
  soon: Next[];
  /** First day when every dose of this visit is allowed, so it can be one trip. */
  allOpen: Day;
  /** Not started in time for the programme. The nurse decides what replaces it. */
  closed: Next[];
}

/** Answers the question for one planned day: is it too soon for the visit that comes next? */
export function visitAnswer(card: Card, on: Day, local?: ReadonlySet<DoseId>): VisitAnswer | null {
  const all = plan(card, on, local);
  const live = all.filter((n) => !n.closed);
  if (!live.length) return null;
  const order: Visit[] = ['birth', 'w6', 'w10', 'w14', 'm9', 'm16', 'y5'];
  const visit = order.find((v) => live.some((n) => n.visit === v))!;
  // A dose from a later visit is included when it is already allowed on the day.
  const doses = live.filter((n) => n.visit === visit || n.wait <= 0);
  const soon = doses.filter((n) => n.wait > 0);
  return {
    visit,
    doses,
    open: doses.filter((n) => n.wait <= 0),
    soon,
    allOpen: Math.max(on, ...soon.map((n) => n.opens)),
    closed: all.filter((n) => n.closed),
  };
}

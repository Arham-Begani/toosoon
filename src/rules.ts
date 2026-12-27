/**
 * Every timing rule TooSoon knows, in one file, each with the page it was read from.
 *
 * Nothing else in the app holds a number about vaccines. If a rule is wrong,
 * this is the only file to fix.
 */

export const SOURCES = {
  handbook: {
    title: 'Immunization Handbook for Medical Officers, Unit 2: National Immunization Schedule',
    by: 'Ministry of Health and Family Welfare, Government of India',
    url: 'https://main.mohfw.gov.in/sites/default/files/Unit2NationalImmunizationSchedule.pdf',
  },
  moFaq: {
    title: 'Frequently asked questions on immunization',
    by: 'Ministry of Health and Family Welfare, Government of India',
    url: 'https://main.mohfw.gov.in/sites/default/files/FrequentlyaskedquestionsImmunization.pdf',
  },
  hwFaq: {
    title: 'FAQ on Immunization for Health Workers',
    by: 'National Health Mission, Government of India',
    url: 'https://nhm.gov.in/New_Updates_2018/NHM_Components/Immunization/Guildelines_for_immunization/FAQ_on_Immunization_for_Health_Workers-English.pdf',
  },
  pib2026: {
    title: 'Celebrating the Power of Vaccines (17 March 2026)',
    by: 'Press Information Bureau, Government of India',
    url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/mar/doc2026320830601.pdf',
  },
  tnFipv: {
    title: 'Third fractional IPV dose at 9 to 12 months, from January 2023',
    by: 'DT Next, on the Tamil Nadu public health directorate’s letter',
    url: 'https://www.dtnext.in/tamilnadu/2022/12/31/dph-issues-guidelines-on-administration-of-fractional-dose-of-polio-vax',
  },
} as const;

export type SourceId = keyof typeof SOURCES;
export interface Ref {
  source: SourceId;
  where: string;
}

export type Visit = 'birth' | 'w6' | 'w10' | 'w14' | 'm9' | 'm16' | 'y5';
export const VISITS: Visit[] = ['birth', 'w6', 'w10', 'w14', 'm9', 'm16', 'y5'];

/** A length of time as the source writes it: days, or completed calendar months. */
export type Span = { days: number } | { months: number };

export type Series = 'BCG' | 'HEPB' | 'OPV' | 'PENTA' | 'ROTA' | 'FIPV' | 'PCV' | 'MR' | 'JE' | 'DPT';

export interface Dose {
  id: DoseId;
  series: Series;
  /** Place in the series, used to find the dose before it. */
  n: number;
  visit: Visit;
  /** The child must be at least this old. */
  age?: Span & { ref: Ref };
  /** At least this long after the dose before it. */
  gap?: Span & { ref: Ref };
  /** At least this long after a dose of another series, which must be done first. */
  after?: Span & { dose: DoseId; ref: Ref };
  /** Given in the same visit as this dose, never before it. Used for planning only. */
  together?: { dose: DoseId; ref: Ref };
  /** A series that has not been started by this age is no longer started in the programme. */
  startBy?: Span & { ref: Ref };
  /** Not given everywhere: only some districts, or sources disagree. Off unless the card has it. */
  local?: boolean;
}

export type DoseId =
  | 'BCG' | 'HEPB0' | 'OPV0'
  | 'OPV1' | 'PENTA1' | 'ROTA1' | 'FIPV1' | 'PCV1'
  | 'OPV2' | 'PENTA2' | 'ROTA2'
  | 'OPV3' | 'PENTA3' | 'ROTA3' | 'FIPV2' | 'PCV2'
  | 'MR1' | 'PCVB' | 'FIPV3' | 'JE1'
  | 'DPTB1' | 'OPVB' | 'MR2' | 'JE2'
  | 'DPTB2';

const table = (where: string): Ref => ({ source: 'handbook', where });
const FOUR_WEEKS = { days: 28, ref: { source: 'moFaq', where: 'page 280' } as Ref };
const SIX_WEEKS = { days: 42, ref: table('page 19') };
const PENTA_SIX_WEEKS = { days: 42, ref: { source: 'moFaq', where: 'page 284' } as Ref };
const FOURTEEN_WEEKS = { days: 98, ref: table('page 19') };
const NINE_MONTHS = { months: 9, ref: table('page 19') };
const SIXTEEN_MONTHS = { months: 16, ref: table('page 20') };
const BOOSTER_GAP = { months: 6, ref: { source: 'hwFaq', where: 'question 49, page 22' } as Ref };
const PCV_GAP = { days: 56, ref: { source: 'hwFaq', where: 'question 49, page 22' } as Ref };
const BY_ONE_YEAR = { months: 12, ref: { source: 'hwFaq', where: 'question 23, page 10' } as Ref };
const BY_FIVE_YEARS = { months: 60, ref: { source: 'hwFaq', where: 'question 23, page 10' } as Ref };

export const DOSES: Dose[] = [
  { id: 'BCG', series: 'BCG', n: 0, visit: 'birth', startBy: BY_ONE_YEAR },
  { id: 'HEPB0', series: 'HEPB', n: 0, visit: 'birth', startBy: { days: 1, ref: table('page 19') } },
  { id: 'OPV0', series: 'OPV', n: 0, visit: 'birth', startBy: { days: 15, ref: { source: 'hwFaq', where: 'question 31, page 15' } } },

  { id: 'OPV1', series: 'OPV', n: 1, visit: 'w6', age: SIX_WEEKS, startBy: BY_FIVE_YEARS },
  { id: 'PENTA1', series: 'PENTA', n: 1, visit: 'w6', age: PENTA_SIX_WEEKS, startBy: BY_ONE_YEAR },
  { id: 'ROTA1', series: 'ROTA', n: 1, visit: 'w6', age: SIX_WEEKS, startBy: BY_ONE_YEAR },
  { id: 'FIPV1', series: 'FIPV', n: 1, visit: 'w6', age: SIX_WEEKS, startBy: BY_ONE_YEAR },
  { id: 'PCV1', series: 'PCV', n: 1, visit: 'w6', age: SIX_WEEKS, startBy: BY_ONE_YEAR },

  { id: 'OPV2', series: 'OPV', n: 2, visit: 'w10', gap: FOUR_WEEKS },
  { id: 'PENTA2', series: 'PENTA', n: 2, visit: 'w10', gap: FOUR_WEEKS },
  { id: 'ROTA2', series: 'ROTA', n: 2, visit: 'w10', gap: FOUR_WEEKS },

  { id: 'OPV3', series: 'OPV', n: 3, visit: 'w14', gap: FOUR_WEEKS },
  { id: 'PENTA3', series: 'PENTA', n: 3, visit: 'w14', gap: FOUR_WEEKS },
  { id: 'ROTA3', series: 'ROTA', n: 3, visit: 'w14', gap: FOUR_WEEKS },
  {
    id: 'FIPV2', series: 'FIPV', n: 2, visit: 'w14', age: FOURTEEN_WEEKS, gap: FOUR_WEEKS,
    together: { dose: 'PENTA3', ref: { source: 'hwFaq', where: 'page 55' } },
  },
  { id: 'PCV2', series: 'PCV', n: 2, visit: 'w14', gap: PCV_GAP },

  { id: 'MR1', series: 'MR', n: 1, visit: 'm9', age: NINE_MONTHS, startBy: BY_FIVE_YEARS },
  { id: 'PCVB', series: 'PCV', n: 3, visit: 'm9', age: NINE_MONTHS, gap: PCV_GAP },
  {
    id: 'FIPV3', series: 'FIPV', n: 3, visit: 'm9', local: true, gap: FOUR_WEEKS,
    age: { months: 9, ref: { source: 'tnFipv', where: 'not in the March 2026 national list' } },
  },
  { id: 'JE1', series: 'JE', n: 1, visit: 'm9', local: true, age: NINE_MONTHS },

  {
    id: 'DPTB1', series: 'DPT', n: 1, visit: 'm16', age: SIXTEEN_MONTHS,
    after: { months: 6, dose: 'PENTA3', ref: { source: 'hwFaq', where: 'pages 57 to 59' } },
  },
  { id: 'OPVB', series: 'OPV', n: 4, visit: 'm16', age: SIXTEEN_MONTHS, gap: BOOSTER_GAP },
  { id: 'MR2', series: 'MR', n: 2, visit: 'm16', age: SIXTEEN_MONTHS, gap: { months: 1, ref: table('page 20, note') } },
  {
    id: 'JE2', series: 'JE', n: 2, visit: 'm16', local: true, age: SIXTEEN_MONTHS,
    gap: { months: 3, ref: table('page 20, note') },
  },

  { id: 'DPTB2', series: 'DPT', n: 2, visit: 'y5', age: { months: 60, ref: table('page 20') }, gap: BOOSTER_GAP },
];

export const DOSE: Record<DoseId, Dose> = Object.fromEntries(DOSES.map((d) => [d.id, d])) as Record<DoseId, Dose>;

/** MR and JE are both live injections: the same day at different sites, or at least 28 days apart. */
export const LIVE_PAIR = {
  series: ['MR', 'JE'] as Series[],
  days: 28,
  ref: { source: 'moFaq', where: 'page 289' } as Ref,
};

/** An MR dose given before nine months does not replace the nine-month dose. */
export const EARLY_MR_REF: Ref = { source: 'moFaq', where: 'page 289' };

/** A late dose never means starting again. */
export const NO_RESTART_REF: Ref = { source: 'hwFaq', where: 'question 22, page 9' };

/** A shorter gap may not give the body time to build enough protection. */
export const WHY_GAP_REF: Ref = { source: 'moFaq', where: 'page 280' };

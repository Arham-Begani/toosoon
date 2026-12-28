import type { Day } from './dates';
import type { Reason } from './check';
import { full, NAME, WORDS, type Lang } from './i18n';
import { DOSE, EARLY_MR_REF, SOURCES, type DoseId, type Ref } from './rules';
import type { Typed, View } from './view';

export interface Question {
  text: string;
  /** The same question in English, for a nurse who reads English. */
  english?: string;
  source: string;
}

const SOURCE_NAME: Record<Ref['source'], string> = {
  handbook: 'Health ministry handbook for medical officers',
  moFaq: 'Health ministry FAQ',
  hwFaq: 'National Health Mission FAQ for health workers',
  pib2026: SOURCES.pib2026.title,
  tnFipv: 'Tamil Nadu public health directorate',
};

export const cite = (r: Ref): string => `${SOURCE_NAME[r.source]}, ${r.where}`;

export function prevName(lang: Lang, r: Reason): string {
  void lang;
  return r.kind === 'gap' ? NAME[r.prev] : r.kind === 'live' ? NAME[r.other] : '';
}

function ask(lang: Lang, v: View, t: Typed): { text: string; ref: Ref }[] {
  const w = WORDS[lang];
  const names = (ids: DoseId[]) => w.list(ids.map((id) => NAME[id]));
  const out: { text: string; ref: Ref }[] = [];
  const birth = t.birth!;

  for (const m of v.misread) {
    out.push({ text: w.qMisread(names(m.doses), full(lang, m.on)), ref: { source: 'handbook', where: 'pages 19 and 20' } });
  }

  for (const m of v.early) {
    // The ministry answers this one itself: the nine-month dose is still due.
    const mr = m.doses.includes('MR1') && m.reason?.kind === 'age';
    if (mr) {
      const opens = Math.max(m.opens, m.on + 28);
      out.push({ text: w.qEarlyMr(NAME.MR1, full(lang, m.on), full(lang, opens)), ref: EARLY_MR_REF });
    }
    const rest = mr ? m.doses.filter((d) => d !== 'MR1') : m.doses;
    if (!rest.length || !m.reason) continue;
    const many = rest.length > 1;
    const r = m.reason;
    // Each vaccine cites its own page where it has one.
    const ref = r.kind === 'age' ? (DOSE[rest.find((d) => d.startsWith('PENTA')) ?? rest[0]!].age?.ref ?? r.ref) : r.ref;
    out.push({
      ref,
      text:
        r.kind === 'age'
          ? w.qAge(names(rest), many, full(lang, m.on), m.on - birth, w.span(r.span), full(lang, m.opens))
          : w.qGap(names(rest), many, full(lang, m.on), m.on - r.from, prevName(lang, r), w.span(r.span), full(lang, m.opens)),
    });
  }

  const p = v.planned;
  if (p?.soon.length) {
    const worst = p.soon.reduce((a, b) => (b.opens > a.opens ? b : a));
    out.push({
      text: w.qPlan(full(lang, p.on), names(p.soon.map((n) => n.dose)), p.soon.length > 1, full(lang, worst.opens), full(lang, p.allOpen)),
      ref: worst.reasons[0]!.ref,
    });
  }

  if (v.closed.length) out.push({ text: w.qClosed(names(v.closed.map((n) => n.dose))), ref: { source: 'hwFaq', where: 'question 23, page 10' } });
  return out;
}

export function questions(lang: Lang, v: View, t: Typed): Question[] {
  if (t.birth === null) return [];
  const mine = ask(lang, v, t);
  const english = lang === 'en' ? [] : ask('en', v, t);
  return mine.map((q, i) => ({ text: q.text, english: english[i]?.text, source: cite(q.ref) }));
}

const INK = '#35207A';
const QUIET = '#5B5276';

/** Draws the slip as a picture, so it can be sent in a message without a printer. */
export async function picture(lang: Lang, qs: Question[], birth: Day, today: Day): Promise<Blob> {
  const w = WORDS[lang];
  const W = 1080;
  const pad = 84;
  const family = `Anek, 'Anek Deva', 'Anek Knda', sans-serif`;
  const font = (px: number, weight: number) => `${weight} ${px}px ${family}`;
  await Promise.all([font(40, 700), font(40, 450)].map((f) => document.fonts.load(f, `${w.slipTitle} Aa`)));

  const draw = (c: CanvasRenderingContext2D, paint: boolean): number => {
    let y = pad;
    const block = (text: string, px: number, weight: number, color: string, lead: number, x = pad) => {
      c.font = font(px, weight);
      c.fillStyle = color;
      const lines: string[] = [];
      let line = '';
      for (const word of text.split(' ')) {
        const next = line ? `${line} ${word}` : word;
        if (line && c.measureText(next).width > W - pad - x) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
      for (const l of lines) {
        y += lead;
        if (paint) c.fillText(l, x, y);
      }
    };
    block(w.slipTitle, 72, 750, INK, 66);
    y += 22;
    block(`${w.slipBorn(full(lang, birth))}. ${w.slipMade(full(lang, today))}.`, 32, 450, QUIET, 40);
    y += 34;
    qs.forEach((q, i) => {
      if (paint) {
        c.fillStyle = INK;
        c.fillRect(pad, y, W - 2 * pad, 3);
      }
      y += 20;
      const top = y;
      block(q.text, 40, 550, INK, 54, pad + 66);
      if (paint) {
        c.font = font(40, 750);
        c.fillStyle = INK;
        c.fillText(`${i + 1}`, pad, top + 54);
      }
      if (q.english) {
        y += 8;
        block(q.english, 30, 450, QUIET, 40, pad + 66);
      }
      y += 6;
      block(`${w.slipSource}: ${q.source}`, 26, 450, QUIET, 36, pad + 66);
      y += 18;
      block(w.slipAnswer, 28, 550, QUIET, 36, pad + 66);
      y += 62;
      if (paint) {
        c.fillStyle = '#B9B2CF';
        c.fillRect(pad + 66, y, W - 2 * pad - 66, 2);
      }
      y += 40;
    });
    block(w.slipFoot, 26, 450, QUIET, 36);
    return y + pad - 20;
  };

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = 10;
  const h = draw(canvas.getContext('2d')!, false);
  canvas.height = Math.ceil(h);
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#FFFFFF';
  c.fillRect(0, 0, W, h);
  draw(c, true);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('No picture'))), 'image/png'));
}

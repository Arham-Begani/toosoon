import { h } from './dom';
import { NAME, WORDS, type Lang, type Words } from './i18n';
import { DOSES, SOURCES, type Dose, type Ref } from './rules';

const link = (r: Ref) => h('a', { href: SOURCES[r.source].url }, `${SHORT[r.source]}, ${r.where}`);
const SHORT: Record<Ref['source'], string> = {
  handbook: 'Ministry handbook', moFaq: 'Ministry FAQ', hwFaq: 'NHM health workers’ FAQ', pib2026: 'PIB, March 2026', tnFipv: 'DT Next, 2022',
};

function earliest(d: Dose): string {
  if (d.age) return WORDS.en.span(d.age);
  return d.n === 0 ? 'Birth' : 'No set age';
}

function gap(d: Dose): string {
  const out: string[] = [];
  if (d.gap) out.push(`${WORDS.en.span(d.gap)} after the dose before`);
  if (d.after) out.push(`${WORDS.en.span(d.after)} after ${NAME[d.after.dose]}`);
  if (d.together) out.push(`with ${NAME[d.together.dose]}`);
  if (d.series === 'MR') out.push('same day as JE, or 28 days apart');
  return out.join('; ') || 'None';
}

function refs(d: Dose): Ref[] {
  const all = [d.age?.ref, d.gap?.ref, d.after?.ref, d.together?.ref].filter((r): r is Ref => !!r);
  if (!all.length && d.startBy) all.push(d.startBy.ref);
  return all.filter((r, i) => all.findIndex((o) => o.source === r.source && o.where === r.where) === i);
}

export function whySection(w: Words, lang: Lang): HTMLElement {
  return h('section', { class: 'why' },
    h('div', { class: 'cant' }, h('h2', {}, w.safetyTitle), h('ul', {}, ...w.safety.map((s) => h('li', {}, s)))),
    h('div', { class: 'long', lang: 'en' },
      h('h2', {}, 'Why a few days matter'),
      h('p', {}, 'Vaccine programmes count the children who missed a dose. A dose given too early is harder to see, because the box on the card is filled in.'),
      h('p', {},
        'In a 2015 survey in Tamil Nadu, 1,991 children had cards showing every vaccine. For 228 of them, at least one dose was mistimed. Most often it was measles before 270 days of age (137 children) or two pentavalent doses less than 28 days apart (103). ',
        h('a', { href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5555068/' }, 'Murhekar and others, 2017'),
      ),
      h('p', {},
        'Across India, a 2019 to 2021 survey looked at 48,928 children who had their measles vaccine. 3.6% got it early, by three days or more. ',
        h('a', { href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11927836/' }, 'Debnath and others, 2024'),
      ),
      h('p', {}, 'The health ministry gives the reason a gap matters: when it is shorter, the body may not make enough antibodies. ', link({ source: 'moFaq', where: 'page 280' })),
      h('p', {},
        'Dates are also hard to work out by hand. At six centres in Pakistan and Bangladesh, trained vaccinators scheduled 96.8% of due doses correctly. Software with fixed rules scheduled 99.8%. That was a different tool for health workers, not this one. ',
        h('a', { href: 'https://pediatrics.jmir.org/2023/1/e40269' }, 'JMIR Pediatrics and Parenting, 2023'),
      ),

      h('h2', {}, 'Where each rule comes from'),
      h('p', {}, 'These are the only vaccine numbers in TooSoon. There is no AI in the answer.'),
      h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Rules and sources' },
        h('table', {},
          h('thead', {}, h('tr', {}, ...['Vaccine', 'Earliest age', 'Shortest wait', 'Read from'].map((t) => h('th', { scope: 'col' }, t)))),
          h('tbody', {},
            ...DOSES.map((d) =>
              h('tr', {},
                h('th', { scope: 'row' }, NAME[d.id]), h('td', {}, earliest(d)), h('td', {}, gap(d)),
                h('td', {}, ...refs(d).flatMap((r, i) => [i ? '; ' : '', link(r)])),
              ),
            ),
          ),
        ),
      ),
      h('p', {}, 'fIPV 3 is checked only if your card has a box for it. Tamil Nadu’s health directorate started it in January 2023, but the national list published in March 2026 doesn’t show it.'),

      h('h2', {}, 'How it was checked'),
      h('p', {}, 'A second program, written separately and working a different way, checked 100,000 made-up cards. The two agreed on all 1,298,962 doses. Then each of the 31 timing rules was changed by one day or month in each direction, and the tests caught all 62 changes.'),
      h('p', {}, 'That shows the sums follow the rules. No health worker has reviewed how the rules were read yet.'),

      h('h2', {}, 'Your dates stay with you'),
      h('p', {}, 'Everything runs on this phone or computer. Nothing you type is sent or saved, so closing the page clears it. After the first visit it also opens without internet.'),
      lang === 'en' ? null : h('p', {}, 'This part is in English only.'),
      h('p', { class: 'made' }, 'Made by Arham Begani with Claude. Every sample card is made up. ', h('a', { href: 'https://github.com/Arham-Begani/toosoon' }, 'Read the code')),
    ),
  );
}

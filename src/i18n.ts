import { parts, type Day } from './dates';
import type { Reason } from './check';
import type { DoseId, Series, Span, Visit } from './rules';

export type Lang = 'en' | 'hi' | 'kn';
export const LANGS: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'hi', name: 'हिन्दी' },
  { id: 'kn', name: 'ಕನ್ನಡ' },
];

/** Vaccine names stay as they are printed on the card, in every language. */
export const NAME: Record<DoseId, string> = {
  BCG: 'BCG', HEPB0: 'Hep\u00a0B\u00a00', OPV0: 'OPV\u00a00',
  OPV1: 'OPV\u00a01', PENTA1: 'Penta\u00a01', ROTA1: 'Rota\u00a01', FIPV1: 'fIPV\u00a01', PCV1: 'PCV\u00a01',
  OPV2: 'OPV\u00a02', PENTA2: 'Penta\u00a02', ROTA2: 'Rota\u00a02',
  OPV3: 'OPV\u00a03', PENTA3: 'Penta\u00a03', ROTA3: 'Rota\u00a03', FIPV2: 'fIPV\u00a02', PCV2: 'PCV\u00a02',
  MR1: 'MR\u00a01', PCVB: 'PCV\u00a0booster', FIPV3: 'fIPV\u00a03', JE1: 'JE\u00a01',
  DPTB1: 'DPT\u00a0booster\u00a01', OPVB: 'OPV\u00a0booster', MR2: 'MR\u00a02', JE2: 'JE\u00a02',
  DPTB2: 'DPT\u00a0booster\u00a02',
};

export interface Words {
  title: string;
  intro: string;
  born: string;
  visit: Record<Visit, string>;
  tooSoon: string;
  allowed: string;
  fine: string;
  madeUp: (n: number, of: number) => string;
  mine: string;
  another: string;
  see: string;
  clear: string;
  datesHint: string;
  badDate: string;
  planned: string;
  edit: string;
  done: string;
  own: string;
  localHint: string;
  protects: Record<Series, string>;
  photoAdd: string;
  photoSample: string;
  photoRemove: string;
  photoNote: string;
  photoAlt: string;
  bigger: string;
  smaller: string;
  turn: string;
  today: string;
  tomorrow: string;
  days: (n: number) => string;
  span: (s: Span) => string;
  list: (names: string[]) => string;
  soonBy: (n: number) => string;
  why: (r: Reason, opens: string, prev: string) => string;
  from: (date: string) => string;
  now: string;

  hVisitEarly: (visit: string, n: number) => string;
  hDoseEarly: (names: string[], n: number) => string;
  hManyEarly: (n: number) => string;
  hNoneEarly: string;
  hPlanSoon: (day: string, n: number) => string;
  hPlanAlso: (day: string) => string;
  hPlanOk: (day: string) => string;
  hNext: (visit: string, day: string) => string;
  hNextNow: (visit: string) => string;
  hDoses: (names: string[], day: string | null) => string;
  hMisread: string;
  hDone: string;
  tMisread: (names: string, date: string, why: 'before-birth' | 'future' | 'before-earlier-dose') => string;
  tPlan: (allDay: string, all: number, open: string[], onDay: string) => string;
  tAsk: string;
  tClose: string;
  tMr: string;
  tLate: string;
  tAllOk: string;
  tBorn: string;

  slipTitle: string;
  slipLead: string;
  slipNone: string;
  slipBorn: (d: string) => string;
  slipMade: (d: string) => string;
  slipAnswer: string;
  slipFoot: string;
  slipSource: string;
  qAge: (names: string, many: boolean, on: string, age: number, span: string, opens: string) => string;
  qGap: (names: string, many: boolean, on: string, after: number, prev: string, span: string, opens: string) => string;
  qEarlyMr: (name: string, on: string, opens: string) => string;
  qPlan: (on: string, names: string, many: boolean, opens: string, all: string) => string;
  qMisread: (names: string, on: string) => string;
  qClosed: (names: string) => string;
  print: string;
  save: string;
  share: string;
  sharing: string;
  draft: string;
  safety: string[];
  safetyTitle: string;
}

const spanEn = (s: Span): string =>
  'days' in s ? `${s.days / 7} weeks` : s.months === 60 ? '5 years' : s.months === 1 ? '1 month' : `${s.months} months`;

const en: Words = {
  title: 'Is it too soon?',
  intro: 'Type the dates from your child’s vaccine card. You’ll see if any dose was given before India’s schedule allows it, and the first day the next one can be.',
  born: 'Born',
  visit: { birth: 'Birth', w6: '6 weeks', w10: '10 weeks', w14: '14 weeks', m9: '9 months', m16: '16 to 24 months', y5: '5 to 6 years' },
  tooSoon: 'Too soon',
  allowed: 'Allowed',
  fine: 'Fine',
  madeUp: (n, of) => `Made-up card ${n} of ${of}`,
  mine: 'Check my child’s card',
  another: 'Show another',
  see: 'See a made-up card',
  clear: 'Clear the card',
  datesHint: 'Day, month, year. Typing 191026 works too.',
  badDate: 'Type day, month, year, like 19/10/26',
  planned: 'planned',
  edit: 'Different dates?',
  done: 'Done',
  own: 'Leave a box empty if that vaccine isn’t on the card.',
  localHint: 'only if your card has it',
  protects: {
    BCG: 'tuberculosis', HEPB: 'hepatitis B', OPV: 'polio, by mouth',
    PENTA: 'diphtheria, whooping cough, tetanus, hepatitis B, Hib', ROTA: 'severe diarrhoea', FIPV: 'polio, by injection',
    PCV: 'pneumonia', MR: 'measles and rubella', JE: 'Japanese encephalitis', DPT: 'diphtheria, whooping cough, tetanus',
  },
  photoAdd: 'Add a photo of the card',
  photoSample: 'Try a made-up one',
  photoRemove: 'Remove',
  photoNote: 'The photo stays on this phone. TooSoon doesn’t read it, because one misread digit would be a false alarm.',
  photoAlt: 'Your photo of the vaccine card',
  bigger: 'Bigger',
  smaller: 'Smaller',
  turn: 'Turn',
  today: 'Today',
  tomorrow: 'Tomorrow',
  days: (n) => (n === 1 ? '1 day' : `${n} days`),
  span: spanEn,
  list: (n) => (n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`),
  soonBy: (n) => `${n === 1 ? '1 day' : `${n} days`} too soon`,
  why: (r, opens, prev) =>
    r.kind === 'age' ? `Allowed from ${opens}, at ${spanEn(r.span)} old.` : `Allowed from ${opens}, ${spanEn(r.span)} after ${prev}.`,
  from: (d) => `Allowed from ${d}`,
  now: 'Allowed now',

  hVisitEarly: (v, n) => (v === 'Birth' ? `The birth doses were ${en.soonBy(n)}.` : `The ${v.replace(' weeks', '-week').replace(' months', '-month')} visit was ${en.soonBy(n)}.`),
  hDoseEarly: (names, n) => `${en.list(names)} ${names.length > 1 ? 'were' : 'was'} ${en.soonBy(n)}.`,
  hManyEarly: (n) => `${n} visits were too soon.`,
  hNoneEarly: 'Nothing was too soon.',
  hPlanSoon: (d, n) => `${d} is ${en.soonBy(n)}.`,
  hPlanAlso: (d) => `${d} is too soon as well.`,
  hPlanOk: (d) => `${d} is fine.`,
  hNext: (v, d) => `The ${v.replace(' weeks', '-week').replace(' months', '-month').replace(' years', '-year')} vaccines open on ${d}.`,
  hNextNow: (v) => `The ${v === 'Birth' ? 'birth' : v.replace(' weeks', '-week').replace(' months', '-month').replace(' years', '-year')} vaccines are allowed now.`,
  hDoses: (names, d) => `${en.list(names)} ${names.length > 1 ? 'are' : 'is'} allowed ${d === null ? 'now' : `from ${d}`}.`,
  hMisread: 'Check one date first.',
  hDone: 'Every box is filled.',
  tMisread: (names, date, why) =>
    `${names}: ${date} is ${why === 'before-birth' ? 'before the birthday' : why === 'future' ? 'still to come' : 'not after the dose before it'}. Look at the card again.`,
  tPlan: (all, n, open, on) =>
    `Go on ${all} or later: ${n === 1 ? 'the vaccine is' : `all ${n} vaccines are`} allowed that day.${open.length ? ` On ${on}, only ${en.list(open)} ${open.length > 1 ? 'are' : 'is'}.` : ''}`,
  tAsk: 'Ask the nurse if any dose needs repeating. The question is written out below.',
  tClose: 'That is close to the line, so it may still count. Ask.',
  tMr: 'The health ministry says the nine-month measles-rubella dose is still due after an early one. Ask for it.',
  tLate: 'A late dose is fine. Nobody has to start again.',
  tAllOk: 'Every dose on this card was on or after its first allowed day.',
  tBorn: 'Now type the date of each visit on the card.',

  slipTitle: 'Questions for the nurse',
  slipLead: 'Show this at the clinic, or send it ahead.',
  slipNone: 'No questions this time',
  slipBorn: (d) => `Child born ${d}`,
  slipMade: (d) => `Written ${d}`,
  slipAnswer: 'Nurse’s answer',
  slipFoot: 'Dates typed by the family from the card. TooSoon compares dates with the national schedule. It is not medical advice.',
  slipSource: 'Source',
  qAge: (names, many, on, age, span, opens) =>
    `${names} ${many ? 'were' : 'was'} given on ${on}, at ${age} days old. The schedule starts ${many ? 'them' : 'it'} at ${span}, which was ${opens}. ${many ? 'Do any of them' : 'Does it'} need to be given again?`,
  qGap: (names, many, on, after, prev, span, opens) =>
    `${names} ${many ? 'were' : 'was'} given on ${on}, ${after} days after ${prev}. The schedule asks for at least ${span}, which was ${opens}. ${many ? 'Do any of them' : 'Does it'} need to be given again?`,
  qEarlyMr: (name, on, opens) =>
    `${name} was given on ${on}, before 9 months. The health ministry says the nine-month dose is still due after that, from ${opens}. Which day should we come?`,
  qPlan: (on, names, many, opens, all) =>
    `The card says to come on ${on}. ${names} ${many ? 'are' : 'is'} not allowed until ${opens}. Can we come on ${all} instead?`,
  qMisread: (names, on) => `The card seems to say ${on} for ${names}, which can’t be right. What is the correct date?`,
  qClosed: (names) => `${names} had not been started by the first birthday. What does the programme give instead?`,
  print: 'Print it',
  save: 'Save as a picture',
  share: 'Send it',
  sharing: 'Questions for the nurse',
  draft: '',
  safetyTitle: 'What TooSoon can’t tell you',
  safety: [
    'Whether your child is protected. An early dose may still have worked. Only a health worker can decide.',
    'Whether to repeat or skip a dose. Never do either because of this page.',
    'Anything about a child who is unwell. Call a doctor.',
  ],
};

const spanHi = (s: Span): string =>
  'days' in s ? `${s.days / 7} हफ़्ते` : s.months === 60 ? '5 साल' : `${s.months} महीने`;

const hi: Words = {
  title: 'क्या अभी जल्दी है?',
  intro: 'अपने बच्चे के टीका कार्ड की तारीखें लिखें। पता चलेगा कि कोई टीका भारत की समय-सारणी से पहले तो नहीं लगा, और अगला टीका किस दिन से लग सकता है।',
  born: 'जन्म',
  visit: { birth: 'जन्म पर', w6: '6 हफ़्ते', w10: '10 हफ़्ते', w14: '14 हफ़्ते', m9: '9 महीने', m16: '16 से 24 महीने', y5: '5 से 6 साल' },
  tooSoon: 'बहुत जल्दी',
  allowed: 'लग सकता है',
  fine: 'ठीक',
  madeUp: (n, of) => `बनावटी कार्ड ${n} / ${of}`,
  mine: 'अपने बच्चे का कार्ड जाँचें',
  another: 'दूसरा दिखाएँ',
  see: 'बनावटी कार्ड देखें',
  clear: 'कार्ड खाली करें',
  datesHint: 'दिन, महीना, साल। 191026 भी लिख सकते हैं।',
  badDate: 'दिन, महीना, साल लिखें, जैसे 19/10/26',
  planned: 'आगे की तारीख',
  edit: 'अलग तारीखें?',
  done: 'हो गया',
  own: 'जो टीका कार्ड पर नहीं है, उसका खाना खाली छोड़ दें।',
  localHint: 'सिर्फ़ अगर कार्ड पर हो',
  protects: {
    BCG: 'टीबी', HEPB: 'हेपेटाइटिस बी', OPV: 'पोलियो, बूँदें', PENTA: 'गलघोंटू, काली खाँसी, टिटनस, हेपेटाइटिस बी, हिब',
    ROTA: 'गंभीर दस्त', FIPV: 'पोलियो, इंजेक्शन', PCV: 'निमोनिया', MR: 'खसरा और रूबेला', JE: 'जापानी बुखार', DPT: 'गलघोंटू, काली खाँसी, टिटनस',
  },
  photoAdd: 'कार्ड की फ़ोटो लगाएँ',
  photoSample: 'बनावटी फ़ोटो',
  photoRemove: 'हटाएँ',
  photoNote: 'फ़ोटो इसी फ़ोन में रहती है। TooSoon उसे पढ़ता नहीं, क्योंकि एक ग़लत अंक से झूठी चेतावनी मिल सकती है।',
  photoAlt: 'टीका कार्ड की आपकी फ़ोटो',
  bigger: 'बड़ा',
  smaller: 'छोटा',
  turn: 'घुमाएँ',
  today: 'आज',
  tomorrow: 'कल',
  days: (n) => `${n} दिन`,
  span: spanHi,
  list: (n) => (n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} और ${n.at(-1)}`),
  soonBy: (n) => `${n} दिन जल्दी`,
  why: (r, opens, prev) =>
    r.kind === 'age' ? `${opens} से लग सकता है, ${spanHi(r.span)} की उम्र पर।` : `${opens} से लग सकता है, ${prev} के ${spanHi(r.span)} बाद।`,
  from: (d) => `${d} से लग सकता है`,
  now: 'अब लग सकता है',

  hVisitEarly: (v, n) => `${v} वाले टीके ${n} दिन जल्दी लगे।`,
  hDoseEarly: (names, n) => `${hi.list(names)}: ${n} दिन जल्दी।`,
  hManyEarly: (n) => `${n} बार टीके जल्दी लगे।`,
  hNoneEarly: 'कोई टीका जल्दी नहीं लगा।',
  hPlanSoon: (d, n) => `${d} ${n} दिन जल्दी है।`,
  hPlanAlso: (d) => `${d} भी जल्दी है।`,
  hPlanOk: (d) => `${d} ठीक है।`,
  hNext: (v, d) => `${v} वाले टीके ${d} से लग सकते हैं।`,
  hNextNow: (v) => `${v} वाले टीके अब लग सकते हैं।`,
  hDoses: (names, d) => `${hi.list(names)}: ${d === null ? 'अब' : `${d} से`} लग सकता है।`,
  hMisread: 'पहले एक तारीख देख लें।',
  hDone: 'सारे खाने भरे हैं।',
  tMisread: (names, date, why) =>
    `${names}: ${date} ${why === 'before-birth' ? 'जन्म से पहले की तारीख है' : why === 'future' ? 'अभी आई नहीं है' : 'पिछले टीके के बाद की तारीख नहीं है'}। कार्ड दोबारा देखें।`,
  tPlan: (all, n, open, on) =>
    `${all} को या उसके बाद जाएँ: उस दिन ${n === 1 ? 'यह टीका' : `सभी ${n} टीके`} लग सकते हैं।${open.length ? ` ${on} को सिर्फ़ ${hi.list(open)} लग सकता है।` : ''}`,
  tAsk: 'नर्स से पूछें कि कोई टीका दोबारा लगना है या नहीं। सवाल नीचे लिखा है।',
  tClose: 'यह तय दिन के बहुत पास है, इसलिए शायद गिना जाए। पूछ लें।',
  tMr: 'स्वास्थ्य मंत्रालय के अनुसार, जल्दी लगे टीके के बाद भी 9 महीने वाला खसरा-रूबेला टीका लगना है। इसके बारे में पूछें।',
  tLate: 'देर से लगा टीका भी ठीक है। शुरू से दोबारा नहीं लगाना पड़ता।',
  tAllOk: 'इस कार्ड का हर टीका तय दिन पर या उसके बाद लगा।',
  tBorn: 'अब कार्ड से हर बार की तारीख लिखें।',

  slipTitle: 'नर्स के लिए सवाल',
  slipLead: 'इसे केंद्र पर दिखाएँ, या पहले से भेज दें।',
  slipNone: 'इस बार कोई सवाल नहीं',
  slipBorn: (d) => `बच्चे का जन्म ${d}`,
  slipMade: (d) => `लिखा ${d}`,
  slipAnswer: 'नर्स का जवाब',
  slipFoot: 'तारीखें परिवार ने कार्ड से देखकर लिखीं। TooSoon तारीखों को राष्ट्रीय समय-सारणी से मिलाता है। यह डॉक्टरी सलाह नहीं है।',
  slipSource: 'स्रोत',
  qAge: (names, _m, on, age, span, opens) =>
    `${names}: ${on} को लगे, जब बच्चा ${age} दिन का था। समय-सारणी में ये ${span} की उम्र से, यानी ${opens} से शुरू होते हैं। क्या कोई टीका दोबारा लगना है?`,
  qGap: (names, _m, on, after, prev, span, opens) =>
    `${names}: ${on} को लगे, ${prev} के ${after} दिन बाद। समय-सारणी में कम से कम ${span} का अंतर चाहिए, यानी ${opens}। क्या कोई टीका दोबारा लगना है?`,
  qEarlyMr: (name, on, opens) =>
    `${name}: ${on} को लगा, 9 महीने से पहले। स्वास्थ्य मंत्रालय के अनुसार 9 महीने वाला टीका फिर भी लगना है, ${opens} से। हम किस दिन आएँ?`,
  qPlan: (on, names, _m, opens, all) => `कार्ड पर अगली तारीख ${on} है। ${opens} से पहले ${names} नहीं लग सकते। क्या हम ${all} को आएँ?`,
  qMisread: (names, on) => `कार्ड पर ${names} की तारीख ${on} लगती है, जो सही नहीं हो सकती। सही तारीख क्या है?`,
  qClosed: (names) => `${names} पहले जन्मदिन तक शुरू नहीं हुए थे। अब इनकी जगह क्या लगेगा?`,
  print: 'प्रिंट करें',
  save: 'फ़ोटो की तरह सेव करें',
  share: 'भेजें',
  sharing: 'नर्स के लिए सवाल',
  draft: 'यह हिन्दी अनुवाद AI ने किया है। किसी स्वास्थ्यकर्मी ने इसे अभी नहीं जाँचा।',
  safetyTitle: 'TooSoon क्या नहीं बता सकता',
  safety: [
    'बच्चा सुरक्षित है या नहीं। जल्दी लगा टीका भी असर कर सकता है। यह सिर्फ़ स्वास्थ्यकर्मी तय कर सकते हैं।',
    'टीका दोबारा लगवाएँ या छोड़ें। इस पेज की वजह से ऐसा कभी न करें।',
    'बीमार बच्चे के बारे में कुछ भी। डॉक्टर को फ़ोन करें।',
  ],
};

const spanKn = (s: Span): string =>
  'days' in s ? `${s.days / 7} ವಾರ` : s.months === 60 ? '5 ವರ್ಷ' : `${s.months} ತಿಂಗಳು`;

const kn: Words = {
  title: 'ಇದು ತುಂಬಾ ಬೇಗವೇ?',
  intro: 'ನಿಮ್ಮ ಮಗುವಿನ ಲಸಿಕೆ ಕಾರ್ಡ್‌ನಲ್ಲಿರುವ ದಿನಾಂಕಗಳನ್ನು ಬರೆಯಿರಿ. ಯಾವುದಾದರೂ ಲಸಿಕೆಯನ್ನು ಭಾರತದ ವೇಳಾಪಟ್ಟಿಗಿಂತ ಮೊದಲೇ ಕೊಡಲಾಗಿದೆಯೇ, ಮುಂದಿನದನ್ನು ಯಾವ ದಿನದಿಂದ ಕೊಡಬಹುದು ಎಂದು ತಿಳಿಯುತ್ತದೆ.',
  born: 'ಜನನ',
  visit: { birth: 'ಹುಟ್ಟಿದಾಗ', w6: '6 ವಾರ', w10: '10 ವಾರ', w14: '14 ವಾರ', m9: '9 ತಿಂಗಳು', m16: '16 ರಿಂದ 24 ತಿಂಗಳು', y5: '5 ರಿಂದ 6 ವರ್ಷ' },
  tooSoon: 'ತುಂಬಾ ಬೇಗ',
  allowed: 'ಕೊಡಬಹುದು',
  fine: 'ಸರಿ',
  madeUp: (n, of) => `ಕಾಲ್ಪನಿಕ ಕಾರ್ಡ್ ${n} / ${of}`,
  mine: 'ನನ್ನ ಮಗುವಿನ ಕಾರ್ಡ್ ಪರಿಶೀಲಿಸಿ',
  another: 'ಮತ್ತೊಂದು ತೋರಿಸಿ',
  see: 'ಕಾಲ್ಪನಿಕ ಕಾರ್ಡ್ ನೋಡಿ',
  clear: 'ಕಾರ್ಡ್ ಖಾಲಿ ಮಾಡಿ',
  datesHint: 'ದಿನ, ತಿಂಗಳು, ವರ್ಷ. 191026 ಎಂದೂ ಬರೆಯಬಹುದು.',
  badDate: 'ದಿನ, ತಿಂಗಳು, ವರ್ಷ ಬರೆಯಿರಿ, ಉದಾ. 19/10/26',
  planned: 'ಮುಂದಿನ ದಿನಾಂಕ',
  edit: 'ಬೇರೆ ದಿನಾಂಕಗಳೇ?',
  done: 'ಮುಗಿಯಿತು',
  own: 'ಕಾರ್ಡ್‌ನಲ್ಲಿ ಇಲ್ಲದ ಲಸಿಕೆಯ ಜಾಗವನ್ನು ಖಾಲಿ ಬಿಡಿ.',
  localHint: 'ಕಾರ್ಡ್‌ನಲ್ಲಿ ಇದ್ದರೆ ಮಾತ್ರ',
  protects: {
    BCG: 'ಕ್ಷಯ', HEPB: 'ಹೆಪಟೈಟಿಸ್ ಬಿ', OPV: 'ಪೋಲಿಯೊ, ಹನಿ', PENTA: 'ಗಂಟಲಮಾರಿ, ನಾಯಿಕೆಮ್ಮು, ಧನುರ್ವಾಯು, ಹೆಪಟೈಟಿಸ್ ಬಿ, ಹಿಬ್',
    ROTA: 'ತೀವ್ರ ಅತಿಸಾರ', FIPV: 'ಪೋಲಿಯೊ, ಚುಚ್ಚುಮದ್ದು', PCV: 'ನ್ಯುಮೋನಿಯಾ', MR: 'ದಡಾರ ಮತ್ತು ರುಬೆಲ್ಲಾ', JE: 'ಜಪಾನೀಸ್ ಮೆದುಳು ಜ್ವರ', DPT: 'ಗಂಟಲಮಾರಿ, ನಾಯಿಕೆಮ್ಮು, ಧನುರ್ವಾಯು',
  },
  photoAdd: 'ಕಾರ್ಡ್‌ನ ಫೋಟೋ ಹಾಕಿ',
  photoSample: 'ಕಾಲ್ಪನಿಕ ಫೋಟೋ',
  photoRemove: 'ತೆಗೆಯಿರಿ',
  photoNote: 'ಫೋಟೋ ಈ ಫೋನ್‌ನಲ್ಲೇ ಇರುತ್ತದೆ. TooSoon ಅದನ್ನು ಓದುವುದಿಲ್ಲ, ಏಕೆಂದರೆ ಒಂದು ಅಂಕಿ ತಪ್ಪಾದರೂ ಸುಳ್ಳು ಎಚ್ಚರಿಕೆ ಬರಬಹುದು.',
  photoAlt: 'ಲಸಿಕೆ ಕಾರ್ಡ್‌ನ ನಿಮ್ಮ ಫೋಟೋ',
  bigger: 'ದೊಡ್ಡದು',
  smaller: 'ಚಿಕ್ಕದು',
  turn: 'ತಿರುಗಿಸಿ',
  today: 'ಇಂದು',
  tomorrow: 'ನಾಳೆ',
  days: (n) => `${n} ದಿನ`,
  span: spanKn,
  list: (n) => (n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} ಮತ್ತು ${n.at(-1)}`),
  soonBy: (n) => `${n} ದಿನ ಬೇಗ`,
  why: (r, opens, prev) =>
    r.kind === 'age' ? `${opens} ರಿಂದ ಕೊಡಬಹುದು, ${spanKn(r.span)} ವಯಸ್ಸಿಗೆ.` : `${opens} ರಿಂದ ಕೊಡಬಹುದು, ${prev} ನಂತರ ${spanKn(r.span)}.`,
  from: (d) => `${d} ರಿಂದ ಕೊಡಬಹುದು`,
  now: 'ಈಗ ಕೊಡಬಹುದು',

  hVisitEarly: (v, n) => `${v}: ಲಸಿಕೆಗಳನ್ನು ${n} ದಿನ ಬೇಗ ಕೊಡಲಾಗಿದೆ.`,
  hDoseEarly: (names, n) => `${kn.list(names)}: ${n} ದಿನ ಬೇಗ.`,
  hManyEarly: (n) => `${n} ಬಾರಿ ಲಸಿಕೆ ಬೇಗ ಕೊಡಲಾಗಿದೆ.`,
  hNoneEarly: 'ಯಾವುದನ್ನೂ ಬೇಗ ಕೊಟ್ಟಿಲ್ಲ.',
  hPlanSoon: (d, n) => `${d} ${n} ದಿನ ಬೇಗವಾಗುತ್ತದೆ.`,
  hPlanAlso: (d) => `${d} ಕೂಡ ಬೇಗವಾಗುತ್ತದೆ.`,
  hPlanOk: (d) => `${d} ಸರಿ.`,
  hNext: (v, d) => `${v}: ಲಸಿಕೆಗಳನ್ನು ${d} ರಿಂದ ಕೊಡಬಹುದು.`,
  hNextNow: (v) => `${v}: ಲಸಿಕೆಗಳನ್ನು ಈಗ ಕೊಡಬಹುದು.`,
  hDoses: (names, d) => `${kn.list(names)}: ${d === null ? 'ಈಗ' : `${d} ರಿಂದ`} ಕೊಡಬಹುದು.`,
  hMisread: 'ಮೊದಲು ಒಂದು ದಿನಾಂಕ ನೋಡಿ.',
  hDone: 'ಎಲ್ಲಾ ಜಾಗಗಳೂ ತುಂಬಿವೆ.',
  tMisread: (names, date, why) =>
    `${names}: ${date} ${why === 'before-birth' ? 'ಹುಟ್ಟುವ ಮೊದಲಿನ ದಿನಾಂಕ' : why === 'future' ? 'ಇನ್ನೂ ಬಂದಿಲ್ಲ' : 'ಹಿಂದಿನ ಲಸಿಕೆಯ ನಂತರದ ದಿನಾಂಕವಲ್ಲ'}. ಕಾರ್ಡ್ ಮತ್ತೆ ನೋಡಿ.`,
  tPlan: (all, n, open, on) =>
    `${all} ಅಥವಾ ನಂತರ ಹೋಗಿ: ಆ ದಿನ ${n === 1 ? 'ಈ ಲಸಿಕೆಯನ್ನು' : `ಎಲ್ಲಾ ${n} ಲಸಿಕೆಗಳನ್ನು`} ಕೊಡಬಹುದು.${open.length ? ` ${on} ರಂದು ${kn.list(open)} ಮಾತ್ರ ಕೊಡಬಹುದು.` : ''}`,
  tAsk: 'ಯಾವುದಾದರೂ ಲಸಿಕೆಯನ್ನು ಮತ್ತೆ ಕೊಡಬೇಕೇ ಎಂದು ನರ್ಸ್ ಅವರನ್ನು ಕೇಳಿ. ಪ್ರಶ್ನೆ ಕೆಳಗೆ ಬರೆದಿದೆ.',
  tClose: 'ಇದು ನಿಗದಿತ ದಿನಕ್ಕೆ ತುಂಬಾ ಹತ್ತಿರ, ಆದ್ದರಿಂದ ಎಣಿಕೆಗೆ ಬರಬಹುದು. ಕೇಳಿ ನೋಡಿ.',
  tMr: 'ಆರೋಗ್ಯ ಸಚಿವಾಲಯದ ಪ್ರಕಾರ, ಬೇಗ ಕೊಟ್ಟಿದ್ದರೂ 9 ತಿಂಗಳ ದಡಾರ-ರುಬೆಲ್ಲಾ ಲಸಿಕೆಯನ್ನು ಕೊಡಬೇಕು. ಅದರ ಬಗ್ಗೆ ಕೇಳಿ.',
  tLate: 'ತಡವಾದ ಲಸಿಕೆಯೂ ಸರಿ. ಮೊದಲಿನಿಂದ ಶುರು ಮಾಡಬೇಕಿಲ್ಲ.',
  tAllOk: 'ಈ ಕಾರ್ಡ್‌ನ ಪ್ರತಿ ಲಸಿಕೆಯನ್ನೂ ನಿಗದಿತ ದಿನ ಅಥವಾ ನಂತರ ಕೊಡಲಾಗಿದೆ.',
  tBorn: 'ಈಗ ಕಾರ್ಡ್‌ನಿಂದ ಪ್ರತಿ ಭೇಟಿಯ ದಿನಾಂಕ ಬರೆಯಿರಿ.',

  slipTitle: 'ನರ್ಸ್ ಅವರಿಗೆ ಪ್ರಶ್ನೆಗಳು',
  slipLead: 'ಇದನ್ನು ಆರೋಗ್ಯ ಕೇಂದ್ರದಲ್ಲಿ ತೋರಿಸಿ, ಅಥವಾ ಮೊದಲೇ ಕಳುಹಿಸಿ.',
  slipNone: 'ಈ ಬಾರಿ ಪ್ರಶ್ನೆಗಳಿಲ್ಲ',
  slipBorn: (d) => `ಮಗುವಿನ ಜನನ ${d}`,
  slipMade: (d) => `ಬರೆದದ್ದು ${d}`,
  slipAnswer: 'ನರ್ಸ್ ಅವರ ಉತ್ತರ',
  slipFoot: 'ದಿನಾಂಕಗಳನ್ನು ಕುಟುಂಬದವರು ಕಾರ್ಡ್ ನೋಡಿ ಬರೆದಿದ್ದಾರೆ. TooSoon ದಿನಾಂಕಗಳನ್ನು ರಾಷ್ಟ್ರೀಯ ವೇಳಾಪಟ್ಟಿಯೊಂದಿಗೆ ಹೋಲಿಸುತ್ತದೆ. ಇದು ವೈದ್ಯಕೀಯ ಸಲಹೆ ಅಲ್ಲ.',
  slipSource: 'ಮೂಲ',
  qAge: (names, _m, on, age, span, opens) =>
    `${names}: ${on} ರಂದು ಕೊಡಲಾಗಿದೆ. ಆಗ ಮಗುವಿಗೆ ${age} ದಿನ. ವೇಳಾಪಟ್ಟಿಯ ಪ್ರಕಾರ ಇವುಗಳನ್ನು ${span} ವಯಸ್ಸಿನಿಂದ, ಅಂದರೆ ${opens} ರಿಂದ ಕೊಡಬಹುದು. ಯಾವುದನ್ನಾದರೂ ಮತ್ತೆ ಕೊಡಬೇಕೇ?`,
  qGap: (names, _m, on, after, prev, span, opens) =>
    `${names}: ${on} ರಂದು ಕೊಡಲಾಗಿದೆ, ${prev} ನಂತರ ${after} ದಿನಕ್ಕೆ. ವೇಳಾಪಟ್ಟಿಯ ಪ್ರಕಾರ ಕನಿಷ್ಠ ${span} ಅಂತರ ಬೇಕು, ಅಂದರೆ ${opens}. ಯಾವುದನ್ನಾದರೂ ಮತ್ತೆ ಕೊಡಬೇಕೇ?`,
  qEarlyMr: (name, on, opens) =>
    `${name}: ${on} ರಂದು, 9 ತಿಂಗಳಿಗೆ ಮೊದಲೇ ಕೊಡಲಾಗಿದೆ. ಆರೋಗ್ಯ ಸಚಿವಾಲಯದ ಪ್ರಕಾರ 9 ತಿಂಗಳ ಲಸಿಕೆಯನ್ನು ${opens} ರಿಂದ ಕೊಡಬೇಕು. ಯಾವ ದಿನ ಬರಬೇಕು?`,
  qPlan: (on, names, _m, opens, all) => `ಕಾರ್ಡ್‌ನಲ್ಲಿ ಮುಂದಿನ ದಿನಾಂಕ ${on}. ${names} ಲಸಿಕೆಗಳನ್ನು ${opens} ಕ್ಕಿಂತ ಮೊದಲು ಕೊಡುವಂತಿಲ್ಲ. ನಾವು ${all} ರಂದು ಬರಬಹುದೇ?`,
  qMisread: (names, on) => `ಕಾರ್ಡ್‌ನಲ್ಲಿ ${names} ದಿನಾಂಕ ${on} ಎಂದು ಕಾಣುತ್ತದೆ, ಅದು ಸರಿಯಾಗಿರಲು ಸಾಧ್ಯವಿಲ್ಲ. ಸರಿಯಾದ ದಿನಾಂಕ ಯಾವುದು?`,
  qClosed: (names) => `${names}: ಮೊದಲ ಹುಟ್ಟುಹಬ್ಬದೊಳಗೆ ಶುರು ಮಾಡಿರಲಿಲ್ಲ. ಈಗ ಅದರ ಬದಲು ಏನು ಕೊಡುತ್ತೀರಿ?`,
  print: 'ಪ್ರಿಂಟ್ ಮಾಡಿ',
  save: 'ಚಿತ್ರವಾಗಿ ಉಳಿಸಿ',
  share: 'ಕಳುಹಿಸಿ',
  sharing: 'ನರ್ಸ್ ಅವರಿಗೆ ಪ್ರಶ್ನೆಗಳು',
  draft: 'ಈ ಕನ್ನಡ ಅನುವಾದವನ್ನು AI ಮಾಡಿದೆ. ಆರೋಗ್ಯ ಕಾರ್ಯಕರ್ತರು ಇದನ್ನು ಇನ್ನೂ ಪರಿಶೀಲಿಸಿಲ್ಲ.',
  safetyTitle: 'TooSoon ಏನನ್ನು ಹೇಳಲಾರದು',
  safety: [
    'ಮಗು ಸುರಕ್ಷಿತವೇ ಎಂದು. ಬೇಗ ಕೊಟ್ಟ ಲಸಿಕೆಯೂ ಕೆಲಸ ಮಾಡಿರಬಹುದು. ಆರೋಗ್ಯ ಕಾರ್ಯಕರ್ತರು ಮಾತ್ರ ನಿರ್ಧರಿಸಬಲ್ಲರು.',
    'ಲಸಿಕೆಯನ್ನು ಮತ್ತೆ ಹಾಕಿಸಬೇಕೇ ಅಥವಾ ಬಿಡಬೇಕೇ ಎಂದು. ಈ ಪುಟವನ್ನು ನೋಡಿ ಎಂದಿಗೂ ಹಾಗೆ ಮಾಡಬೇಡಿ.',
    'ಅನಾರೋಗ್ಯದ ಮಗುವಿನ ಬಗ್ಗೆ. ವೈದ್ಯರಿಗೆ ಕರೆ ಮಾಡಿ.',
  ],
};

export const WORDS: Record<Lang, Words> = { en, hi, kn };

const LOCALE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN-u-nu-latn', kn: 'kn-IN-u-nu-latn' };

const formats = new Map<string, Intl.DateTimeFormat>();
type Bits = Partial<Record<'weekday' | 'day' | 'month' | 'year', string>>;

/** Always weekday, day, month, year with plain spaces, because locales disagree on order and commas. */
function put(lang: Lang, n: Day, o: Intl.DateTimeFormatOptions): string {
  const k = lang + JSON.stringify(o);
  let f = formats.get(k);
  if (!f) formats.set(k, (f = new Intl.DateTimeFormat(LOCALE[lang], { ...o, timeZone: 'UTC' })));
  const b: Bits = {};
  for (const p of f.formatToParts(new Date(n * 86_400_000))) if (p.type in ORDER) b[p.type as keyof Bits] = p.value;
  return [b.weekday, b.day, b.month === 'Sept' ? 'Sep' : b.month, b.year].filter(Boolean).join(' ');
}
/** Short month names read oddly in Hindi and Kannada, so those use the full word. */
const mon = (lang: Lang) => (lang === 'en' ? 'short' : 'long');
const ORDER = { weekday: 1, day: 1, month: 1, year: 1 };

/** Sat 2 Jan */
export const short = (lang: Lang, n: Day): string => put(lang, n, { weekday: 'short', day: 'numeric', month: mon(lang) });
/** Saturday 2 January */
export const long = (lang: Lang, n: Day): string => put(lang, n, { weekday: 'long', day: 'numeric', month: 'long' });
/** 2 Jan 2027 */
export const full = (lang: Lang, n: Day): string => put(lang, n, { day: 'numeric', month: mon(lang), year: 'numeric' });
/** Sat 2 Jan 2027 */
export const echo = (lang: Lang, n: Day): string => put(lang, n, { weekday: 'short', day: 'numeric', month: mon(lang), year: 'numeric' });

/** 19/10/26, the way it is written on the card. */
export function written(n: Day): string {
  const { y, m, d } = parts(n);
  const two = (v: number) => String(v).padStart(2, '0');
  return `${two(d)}/${two(m)}/${two(y % 100)}`;
}

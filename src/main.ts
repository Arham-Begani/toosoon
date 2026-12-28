import './fonts.css';
import './style.css';
import { fromIso, readDate, type Day } from './dates';
import { h, text } from './dom';
import { echo, LANGS, long, NAME, short, WORDS, written, type Lang } from './i18n';
import { Marks, toDays, toX } from './marks';
import { photoPanel } from './photo';
import { madeUpPhoto } from './made-up-photo';
import { DOSES, VISITS, type DoseId, type Visit } from './rules';
import { SAMPLES } from './samples';
import { picture, prevName, questions } from './slip';
import { CLOSE, dateOf, view, type Mark, type Typed, type View } from './view';
import { whySection } from './why';

const params = new URLSearchParams(location.search);
const film = params.has('film');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function todayIs(): Day {
  const asked = fromIso(params.get('today') ?? '');
  if (asked !== null) return asked;
  const d = new Date();
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}
const today = todayIs();

const remember = {
  get: (): Lang | null => {
    try {
      return localStorage.getItem('lang') as Lang | null;
    } catch {
      return null;
    }
  },
  set: (l: Lang) => {
    try {
      localStorage.setItem('lang', l);
    } catch {
      /* Private windows may refuse. The choice then lasts until the page closes. */
    }
  },
};

const isLang = (l: string | null): l is Lang => LANGS.some((x) => x.id === l);
const asked = params.get('lang');
let lang: Lang = isLang(asked) ? asked : isLang(remember.get()) ? remember.get()! : 'en';
let sample: number | null = params.has('blank') ? null : Math.max(0, Math.min(SAMPLES.length - 1, Number(params.get('card') ?? 1) - 1));
let typed: Typed = sample === null ? blank() : SAMPLES[sample]!(today);
let openVisit: Visit | null = null;

function blank(): Typed {
  return { birth: null, visits: {}, own: {} };
}

const marks = new Marks(still, film);
const root = document.getElementById('app')!;

interface RowParts {
  li: HTMLElement;
  input: HTMLInputElement;
  echo: HTMLElement;
  names: HTMLElement;
  edit: HTMLButtonElement;
  own: HTMLElement;
  lanes: HTMLElement;
}
let rows = new Map<Visit, RowParts>();
let parts: {
  answer: HTMLElement;
  todo: HTMLElement;
  born: HTMLInputElement;
  bornEcho: HTMLElement;
  sampleBar: HTMLElement;
  slip: HTMLElement;
  slipSection: HTMLElement;
};

/** Today, Tomorrow, or Monday 4 January. */
function dayName(d: Day): string {
  const w = WORDS[lang];
  return d === today ? w.today : d === today + 1 ? w.tomorrow : long(lang, d);
}

// ---------------------------------------------------------------- date boxes

/** A date box that takes what people write on a card: 19/10/26, 19-10-2026 or 191026. */
function dateBox(label: string, id: string, get: () => Day | null, set: (d: Day | null) => void, note: HTMLElement): HTMLInputElement {
  const input = h('input', {
    class: 'pen', id, type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 10,
    placeholder: 'dd/mm/yy', 'aria-label': label, 'aria-describedby': note.id || undefined,
  });
  const commit = (final: boolean) => {
    const raw = input.value.trim();
    if (!raw) {
      input.removeAttribute('aria-invalid');
      if (get() !== null) set(null);
      return;
    }
    const d = readDate(raw);
    if (d === null) {
      if (!final) return;
      input.setAttribute('aria-invalid', 'true');
      text(note, WORDS[lang].badDate);
      note.classList.add('bad');
      return;
    }
    // "19/10/20" could still become 2026, so wait for the person to finish.
    if (!final && /\D20$/.test(raw)) return;
    input.removeAttribute('aria-invalid');
    if (final) input.value = written(d);
    if (d !== get()) set(d);
  };
  input.addEventListener('input', () => commit(false));
  input.addEventListener('blur', () => commit(true));
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    commit(true);
    const all = [...root.querySelectorAll<HTMLInputElement>('input.pen')].filter((x) => x.offsetParent);
    all[all.indexOf(input) + 1]?.focus();
  });
  input.addEventListener('focus', () => input.select());
  return input;
}

function show(input: HTMLInputElement, d: Day | null): void {
  if (document.activeElement === input && d !== null && readDate(input.value) === d) return;
  if (document.activeElement === input && d === null && input.value) return;
  input.value = d === null ? '' : written(d);
}

// ---------------------------------------------------------------- building the page

function build(): void {
  const w = WORDS[lang];
  document.documentElement.lang = lang;
  marks.clear();
  rows = new Map();

  const answer = h('h1', { id: 'answer' });
  const todo = h('p', { class: 'todo' });
  const sampleBar = h('div', { class: 'sample' });
  const bornEcho = h('span', { class: 'echo', id: 'echo-born' });
  const born = dateBox(w.born, 'born', () => typed.birth, (d) => change(() => (typed.birth = d)), bornEcho);

  const list = h('ol', { class: 'rows' });
  list.append(
    h('li', { class: 'row born' },
      h('div', { class: 'cell' }, h('label', { class: 'visit', for: 'born' }, w.born), h('div', { class: 'date' }, born, bornEcho), h('p', { class: 'names hint' }, w.datesHint)),
      h('div', { class: 'axis', 'aria-hidden': 'true' }, h('span', { class: 'soon' }, w.tooSoon), h('span', { class: 'ok' }, w.allowed)),
    ),
  );
  for (const v of VISITS) list.append(buildRow(v));

  const slip = h('div', { class: 'slip-paper' });
  const slipSection = h('section', { class: 'slip', 'aria-labelledby': 'slip-title' }, slip, h('div', { class: 'slip-side' }));

  root.replaceChildren(
    h('div', { class: 'check' },
      h('header', { class: 'top' },
        h('a', { class: 'mark', href: '/', 'aria-label': 'TooSoon' }, 'Too', h('i', {}), 'Soon'),
        h('nav', { class: 'langs', 'aria-label': 'Language' },
          ...LANGS.map((l) => h('button', { type: 'button', lang: l.id, 'aria-pressed': l.id === lang ? 'true' : 'false', onclick: () => setLang(l.id) }, l.name)),
        ),
      ),
      h('div', { class: 'say' }, h('div', { class: 'words', 'aria-live': 'polite' }, answer, todo), sampleBar),
      photoPanel(w, sample !== null ? () => madeUpPhoto(typed) : null),
      list,
    ),
    slipSection,
    whySection(w, lang),
  );
  parts = { answer, todo, born, bornEcho, sampleBar, slip, slipSection };
  update();
}

function buildRow(v: Visit): HTMLElement {
  const w = WORDS[lang];
  const note = h('span', { class: 'echo', id: `echo-${v}` });
  const input = dateBox(w.visit[v], `date-${v}`, () => typed.visits[v] ?? null, (d) => change(() => setVisit(v, d)), note);
  const names = h('p', { class: 'names' });
  const edit = h('button', { type: 'button', class: 'edit', 'aria-expanded': 'false', onclick: () => toggleOwn(v) }, w.edit);
  const own = h('div', { class: 'own', hidden: true });
  const lanes = h('div', { class: 'lanes' });
  const li = h('li', { class: 'row' },
    h('div', { class: 'cell' }, h('label', { class: 'visit', for: input.id }, w.visit[v]), h('div', { class: 'date' }, input, note), h('div', { class: 'what' }, names, edit), own),
    lanes,
  );
  rows.set(v, { li, input, echo: note, names, edit, own, lanes });
  return li;
}

function setVisit(v: Visit, d: Day | null): void {
  if (d === null) delete typed.visits[v];
  else typed.visits[v] = d;
}

function toggleOwn(v: Visit): void {
  openVisit = openVisit === v ? null : v;
  for (const [k, r] of rows) fillOwn(k, r);
  update();
  if (openVisit) rows.get(v)!.own.querySelector('input')?.focus();
  else rows.get(v)!.edit.focus();
}

/** One box per vaccine, for a visit where they were not all given on the same day. */
function fillOwn(v: Visit, r: RowParts): void {
  const w = WORDS[lang];
  const open = openVisit === v;
  r.own.hidden = !open;
  r.edit.setAttribute('aria-expanded', String(open));
  text(r.edit, open ? w.done : w.edit);
  r.own.replaceChildren();
  if (!open) return;
  r.own.append(h('p', { class: 'hint' }, w.own));
  for (const d of DOSES.filter((x) => x.visit === v)) {
    const note = h('span', { class: 'echo', id: `echo-${d.id}` });
    const input = dateBox(NAME[d.id], `date-${d.id}`, () => dateOf(typed, d.id), (x) => change(() => setOwn(d.id, v, x)), note);
    show(input, dateOf(typed, d.id));
    r.own.append(
      h('div', { class: 'dose' },
        h('label', { for: input.id }, NAME[d.id], h('small', {}, d.local ? `${w.protects[d.series]}, ${w.localHint}` : w.protects[d.series])),
        input, note,
      ),
    );
  }
}

function setOwn(id: DoseId, v: Visit, d: Day | null): void {
  const local = DOSES.find((x) => x.id === id)!.local;
  if (d !== null && d === typed.visits[v] && !local) delete typed.own[id];
  else if (d === null && (local || typed.visits[v] === undefined)) delete typed.own[id];
  else typed.own[id] = d;
}

function change(f: () => void): void {
  f();
  sample = null;
  update();
}

function setLang(l: Lang): void {
  lang = l;
  remember.set(l);
  build();
  root.querySelector<HTMLElement>(`.langs [lang="${l}"]`)?.focus();
}

function loadSample(i: number): void {
  sample = i;
  openVisit = null;
  typed = SAMPLES[i]!(today);
  build();
}

function startMine(): void {
  sample = null;
  openVisit = null;
  typed = blank();
  build();
  parts.born.focus();
}

// ---------------------------------------------------------------- the answer

function headline(v: View): { say: string[]; todo: string[] } {
  const w = WORDS[lang];
  if (typed.birth === null) return { say: [w.title], todo: [w.intro] };
  const say: string[] = [];
  const todo: string[] = [];

  if (v.misread.length) {
    const m = v.misread[0]!;
    return { say: [w.hMisread], todo: [w.tMisread(w.list(m.doses.map((d) => NAME[d])), short(lang, m.on), m.misread!.why)] };
  }

  if (v.early.length === 1) {
    const m = v.early[0]!;
    const row = v.rows.find((r) => r.marks.includes(m))!;
    say.push(row.marks.length === 1 ? w.hVisitEarly(w.visit[row.visit], -m.offset) : w.hDoseEarly(m.doses.map((d) => NAME[d]), -m.offset));
  } else if (v.early.length > 1) {
    say.push(w.hManyEarly(new Set(v.early.map((m) => m.on)).size));
  }

  const p = v.planned;
  if (p) {
    const n = Math.max(0, ...p.soon.map((x) => x.wait));
    if (!v.early.length && !p.soon.length) say.push(w.hNoneEarly);
    say.push(p.soon.length ? (v.early.length ? w.hPlanAlso(dayName(p.on)) : w.hPlanSoon(dayName(p.on), n)) : w.hPlanOk(dayName(p.on)));
    if (p.soon.length) todo.push(w.tPlan(long(lang, p.allOpen), p.soon.length + p.open.length, p.open.map((x) => NAME[x.dose]), long(lang, p.on)));
  } else if (v.next) {
    if (!v.early.length && v.given) say.push(w.hNoneEarly);
    const now = v.next.opens <= today;
    const row = w.visit[v.next.row];
    if (v.next.whole) say.push(now ? w.hNextNow(row) : w.hNext(row, long(lang, v.next.opens)));
    else say.push(w.hDoses(v.next.doses.map((n) => NAME[n.dose]), now ? null : long(lang, v.next.opens)));
  } else if (!v.early.length) {
    say.push(w.hNoneEarly, w.hDone);
  }

  if (v.early.length) {
    todo.push(v.next?.doses.some((n) => n.again) ? w.tMr : w.tAsk);
    if (v.early.every((m) => -m.offset <= CLOSE)) todo.push(w.tClose);
  } else if (!v.given) todo.push(w.tBorn);
  else if (!todo.length) todo.push(w.tAllOk, w.tLate);
  return { say, todo };
}

function update(dragging = false): void {
  const w = WORDS[lang];
  const v = view(typed, today);

  const { say, todo } = headline(v);
  // One sentence to a line where there is room, and "too soon" never split.
  const lines = say.map((x) => x.replaceAll('too soon', 'too\u00a0soon'));
  if (parts.answer.textContent !== lines.join(' ')) parts.answer.replaceChildren(...lines.flatMap((x, i) => [i ? ' ' : '', h('span', {}, x)]));
  text(parts.todo, todo.join(' '));
  root.classList.toggle('early', v.early.length > 0 || !!v.planned?.soon.length);

  parts.sampleBar.replaceChildren(
    ...(sample !== null
      ? [
          h('p', {}, w.madeUp(sample + 1, SAMPLES.length)),
          h('button', { type: 'button', class: 'main', onclick: startMine }, w.mine),
          h('button', { type: 'button', onclick: () => loadSample((sample! + 1) % SAMPLES.length) }, w.another),
        ]
      : [
          typed.birth !== null ? h('button', { type: 'button', onclick: startMine }, w.clear) : null,
          h('button', { type: 'button', onclick: () => loadSample(0) }, w.see),
        ].filter((x): x is HTMLButtonElement => x !== null)),
  );

  show(parts.born, typed.birth);
  parts.bornEcho.classList.remove('bad');
  text(parts.bornEcho, typed.birth === null ? '' : echo(lang, typed.birth));

  const keep = new Set<string>();
  v.rows.forEach((row, i) => {
    const r = rows.get(row.visit)!;
    r.li.dataset.state = row.state;
    show(r.input, row.date);
    if (!r.input.hasAttribute('aria-invalid')) {
      r.echo.classList.remove('bad');
      text(r.echo, row.date === null ? '' : `${echo(lang, row.date)}${row.state === 'planned' ? `, ${w.planned}` : ''}`);
    }
    r.names.replaceChildren(
      ...DOSES.filter((d) => d.visit === row.visit && (!d.local || typed.own[d.id] != null)).flatMap((d, k) => {
        const off = row.state === 'given' && dateOf(typed, d.id) === null;
        return [k ? ', ' : '', h(off ? 's' : 'span', {}, NAME[d.id])];
      }),
    );
    drawLanes(r, row.visit, row.marks, v, keep, i, dragging);
  });
  marks.keep(keep);

  drawSlip(v);
}

function drawLanes(r: RowParts, visit: Visit, ms: Mark[], v: View, keep: Set<string>, i: number, dragging: boolean): void {
  const w = WORDS[lang];
  const left = ms.filter((m) => m.offset < 0);
  const right = ms.filter((m) => m.offset >= 0);
  const n = Math.max(left.length, right.length, 1);
  while (r.lanes.children.length > n) r.lanes.lastElementChild!.remove();
  while (r.lanes.children.length < n) r.lanes.append(h('div', { class: 'lane' }, h('div', { class: 'l' }), h('div', { class: 'r' }), h('div', { class: 'pins' })));
  const split = ms.length > 1;

  for (let k = 0; k < n; k++) {
    const lane = r.lanes.children[k] as HTMLElement;
    const [l, rr, pins] = lane.children as unknown as [HTMLElement, HTMLElement, HTMLElement];
    const a = left[k];
    const b = right[k];
    const say = (m: Mark) => m.doses.map((d) => NAME[d]).join(', ');
    l.replaceChildren(
      ...(a
        ? [
            h('strong', {}, w.soonBy(-a.offset)),
            split ? h('span', { class: 'which' }, say(a)) : null,
            a.reason ? h('span', { class: 'reason' }, w.why(a.reason, short(lang, a.opens), prevName(lang, a.reason))) : null,
          ].filter((x): x is HTMLElement => x !== null)
        : []),
    );
    if (b) {
      rr.replaceChildren(h('strong', {}, b.kind === 'misread' ? '?' : w.fine), ...(split ? [h('span', { class: 'which' }, say(b))] : []));
    } else if (k === 0 && v.next?.row === visit) {
      const now = v.next.opens <= today;
      rr.replaceChildren(
        h('strong', {}, now ? w.now : w.from(short(lang, v.next.opens))),
        ...(v.next.whole ? [] : [h('span', { class: 'which' }, v.next.doses.map((x) => NAME[x.dose]).join(', '))]),
      );
    } else rr.replaceChildren();

    const L = l.offsetWidth - 14;
    const R = rr.offsetWidth - 30;
    for (const m of [a, b]) {
      if (!m || m.kind === 'misread') continue;
      const plan = m.kind.startsWith('plan');
      const key = `${lang}:${visit}:${plan ? 'plan' : 'given'}:${m.offset < 0 ? 'l' : 'r'}${k}`;
      keep.add(key);
      const mk = marks.set(
        key,
        () => {
          const thread = h('span', { class: 'thread' });
          const dot = h('span', { class: 'dot' });
          pins.append(thread, dot);
          return { dot, thread };
        },
        -L,
        toX(m.offset, L, R),
        dragging,
        0.09 * i,
      );
      mk.dot.className = `dot ${m.kind}`;
      mk.thread.className = `thread ${m.kind}`;
      if (plan) handle(mk.dot, m, L);
    }
  }
}

/** The planned visit can be pulled across the line with a finger, a mouse or the arrow keys. */
function handle(dot: HTMLElement, m: Mark, L: number): void {
  dot.dataset.opens = String(m.opens);
  dot.setAttribute('role', 'slider');
  dot.setAttribute('tabindex', '0');
  dot.setAttribute('aria-label', WORDS[lang].planned);
  dot.setAttribute('aria-valuenow', String(m.offset));
  dot.setAttribute('aria-valuetext', echo(lang, m.on));
  if (dot.dataset.ready) return;
  dot.dataset.ready = '1';
  const move = (to: Day) => {
    const v = view(typed, today).planned;
    if (!v) return;
    const on = Math.max(today + 1, Math.min(v.on + 400, to));
    if (on === typed.visits[v.row]) return;
    typed.visits[v.row] = on;
    sample = null;
    update(true);
  };
  dot.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dot.focus({ preventScroll: true });
    dot.setPointerCapture(e.pointerId);
    const line = dot.parentElement!.getBoundingClientRect().left;
    const opens = Number(dot.dataset.opens);
    const go = (ev: PointerEvent) => move(opens + toDays(ev.clientX - line, L));
    const stop = () => {
      dot.removeEventListener('pointermove', go);
      dot.classList.remove('held');
    };
    dot.classList.add('held');
    dot.addEventListener('pointermove', go);
    dot.addEventListener('pointerup', stop, { once: true });
    dot.addEventListener('pointercancel', stop, { once: true });
  });
  dot.addEventListener('keydown', (e) => {
    const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    const p = view(typed, today).planned;
    if (!p) return;
    move(p.on + by);
    root.querySelector<HTMLElement>('.dot[role=slider]')?.focus({ preventScroll: true });
  });
}

// ---------------------------------------------------------------- the slip

function drawSlip(v: View): void {
  const w = WORDS[lang];
  const qs = questions(lang, v, typed);
  parts.slipSection.hidden = typed.birth === null || !qs.length;
  if (parts.slipSection.hidden) return;
  parts.slip.replaceChildren(
    h('h2', { id: 'slip-title' }, w.slipTitle),
    h('p', { class: 'slip-meta' }, `${w.slipBorn(echo(lang, typed.birth!))}. ${w.slipMade(echo(lang, today))}.`),
    h('ol', {},
      ...qs.map((q) =>
        h('li', {},
          h('p', { class: 'q' }, q.text),
          q.english ? h('p', { class: 'q-en', lang: 'en' }, q.english) : null,
          h('p', { class: 'src' }, `${w.slipSource}: ${q.source}`),
          h('p', { class: 'reply' }, w.slipAnswer),
        ),
      ),
    ),
    h('p', { class: 'slip-foot' }, w.slipFoot),
  );
  const make = () => picture(lang, questions(lang, view(typed, today), typed), typed.birth!, today);
  const file = async () => new File([await make()], 'questions-for-the-nurse.png', { type: 'image/png' });
  const probe = new File([''], 'x.png', { type: 'image/png' });
  const canShare = !!navigator.canShare?.({ files: [probe] });
  const save = async () => {
    const url = URL.createObjectURL(await make());
    h('a', { href: url, download: 'questions-for-the-nurse.png' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const side = parts.slipSection.querySelector('.slip-side')!;
  if (side.childElementCount && (side as HTMLElement).dataset.lang === lang) return;
  (side as HTMLElement).dataset.lang = lang;
  side.replaceChildren(
    h('p', { class: 'lead' }, w.slipLead),
    h('div', { class: 'acts' },
      canShare
        ? h('button', { type: 'button', class: 'main', onclick: async () => navigator.share({ files: [await file()], title: w.sharing }).catch(() => {}) }, w.share)
        : null,
      h('button', { type: 'button', class: canShare ? '' : 'main', onclick: save }, w.save),
      h('button', { type: 'button', onclick: () => print() }, w.print),
    ),
    ...(w.draft ? [h('p', { class: 'draft' }, w.draft)] : []),
  );
}

// ---------------------------------------------------------------- start

build();
document.fonts.ready.then(() => {
  update();
  (window as unknown as { ready: boolean }).ready = true;
});
let width = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === width) return;
  width = innerWidth;
  update(true);
});

if (film) (window as unknown as { app: object }).app = { step: (dt: number) => marks.step(dt), typed: () => typed };

if (import.meta.env.PROD && !film && 'serviceWorker' in navigator) {
  addEventListener('load', () => void navigator.serviceWorker.register('/sw.js'));
}

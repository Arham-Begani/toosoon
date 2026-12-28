import { h } from './dom';
import type { Words } from './i18n';

/**
 * A place to put a photo of the card while typing from it. The file never
 * leaves the page and nothing reads it.
 */
let url: string | null = null;
function drop(): void {
  if (url) URL.revokeObjectURL(url);
  url = null;
}

export function photoPanel(w: Words, madeUp: (() => Promise<Blob>) | null): HTMLElement {
  const box = h('div', { class: 'photo' });
  let zoom = 1;
  let turn = 0;
  let x = 0;
  let y = 0;

  const file = h('input', { type: 'file', accept: 'image/*', id: 'photo-file', class: 'hide', tabindex: '-1', 'aria-hidden': 'true' });
  file.addEventListener('change', () => {
    const f = file.files?.[0];
    if (f) use(f);
  });

  function use(f: Blob): void {
    drop();
    url = URL.createObjectURL(f);
    open();
  }

  function closed(): void {
    box.classList.remove('on');
    box.replaceChildren(
      file,
      h('button', { type: 'button', onclick: () => file.click() }, w.photoAdd),
      ...(madeUp ? [h('button', { type: 'button', class: 'plain', onclick: async () => use(await madeUp()) }, w.photoSample)] : []),
    );
  }

  function open(): void {
    zoom = 1;
    turn = x = y = 0;
    const img = h('img', { src: url!, alt: w.photoAlt, draggable: 'false' });
    const place = () => (img.style.transform = `translate(${x}px, ${y}px) scale(${zoom}) rotate(${turn}deg)`);
    const pane = h('div', { class: 'pane' }, img);
    pane.addEventListener('pointerdown', (e) => {
      pane.setPointerCapture(e.pointerId);
      const from = { px: e.clientX - x, py: e.clientY - y };
      const go = (m: PointerEvent) => {
        x = m.clientX - from.px;
        y = m.clientY - from.py;
        place();
      };
      pane.addEventListener('pointermove', go);
      const stop = () => pane.removeEventListener('pointermove', go);
      pane.addEventListener('pointerup', stop, { once: true });
      pane.addEventListener('pointercancel', stop, { once: true });
    });
    const by = (f: number) => () => {
      zoom = Math.max(1, Math.min(6, zoom * f));
      if (zoom === 1) x = y = 0;
      place();
    };
    box.classList.add('on');
    box.replaceChildren(
      pane,
      h('div', { class: 'photo-acts' },
        h('button', { type: 'button', onclick: by(1.5) }, w.bigger),
        h('button', { type: 'button', onclick: by(1 / 1.5) }, w.smaller),
        h('button', { type: 'button', onclick: () => { turn = (turn + 90) % 360; place(); } }, w.turn),
        h('button', { type: 'button', onclick: () => { drop(); closed(); } }, w.photoRemove),
      ),
      h('p', { class: 'photo-note' }, w.photoNote),
    );
    place();
  }

  if (url) open();
  else closed();
  return box;
}

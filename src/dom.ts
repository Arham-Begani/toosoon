type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown>;

/** Builds one element. `on…` props are listeners, everything else is an attribute. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') el.className = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c || c === '') el.append(c as Node | string);
  return el;
}

export function text(el: Element, s: string): void {
  if (el.textContent !== s) el.textContent = s;
}

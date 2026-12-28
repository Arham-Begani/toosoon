/**
 * The moving part of the line view: each mark slides from the card to its place.
 * Everything runs on one clock, so a film can step it frame by frame.
 */
interface Mark {
  dot: HTMLElement;
  thread: HTMLElement;
  x: number;
  from: number;
  to: number;
  t: number;
  wait: number;
  gone: boolean;
}

const DURATION = 0.62;
const ease = (t: number) => 1 - (1 - t) ** 3;

export class Marks {
  private all = new Map<string, Mark>();
  private running = false;
  private last = 0;
  constructor(private still: boolean, private film: boolean) {}

  /** Moves a mark, or creates it at `start` first. `now` skips the slide, for dragging. */
  set(key: string, make: () => { dot: HTMLElement; thread: HTMLElement }, start: number, to: number, now = false, wait = 0): Mark {
    let m = this.all.get(key);
    if (!m) {
      m = { ...make(), x: start, from: start, to: start, t: 1, wait: 0, gone: false };
      this.all.set(key, m);
    }
    if (m.to !== to) {
      m.from = m.x;
      m.to = to;
      m.t = now || this.still ? 1 : 0;
      m.wait = now ? 0 : wait;
      if (m.t === 1) m.x = to;
    }
    this.paint(m);
    this.start();
    return m;
  }

  /** Removes every mark that is not in the list. */
  keep(keys: Set<string>): void {
    for (const [k, m] of this.all) {
      if (keys.has(k)) continue;
      m.dot.remove();
      m.thread.remove();
      this.all.delete(k);
    }
  }

  clear(): void {
    this.keep(new Set());
  }

  step(dt: number): boolean {
    let busy = false;
    for (const m of this.all.values()) {
      if (m.t >= 1) continue;
      if (m.wait > 0) {
        m.wait -= dt;
        busy = true;
        continue;
      }
      m.t = Math.min(1, m.t + dt / DURATION);
      m.x = m.from + (m.to - m.from) * ease(m.t);
      this.paint(m);
      if (m.t < 1) busy = true;
    }
    return busy;
  }

  private paint(m: Mark): void {
    m.dot.style.transform = `translateX(${m.x.toFixed(2)}px)`;
    const a = Math.min(0, m.x);
    m.thread.style.transform = `translateX(${a.toFixed(2)}px)`;
    m.thread.style.width = `${Math.abs(m.x).toFixed(2)}px`;
  }

  private start(): void {
    if (this.running || this.film) return;
    this.running = true;
    this.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      if (this.step(dt)) requestAnimationFrame(tick);
      else this.running = false;
    };
    requestAnimationFrame(tick);
  }
}

/** A square-root scale: one day is easy to see, and three months still fits. */
export const FULL = 92;
export function toX(days: number, left: number, right: number): number {
  const unit = left / Math.sqrt(FULL);
  const x = Math.sign(days) * Math.sqrt(Math.abs(days)) * unit;
  return Math.max(-left, Math.min(right, x));
}
export function toDays(x: number, left: number): number {
  const unit = left / Math.sqrt(FULL);
  return Math.round(Math.sign(x) * (x / unit) ** 2);
}

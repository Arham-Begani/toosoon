import { NAME, WORDS, written } from './i18n';
import { DOSES, VISITS } from './rules';
import type { Typed } from './view';

/** Repeatable randomness, so the same card always looks the same. */
function seeded(n: number): () => number {
  return () => {
    n = (n * 1664525 + 1013904223) | 0;
    return (n >>> 0) / 4294967296;
  };
}

/**
 * Draws a "photo" of a made-up paper card with the sample's dates on it, for
 * trying the photo panel without a real child's card. The layout is invented.
 */
export async function madeUpPhoto(t: Typed, scale = 1): Promise<Blob> {
  await Promise.all([document.fonts.load('40px Kalam', '0123456789/'), document.fonts.load('700 40px Anek', 'Aa')]);
  const W = 1600;
  const H = 1120;
  const c = document.createElement('canvas');
  c.width = W * scale;
  c.height = H * scale;
  const x = c.getContext('2d')!;
  x.scale(scale, scale);
  const r = seeded(7);

  // A cotton cloth: two sets of faint threads.
  x.fillStyle = '#7d8f86';
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < W + H; i += 5) {
    x.strokeStyle = `rgba(${r() > 0.5 ? '255,255,255' : '20,40,35'},${0.05 + r() * 0.06})`;
    x.lineWidth = 2;
    x.beginPath();
    if (i < W) x.moveTo(i, 0), x.lineTo(i + 6, H);
    if (i < H) x.moveTo(0, i), x.lineTo(W, i - 5);
    x.stroke();
  }

  x.translate(W / 2, H / 2);
  x.rotate(-0.028);
  const w = 1330;
  const h = 940;
  x.shadowColor = 'rgba(10,20,18,.5)';
  x.shadowBlur = 38;
  x.shadowOffsetY = 16;
  x.fillStyle = '#f3efe6';
  x.fillRect(-w / 2, -h / 2, w, h);
  x.shadowColor = 'transparent';
  x.translate(-w / 2, -h / 2);

  const font = (px: number, weight: number) => (x.font = `${weight} ${px}px Anek, sans-serif`);
  x.fillStyle = '#2f6b57';
  x.fillRect(0, 0, w, 96);
  x.fillStyle = '#f3efe6';
  font(48, 750);
  x.fillText('Vaccine card', 40, 64);
  font(28, 600);
  x.textAlign = 'right';
  x.fillText('Made-up card, not a real child', w - 40, 60);
  x.textAlign = 'left';

  const pen = (s: string, px: number, py: number, planned = false) => {
    x.fillStyle = planned ? '#6a6c78' : '#1f3fa6';
    let at = px;
    for (const ch of s) {
      x.save();
      x.translate(at, py + (r() - 0.5) * 5);
      x.rotate((r() - 0.5) * 0.09);
      x.font = `${50 + r() * 5}px Kalam`;
      x.fillText(ch, 0, 0);
      at += x.measureText(ch).width * 0.96;
      x.restore();
    }
  };
  const lines: [string, string, string, boolean][] = [['Date of birth', '', t.birth === null ? '' : written(t.birth), false]];
  const last = [...VISITS].reverse().find((v) => t.visits[v] !== undefined);
  for (const v of VISITS) {
    const d = t.visits[v];
    lines.push([
      WORDS.en.visit[v],
      DOSES.filter((o) => o.visit === v && !o.local).map((o) => NAME[o.id]).join(', '),
      d === undefined ? '' : written(d),
      v === last,
    ]);
  }
  const top = 112;
  const step = (h - top - 24) / lines.length;
  lines.forEach(([name, what, date, planned], i) => {
    const y = top + i * step;
    x.strokeStyle = '#2f6b57';
    x.lineWidth = 2;
    if (i) x.strokeRect(30, y, w - 60, 0);
    x.fillStyle = '#24483d';
    font(34, 700);
    x.fillText(name, 44, y + step * 0.6);
    font(25, 450);
    x.fillText(what, 350, y + step * 0.58);
    if (date) pen(date, 940 + r() * 26, y + step * 0.72, planned && i > 1);
  });
  for (const at of [330, 915]) x.fillRect(at, top, 2, h - top - 24);

  // Fold down the middle, and a little shade across the paper.
  const fold = x.createLinearGradient(w / 2 - 26, 0, w / 2 + 26, 0);
  fold.addColorStop(0, 'rgba(0,0,0,0)');
  fold.addColorStop(0.48, 'rgba(60,50,30,.16)');
  fold.addColorStop(0.52, 'rgba(255,255,255,.35)');
  fold.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = fold;
  x.fillRect(0, 0, w, h);
  const shade = x.createLinearGradient(0, 0, w, h);
  shade.addColorStop(0, 'rgba(255,255,255,.12)');
  shade.addColorStop(1, 'rgba(40,36,60,.2)');
  x.fillStyle = shade;
  x.fillRect(0, 0, w, h);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('No photo'))), 'image/jpeg', 0.9));
}

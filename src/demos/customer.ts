// Customer experience analytics: reviews flow through an Airflow DAG into ClickHouse and out to a
// Metabase dashboard. The complaint classifier is a choice: cheaper TF-IDF or a stronger transformer.
import { type DemoFactory, rng, lerp, smooth, text, result, alpha, MONO } from './kit';
import { THEMES } from '../lib/themes';

const make: DemoFactory = (p) => {
  const pal = THEMES['customer-analytics'];
  const crit = result(p, /Critical sellers/), tfidf = result(p, /TF-IDF/), tr = result(p, /Transformer/);
  const r = rng(41);
  const bars = Array.from({ length: 12 }, () => 0.25 + r() * 0.75);
  const STEPS = ['Extract', 'PySpark', 'Classify', 'Load'];
  return {
    pal,
    ctl: { kind: 'toggle', off: 'TF-IDF (shipped)', on: 'Transformer' },
    hint: 'Compare the classifiers: the transformer is more accurate, TF-IDF keeps every scheduled run cheap.',
    frame(f) {
      const { g, W, H, t, k } = f, e = smooth(k);
      // DAG along the top
      const narrow = W / H < 1.5, y = H * 0.24, x0 = W * 0.05, step = narrow ? W * 0.235 : W * 0.15;
      text(f, 'Airflow DAG · daily', x0, H * 0.1, { size: 15, color: pal.ink, weight: 600 });
      STEPS.forEach((s, i) => {
        const x = x0 + i * step, live = Math.floor(t * 1.2) % 5 === i;
        g.fillStyle = live ? pal.c : '#ffffff'; g.strokeStyle = alpha(pal.c, 0.6); g.lineWidth = f.px(1.5);
        g.beginPath(); g.roundRect(x, y - H * 0.05, step * 0.78, H * 0.1, f.px(8)); g.fill(); g.stroke();
        text(f, s, x + step * 0.39, y + f.px(4), { size: narrow ? 10 : 12, color: live ? '#fff' : pal.ink, align: 'center', weight: 600 });
        if (i < 3) { g.strokeStyle = alpha(pal.ink, 0.3); g.beginPath(); g.moveTo(x + step * 0.78, y); g.lineTo(x + step, y); g.stroke(); }
      });
      // reviews moving down into the warehouse
      const wx = x0 + 3 * step + step * 0.39;
      for (let i = 0; i < 6; i++) { const ph = (t * 0.6 + i / 6) % 1; g.fillStyle = alpha(pal.a, 1 - ph); g.beginPath(); g.arc(wx, lerp(y + H * 0.06, H * 0.5, ph), f.px(3), 0, 6.28); g.fill(); }
      // ClickHouse: 11 tables
      text(f, 'ClickHouse · 11 tables', x0, H * 0.46, { size: 12, color: pal.mute });
      const tw = narrow ? W * 0.082 : W * 0.052;
      for (let i = 0; i < 11; i++) { g.fillStyle = alpha(pal.b, 0.55 + 0.45 * ((i + Math.floor(t * 2)) % 11 === 0 ? 1 : 0)); g.beginPath(); g.roundRect(x0 + i * tw, H * 0.5, tw * 0.85, H * 0.06, f.px(4)); g.fill(); }
      // Metabase-like dashboard
      const dx = x0, dy = H * 0.63, dw = W * (narrow ? 0.44 : 0.56), dh = H * 0.3;
      g.fillStyle = '#ffffff'; g.strokeStyle = alpha(pal.ink, 0.1); g.lineWidth = f.px(1); g.beginPath(); g.roundRect(dx, dy, dw, dh, f.px(10)); g.fill(); g.stroke();
      text(f, String(crit.after), dx + f.px(16), dy + dh * 0.55, { size: 34, color: pal.d, font: MONO, weight: 500 });
      text(f, 'critical sellers flagged', dx + f.px(16), dy + dh * 0.8, { size: 11, color: pal.mute });
      if (!narrow) bars.forEach((v, i) => { const bh = dh * 0.7 * v * (0.85 + 0.15 * Math.sin(t + i)); g.fillStyle = i < 3 ? pal.d : pal.a; g.fillRect(dx + dw * 0.42 + i * dw * 0.045, dy + dh * 0.88 - bh, dw * 0.032, bh); });
      // classifier choice
      const cx = W * (narrow ? 0.53 : 0.66), cw = W * (narrow ? 0.42 : 0.3);
      if (!narrow) text(f, 'Complaint classifier', cx, H * 0.46, { size: 15, color: pal.ink, weight: 600 });
      [[tfidf, 'TF-IDF', 0.25, 0], [tr, 'Transformer', 1, 1]].forEach(([res, name, cost, idx], i) => {
        const yy = (narrow ? H * 0.63 : H * 0.55) + i * H * 0.16, on = (idx as number) === (e < 0.5 ? 0 : 1);
        g.fillStyle = on ? alpha(pal.c, 0.12) : alpha(pal.ink, 0.04); g.beginPath(); g.roundRect(cx, yy, cw, H * 0.14, f.px(10)); g.fill();
        text(f, name as string, cx + f.px(10), yy + H * 0.05, { size: narrow ? 10 : 12, color: pal.ink, weight: 600 });
        text(f, `${(res as { after: number }).after}`, cx + cw - f.px(10), yy + H * 0.05, { size: narrow ? 10 : 12, color: pal.ink, align: 'right', font: MONO });
        text(f, 'run cost', cx + f.px(12), yy + H * 0.105, { size: 10, color: pal.mute });
        const bx = cx + cw * (narrow ? 0.45 : 0.3), bw = cw * (narrow ? 0.47 : 0.6);
        g.fillStyle = alpha(pal.ink, 0.1); g.fillRect(bx, yy + H * 0.095, bw, f.px(5));
        g.fillStyle = (cost as number) > 0.5 ? pal.d : pal.c; g.fillRect(bx, yy + H * 0.095, bw * (cost as number), f.px(5));
      });
      if (!narrow) text(f, e < 0.5 ? 'shipped: cheap enough to run on every schedule' : 'more accurate, not chosen: cost per run', W * 0.96, H * 0.955, { size: 11, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

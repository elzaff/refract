// GO-JUDI: crawled domains form a link graph; a PU ranker scores how likely each hides gambling
// promotion. Widen the review budget and the top-ranked domains move into the human review queue.
import { type DemoFactory, rng, lerp, text, result, alpha, mix, MONO } from './kit';
import { THEMES } from '../lib/themes';

const make: DemoFactory = (p) => {
  const pal = THEMES['go-judi'];
  const f1 = result(p, /^F1/), pr = result(p, /PR-AUC/);
  const r = rng(29);
  // nodes: hidden-risk ones cluster around two hubs; names are masked
  const nodes = Array.from({ length: 64 }, (_, i) => {
    const risk = i < 14 ? 0.7 + r() * 0.3 : r() * 0.55;
    const hub = i < 14 ? (i % 2) : 2 + (i % 3);
    return { i, risk, hub, ox: (r() - 0.5) * 2, oy: (r() - 0.5) * 2, ph: r() * 6.28, name: `domain-${String(Math.floor(r() * 9000) + 1000)}` };
  });
  const HUBS = [[0.28, 0.4], [0.42, 0.68], [0.14, 0.7], [0.5, 0.3], [0.24, 0.18]];
  const edges: [number, number][] = [];
  nodes.forEach((n) => { for (let j = 0; j < 2; j++) { const m = nodes[Math.floor(r() * nodes.length)]; if (m !== n && (m.hub === n.hub || r() < 0.15)) edges.push([n.i, m.i]); } });
  const ranked = [...nodes].sort((a, b) => b.risk - a.risk);
  return {
    pal,
    ctl: { kind: 'slider', label: 'Review budget', lo: 'Few', hi: 'Many' },
    hint: 'Raise the review budget: the highest-ranked domains go to a human first, in ranked order.',
    frame(f) {
      const { g, W, H, t, k } = f;
      const narrow = W / H < 1.5, budget = Math.round(lerp(3, 16, k));
      const inQ = new Set(ranked.slice(0, budget).map((n) => n.i));
      const gw = W * 0.58, gh = H * 0.82, gx = W * 0.02, gy = H * 0.1;
      const pos = nodes.map((n) => {
        const [hx, hy] = HUBS[n.hub];
        return [gx + (hx + n.ox * 0.11 + Math.sin(t * 0.5 + n.ph) * 0.006) * gw / 0.6, gy + (hy + n.oy * 0.12 + Math.cos(t * 0.4 + n.ph) * 0.008) * gh];
      });
      g.lineWidth = f.px(0.8);
      edges.forEach(([a, b]) => { g.strokeStyle = alpha(pal.ink, inQ.has(a) && inQ.has(b) ? 0.35 : 0.08); g.beginPath(); g.moveTo(pos[a][0], pos[a][1]); g.lineTo(pos[b][0], pos[b][1]); g.stroke(); });
      nodes.forEach((n) => {
        const [x, y] = pos[n.i], q = inQ.has(n.i), rad = f.px(3 + n.risk * 4);
        if (q) { g.fillStyle = alpha(pal.b, 0.18 + 0.1 * Math.sin(t * 3 + n.ph)); g.beginPath(); g.arc(x, y, rad * 2.4, 0, 6.28); g.fill(); }
        g.fillStyle = mix(pal.a, pal.b, n.risk); g.beginPath(); g.arc(x, y, rad, 0, 6.28); g.fill();
      });
      text(f, narrow ? 'Link graph' : 'Crawled link graph · colour = PU risk score', W * 0.04, H * 0.07, { size: 13, color: pal.ink, weight: 600 });
      // the review queue
      const qx = W * (narrow ? 0.6 : 0.66), qw = W * (narrow ? 0.36 : 0.3);
      text(f, narrow ? `Queue · ${budget}` : `Review queue · ${budget}`, qx, H * 0.07, { size: 13, color: pal.ink, weight: 600 });
      const rows = Math.min(budget, 9);
      for (let i = 0; i < rows; i++) {
        const n = ranked[i], y = H * 0.12 + i * H * 0.068;
        g.fillStyle = alpha(pal.ink, 0.06); g.beginPath(); g.roundRect(qx, y, qw, H * 0.056, f.px(6)); g.fill();
        text(f, narrow ? n.name.replace('domain-', '#') : n.name, qx + f.px(10), y + H * 0.038, { size: 11, color: pal.ink, font: MONO });
        g.fillStyle = mix(pal.a, pal.b, n.risk); g.fillRect(qx + qw * 0.62, y + H * 0.023, qw * 0.3 * n.risk, f.px(5));
      }
      if (budget > rows) text(f, `+ ${budget - rows} more`, qx, H * 0.12 + rows * H * 0.068 + f.px(12), { size: 11, color: pal.mute });
      text(f, `F1 ${f1.after} · PR-AUC ${pr.after}`, W * 0.96, H * 0.9, { size: 18, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, narrow ? '972 domains · names masked' : '21,192 pages from 972 domains · names masked', W * 0.96, H * 0.955, { size: 11, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

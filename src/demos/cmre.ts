// CMRE on the real SENTRA map: 4,244 photos placed by t-SNE before and after the residual erasure.
// Grey = BDC photos; colour = test photos from four other datasets. Before, the outside photos sit on
// their own source islands; after, they land inside the BDC clusters for the same object.
import { type DemoFactory, lerp, smooth, text, result, num, alpha, data, img, ok, MONO } from './kit';
import { THEMES } from '../lib/themes';

type Cmre = { src: string[]; majority: Record<string, string>; pts: number[][]; cards: [number, number][] };
const SRC_NAME: Record<string, string> = { kaan: 'Kaggle', bangla: 'Bangladesh', karan: 'Karan', giz: 'GIZ' };
const SRC_COL: Record<string, string> = { kaan: '#1a759f', bangla: '#c8553d', karan: '#e0a21a', giz: '#2f9e7a' };

const make: DemoFactory = (p) => {
  const pal = THEMES['cmre-sentra'];
  const cons = result(p, /^Cross-source consistency/);
  let centres: { x: number; y: number; name: string }[] | null = null;
  return {
    pal,
    ctl: { kind: 'toggle', off: 'Raw embeddings', on: 'After CMRE' },
    hint: 'Real SENTRA map. Turn CMRE on: photos from other datasets leave their source islands and join the BDC cluster for the same object.',
    frame(f) {
      const { g, W, H, t, k } = f, e = smooth(k);
      const D = data<Cmre>('cmre');
      const narrow = W / H < 1.5;
      text(f, e < 0.5 ? 'Grouped by photo source' : 'Grouped by object', W * 0.04, H * 0.09, { size: 15, color: pal.ink, weight: 600 });
      text(f, num(lerp(cons.before ?? 0, cons.after, e)), W * 0.96, H * 0.92, { size: 26, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, 'cross-source consistency', W * 0.96, H * 0.965, { size: 11, color: pal.mute, align: 'right' });
      if (!D) { text(f, 'loading map…', W / 2, H / 2, { size: 12, color: pal.mute, align: 'center' }); return; }
      // plot box keeps the t-SNE square
      const side = Math.min(H * (narrow ? 0.7 : 0.8), narrow ? W * 0.92 : W * 0.6), ox = narrow ? (W - side) / 2 : W * 0.05, oy = H * 0.13;
      const X = (v: number) => ox + (v / 1000) * side, Y = (v: number) => oy + (v / 1000) * side;
      if (!centres) {
        const acc = new Map<number, { x: number; y: number; n: number }>();
        for (const q of D.pts) if (q[4] < 2) { const c = acc.get(q[5]) ?? { x: 0, y: 0, n: 0 }; c.x += q[2]; c.y += q[3]; c.n++; acc.set(q[5], c); }
        const seen = new Set<string>();
        centres = [...acc].sort((a, b) => b[1].n - a[1].n).map(([c, v]) => ({ x: v.x / v.n, y: v.y / v.n, name: (D.majority[c] ?? '').replace('_', ' ') }))
          .filter((c) => (seen.has(c.name) ? false : (seen.add(c.name), true)));
      }
      const pos = (q: number[], i: number) => {
        const kk = smooth((k - ((i % 97) / 97) * 0.35) / 0.65);
        return [X(lerp(q[0], q[2], kk)) + Math.sin(t * 0.9 + i) * 0.8, Y(lerp(q[1], q[3], kk)) + Math.cos(t * 0.8 + i) * 0.8];
      };
      // BDC photos, a soft grey field
      g.fillStyle = alpha('#7f9c96', 0.4);
      const r0 = f.px(1.2);
      D.pts.forEach((q, i) => { if (q[4] >= 2) return; const [x, y] = pos(q, i); g.fillRect(x - r0, y - r0, r0 * 2, r0 * 2); });
      // cluster names once regrouped
      if (e > 0.05) centres.forEach((c) => text(f, c.name, X(c.x), Y(c.y) - f.px(12), { size: 10, color: alpha(pal.ink, e * 0.8), align: 'center', weight: 600 }));
      // photos from other datasets, coloured by source
      const r1 = f.px(2.6);
      D.pts.forEach((q, i) => {
        if (q[4] < 2) return; const [x, y] = pos(q, i);
        g.fillStyle = SRC_COL[D.src[q[4]]]; g.beginPath(); g.arc(x, y, r1, 0, 6.28); g.fill();
      });
      // a few real test photos ride along with their points
      const cw = f.px(narrow ? 58 : 76), ch = cw * 0.5625, shown = narrow ? 2 : 4;
      for (let s = 0; s < shown; s++) {
        const slot = (Math.floor(t / 3.2) * shown + s) % D.cards.length, [i, id] = D.cards[slot];
        const ph = (t / 3.2) % 1, fade = Math.min(1, ph * 6, (1 - ph) * 6);
        const [x, y] = pos(D.pts[i], i), im = img(`img/demo/cmre/${id}.webp`);
        const cx = Math.min(ox + side - cw, Math.max(ox, x + f.px(14))), cy = Math.max(oy, y - ch - f.px(14));
        g.globalAlpha = fade;
        g.strokeStyle = SRC_COL[D.src[D.pts[i][4]]]; g.lineWidth = f.px(1.4);
        g.beginPath(); g.moveTo(x, y); g.lineTo(cx, cy + ch); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.roundRect(cx - f.px(3), cy - f.px(3), cw + f.px(6), ch + f.px(6), f.px(6)); g.fill(); g.stroke();
        if (ok(im)) { g.save(); g.beginPath(); g.roundRect(cx, cy, cw, ch, f.px(4)); g.clip(); g.drawImage(im, cx, cy, cw, ch); g.restore(); }
        g.globalAlpha = 1;
      }
      // legend
      const items: [string, string][] = [['BDC', '#7f9c96'], ...Object.keys(SRC_NAME).map((s) => [SRC_NAME[s], SRC_COL[s]] as [string, string])];
      if (narrow) {
        let x = W * 0.04, y = H * 0.84;
        items.forEach(([n, c]) => {
          g.font = `400 ${f.px(10)}px sans-serif`; const w = g.measureText(n).width + f.px(22);
          if (x + w > W * 0.55) { x = W * 0.04; y += f.px(17); }
          g.fillStyle = c; g.beginPath(); g.arc(x + f.px(4), y, f.px(4), 0, 6.28); g.fill();
          text(f, n, x + f.px(11), y, { size: 10, color: pal.ink, base: 'middle' });
          x += w;
        });
      } else {
        const lx = ox + side + W * 0.04, ly = H * 0.3;
        text(f, '4,244 photos · t-SNE', lx, ly - f.px(26), { size: 11, color: pal.mute });
        items.forEach(([n, c], i) => {
          g.fillStyle = c; g.beginPath(); g.arc(lx + f.px(5), ly + i * f.px(22), f.px(5), 0, 6.28); g.fill();
          text(f, n, lx + f.px(15), ly + i * f.px(22), { size: 11, color: pal.ink, base: 'middle' });
        });
      }
    },
  };
};
export default make;

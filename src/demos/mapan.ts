// MAPAN on the real map: East Java's 38 regencies and cities from the project's boundaries, coloured
// and raised by the BPS poverty rate, 2018 to 2025. Questions the RAG assistant answered rise from the map.
import { type DemoFactory, lerp, clamp, text, result, mix, data, MONO } from './kit';
import { THEMES } from '../lib/themes';

type Jatim = { w: number; h: number; years: string[]; r: { n: string; v: number[]; d: string }[] };
const QS: [string, string, string][] = [
  ['Berapa persentase penduduk miskin di Bangkalan tahun 2024?', 'Bangkalan', '1.27 s'],
  ['Apa saja program perlindungan sosial di Gresik?', 'Gresik', '4.73 s'],
  ['Bagaimana tren kemiskinan Surabaya dari 2018 ke 2024?', 'Kota Surabaya', '1.59 s'],
];

const make: DemoFactory = (p) => {
  const pal = THEMES['mapan'];
  const r2 = result(p, /R²/), rag = result(p, /RAG/);
  let paths: Path2D[] | null = null, cen: [number, number][] = [];
  const col = (v: number) => { const q = clamp((v - 3) / 21); return q < 0.5 ? mix('#3b4a52', pal.a, q * 2) : mix(pal.a, pal.c, (q - 0.5) * 2); };
  return {
    pal,
    ctl: { kind: 'slider', label: 'Year', lo: '2018', hi: '2025' },
    hint: 'Real BPS poverty rates by regency. Move through the years; Madura stays on top, and the RAG assistant answers questions about any of it.',
    frame(f) {
      const { g, W, H, t, k } = f, narrow = W / H < 1.5;
      const J = data<Jatim>('jatim');
      if (!J) return;
      if (!paths) {
        paths = J.r.map((r) => new Path2D(r.d));
        cen = J.r.map((r) => { const m = r.d.match(/\d+ \d+/g) ?? ['0 0']; let sx = 0, sy = 0; m.forEach((q) => { const [a, b] = q.split(' ').map(Number); sx += a; sy += b; }); return [sx / m.length, sy / m.length]; });
      }
      const yf = k * (J.years.length - 1), y0 = Math.floor(yf), y1 = Math.min(J.years.length - 1, y0 + 1), w = yf - y0;
      const val = (i: number) => lerp(J.r[i].v[y0], J.r[i].v[y1], w);
      // map: isometric, each region raised by its rate, drawn back to front
      const mw = narrow ? W * 0.94 : W * 0.66, s = mw / J.w, ox = W * 0.03, oy = narrow ? H * 0.36 : H * 0.38, skew = 0.62;
      const order = J.r.map((_, i) => i).sort((a, b) => cen[a][1] - cen[b][1]);
      for (const i of order) {
        const v = val(i), hgt = v * f.px(narrow ? 1.6 : 2.2) * (0.92 + 0.08 * Math.sin(t * 1.5 + i));
        g.save(); g.translate(ox, oy); g.scale(s, s * skew);
        for (let l = 0; l < 4; l++) { g.save(); g.translate(0, (-hgt * l) / 4 / (s * skew)); g.fillStyle = mix('#0b0b0c', col(v), 0.45); g.fill(paths[i]); g.restore(); }
        g.translate(0, -hgt / (s * skew)); g.fillStyle = col(v); g.fill(paths[i]);
        g.strokeStyle = 'rgba(17,17,19,0.55)'; g.lineWidth = 0.6 / s; g.stroke(paths[i]);
        g.restore();
      }
      text(f, `East Java poverty rate · ${J.years[Math.round(yf)]}`, W * 0.04, H * 0.09, { size: 15, color: pal.ink, weight: 600 });
      text(f, 'BPS, by regency and city', W * 0.04, H * 0.135, { size: 11, color: pal.mute });
      // questions rise from the place they ask about
      const qi = Math.floor(t / 3.4) % QS.length;
      QS.forEach(([q, place, tm], i) => {
        if (i !== qi) return;
        const ph = ((t % 3.4) / 3.4) * 0.85;
        const ri = J.r.findIndex((r) => r.n === place); if (ri < 0) return;
        const [cx, cy] = cen[ri], x = ox + cx * s, y = oy + cy * s * skew - val(ri) * f.px(narrow ? 1.6 : 2.2) - f.px(12) - ph * H * 0.12;
        const yC = Math.max(H * 0.17 + f.px(22), y);
        const a = Math.min(1, ph * 6, (0.85 - ph) * 6), label = narrow ? q.slice(0, 30) + (q.length > 30 ? '…' : '') : q;
        g.font = `500 ${f.px(10.5)}px "Manrope Variable", sans-serif`; const tw = g.measureText(label).width + f.px(16);
        const bx = clamp(x - tw / 2, W * 0.02, W * 0.98 - tw);
        g.globalAlpha = a; g.fillStyle = 'rgba(238,232,214,0.94)'; g.beginPath(); g.roundRect(bx, yC - f.px(22), tw, f.px(20), f.px(10)); g.fill();
        text(f, label, bx + f.px(8), yC - f.px(8), { size: 10.5, color: '#16161a', weight: 500 });
        if (ph > 0.35) text(f, `answered · ${tm}`, bx + f.px(8), yC + f.px(10), { size: 9.5, color: pal.a, font: MONO });
        g.globalAlpha = 1;
      });
      // the ranking for the year
      if (!narrow) {
        const lx = W * 0.73;
        text(f, 'Highest rates', lx, H * 0.24, { size: 12, color: pal.ink, weight: 600 });
        J.r.map((r, i) => [r.n, val(i)] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 6).forEach(([n, v], i) => {
          const y = H * 0.3 + i * f.px(22);
          g.fillStyle = col(v); g.fillRect(lx, y - f.px(8), f.px(10), f.px(10));
          text(f, n.replace('Kota ', ''), lx + f.px(16), y, { size: 11, color: pal.ink });
          text(f, `${v.toFixed(1)}%`, W * 0.96, y, { size: 11, color: pal.ink, align: 'right', font: MONO });
        });
      }
      text(f, `R² ${r2.after} · ${rag.after} s`, W * 0.96, H * 0.905, { size: 18, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, 'poverty forecast R² · RAG answer time', W * 0.96, H * 0.955, { size: 10.5, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

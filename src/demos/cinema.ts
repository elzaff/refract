// Cinema demand: the first three days of sales are known; days 4 to 10 are forecast so the cinema can
// plan its schedule. Scrub through the days and watch the hall fill.
import { type DemoFactory, rng, lerp, clamp, text, result, alpha, MONO } from './kit';
import { THEMES } from '../lib/themes';

const make: DemoFactory = (p) => {
  const pal = THEMES['cinema-forecasting'];
  const mase = result(p, /MASE/), rank = result(p, /rank/);
  // illustrative demand curve: opening, decay, a weekend lift on days 6 and 7
  const demand = Array.from({ length: 10 }, (_, i) => clamp(0.9 * Math.exp(-0.17 * i) + (i === 5 || i === 6 ? 0.14 : 0), 0.05, 1));
  const COLS = 14, ROWS = 8, N = COLS * ROWS;
  const r = rng(21);
  // seats fill middle-first, with some noise, like real bookings
  const rankOf = Array.from({ length: N }, (_, i) => { const c = i % COLS, rr = Math.floor(i / COLS); return Math.abs(c - (COLS - 1) / 2) / COLS + Math.abs(rr - 3) / ROWS * 0.6 + r() * 0.35; });
  const order = rankOf.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  const seatRank = new Array(N); order.forEach((i, n) => { seatRank[i] = n; });
  return {
    pal,
    ctl: { kind: 'slider', label: 'Day', lo: 'Day 1', hi: 'Day 10' },
    hint: 'Scrub the days: 1 to 3 are observed sales, 4 to 10 are the forecast used to plan shows.',
    frame(f) {
      const { g, W, H, t, k } = f;
      const day = k * 9, di = Math.min(9, Math.floor(day + 0.5)), forecast = di >= 3;
      const fill = lerp(demand[Math.floor(day)], demand[Math.min(9, Math.floor(day) + 1)], day % 1);
      // the hall
      const hx = W * 0.04, hw = Math.min(W * 0.5, H * 1.05), sw = hw / COLS, top = H * (W / H < 1.5 ? 0.28 : 0.24);
      g.strokeStyle = pal.mute; g.lineWidth = f.px(3); g.beginPath(); g.ellipse(hx + hw / 2, top - f.px(6), hw * 0.46, H * 0.05, 0, 3.4, 6.02); g.stroke();
      const filled = Math.round(fill * N);
      for (let i = 0; i < N; i++) {
        const c = i % COLS, rr = Math.floor(i / COLS), on = seatRank[i] < filled;
        const x = hx + c * sw + (c >= COLS / 2 ? sw * 0.3 : 0), y = top + H * 0.04 + rr * sw * 0.9;
        const pop = on && seatRank[i] > filled - 6 ? 1 + 0.25 * Math.sin(t * 8 + i) : 1;
        g.fillStyle = on ? (forecast ? pal.b : pal.a) : alpha(pal.ink, 0.1);
        g.beginPath(); g.roundRect(x + sw * 0.12, y, sw * 0.72 * pop, sw * 0.62 * pop, f.px(3)); g.fill();
      }
      text(f, `Day ${di + 1} · ${forecast ? 'forecast' : 'observed'}`, hx, H * 0.11, { size: 15, color: pal.ink, weight: 600 });
      text(f, `${Math.round(fill * 100)}% of seats`, hx, H * 0.165, { size: 12, color: pal.mute, font: MONO });
      // the ten-day chart
      const cx = W * 0.6, cw = W * 0.36, base = H * 0.7, ch = H * 0.45, bw = cw / 10;
      demand.forEach((v, i) => {
        const x = cx + i * bw, h = v * ch, obs = i < 3, cur = i === di;
        g.fillStyle = obs ? pal.a : alpha(pal.b, cur ? 0.9 : 0.35);
        g.beginPath(); g.roundRect(x + bw * 0.15, base - h, bw * 0.7, h, [f.px(4), f.px(4), 0, 0]); g.fill();
        if (!obs) { g.strokeStyle = pal.b; g.lineWidth = f.px(1.2); g.setLineDash([f.px(3), f.px(2)]); g.stroke(); g.setLineDash([]); }
        if (cur) { g.fillStyle = pal.ink; g.beginPath(); g.arc(x + bw / 2, base + f.px(12), f.px(3), 0, 6.28); g.fill(); }
        text(f, String(i + 1), x + bw / 2, base + f.px(28), { size: 10, color: pal.mute, align: 'center', font: MONO });
      });
      g.fillStyle = alpha(pal.ink, 0.06); g.fillRect(cx + 3 * bw, base - ch - f.px(8), 7 * bw, ch + f.px(8));
      if (3 * bw > f.px(56)) text(f, 'observed', cx, base - ch - f.px(14), { size: 10, color: pal.a, weight: 600 });
      text(f, 'forecast', cx + 3 * bw + f.px(4), base - ch - f.px(14), { size: 10, color: pal.b, weight: 600 });
      text(f, `MASE ${mase.after} · rank ${rank.after}${rank.unit ?? ''}`, W * 0.96, H * 0.9, { size: 18, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, 'private leaderboard · demand curve illustrative', W * 0.96, H * 0.955, { size: 11, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

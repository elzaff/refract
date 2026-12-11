// LLM routing as a live dispatch board. Coding tasks from the benchmark suites stream in; with routing
// on, each tries the small model first, runs its tests, and only failures jump a tier.
import { type DemoFactory, rng, lerp, smooth, clamp, text, result, alpha, MONO } from './kit';
import { THEMES } from '../lib/themes';

const SUITES = ['HumanEval+', 'MBPP+', 'LiveCodeBench', 'DS-1000', 'CRUXEval'];
const make: DemoFactory = (p) => {
  const pal = THEMES['llm-routing'];
  const pass = result(p, /Pass rate/), cost = result(p, /^Cost/);
  const TIER = [['Small', pal.a, 1], ['Medium', pal.b, 2.6], ['Large', pal.c, 6]] as const;
  const task = (n: number) => { const r = rng(n * 7919 + 3); return { d: r(), s: SUITES[Math.floor(r() * SUITES.length)], code: Array.from({ length: 4 }, () => 0.3 + r() * 0.6) }; };
  const SPAN = 1.15; // seconds per tier visit
  return {
    pal,
    ctl: { kind: 'toggle', off: 'Always largest', on: 'Verify and escalate' },
    hint: 'Turn routing on: tasks start at the small model, run their tests, and only failures jump up a tier.',
    frame(f) {
      const { g, W, H, t, k } = f, e = smooth(k), on = k > 0.5, narrow = W / H < 1.5;
      const lane = (i: number) => H * (0.68 - i * 0.2), x0 = W * (narrow ? 0.05 : 0.18), x1 = W * (narrow ? 0.74 : 0.7);
      // tiers as lanes with an engine at the right end
      TIER.forEach(([name, col, w], i) => {
        const y = lane(i), used = on || i === 2;
        g.strokeStyle = alpha(col, used ? 0.35 : 0.1); g.lineWidth = f.px(1); g.setLineDash([f.px(2), f.px(6)]);
        g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.setLineDash([]);
        const r = f.px(narrow ? 7 + w * 1.1 : 16 + w * 2.2), glow = 0.5 + 0.5 * Math.sin(t * 4 + i);
        g.fillStyle = alpha(col, used ? 0.12 + 0.1 * glow : 0.05); g.beginPath(); g.arc(x1 + r, y, r * 1.5, 0, 6.28); g.fill();
        g.fillStyle = alpha(col, used ? 0.9 : 0.25); g.beginPath(); g.arc(x1 + r, y, r * 0.62, 0, 6.28); g.fill();
        text(f, name, x1 + r, y + r * 1.5 + f.px(12), { size: 11, color: used ? pal.ink : pal.mute, align: 'center', weight: 600 });
        if (!narrow) text(f, `cost ×${w}`, x1 + r, y + r * 1.5 + f.px(26), { size: 9.5, color: pal.mute, align: 'center', font: MONO });
      });
      // tasks: one every 0.55 s
      const first = Math.max(0, Math.floor((t - 6) / 0.55)), last = Math.floor(t / 0.55);
      for (let n = first; n <= last; n++) {
        const T = task(n), age = t - n * 0.55;
        // which tier solves it (routing on) and the visit list
        const solver = T.d < 0.5 ? 0 : T.d < 0.74 ? 1 : T.d < 0.88 ? 2 : -1;
        const visits = on ? (solver < 0 ? [0, 1, 2] : Array.from({ length: solver + 1 }, (_, i) => i)) : [2];
        const step = Math.floor(age / SPAN), local = (age % SPAN) / SPAN;
        if (step >= visits.length + 1) continue;
        const done = step >= visits.length, tier = visits[Math.min(step, visits.length - 1)];
        const y0 = step > 0 && !done ? lane(visits[step - 1]) : lane(tier);
        const jump = step > 0 && !done && local < 0.35 ? smooth(local / 0.35) : 1;
        let x = lerp(x0, x1, done ? 1 : clamp(local * 1.15)), y = lerp(y0, lane(tier), jump) - Math.sin(jump * Math.PI) * H * 0.06;
        const passNow = done ? solver >= 0 && (on || solver <= 2) : false;
        if (done) { x = x1 + f.px(60) + local * W * 0.1; y = lane(tier) + (passNow ? -1 : 1) * local * H * 0.08; }
        const alphaT = done ? 1 - local : 1;
        // the card: suite name and a few lines of code
        const cw = f.px(narrow ? 46 : 64), ch = f.px(narrow ? 26 : 34);
        g.globalAlpha = alphaT;
        g.fillStyle = '#211e29'; g.strokeStyle = done ? (passNow ? pal.a : pal.d) : alpha(pal.ink, 0.25); g.lineWidth = f.px(1.2);
        g.beginPath(); g.roundRect(x - cw / 2, y - ch / 2, cw, ch, f.px(5)); g.fill(); g.stroke();
        T.code.forEach((w, i) => { if (i * 0.25 > local && !done) return; g.fillStyle = alpha([pal.c, pal.a, pal.b, pal.ink][i], 0.7); g.fillRect(x - cw / 2 + f.px(5) + (i % 2) * f.px(4), y - ch / 2 + f.px(6) + i * f.px(narrow ? 4 : 5.5), (cw - f.px(14)) * w, f.px(2)); });
        if (!narrow) text(f, T.s, x, y - ch / 2 - f.px(4), { size: 8.5, color: alpha(pal.ink, 0.55), align: 'center', font: MONO });
        // verdict badge at each engine
        if (!done && local > 0.82) {
          const ok = on ? (tier === solver) : solver >= 0;
          g.fillStyle = ok ? pal.a : pal.d; g.beginPath(); g.arc(x + cw / 2, y - ch / 2, f.px(7), 0, 6.28); g.fill();
          text(f, ok ? '✓' : '✗', x + cw / 2, y - ch / 2 + f.px(3.5), { size: 10, color: '#14121a', align: 'center', weight: 700 });
        }
        g.globalAlpha = 1;
      }
      const mx = W * 0.04, my = H * 0.9, mw = W * (narrow ? 0.4 : 0.26);
      text(f, 'compute spent', mx, my - f.px(8), { size: 10.5, color: pal.mute });
      g.fillStyle = alpha(pal.ink, 0.12); g.fillRect(mx, my, mw, f.px(7));
      g.fillStyle = pal.c; g.fillRect(mx, my, mw * lerp(1, 1 - cost.after / 100, e), f.px(7));
      if (!narrow) {
        text(f, 'tasks', W * 0.04, H * 0.2, { size: 11, color: pal.mute });
        SUITES.forEach((s, i) => text(f, s, W * 0.04, H * 0.27 + i * f.px(17), { size: 10, color: alpha(pal.ink, 0.6), font: MONO }));
      }
      text(f, on ? 'Small first, escalate on failed tests' : 'Every task to the largest model', W * 0.04, H * 0.1, { size: 15, color: pal.ink, weight: 600 });
      const pr = on ? pass.after : pass.before ?? 0;
      text(f, `${pr}% pass`, W * 0.96, H * 0.91, { size: 20, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, on ? `${cost.after}% cheaper than the strongest model` : 'strongest single model', W * 0.96, H * 0.96, { size: 10.5, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

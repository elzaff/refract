// Posture screening as a live camera feed: a worker types, leans in, reaches and slumps; the pose
// model tracks keypoints, the angles drive a REBA-style score, and a strip chart records the shift.
import { type DemoFactory, lerp, smooth, clamp, text, result, alpha, mix, MONO } from './kit';
import { THEMES } from '../lib/themes';

type V = [number, number];
const make: DemoFactory = (p) => {
  const pal = THEMES['posture-screening'];
  const agree = result(p, /Agreement/);
  const deg = (a: number) => (a * 180) / Math.PI;
  const hist: number[] = []; let lastS = -1;
  // the work cycle: [trunk lean, neck bend, arm reach]
  const POSES: [number, number, number][] = [[0.08, 0.12, 0.2], [0.32, 0.35, 0.35], [0.18, 0.2, 1.1], [0.62, 0.55, 0.3], [-0.1, -0.05, 0.1]];
  const reba = (tr: number, nk: number, reach: number) => {
    const T = deg(tr), N = deg(nk);
    return clamp(Math.round(1 + (Math.abs(T) < 5 ? 1 : Math.abs(T) < 20 ? 2 : Math.abs(T) < 60 ? 3 : 4) + (N < 20 ? 1 : 2) + (reach > 0.8 ? 2 : 1) + (T > 30 ? 2 : 0) + (N > 30 ? 1 : 0)), 1, 11);
  };
  return {
    pal,
    ctl: { kind: 'slider', label: 'Slouch', lo: 'None', hi: 'Heavy' },
    hint: 'A seated work cycle, tracked live. Add slouch on top and watch the angles, the score and the strip chart climb.',
    frame(f) {
      const { g, W, H, t, k } = f, narrow = W / H < 1.5;
      // pose: walk the cycle, plus the slouch control
      const cyc = (((t / 2.2) % POSES.length) + POSES.length) % POSES.length, i0 = Math.floor(cyc), i1 = (i0 + 1) % POSES.length, w = smooth(clamp((cyc - i0) * 1.6));
      const P = POSES[i0].map((v, j) => lerp(v, POSES[i1][j], w)), sl = smooth(k) * 0.45;
      const trunk = P[0] + sl + Math.sin(t * 1.7) * 0.015, neck = P[1] + sl * 0.8, reach = P[2];
      // camera frame
      const fx = W * 0.03, fy = H * 0.12, fw = narrow ? W * 0.94 : W * 0.56, fh = narrow ? H * 0.52 : H * 0.8;
      g.fillStyle = '#dfe8e6'; g.beginPath(); g.roundRect(fx, fy, fw, fh, f.px(12)); g.fill();
      const s = Math.min(fh / 470, fw / 560), hipX = fx + fw * 0.36, hipY = fy + fh * 0.66;
      const L = { tr: 150 * s, nk: 34 * s, th: 120 * s, sh: 112 * s, up: 88 * s, fo: 80 * s, head: 24 * s };
      const sh: V = [hipX + Math.sin(trunk) * L.tr, hipY - Math.cos(trunk) * L.tr];
      const nk: V = [sh[0] + Math.sin(trunk + neck) * L.nk, sh[1] - Math.cos(trunk + neck) * L.nk];
      const hd: V = [nk[0] + Math.sin(trunk + neck) * L.head, nk[1] - Math.cos(trunk + neck) * L.head];
      const kn: V = [hipX + L.th, hipY + 4 * s], an: V = [kn[0] + 6 * s, kn[1] + L.sh];
      const ea = 0.35 + trunk * 0.4 - reach * 0.9, el: V = [sh[0] + Math.sin(ea) * L.up, sh[1] + Math.cos(ea) * L.up];
      const wr: V = [el[0] + Math.cos(-0.12 - reach * 0.3) * L.fo * (0.9 + reach * 0.2), el[1] + Math.sin(-0.12 - reach * 0.3) * L.fo];
      // desk, chair, monitor
      g.strokeStyle = alpha(pal.ink, 0.16); g.lineCap = 'round'; g.lineWidth = f.px(5);
      g.beginPath(); g.moveTo(hipX - 44 * s, hipY + 16 * s); g.lineTo(hipX + 96 * s, hipY + 16 * s); g.moveTo(hipX - 36 * s, hipY + 16 * s); g.lineTo(hipX - 36 * s, an[1]); g.moveTo(hipX - 44 * s, hipY + 16 * s); g.lineTo(hipX - 62 * s, hipY - 150 * s);
      const dx = hipX + 150 * s, dy = hipY - 34 * s; g.moveTo(dx, dy); g.lineTo(dx + 170 * s, dy); g.moveTo(dx + 150 * s, dy); g.lineTo(dx + 150 * s, an[1]); g.stroke();
      g.fillStyle = alpha(pal.ink, 0.2); g.fillRect(dx + 90 * s, dy - 92 * s, 10 * s, 92 * s); g.fillRect(dx + 60 * s, dy - 140 * s, 70 * s, 56 * s);
      // body: thick rounded limbs, then the skeleton and keypoints on top
      const limb = (a: V, b: V, wd: number) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineWidth = wd; g.stroke(); };
      g.strokeStyle = '#9fb4b0'; g.lineCap = 'round';
      limb([hipX, hipY], kn, 34 * s); limb(kn, an, 26 * s); limb([hipX, hipY], sh, 44 * s); limb(sh, el, 22 * s); limb(el, wr, 18 * s); limb(sh, nk, 18 * s);
      g.fillStyle = '#9fb4b0'; g.beginPath(); g.arc(hd[0], hd[1], 24 * s, 0, 6.28); g.fill();
      const score = reba(trunk, neck, reach), col = mix(pal.a, pal.c, (score - 2) / 8);
      g.strokeStyle = col; g.lineWidth = f.px(2.5);
      [[[hipX, hipY], sh], [sh, nk], [nk, hd], [[hipX, hipY], kn], [kn, an], [sh, el], [el, wr]].forEach(([a, b]) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
      [[hipX, hipY], sh, nk, hd, kn, an, el, wr].forEach(([x, y], i) => { const pr = 0.6 + 0.4 * Math.sin(t * 5 + i); g.fillStyle = alpha(col, 0.25 * pr); g.beginPath(); g.arc(x, y, f.px(9), 0, 6.28); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, f.px(3.6), 0, 6.28); g.fill(); g.strokeStyle = col; g.lineWidth = f.px(1.6); g.stroke(); });
      // angle tags
      const tag = (x: number, y: number, s2: string) => { g.font = `500 ${f.px(10.5)}px "JetBrains Mono Variable", monospace`; const tw = g.measureText(s2).width + f.px(10); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.roundRect(x, y - f.px(9), tw, f.px(16), f.px(8)); g.fill(); text(f, s2, x + f.px(5), y + f.px(3), { size: 10.5, color: pal.ink, font: MONO }); };
      tag(hipX - 70 * s, hipY - 40 * s, `trunk ${Math.round(deg(trunk))}°`); tag(nk[0] + f.px(14), Math.max(fy + f.px(46), nk[1] - f.px(6)), `neck ${Math.round(deg(neck))}°`);
      // viewfinder chrome
      g.strokeStyle = alpha(pal.ink, 0.5); g.lineWidth = f.px(2); const cl = f.px(16);
      [[fx + 8, fy + 8, 1, 1], [fx + fw - 8, fy + 8, -1, 1], [fx + 8, fy + fh - 8, 1, -1], [fx + fw - 8, fy + fh - 8, -1, -1]].forEach(([x, y, a, b]) => { g.beginPath(); g.moveTo(x, y + b * cl); g.lineTo(x, y); g.lineTo(x + a * cl, y); g.stroke(); });
      if (Math.sin(t * 4) > 0) { g.fillStyle = pal.c; g.beginPath(); g.arc(fx + f.px(24), fy + f.px(22), f.px(4), 0, 6.28); g.fill(); }
      text(f, 'LIVE · pose model', fx + f.px(34), fy + f.px(26), { size: 10, color: pal.ink, font: MONO });
      // score and strip chart
      if (Math.floor(t * 8) !== lastS) { lastS = Math.floor(t * 8); hist.push(score); if (hist.length > 64) hist.shift(); }
      const px0 = narrow ? W * 0.04 : fx + fw + W * 0.04, pw = W * 0.96 - px0, py = narrow ? fy + fh + H * 0.08 : H * 0.2;
      text(f, String(score), px0, py + f.px(30), { size: 40, color: col, font: MONO, weight: 500 });
      text(f, score <= 3 ? 'low risk' : score <= 7 ? 'medium risk' : 'high risk', px0 + f.px(score > 9 ? 56 : 32), py + f.px(14), { size: 12, color: col, weight: 600 });
      text(f, 'REBA-style score, simplified', px0 + f.px(score > 9 ? 56 : 32), py + f.px(30), { size: 10, color: pal.mute });
      const cy = py + f.px(50), ch = Math.min(H * 0.28, H * 0.82 - cy - f.px(16));
      if (ch > f.px(24)) {
      g.fillStyle = alpha(pal.c, 0.07); g.fillRect(px0, cy, pw, ch * (4 / 11));
      g.fillStyle = alpha(pal.d, 0.12); g.fillRect(px0, cy + ch * (4 / 11), pw, ch * (4 / 11));
      g.strokeStyle = col; g.lineWidth = f.px(2); g.beginPath();
      hist.forEach((v, i) => { const x = px0 + (i / 63) * pw, y = cy + ch - (v / 11) * ch; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
      text(f, 'last 8 s', px0, cy + ch + f.px(13), { size: 10, color: pal.mute });
      }
      text(f, `${agree.after}%`, W * 0.96, H * 0.905, { size: 22, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, `agreement with expert REBA, up from ${agree.before}% · 23 models`, W * 0.96, H * 0.955, { size: 10.5, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

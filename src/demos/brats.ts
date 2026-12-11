// BraTS 2023 with a missing sequence, on real slices and the ensemble's real predictions from the
// project repo. Four sequences in; drop T1c and the segmentation comes from the other three.
import { type DemoFactory, smooth, text, result, alpha, img, ok, MONO } from './kit';
import { THEMES } from '../lib/themes';

const CASES = ['BraTS-GLI-00187-000', 'BraTS-GLI-00099-001', 'BraTS-GLI-00012-000'];
const SEQ: [string, string][] = [['t1n', 'T1'], ['t1c', 'T1c'], ['t2w', 'T2'], ['t2f', 'FLAIR']];

const make: DemoFactory = (p) => {
  const pal = THEMES['brain-tumor-segmentation'];
  const et = result(p, /without T1c/), full = result(p, /Full-input/);
  return {
    pal,
    ctl: { kind: 'toggle', off: 'All 4 sequences', on: 'T1c missing' },
    hint: 'Real BraTS slices and the model’s real output. Drop T1c, the sequence that lights up enhancing tumour, and the mask still holds.',
    frame(f) {
      const { g, W, H, t, k } = f, e = smooth(k), narrow = W / H < 1.5;
      const per = 6, ci = Math.floor(t / per) % CASES.length, ph = (t / per) % 1, c = CASES[ci];
      const src = (n: string) => img(`img/demo/brats/${c}_${n}.png`);
      CASES.forEach((cc) => SEQ.forEach(([s]) => img(`img/demo/brats/${cc}_${s}.png`))); // warm the cache
      // inputs: 2 x 2
      const tw = narrow ? Math.min(W * 0.2, H * 0.19) : Math.min(W * 0.13, H * 0.3), gap = f.px(narrow ? 18 : 24), gx = W * 0.04, gy = H * 0.15;
      text(f, 'Inputs', gx, H * 0.09, { size: 15, color: pal.ink, weight: 600 });
      SEQ.forEach(([s, label], i) => {
        const x = gx + (i % 2) * (tw + gap * 0.5), y = gy + Math.floor(i / 2) * (tw + gap);
        const off = s === 't1c' ? e : 0, im = src(s);
        g.save(); g.beginPath(); g.roundRect(x, y, tw, tw, f.px(8)); g.clip();
        g.fillStyle = '#000'; g.fillRect(x, y, tw, tw);
        if (ok(im)) { g.globalAlpha = 1 - off * 0.85; g.drawImage(im, x, y, tw, tw); g.globalAlpha = 1; }
        g.restore();
        // a pulse travels from each input toward the output
        const q = (t * 0.8 + i * 0.25) % 1;
        if (!off || off < 0.5) { g.fillStyle = alpha(pal.a, 0.7 * Math.sin(q * Math.PI)); g.beginPath(); g.arc(x + tw + (W * 0.5 - x - tw) * q * 0.4, y + tw / 2, f.px(2.2), 0, 6.28); g.fill(); }
        if (off > 0.02) { g.strokeStyle = alpha(pal.b, off); g.lineWidth = f.px(2); g.beginPath(); g.moveTo(x + tw * 0.15, y + tw * 0.15); g.lineTo(x + tw * 0.85, y + tw * 0.85); g.stroke(); }
        text(f, off > 0.5 ? `${label} · missing` : label, x + tw / 2, y + tw + f.px(13), { size: 10.5, color: off > 0.5 ? pal.b : pal.mute, align: 'center', weight: 600 });
      });
      // output: FLAIR with the real prediction, revealed by a scan line each case
      const R = narrow ? Math.min(W * 0.48, H * 0.62) : Math.min(H * 0.78, W * 0.42), ox = narrow ? W * 0.96 - R : W * 0.5, oy = narrow ? H * 0.12 : H * 0.12;
      text(f, 'Segmentation', ox, H * 0.09, { size: 15, color: pal.ink, weight: 600 });
      const base = src('t2f'), fullM = img(`img/demo/brats/${c}_full.png`), noM = img(`img/demo/brats/${c}_not1c.png`);
      g.save(); g.beginPath(); g.roundRect(ox, oy, R, R, f.px(12)); g.clip();
      g.fillStyle = '#000'; g.fillRect(ox, oy, R, R);
      if (ok(base)) g.drawImage(base, ox, oy, R, R);
      const scan = Math.min(1, ph * 2.2);
      g.beginPath(); g.rect(ox, oy, R, R * scan); g.clip();
      g.imageSmoothingEnabled = false;
      if (ok(fullM)) { g.globalAlpha = 1 - e; g.drawImage(fullM, ox, oy, R, R); }
      if (ok(noM)) { g.globalAlpha = e; g.drawImage(noM, ox, oy, R, R); }
      g.globalAlpha = 1; g.imageSmoothingEnabled = true;
      g.restore();
      if (scan < 1) { g.strokeStyle = alpha(pal.a, 0.9); g.lineWidth = f.px(1.5); g.beginPath(); g.moveTo(ox, oy + R * scan); g.lineTo(ox + R, oy + R * scan); g.stroke(); }
      text(f, c.replace('BraTS-GLI-', 'case '), ox + R - f.px(8), oy + R - f.px(10), { size: 10, color: alpha(pal.ink, 0.6), align: 'right', font: MONO });
      // legend
      [['Edema', pal.c], ['Enhancing', pal.a], ['Necrotic core', pal.b]].forEach(([l, col], i) => {
        const y = narrow ? gy + 2 * (tw + gap) + f.px(8) + i * f.px(18) : H * 0.9 + 0 * i, x = narrow ? gx : gx + i * f.px(98);
        g.fillStyle = col; g.beginPath(); g.arc(x + f.px(5), y, f.px(5), 0, 6.28); g.fill();
        text(f, l, x + f.px(15), y, { size: 11, color: pal.ink, base: 'middle' });
      });
      const m = e < 0.5 ? full : et;
      text(f, `${m.after} Dice`, W * 0.96, H * (narrow ? 0.91 : 0.89), { size: 22, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, e < 0.5 ? `all four sequences · baseline ${m.before}` : `enhancing tumour, no T1c · baseline ${m.before}`, W * 0.96, H * 0.955, { size: 10.5, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

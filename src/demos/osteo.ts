// OsteoJEPA: in a child's wrist the growth plates are dark lines that look like breaks. An age-blind
// model flags them; the age-aware one boxes only the real fracture and puts that study first.
// The radiograph is a generated illustration, not a patient image.
import { type DemoFactory, smooth, text, result, num, alpha, img, ok, MONO } from './kit';
import { THEMES } from '../lib/themes';

const make: DemoFactory = (p) => {
  const pal = THEMES['osteojepa'];
  const auc = result(p, /AUROC/), ece = result(p, /Calibration/), map = result(p, /mAP/);
  // in image fractions: the fracture on the distal radius, and the two growth plates
  const BREAK = [0.455, 0.595, 0.17, 0.11], PLATES = [[0.445, 0.555, 0.18, 0.05], [0.355, 0.56, 0.1, 0.05]];
  return {
    pal,
    ctl: { kind: 'toggle', off: 'Age-blind model', on: 'Age-aware model' },
    hint: 'Growth plates look like breaks. Switch to the age-aware model: the plates stop being flagged and only the real fracture keeps its box.',
    frame(f) {
      const { g, W, H, t, k } = f, e = smooth(k), narrow = W / H < 1.5;
      const im = img('img/demo/gen/wrist.webp');
      const side = narrow ? Math.min(W * 0.5, H * 0.8) : Math.min(H * 0.86, W * 0.5), x0 = W * 0.04, y0 = (H - side) / 2 - H * 0.02;
      g.save(); g.beginPath(); g.roundRect(x0, y0, side, side, f.px(12)); g.clip();
      if (ok(im)) g.drawImage(im, x0, y0, side, side);
      // ViT patches: a sweep reads the image patch by patch
      const n = 14, ps = side / n, sweep = (t * 0.22) % 1.4;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const d = (r + c) / (2 * n), a = Math.max(0, 1 - Math.abs(sweep - d) * 9);
        if (a > 0.02) { g.fillStyle = alpha(pal.a, 0.18 * a); g.fillRect(x0 + c * ps, y0 + r * ps, ps - 1, ps - 1); g.strokeStyle = alpha(pal.a, 0.5 * a); g.lineWidth = 1; g.strokeRect(x0 + c * ps, y0 + r * ps, ps - 1, ps - 1); }
      }
      g.restore();
      const box = (b: number[], col: string, a: number, dash: boolean, label: string, pos: 'top' | 'left' | 'below' = 'top') => {
        if (a <= 0.01) return;
        const [bx, by, bw, bh] = b, x = x0 + bx * side, y = y0 + by * side, w = bw * side, h = bh * side;
        g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = f.px(2.2); g.setLineDash(dash ? [f.px(5), f.px(4)] : []);
        g.strokeRect(x, y, w, h); g.setLineDash([]);
        g.font = `600 ${f.px(10.5)}px "Manrope Variable", sans-serif`; const tw = g.measureText(label).width + f.px(12);
        // `left` puts the tag beside the box, clear of the fracture box just below the plates
        const left = pos === 'left', lx = left ? Math.max(x0 + f.px(4), x - tw - f.px(6)) : Math.max(x0 + f.px(4), Math.min(x, x0 + side - tw - f.px(4))), ty = left ? y + h / 2 - f.px(8.5) : pos === 'below' ? y + h + f.px(4) : y - f.px(19);
        if (label) {
          g.fillStyle = col; g.beginPath(); g.roundRect(lx, ty, tw, f.px(17), f.px(8)); g.fill();
          text(f, label, lx + f.px(6), ty + f.px(12), { size: 10.5, color: '#0b141c', weight: 600 });
        }
        g.globalAlpha = 1;
      };
      const pulse = 0.75 + 0.25 * Math.sin(t * 3);
      PLATES.forEach((pl, i) => box(pl, pal.c, (1 - e) * pulse, true, i ? 'growth plates?' : '', 'left'));
      box(BREAK, pal.b, pulse, false, `fracture · mAP@50 ${num(map.after, 2)}`, 'below');
      if (e > 0.5) PLATES.forEach((pl) => { g.fillStyle = alpha(pal.a, 0.9 * (e - 0.5) * 2); g.beginPath(); g.arc(x0 + (pl[0] + pl[2]) * side + f.px(8), y0 + (pl[1] + pl[3] / 2) * side, f.px(4), 0, 6.28); g.fill(); });
      // worklist
      const lx = narrow ? x0 + side + W * 0.04 : W * 0.6, lw = W * 0.96 - lx;
      text(f, 'Worklist', lx, H * 0.1, { size: 15, color: pal.ink, weight: 600 });
      if (!narrow) text(f, e < 0.5 ? 'plates flagged: normal kids jump the queue' : 'real fractures first', lx, H * 0.15, { size: 11, color: pal.mute });
      const rows = [{ n: 'this wrist', frac: true }, { n: 'age 7 · normal', frac: false }, { n: 'age 12 · normal', frac: false }, { n: narrow ? 'age 15 · fract.' : 'age 15 · fracture', frac: true }];
      // age-blind order mixes normal children with open plates in; age-aware ranks fractures first
      const blind = [1, 0, 2, 3], aware = [0, 3, 1, 2];
      rows.forEach((r, i) => {
        const slot = blind.indexOf(i) + (aware.indexOf(i) - blind.indexOf(i)) * e, y = H * 0.21 + slot * H * (narrow ? 0.1 : 0.12);
        g.fillStyle = alpha(r.frac ? pal.b : pal.ink, r.frac ? 0.16 : 0.06); g.beginPath(); g.roundRect(lx, y, lw, H * (narrow ? 0.08 : 0.095), f.px(8)); g.fill();
        g.fillStyle = r.frac ? pal.b : pal.a; g.beginPath(); g.arc(lx + f.px(12), y + H * (narrow ? 0.04 : 0.0475), f.px(4), 0, 6.28); g.fill();
        text(f, r.n, lx + f.px(24), y + H * (narrow ? 0.04 : 0.0475), { size: 11.5, color: pal.ink, base: 'middle', weight: i ? 400 : 600 });
      });
      text(f, `AUROC ${num(auc.after)} · ECE ${num(ece.before ?? 0)} → ${num(ece.after)}`, W * 0.96, H * 0.9, { size: narrow ? 14 : 17, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, 'radiograph: generated illustration', W * 0.96, H * 0.955, { size: 10.5, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

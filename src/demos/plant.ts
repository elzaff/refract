// DateraQuest on real plant photos (from the team's Jelajah Kebun app). The hidden test set was
// compressed, blurred and partly grayscale; damage the photo and the top guess should hold.
import { type DemoFactory, lerp, smooth, text, result, num, alpha, data, img, ok, MONO } from './kit';
import { THEMES } from '../lib/themes';

type Plants = { picks: { id: number; sci: string; name: string }[]; names: string[] };

const make: DemoFactory = (p) => {
  const pal = THEMES['plant-classification'];
  const pub = result(p, /public/), prv = result(p, /private/);
  const low = document.createElement('canvas'), lg = low.getContext('2d')!;
  return {
    pal,
    ctl: { kind: 'slider', label: 'Photo damage', lo: 'Clean', hi: 'Hard' },
    hint: 'Real photos from the Jelajah Kebun app. Push the damage up: JPEG blocks, blur and grayscale arrive, and the right species stays on top.',
    frame(f) {
      const { g, W, H, t, k } = f;
      const P = data<Plants>('plants'), narrow = W / H < 1.5;
      const side = narrow ? Math.min(W * 0.5, H * 0.6) : Math.min(H * 0.76, W * 0.44), x0 = W * 0.05, y0 = H * 0.14;
      text(f, 'Test photo', x0, H * 0.09, { size: 15, color: pal.ink, weight: 600 });
      if (!P) return;
      const n = P.picks.length, per = 4.6, idx = Math.floor(t / per) % n, ph = (t / per) % 1;
      const draw = (j: number, a: number) => {
        const im = img(`img/demo/plant/plant-${String(P.picks[j].id).padStart(2, '0')}.webp`);
        if (!ok(im)) return;
        const res = Math.max(10, Math.round(lerp(360, 26, Math.pow(k, 0.75))));
        low.width = low.height = res; lg.imageSmoothingEnabled = true; lg.drawImage(im, 0, 0, res, res);
        g.save(); g.globalAlpha = a;
        g.beginPath(); g.roundRect(x0, y0, side, side, f.px(14)); g.clip();
        g.imageSmoothingEnabled = k < 0.05;
        g.filter = `blur(${(k * 2.4 * side) / 500}px) grayscale(${smooth((k - 0.35) / 0.4)}) contrast(${1 - k * 0.2})`;
        // slow push-in, like a phone camera settling
        const z = 1.04 + 0.04 * ph;
        g.drawImage(low, x0 - (side * (z - 1)) / 2, y0 - (side * (z - 1)) / 2, side * z, side * z);
        g.restore(); g.filter = 'none'; g.imageSmoothingEnabled = true;
      };
      draw(idx, 1);
      if (ph > 0.88) draw((idx + 1) % n, (ph - 0.88) / 0.12);
      // test-time views: crops sweep across the photo
      g.save(); g.beginPath(); g.roundRect(x0, y0, side, side, f.px(14)); g.clip();
      for (let i = 0; i < 3; i++) {
        const q = (t * 0.6 + i / 3) % 1, s = side * lerp(0.9, 0.55, q), cx = x0 + (side - s) * (0.5 + 0.45 * Math.sin(i * 2.1 + t * 0.7)), cy = y0 + (side - s) * (0.5 + 0.45 * Math.cos(i * 1.7 + t * 0.5));
        g.strokeStyle = alpha(pal.c, 0.55 * Math.sin(q * Math.PI)); g.lineWidth = f.px(1.5); g.strokeRect(cx, cy, s, s);
      }
      g.restore();
      const zy = y0 + side + f.px(20);
      ['Clean', 'Mild', 'Hard'].forEach((z, i) => text(f, z, x0 + (side * (i + 0.5)) / 3, zy + f.px(4), { size: 11, color: Math.min(2, Math.floor(k * 3)) === i ? pal.ink : pal.mute, align: 'center', weight: 600 }));
      g.fillStyle = pal.c; g.beginPath(); g.arc(x0 + side * (0.02 + k * 0.96), zy - f.px(11), f.px(4), 0, 6.28); g.fill();
      // top-3: the true species plus two neighbours; bars are illustrative, the order is the point
      const truth = P.picks[idx], others = [P.names[(truth.id + 7) % P.names.length], P.names[(truth.id + 13) % P.names.length]];
      const bx = narrow ? x0 + side + W * 0.05 : x0 + side + W * 0.06, bw = W * 0.95 - bx;
      text(f, 'Top-3 guess', bx, H * 0.09, { size: 15, color: pal.ink, weight: 600 });
      const sc = [lerp(0.92, 0.62, k), lerp(0.05, 0.22, k), lerp(0.03, 0.12, k)];
      const pop = Math.min(1, ph * 5);
      [truth.sci, ...others].forEach((name, i) => {
        const y = H * 0.2 + i * H * (narrow ? 0.13 : 0.15);
        text(f, narrow && name.length > 16 ? name.slice(0, 15) + '…' : name, bx, y, { size: i ? 12 : 13, color: i ? pal.mute : pal.ink, weight: i ? 400 : 600, italic: true });
        g.fillStyle = alpha(pal.ink, 0.1); g.beginPath(); g.roundRect(bx, y + f.px(8), bw, f.px(9), f.px(5)); g.fill();
        g.fillStyle = i ? pal.mute : pal.c; g.beginPath(); g.roundRect(bx, y + f.px(8), Math.max(f.px(9), bw * sc[i] * pop), f.px(9), f.px(5)); g.fill();
      });
      if (!narrow) text(f, `“${truth.name}” · bar lengths illustrative`, bx, H * 0.2 + 3 * H * 0.15, { size: 11, color: pal.mute });
      text(f, `${num(pub.after)} / ${num(prv.after)}`, W * 0.95, H * 0.91, { size: 20, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, 'Macro-F1, public / private', W * 0.95, H * 0.96, { size: 11, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

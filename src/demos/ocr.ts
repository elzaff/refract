// Javanese OCR as a pipeline you can watch: a line of aksara is written in ink, YOLOv8 boxes each
// character, the crop flies into the CNN + SVM ensemble, and rules turn the labels into Latin text.
import '@fontsource/noto-sans-javanese/400.css';
import { type DemoFactory, lerp, smooth, clamp, text, result, alpha, MONO } from './kit';
import { THEMES } from '../lib/themes';

const make: DemoFactory = (p) => {
  const pal = THEMES['javanese-ocr'];
  const base = result(p, /base characters/), pair = result(p, /paired/);
  // ha na ca ra ka · da ta sa wa la: the opening of the Hanacaraka
  const G: [string, string][] = [['ꦲ', 'ha'], ['ꦤ', 'na'], ['ꦕ', 'ca'], ['ꦫ', 'ra'], ['ꦏ', 'ka'], ['ꦢ', 'da'], ['ꦠ', 'ta'], ['ꦱ', 'sa'], ['ꦮ', 'wa'], ['ꦭ', 'la']];
  const JV = '"Noto Sans Javanese", "Javanese Text", serif';
  const CYCLE = 10;
  return {
    pal,
    ctl: { kind: 'toggle', off: 'Aksara Jawa', on: 'Latin' },
    hint: 'Watch one line go through: written, boxed, classified one character at a time, then transliterated. Toggle to read it either way.',
    frame(f) {
      const { g, W, H, t, k } = f, e = smooth(k), narrow = W / H < 1.5;
      const ph = (t % CYCLE) / CYCLE, n = G.length;
      // paper
      const lx = W * 0.04, lw = W * 0.92, ly = H * 0.16, lh = narrow ? H * 0.22 : H * 0.3;
      const grd = g.createLinearGradient(0, ly, 0, ly + lh); grd.addColorStop(0, '#e6cf9f'); grd.addColorStop(1, '#c9a46a');
      g.fillStyle = grd; g.beginPath(); g.roundRect(lx, ly, lw, lh, f.px(12)); g.fill();
      g.strokeStyle = 'rgba(90,60,30,0.14)'; g.lineWidth = f.px(1); for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(lx, ly + (lh * i) / 6); g.lineTo(lx + lw, ly + (lh * i) / 6); g.stroke(); }
      const cw = lw / (n + 0.6), fs = Math.min(cw * 0.62, lh * 0.55), gy = ly + lh * 0.66;
      text(f, 'Input image', lx, H * 0.1, { size: 14, color: pal.ink, weight: 600 });
      // 1) writing: each glyph wiped in left to right
      const write = clamp(ph / 0.3) * n;
      g.font = `${fs}px ${JV}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      G.forEach(([jv], i) => {
        const x = lx + cw * (i + 0.8), w = clamp(write - i);
        if (w <= 0) return;
        g.save(); g.beginPath(); g.rect(x - cw / 2, ly, cw * w, lh); g.clip();
        g.globalAlpha = 1 - e * 0.65; g.fillStyle = '#2a1a0e'; g.fillText(jv, x, gy); g.globalAlpha = 1; g.restore();
      });
      // 2) detection boxes snap on
      const det = clamp((ph - 0.3) / 0.12) * n;
      G.forEach((_, i) => { const a = clamp(det - i); if (a <= 0) return; const x = lx + cw * (i + 0.8), sz = lerp(1.4, 1, smooth(a)); g.strokeStyle = alpha(pal.c, a * 0.9); g.lineWidth = f.px(1.6); g.strokeRect(x - (cw * 0.44) * sz, gy - fs * 0.95 * sz, cw * 0.88 * sz, fs * 1.2 * sz); });
      // 3) classify one by one: the active crop lifts into the classifier panel
      const cls = clamp((ph - 0.45) / 0.45) * n, cur = Math.min(n - 1, Math.floor(cls)), local = cls - cur;
      const py = ly + lh + H * (narrow ? 0.07 : 0.08), pxW = narrow ? W * 0.92 : W * 0.5, px0 = lx;
      text(f, 'CNN + SVM ensemble · 49 classes', px0, py - f.px(8), { size: 12, color: pal.mute });
      if (ph > 0.45 && ph < 0.95) {
        const sx = lx + cw * (cur + 0.8), crop = f.px(narrow ? 32 : 50), tx = px0 + crop / 2 + f.px(6), ty = py + crop / 2 + f.px(8), m = smooth(clamp(local * 3));
        const x = lerp(sx, tx, m), y = lerp(gy - fs * 0.35, ty, m);
        g.fillStyle = '#e6cf9f'; g.beginPath(); g.roundRect(x - crop / 2, y - crop / 2, crop, crop, f.px(6)); g.fill();
        g.font = `${crop * 0.62}px ${JV}`; g.fillStyle = '#2a1a0e'; g.textAlign = 'center'; g.fillText(G[cur][0], x, y + crop * 0.22);
        // feature maps flicker, then the vote bars settle
        const fx = px0 + crop + f.px(20), cells = 6, cs = f.px(narrow ? 6 : 8);
        for (let a = 0; a < cells; a++) for (let b = 0; b < 3; b++) { const v = 0.5 + 0.5 * Math.sin(t * 9 + a * 1.7 + b * 2.3 + cur); g.fillStyle = alpha(pal.c, 0.15 + 0.6 * v * m); g.fillRect(fx + a * (cs + 2), py + f.px(8) + b * (cs + 2), cs, cs); }
        const vx = fx + cells * (cs + 2) + f.px(18), vw = px0 + pxW - vx - f.px(40);
        [[G[cur][1], 1], [G[(cur + 3) % n][1], 0.18], [G[(cur + 6) % n][1], 0.08]].forEach(([lab, v], j) => {
          const yy = py + f.px(12) + j * f.px(14), ww = vw * (v as number) * smooth(clamp(local * 2.2 - 0.4));
          g.fillStyle = alpha(j ? pal.mute : pal.b, 0.85); g.fillRect(vx, yy, Math.max(0, ww), f.px(7));
          text(f, lab as string, vx + vw + f.px(8), yy + f.px(7), { size: 10, color: j ? pal.mute : pal.ink, font: MONO });
        });
      }
      // 4) Latin output fills in as characters are classified (or all at once when toggled)
      const oy = narrow ? H * 0.8 : py + H * 0.25;
      text(f, 'Transliteration', lx, oy - f.px(22), { size: 12, color: pal.mute });
      G.forEach(([, lat], i) => {
        const shown = Math.max(e, ph > 0.45 ? clamp(cls - i) : 0, ph >= 0.95 ? 1 : 0);
        if (shown <= 0) return;
        const x = lx + (narrow ? cw * (i + 0.8) : f.px(34) * i + f.px(14)), y = oy + (1 - smooth(shown)) * f.px(10);
        text(f, lat, x, y, { size: narrow ? 13 : 18, color: alpha(pal.b, smooth(shown)), align: 'center', font: MONO, weight: 500 });
      });
      text(f, `${base.after}% · ${pair.after}%`, W * 0.96, H * 0.905, { size: 18, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, 'accuracy, base and paired characters', W * 0.96, H * 0.955, { size: 10.5, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

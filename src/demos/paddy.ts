// Hology: a satellite tile in, a paddy-field mask out, from a four-model ensemble with flip TTA.
// The tile is a generated illustration; the mask is computed from its colours in the browser, as a sketch.
import { type DemoFactory, smooth, clamp, text, result, alpha, img, ok, MONO } from './kit';
import { THEMES } from '../lib/themes';

const make: DemoFactory = (p) => {
  const pal = THEMES['paddy-property'];
  const iou = result(p, /IoU/), mae = result(p, /MAE/);
  const MODELS = ['DINOv3', 'UNet++', 'UPerNet', 'Mask2Former'];
  let masks: HTMLCanvasElement[] | null = null;
  // paddy = vegetated or flooded field texture; built at four thresholds to stand in for four models
  const build = (im: HTMLImageElement) => {
    const n = 256, src = document.createElement('canvas'); src.width = src.height = n;
    const sg = src.getContext('2d')!; sg.filter = 'blur(1.5px)'; sg.drawImage(im, 0, 0, n, n);
    const px = sg.getImageData(0, 0, n, n).data;
    return [0.02, 0.035, 0.05, 0.03].map((th, m) => {
      const c = document.createElement('canvas'); c.width = c.height = n; const cg = c.getContext('2d')!, o = cg.createImageData(n, n);
      for (let i = 0; i < n * n; i++) {
        const r = px[i * 4] / 255, gg = px[i * 4 + 1] / 255, b = px[i * 4 + 2] / 255;
        const veg = gg - (r + b) / 2, roof = r - gg > 0.12 && r > 0.45, road = Math.abs(r - gg) < 0.03 && Math.abs(gg - b) < 0.03 && r > 0.5;
        const on = !roof && !road && (veg > th || (Math.abs(r - gg) < 0.06 && r < 0.42 && r > 0.25 && m !== 1));
        if (on) { o.data[i * 4] = 155; o.data[i * 4 + 1] = 225; o.data[i * 4 + 2] = 93; o.data[i * 4 + 3] = 125; }
      }
      cg.putImageData(o, 0, 0); return c;
    });
  };
  return {
    pal,
    ctl: { kind: 'toggle', off: 'Satellite tile', on: 'Paddy mask' },
    hint: 'Run the ensemble: four models each draw a mask, flip TTA checks them, and the paddy parcels are traced out of the tile.',
    frame(f) {
      const { g, W, H, t, k } = f, e = smooth(k), narrow = W / H < 1.5;
      const im = img('img/demo/gen/paddy.webp');
      const side = narrow ? Math.min(W * 0.62, H * 0.64) : Math.min(H * 0.8, W * 0.5), x0 = W * 0.04, y0 = H * 0.13;
      text(f, e < 0.5 ? 'Satellite tile' : 'Paddy mask', x0, H * 0.085, { size: 15, color: pal.ink, weight: 600 });
      if (ok(im) && !masks) masks = build(im);
      g.save(); g.beginPath(); g.roundRect(x0, y0, side, side, f.px(12)); g.clip();
      // slow drift, like panning a large scene
      const z = 1.08, dx = Math.sin(t * 0.12) * side * 0.03, dy = Math.cos(t * 0.1) * side * 0.03;
      if (ok(im)) g.drawImage(im, x0 - (side * (z - 1)) / 2 + dx, y0 - (side * (z - 1)) / 2 + dy, side * z, side * z);
      const sweep = e * 1.15;
      if (masks && sweep > 0) {
        g.save(); g.beginPath(); g.rect(x0, y0, side * clamp(sweep), side); g.clip();
        g.fillStyle = alpha(pal.bg, 0.25 * e); g.fillRect(x0, y0, side, side);
        g.drawImage(masks[0], x0 - (side * (z - 1)) / 2 + dx, y0 - (side * (z - 1)) / 2 + dy, side * z, side * z);
        g.restore();
        if (sweep < 1) { g.strokeStyle = pal.b; g.lineWidth = f.px(2); g.beginPath(); g.moveTo(x0 + side * sweep, y0); g.lineTo(x0 + side * sweep, y0 + side); g.stroke(); }
      }
      g.restore();
      // the four models, each with its own mask, voting
      const ex = x0 + side + W * 0.04, ew = W * 0.96 - ex, cols = narrow ? 2 : 2, tile = Math.min((ew - f.px(10)) / cols, H * (narrow ? 0.14 : 0.2));
      text(f, narrow ? 'Ensemble' : 'Ensemble · flip TTA', ex, H * 0.085, { size: 13, color: pal.ink, weight: 600 });
      MODELS.forEach((m, i) => {
        const x = ex + (i % cols) * (tile + f.px(10)), y = y0 + Math.floor(i / cols) * (tile + f.px(24));
        const lit = Math.floor(t * 1.6) % 4 === i, flip = lit && Math.sin(t * 10) > 0;
        g.save(); g.beginPath(); g.roundRect(x, y, tile, tile, f.px(8)); g.clip();
        g.fillStyle = '#121820'; g.fillRect(x, y, tile, tile);
        if (ok(im)) { g.globalAlpha = 0.5; if (flip) { g.translate(x * 2 + tile, 0); g.scale(-1, 1); } g.drawImage(im, x, y, tile, tile); g.globalAlpha = 1; if (masks) g.drawImage(masks[i], x, y, tile, tile); }
        g.restore();
        g.strokeStyle = lit ? pal.b : alpha(pal.ink, 0.15); g.lineWidth = f.px(lit ? 2 : 1); g.beginPath(); g.roundRect(x, y, tile, tile, f.px(8)); g.stroke();
        text(f, narrow && m.length > 8 ? m.slice(0, 7) + '…' : m, x, y + tile + f.px(13), { size: 10, color: lit ? pal.ink : pal.mute, weight: lit ? 600 : 400 });
      });
      text(f, `IoU ${iou.after}`, W * 0.96, H * 0.86, { size: 20, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, `segmentation · property price MAE ${Math.round(mae.after).toLocaleString('en-US')}`, W * 0.96, H * 0.91, { size: 10.5, color: pal.mute, align: 'right' });
      text(f, 'tile: generated illustration', W * 0.96, H * 0.955, { size: 10, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

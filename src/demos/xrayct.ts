// X-ray to CT: one radiograph in, a 3D volume out. The point cloud is lifted from the radiograph itself
// (lungs and bone given depth) to show the idea; the radiograph is a generated illustration.
import { type DemoFactory, rng, lerp, smooth, clamp, text, result, alpha, img, ok, MONO } from './kit';
import { THEMES } from '../lib/themes';

const make: DemoFactory = (p) => {
  const pal = THEMES['xray-to-ct'];
  const psnr = result(p, /PSNR/), dice = result(p, /Lung Dice/);
  let cloud: { x: number; y: number; z: number; kind: number; j: number }[] | null = null;
  const build = (im: HTMLImageElement) => {
    const c = document.createElement('canvas'), w = 72, h = 96; c.width = w; c.height = h;
    const cg = c.getContext('2d')!; cg.drawImage(im, 0, 0, w, h);
    const px = cg.getImageData(0, 0, w, h).data, r = rng(9), out: NonNullable<typeof cloud> = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const L = px[(y * w + x) * 4] / 255, nx = x / w - 0.5, ny = y / h - 0.5;
      // torso as an elliptic cylinder; lungs as two ellipsoids inside it; bone from the bright pixels
      const across = 1 - (nx / 0.42) ** 2;
      if (L < 0.14 || across <= 0 || Math.abs(ny) > 0.46) continue;
      const thick = Math.sqrt(across) * 0.24;
      const lx = (Math.abs(nx) - 0.16) / 0.13, lyy = (ny + 0.06) / 0.3, lung = 1 - lx * lx - lyy * lyy;
      if (Math.abs(nx) < 0.035 && L > 0.45 && r() < 0.6) out.push({ x: nx, y: ny, z: -thick * 0.7, kind: 2, j: r() }); // spine, at the back
      else if (L > 0.6 && r() < 0.35) out.push({ x: nx, y: ny, z: (r() < 0.5 ? -1 : 1) * thick, kind: 2, j: r() }); // ribs on the shell
      else if (lung > 0 && r() < 0.6) out.push({ x: nx, y: ny, z: (r() * 2 - 1) * Math.sqrt(lung) * 0.16, kind: 1, j: r() }); // lung volume
      else if (r() < 0.025) out.push({ x: nx, y: ny, z: (r() < 0.5 ? -1 : 1) * thick, kind: 0, j: r() }); // skin
    }
    return out;
  };
  return {
    pal,
    ctl: { kind: 'toggle', off: 'Raw X-ray', on: 'Preprocessed' },
    hint: 'Switch the training-free preprocessing on: the radiograph is normalised first, and the 3D volume settles.',
    frame(f) {
      const { g, W, H, t, k } = f, e = smooth(k), narrow = W / H < 1.5;
      const im = img('img/demo/gen/chest.webp');
      const xh = narrow ? H * 0.5 : H * 0.72, xw = xh * 0.75, x0 = W * 0.04, y0 = H * 0.14;
      text(f, narrow ? 'X-ray' : e < 0.5 ? 'Raw radiograph' : 'Normalised radiograph', x0, H * 0.09, { size: 14, color: pal.ink, weight: 600 });
      if (ok(im)) {
        g.save(); g.beginPath(); g.roundRect(x0, y0, xw, xh, f.px(10)); g.clip();
        // raw: hazy, low contrast, slightly rotated; preprocessed: straight and clean
        g.translate(x0 + xw / 2, y0 + xh / 2); g.rotate(lerp(0.05, 0, e)); g.translate(-(x0 + xw / 2), -(y0 + xh / 2));
        g.filter = `contrast(${lerp(0.55, 1.12, e)}) brightness(${lerp(1.3, 1, e)})`;
        g.drawImage(im, x0, y0, xw, xh); g.filter = 'none';
        g.restore();
        if (!cloud) cloud = build(im);
      }
      // the diffusion step: noise condensing toward the volume
      const mx = narrow ? x0 + xw + W * 0.08 : W * 0.4, my = y0 + xh / 2;
      for (let i = 0; i < 40; i++) {
        const q = (t * 0.45 + i / 40) % 1, a = i * 2.4;
        const x = lerp(x0 + xw + f.px(10), mx + W * 0.12, q) + Math.sin(a + t) * (1 - q) * W * 0.03, y = my + Math.cos(a * 1.3 + t) * (1 - q) * H * 0.18;
        g.fillStyle = alpha(pal.a, 0.15 + 0.6 * q); g.beginPath(); g.arc(x, y, f.px(1.6), 0, 6.28); g.fill();
      }
      if (!narrow) text(f, 'pretrained diffusion', mx, y0 + xh + f.px(4), { size: 11, color: pal.mute, align: 'center' });
      // the volume: rotating point cloud
      const vx = narrow ? W * 0.7 : W * 0.72, vy = my, S = narrow ? Math.min(W * 0.5, H * 0.55) : Math.min(W * 0.36, H * 0.82);
      text(f, narrow ? '3D CT' : '3D CT volume', vx, H * 0.09, { size: 14, color: pal.ink, weight: 600, align: 'center' });
      if (cloud) {
        const rot = t * 0.55, cs = Math.cos(rot), sn = Math.sin(rot), grow = smooth(clamp((t % 12) / 3)) * 1.0001, jit = (1 - e) * 0.05;
        const cols = [alpha(pal.a, 0.3), alpha(pal.c, 0.9), alpha('#f4f1ea', 0.95)];
        for (const q of cloud) {
          const jx = Math.sin(q.j * 40 + t * 3) * jit, jz = Math.cos(q.j * 30 + t * 2.4) * jit;
          const X = (q.x + jx) * cs - (q.z + jz) * sn, Z = (q.x + jx) * sn + (q.z + jz) * cs;
          if (q.y > grow - 0.5) continue; // CT slices stack top to bottom
          const pers = 1 / (1.6 - Z * 0.6), yy = q.y;
          g.fillStyle = cols[q.kind]; g.fillRect(vx + X * S * pers, vy + yy * S * 1.15 * pers, f.px(1.8) * pers, f.px(1.8) * pers);
        }
      }
      text(f, `${lerp(psnr.before ?? 0, psnr.after, e).toFixed(2)} dB`, W * 0.96, H * 0.9, { size: 20, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, `PSNR · lung Dice ${lerp(dice.before ?? 0, dice.after, e).toFixed(3)}${narrow ? '' : ' · radiograph generated'}`, W * 0.96, H * 0.955, { size: 10.5, color: pal.mute, align: 'right' });
    },
  };
};
export default make;

// Crossings between views, drawn on one canvas.
// Flood: light bursts out of the click in rays and sparks, a wash of that wavelength blooms over the screen,
// then dissolves from the centre. Beam: a rainbow column shoots up out of a crystal before the wash.
const KEY = 'refract:burst';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPECTRUM = ['#45c3de', '#7a8cff', '#d65cb0', '#ff6b98', '#ffa04f', '#ffe2a8'];

type Mode = 'flood' | 'beam';
type RGB = [number, number, number];
type Spark = { x: number; y: number; vx: number; vy: number; c: string; life: number; size: number };
type Stage = { c: HTMLCanvasElement; g: CanvasRenderingContext2D; w: number; h: number };

const rgb = (hex: string): RGB => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [255, 255, 255];
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const n = parseInt(h, 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const WHITE: RGB = [255, 255, 255];
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;
const css = ([r, g, b]: RGB, a = 1) => `rgba(${r},${g},${b},${a})`;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (t: number) => Math.min(1, Math.max(0, t));

let active: { stop: () => void } | null = null;

function stage(): Stage {
  active?.stop();
  const c = document.createElement('canvas');
  c.className = 'burst-canvas';
  c.setAttribute('aria-hidden', 'true');
  document.body.append(c);
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const w = innerWidth, h = innerHeight;
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const g = c.getContext('2d')!;
  g.scale(dpr, dpr);
  return { c, g, w, h };
}

function sparks(x: number, y: number, n: number, mode: Mode, speed: number): Spark[] {
  return Array.from({ length: n }, () => {
    const a = mode === 'beam' ? -Math.PI / 2 + (Math.random() - 0.5) * 1.3 : Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.9);
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: SPECTRUM[(Math.random() * SPECTRUM.length) | 0], life: 0.6 + Math.random() * 0.6, size: 1 + Math.random() * 2.2 };
  });
}

function drawSparks(g: CanvasRenderingContext2D, list: Spark[], dt: number, fade: number) {
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';
  for (const s of list) {
    s.life -= dt;
    if (s.life <= 0) continue;
    const drag = Math.exp(-3.2 * dt);
    s.vx *= drag; s.vy = s.vy * drag + 140 * dt; // a little gravity so they arc
    s.x += s.vx * dt; s.y += s.vy * dt;
    const a = Math.min(1, s.life * 1.6) * fade;
    g.strokeStyle = s.c; g.globalAlpha = a; g.lineWidth = s.size;
    g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05); g.stroke();
    // four-point glint at the head
    g.globalAlpha = a * 0.9; g.fillStyle = '#fff';
    const r = s.size * 2.4, k = s.size * 0.5;
    g.beginPath(); g.moveTo(s.x - r, s.y); g.lineTo(s.x, s.y - k); g.lineTo(s.x + r, s.y); g.lineTo(s.x, s.y + k); g.fill();
    g.beginPath(); g.moveTo(s.x, s.y - r); g.lineTo(s.x + k, s.y); g.lineTo(s.x, s.y + r); g.lineTo(s.x - k, s.y); g.fill();
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

/** The wash that takes the screen: the wavelength lifted toward white, brightest at its source. */
function wash(g: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, r: number, base: RGB, alpha: number) {
  const soft = mix(base, WHITE, 0.5);
  const grad = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
  grad.addColorStop(0, css(WHITE, alpha));
  grad.addColorStop(0.35, css(mix(base, WHITE, 0.25), alpha));
  grad.addColorStop(0.82, css(soft, alpha));
  grad.addColorStop(1, css(soft, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
}

function cover(g: CanvasRenderingContext2D, w: number, h: number, base: RGB) {
  g.fillStyle = css(mix(base, WHITE, 0.5)); g.fillRect(0, 0, w, h);
  const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
  grad.addColorStop(0, 'rgba(255,255,255,0.75)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
}

/** Rays fanning out of (x, y); in beam mode they stay in an upward cone. */
function rays(g: CanvasRenderingContext2D, x: number, y: number, len: number, alpha: number, mode: Mode, seed: number[]) {
  if (alpha <= 0) return;
  g.globalCompositeOperation = 'lighter';
  seed.forEach((s, i) => {
    const a = mode === 'beam' ? -Math.PI / 2 + (s - 0.5) * 1.1 : s * Math.PI * 2;
    const l = len * (0.55 + ((s * 7.31) % 1) * 0.6);
    const spread = 0.025 + ((s * 3.7) % 1) * 0.05;
    const grad = g.createLinearGradient(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
    const c = rgb(SPECTRUM[i % SPECTRUM.length]);
    grad.addColorStop(0, css(WHITE, alpha));
    grad.addColorStop(0.3, css(c, alpha * 0.8));
    grad.addColorStop(1, css(c, 0));
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(x, y);
    g.lineTo(x + Math.cos(a - spread) * l, y + Math.sin(a - spread) * l);
    g.lineTo(x + Math.cos(a + spread) * l, y + Math.sin(a + spread) * l);
    g.closePath(); g.fill();
  });
  g.globalCompositeOperation = 'source-over';
}

/** The rainbow column that leaves a crystal when a project opens: it shoots up, then widens. */
function column(g: CanvasRenderingContext2D, x: number, y: number, w: number, p: number) {
  const top = y - (y + 40) * easeOut(clamp(p / 0.4));
  const half = 4 + w * 0.75 * clamp((p - 0.3) / 0.7) ** 2.2;
  const grad = g.createLinearGradient(x - half, 0, x + half, 0);
  SPECTRUM.forEach((c, i) => grad.addColorStop(i / (SPECTRUM.length - 1), css(rgb(c), 0.95)));
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.lineTo(x + half, top); g.lineTo(x - half, top);
  g.closePath(); g.fill();
  // white-hot core, tapered like the column so it never shows a square end
  const k = half * 0.28;
  const core = g.createLinearGradient(x - k, 0, x + k, 0);
  core.addColorStop(0, 'rgba(255,255,255,0)'); core.addColorStop(0.5, 'rgba(255,255,255,0.85)'); core.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = core;
  g.beginPath(); g.moveTo(x - 1.5, y); g.lineTo(x + 1.5, y); g.lineTo(x + k, top); g.lineTo(x - k, top); g.closePath(); g.fill();
  g.globalCompositeOperation = 'source-over';
}

/** Dissolve the cover from the centre outward through a wide soft edge, while the last sparks drift. */
function reveal(s: Stage, base: RGB, carry: Spark[], ms = 520) {
  const { c, g, w, h } = s;
  const R = Math.hypot(w, h) / 2;
  const t0 = performance.now();
  let last = t0, raf = 0;
  const stop = () => { cancelAnimationFrame(raf); c.remove(); if (active?.stop === stop) active = null; };
  active = { stop };
  const frame = (now: number) => {
    const p = clamp((now - t0) / ms), dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    g.clearRect(0, 0, w, h);
    cover(g, w, h, base);
    const r = R * 1.25 * easeInOut(p);
    g.globalCompositeOperation = 'destination-out';
    const hole = g.createRadialGradient(w / 2, h / 2, r * 0.35, w / 2, h / 2, Math.max(1, r));
    hole.addColorStop(0, 'rgba(0,0,0,1)'); hole.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hole; g.fillRect(0, 0, w, h);
    if (p > 0.6) { g.fillStyle = `rgba(0,0,0,${(p - 0.6) / 0.4})`; g.fillRect(0, 0, w, h); }
    g.globalCompositeOperation = 'source-over';
    drawSparks(g, carry, dt, 1 - p);
    if (p < 1) raf = requestAnimationFrame(frame);
    else stop();
  };
  raf = requestAnimationFrame(frame);
}

/** Burst from (x, y), run `then` while covered, then dissolve (or stay covered for a page change). */
export function burst(x: number, y: number, color: string, then: () => void, { leave = false, mode = 'flood' as Mode } = {}) {
  if (reduced()) { then(); return; }
  const s = stage();
  const { g, w, h } = s;
  const base = mode === 'beam' ? rgb('#ffe2a8') : rgb(color);
  const R = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  const dur = mode === 'beam' ? 520 : 400;
  const seed = Array.from({ length: mode === 'beam' ? 18 : 30 }, () => Math.random());
  const list = sparks(x, y, mode === 'beam' ? 90 : 70, mode, mode === 'beam' ? 1100 : 900);
  const t0 = performance.now();
  let last = t0, raf = 0;
  const frame = (now: number) => {
    const p = clamp((now - t0) / dur), dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    g.clearRect(0, 0, w, h);
    // 1. light leaves the source
    const glow = g.createRadialGradient(x, y, 0, x, y, 60 + 220 * easeOut(p));
    glow.addColorStop(0, `rgba(255,255,255,${0.9 * Math.min(1, p * 4)})`); glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    if (mode === 'beam') column(g, x, y, w, p);
    rays(g, x, y, R * 1.15 * easeOut(clamp(p / 0.7)), 0.85 * (1 - clamp((p - 0.7) / 0.3)), mode, seed);
    drawSparks(g, list, dt, 1);
    // 2. the wash blooms behind it and takes the screen
    const start = mode === 'beam' ? 0.35 : 0.12;
    const wp = clamp((p - start) / (1 - start));
    if (wp > 0) wash(g, w, h, x, y, R * 1.6 * easeInOut(wp), base, Math.min(1, wp * 1.4));
    if (p < 1) { raf = requestAnimationFrame(frame); return; }
    g.clearRect(0, 0, w, h);
    cover(g, w, h, base);
    if (leave) { try { sessionStorage.setItem(KEY, `${mode}|${color}`); } catch { /* ignore */ } }
    then();
    // let the new view lay itself out under the cover before it surfaces
    if (!leave) requestAnimationFrame(() => reveal(s, base, list.filter((q) => q.life > 0)));
  };
  raf = requestAnimationFrame(frame);
  active = { stop: () => { cancelAnimationFrame(raf); s.c.remove(); } };
}

/** On arrival from a burst on another page: start covered, then dissolve. Resolves as the page surfaces. */
export function arriveFromBurst(): Promise<void> {
  let saved: string | null = null;
  try { saved = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch { /* ignore */ }
  if (!saved || reduced()) return Promise.resolve();
  const [mode, color] = saved.split('|');
  const s = stage();
  const base = mode === 'beam' ? rgb('#ffe2a8') : rgb(color);
  cover(s.g, s.w, s.h, base);
  const carry = sparks(s.w / 2, s.h / 2, 40, 'flood', 520);
  // hold one beat so the page underneath has painted, then let it surface
  return new Promise((resolve) => setTimeout(() => { resolve(); reveal(s, base, carry, 600); }, 60));
}

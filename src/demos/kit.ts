/**
 * Shared runner for the per-project animations: a Canvas 2D scene drawn in a 1000-unit-wide space.
 * Hero instances loop on their own (the control value cycles); demo instances follow a control.
 */
import type { Project } from '../lib/content';

export type Pal = { bg: string; ink: string; mute: string; a: string; b: string; c: string; d: string };
export type Ctl = { kind: 'toggle'; off: string; on: string } | { kind: 'slider'; label: string; lo: string; hi: string };

export interface Frame {
  g: CanvasRenderingContext2D;
  W: number; H: number;
  /** seconds since start */ t: number;
  /** control value, eased toward its target, 0..1 */ k: number;
  /** CSS pixels to scene units, for legible text at any size */ px: (n: number) => number;
}
export interface Demo {
  pal: Pal;
  ctl: Ctl;
  /** One line: what to try with the control. */
  hint: string;
  frame(f: Frame): void;
}
export type DemoFactory = (p: Project) => Demo;

// ---------- small helpers ----------
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => { k = clamp(k); return k * k * (3 - 2 * k); };
export function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}
export function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
export function mix(h1: string, h2: string, k: number) {
  const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
  const c = (s: number) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, clamp(k)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}
export const SANS = '"Manrope Variable", Manrope, system-ui, sans-serif';
export const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';
export function text(f: Frame, s: string, x: number, y: number, o: { size?: number; color?: string; font?: string; align?: CanvasTextAlign; weight?: number; base?: CanvasTextBaseline; italic?: boolean } = {}) {
  const { g } = f;
  g.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 400} ${f.px(o.size ?? 13)}px ${o.font ?? SANS}`;
  g.fillStyle = o.color ?? '#000';
  g.textAlign = o.align ?? 'left';
  g.textBaseline = o.base ?? 'alphabetic';
  g.fillText(s, x, y);
}
/** A result from the project's own data, so the animation never shows a number the page does not. */
export function result(p: Project, match: RegExp) {
  const r = p.results.find((x) => match.test(x.label));
  if (!r) throw new Error(`${p.id}: no result matching ${match}`);
  return r;
}
export const num = (v: number, d = 3) => v.toFixed(d);

// ---------- assets: images and JSON load in the background; every running scene redraws when one lands ----------
const landed = () => window.dispatchEvent(new Event('demo-asset'));
const imgs = new Map<string, HTMLImageElement>();
/** An image from public/, drawn once it has loaded (check .complete && .naturalWidth). */
export function img(src: string) {
  let i = imgs.get(src);
  if (!i) { i = new Image(); i.decoding = 'async'; i.onload = landed; i.src = src; imgs.set(src, i); }
  return i;
}
export const ok = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0;
const jsons = new Map<string, { v?: unknown }>();
/** JSON from public/data, or undefined until it arrives. */
export function data<T>(name: string): T | undefined {
  let j = jsons.get(name);
  if (!j) { const box: { v?: unknown } = {}; j = box; jsons.set(name, j); fetch(`data/${name}.json`).then((r) => r.json()).then((v) => { box.v = v; landed(); }).catch(() => {}); }
  return j.v as T | undefined;
}

// ---------- runner ----------
export interface Running { set(v: number): void; destroy(): void }

export function run(canvas: HTMLCanvasElement, demo: Demo, o: { auto: boolean; reduced: boolean; onReady?: () => void }): Running {
  const g = canvas.getContext('2d')!;
  let scale = 1, cssW = 1, W = 1000, H = 600, target = 0, k = 0, raf = 0, visible = false, ready = false;
  const start = performance.now();
  let last = start;
  const f: Frame = { g, W, H, t: 0, k: 0, px: (n) => (n * 1000) / cssW };

  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = Math.max(0, (now - start) / 1000); // rAF stamps can predate start
    if (o.auto && !o.reduced) {
      // Loop: rest at 0, turn the control on, hold, turn it off again.
      const ph = (t % 9) / 9;
      target = ph < 0.3 ? 0 : ph < 0.8 ? 1 : 0;
    }
    k = o.reduced ? target : k + (target - k) * (1 - Math.exp(-dt * 3.2));
    Object.assign(f, { W, H, t: o.reduced ? 4 : t, k });
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.globalAlpha = 1; g.filter = 'none';
    g.fillStyle = demo.pal.bg; g.fillRect(0, 0, W, H);
    demo.frame(f);
    if (!ready) { ready = true; o.onReady?.(); }
  };
  const loop = (now: number) => { draw(now); raf = visible && !o.reduced ? requestAnimationFrame(loop) : 0; };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cssW = r.width;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    scale = canvas.width / 1000; W = 1000; H = canvas.height / scale;
    kick();
  };
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });
  io.observe(canvas);
  // Canvas text needs the web fonts; redraw once they are in.
  document.fonts?.ready.then(kick);
  const onAsset = () => { if (o.reduced) { last = performance.now(); draw(last); } else kick(); };
  window.addEventListener('demo-asset', onAsset);
  resize();

  return {
    set(v) { target = clamp(v); kick(); },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener('demo-asset', onAsset); },
  };
}

/** Lazy registry: each project's scene is its own chunk. */
export const DEMOS: Record<string, () => Promise<{ default: DemoFactory }>> = {
  'cmre-sentra': () => import('./cmre'),
  'plant-classification': () => import('./plant'),
  osteojepa: () => import('./osteo'),
  'brain-tumor-segmentation': () => import('./brats'),
  'llm-routing': () => import('./routing'),
  'cd-ter': () => import('./cdter'),
  'xray-to-ct': () => import('./xrayct'),
  'posture-screening': () => import('./posture'),
  'cinema-forecasting': () => import('./cinema'),
  'paddy-property': () => import('./paddy'),
  'go-judi': () => import('./gojudi'),
  'customer-analytics': () => import('./customer'),
  mapan: () => import('./mapan'),
  'javanese-ocr': () => import('./ocr'),
};

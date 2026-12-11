// Records the real hero scene (crystal and spectrum fan after the intro) and turns it into a seamless loop for the no-WebGL fallback.
// Needs a build in dist/ and ffmpeg on PATH:  npm run build && node scripts/record-loop.mjs
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { tmpdir } from 'node:os';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = join(tmpdir(), `refract-rec-${Date.now()}`);
const PORT = 4180;
const FFMPEG = process.env.FFMPEG || 'ffmpeg'; // needs libx264 (H.264 only: Edge failed to decode a VP9 WebM of this loop)
const server = await preview({ root, logLevel: 'error', preview: { port: PORT, strictPort: true } });
const browser = await chromium.launch({ channel: process.env.PDF_CHANNEL || 'msedge', args: ['--use-angle=d3d11', '--enable-gpu-rasterization'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await mkdir(tmp, { recursive: true });
await ctx.addInitScript(() => localStorage.setItem('refract:intro', 'done'));
const page = await ctx.newPage();
await page.goto(`http://localhost:${PORT}/index.html`);
// Only the scene: hide text, labels and chrome.
await page.addStyleTag({ content: '.hero, .site-header, .fan, .intro-hit, .skip-intro, .intro, .skip-link { visibility: hidden !important; }' });
await page.waitForTimeout(5000);
// Frames from screenshots (no Playwright ffmpeg needed); the real rate is measured and passed to ffmpeg.
const N = 120;
const t0 = Date.now();
for (let i = 0; i < N; i++) await page.screenshot({ path: join(tmp, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
const fps = (N / ((Date.now() - t0) / 1000)).toFixed(2);
await ctx.close();
await browser.close();
server.httpServer.close();

const out = resolve(root, 'public/media');
await mkdir(out, { recursive: true });
// Forward + reversed = a loop with no seam; the motion is slow enough to read as drift.
const filter = '[0:v]fps=30,scale=1280:720,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]';
const src = join(tmp, 'f%04d.jpg');
console.log(`captured ${N} frames at ${fps} fps`);
execFileSync(FFMPEG, ['-loglevel', 'error', '-y', '-framerate', fps, '-i', src, '-filter_complex', filter, '-map', '[v]', '-an', '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(out, 'prism-loop.mp4')]);
execFileSync(FFMPEG, ['-loglevel', 'error', '-y', '-ss', '2', '-i', join(out, 'prism-loop.mp4'), '-frames:v', '1', '-q:v', '4', join(out, 'prism-loop-poster.jpg')]);
await rm(tmp, { recursive: true, force: true });
console.log('Wrote public/media/prism-loop.mp4 and poster');

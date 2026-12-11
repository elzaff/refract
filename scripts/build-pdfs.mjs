// Renders the print templates to real PDF files with Playwright, using the installed Edge or Chrome.
// Run after `vite build`:  npm run build && npm run pdf
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdir, writeFile, copyFile, readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const content = JSON.parse(await readFile(resolve(root, 'src/content/portfolio.json'), 'utf8'));
const { presets } = JSON.parse(await readFile(resolve(root, 'src/content/presets.json'), 'utf8'));

const pick = (rule) => {
  const all = content.projects;
  if (rule === 'featured') return all.filter((p) => p.featured).map((p) => p.id);
  if (rule.startsWith('dimension:')) return all.filter((p) => p.dimensions.includes(rule.slice(10))).map((p) => p.id);
  return all.map((p) => p.id);
};
const qs = (c) => new URLSearchParams({ format: c.format, detail: c.detail, sections: c.sections.join(','), projects: c.projects.join(',') }).toString();

const jobs = [];
for (const p of presets) for (const format of ['visual', 'technical']) {
  jobs.push({ file: `pdf/Fazle-Portfolio-${p.id}-${format}.pdf`, title: `${p.label} portfolio`, preset: p.id, format, cfg: { format, detail: p.detail, sections: p.sections, projects: pick(p.projects) } });
}
for (const p of content.projects) {
  jobs.push({ file: `pdf/Fazle-CaseStudy-${p.id}.pdf`, title: `${p.title} case study`, project: p.id, format: 'technical', cfg: { format: 'technical', detail: 'detailed', sections: ['projects'], projects: [p.id] } });
}

const PORT = 4179;
const server = await preview({ root, logLevel: 'error', preview: { port: PORT, strictPort: true } });
let browser;
for (const channel of [process.env.PDF_CHANNEL, 'msedge', 'chrome'].filter(Boolean)) {
  try { browser = await chromium.launch({ channel }); console.log(`Using ${channel}`); break; } catch { /* try next */ }
}
if (!browser) { console.error('No Edge or Chrome found. Set PDF_CHANNEL or install one.'); process.exit(1); }

await mkdir(resolve(root, 'dist/pdf'), { recursive: true });
await mkdir(resolve(root, 'public/pdf'), { recursive: true });
const manifest = { generated: new Date().toISOString().slice(0, 10), files: [] };
const problems = [];

for (const job of jobs) {
  const landscape = job.format === 'visual';
  const page = await browser.newPage({ viewport: landscape ? { width: 1123, height: 794 } : { width: 794, height: 1123 } });
  page.on('pageerror', (e) => problems.push(`${job.file}: ${e.message}`));
  await page.goto(`http://localhost:${PORT}/print.html?${qs(job.cfg)}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__printReady === true, null, { timeout: 30000 });
  const report = await page.evaluate(() => window.__printReport);
  if (report.overflow.length) problems.push(`${job.file}: overflow on ${report.overflow.join(', ')}`);
  const out = resolve(root, 'dist', job.file);
  await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true, tagged: true });
  await copyFile(out, resolve(root, 'public', job.file));
  const { size } = await stat(out);
  manifest.files.push({ file: job.file, title: job.title, preset: job.preset, project: job.project, format: job.format, pages: report.pages, bytes: size });
  console.log(`${job.file}  ${report.pages}p  ${(size / 1024).toFixed(0)} KB${report.overflow.length ? '  OVERFLOW' : ''}`);
  await page.close();
}

const json = JSON.stringify(manifest, null, 2);
await writeFile(resolve(root, 'dist/pdf/manifest.json'), json);
await writeFile(resolve(root, 'public/pdf/manifest.json'), json);
await browser.close();
server.httpServer.close();

if (problems.length) { console.error('\nProblems:\n' + problems.join('\n')); process.exit(1); }
console.log(`\n${manifest.files.length} PDFs written.`);

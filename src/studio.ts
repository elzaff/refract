import './styles/base.css';
import './styles/site.css';
import './styles/studio.css';
import { content, esc, dimMarks, projectById } from './lib/content';
import { mountChrome, collection } from './lib/chrome';
import { PRESETS, SECTIONS, presetConfig, presetFile } from './lib/presets';
import { printUrl, loadManifest, type PdfConfig } from './lib/pdf-links';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const form = $<HTMLFormElement>('[data-form]');

// Start from the visitor's collection when they have one, otherwise the Professional preset.
const collected = collection.get();
let preset = collected.length ? 'custom' : 'professional';
let cfg: PdfConfig = presetConfig('professional');
if (collected.length) cfg.projects = collected;
// Full project order, including unchecked ones, so reordering survives toggling.
let order = [...cfg.projects, ...content.projects.map((p) => p.id).filter((id) => !cfg.projects.includes(id))];

$('[data-presets]').innerHTML = PRESETS.map((p) => `<label class="preset"><input type="radio" name="preset" value="${p.id}" /><span><strong>${esc(p.label)}</strong><small>${esc(p.audience)}</small></span></label>`).join('')
  + `<label class="preset"><input type="radio" name="preset" value="custom" /><span><strong>Custom</strong><small>Your own selection.</small></span></label>`;
$('[data-sections]').innerHTML = SECTIONS.map((s) => `<label><input type="checkbox" name="section" value="${s.id}" /><span>${esc(s.label)}</span></label>`).join('');

function renderProjects() {
  $('[data-projects]').innerHTML = order.map((id, i) => {
    const p = projectById(id)!;
    const on = cfg.projects.includes(id);
    return `<li class="proj${on ? ' is-on' : ''}" data-id="${id}">
      <label><input type="checkbox" name="project" value="${id}" ${on ? 'checked' : ''} />
        <span class="proj-name">${esc(p.title)}<small><span class="marks">${dimMarks(p.dimensions)}</span>${esc(p.year)} · ${esc(p.category)}</small></span>
      </label>
      <span class="proj-move">
        <button type="button" data-move="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move ${esc(p.title)} up"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 8l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>
        <button type="button" data-move="1" ${i === order.length - 1 ? 'disabled' : ''} aria-label="Move ${esc(p.title)} down"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>
      </span>
    </li>`;
  }).join('');
  $('[data-project-count]').textContent = `${cfg.projects.length} of ${content.projects.length}`;
}

function syncForm() {
  form.querySelectorAll<HTMLInputElement>('input[name=preset]').forEach((i) => { i.checked = i.value === preset; });
  form.querySelectorAll<HTMLInputElement>('input[name=format]').forEach((i) => { i.checked = i.value === cfg.format; });
  form.querySelectorAll<HTMLInputElement>('input[name=detail]').forEach((i) => { i.checked = i.value === cfg.detail; });
  form.querySelectorAll<HTMLInputElement>('input[name=section]').forEach((i) => { i.checked = cfg.sections.includes(i.value); });
  const n = collection.get().length;
  $<HTMLButtonElement>('[data-use-collection]').disabled = !n;
  $('[data-use-collection]').textContent = n ? `Use my collection (${n})` : 'Use my collection';
  $('[data-collection-hint]').textContent = n ? '' : 'Tip: press Collect on any project to gather it here.';
  renderProjects();
}

let timer = 0;
function update() {
  // Keep checked projects in the visible order.
  cfg.projects = order.filter((id) => cfg.projects.includes(id));
  const url = printUrl(cfg);
  const empty = !cfg.sections.length || (cfg.sections.includes('projects') && !cfg.projects.length && cfg.sections.length === 1);
  const gen = $<HTMLAnchorElement>('[data-generate]');
  gen.href = printUrl(cfg, true);
  gen.toggleAttribute('aria-disabled', empty);
  $<HTMLAnchorElement>('[data-open-preview]').href = url;
  $('[data-preview-label]').textContent = `Preview · ${cfg.format === 'visual' ? 'A4 landscape' : 'A4 portrait'} · ${cfg.projects.length} project${cfg.projects.length === 1 ? '' : 's'}`;
  clearTimeout(timer);
  timer = window.setTimeout(() => { $<HTMLIFrameElement>('[data-preview]').src = url; }, 250);
}

form.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.name === 'preset') {
    preset = t.value;
    if (preset !== 'custom') { cfg = presetConfig(preset); order = [...cfg.projects, ...order.filter((id) => !cfg.projects.includes(id))]; }
  } else {
    preset = 'custom';
    if (t.name === 'format' || t.name === 'detail') (cfg as any)[t.name] = t.value;
    if (t.name === 'section') cfg.sections = [...form.querySelectorAll<HTMLInputElement>('input[name=section]:checked')].map((i) => i.value);
    if (t.name === 'project') cfg.projects = t.checked ? [...cfg.projects, t.value] : cfg.projects.filter((id) => id !== t.value);
  }
  syncForm();
  update();
});

$('[data-projects]').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-move]');
  if (!btn) return;
  const id = btn.closest<HTMLElement>('[data-id]')!.dataset.id!;
  const i = order.indexOf(id), j = i + Number(btn.dataset.move);
  if (j < 0 || j >= order.length) return;
  [order[i], order[j]] = [order[j], order[i]];
  preset = 'custom';
  syncForm();
  update();
  // Keep focus on the same control after re-render so keyboard reordering can continue.
  $(`[data-id="${id}"] [data-move="${btn.dataset.move}"]`)?.focus();
});

$('[data-use-collection]').addEventListener('click', () => {
  const ids = collection.get();
  if (!ids.length) return;
  cfg.projects = ids;
  if (!cfg.sections.includes('projects')) cfg.sections.push('projects');
  order = [...ids, ...order.filter((id) => !ids.includes(id))];
  preset = 'custom';
  syncForm();
  update();
});
document.querySelectorAll<HTMLButtonElement>('[data-select]').forEach((b) => b.addEventListener('click', () => {
  cfg.projects = b.dataset.select === 'all' ? [...order] : [];
  preset = 'custom';
  syncForm();
  update();
}));
$('[data-generate]').addEventListener('click', (e) => { if ((e.currentTarget as HTMLElement).hasAttribute('aria-disabled')) e.preventDefault(); });

// Ready-made files, when `npm run pdf` has produced them.
loadManifest().then((m) => {
  if (!m) return;
  const rows = PRESETS.flatMap((p) => ['visual', 'technical'].map((f) => ({ p, f, hit: m.files.find((x) => x.file === presetFile(p.id, f)) }))).filter((r) => r.hit);
  if (!rows.length) return;
  $('[data-ready]').hidden = false;
  $('[data-ready-list]').innerHTML = rows.map(({ p, f, hit }) => `<li><a href="${hit!.file}" download>${esc(p.label)} · ${f === 'visual' ? 'Visual' : 'Technical'}</a><span class="mono">${hit!.pages} pages · ${Math.round(hit!.bytes / 1024)} KB</span></li>`).join('');
});

mountChrome(false);
syncForm();
update();

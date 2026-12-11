import './styles/base.css';
import './styles/print.css';
import QRCode from 'qrcode';
import { content, esc, fmt, projectById, type Project } from './lib/content';
import { outcomes, flow } from './lib/figures';
import { THEMES } from './lib/themes';
import { TOOLKIT, brand } from './lib/toolkit';
import * as si from 'simple-icons';
import type { PdfConfig } from './lib/pdf-links';
import { SECTIONS } from './lib/presets';

declare global { interface Window { __printReady?: boolean; __printReport?: { pages: number; overflow: string[] } } }

const q = new URLSearchParams(location.search);
const cfg: PdfConfig = {
  format: q.get('format') === 'technical' ? 'technical' : 'visual',
  detail: q.get('detail') === 'detailed' ? 'detailed' : 'concise',
  sections: (q.get('sections') || 'cover,about,projects,contact').split(',').filter((s) => SECTIONS.some((x) => x.id === s)),
  projects: (q.get('projects') || '').split(',').filter((id) => projectById(id)),
};
const V = cfg.format === 'visual';
const DETAILED = cfg.detail === 'detailed';
const P = content.profile;
const projects = cfg.projects.map((id) => projectById(id)!) as Project[];
const single = cfg.sections.length === 1 && cfg.sections[0] === 'projects' && projects.length === 1;

document.documentElement.dataset.format = cfg.format;
document.title = single ? `${projects[0].title} · Case study · ${P.name}` : `${P.name} · Portfolio`;
document.head.insertAdjacentHTML('beforeend', `<style>@page { size: ${V ? '297mm 210mm' : '210mm 297mm'}; margin: 0; }</style>`);

const page = (cls: string, inner: string, label = '', bg = 'img/gen/prism-cover.jpg') => `<section class="page ${cls}" data-label="${esc(label)}">${bg ? `<div class="pg-bg" style="background-image:url('${bg}')"></div>` : ''}<div class="page-inner">${inner}</div></section>`;
// Site-relative links (decks) become absolute in print; the shown text drops scheme and trailing "/#/".
const absUrl = (href: string) => (/^https?:/.test(href) ? href : new URL(href, content.site.url).href);
const block = (title: string, html: string) => (html ? `<div class="blk"><h3>${title}</h3>${html}</div>` : '');
const para = (t: string) => (t ? `<p>${esc(t)}</p>` : '');
const list = (xs: string[]) => (xs.length ? `<ul class="p-list">${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');

// ---------- pages ----------
const logo = (icon: { path: string; hex: string }, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" style="fill:${brand(icon.hex)}"><path d="${icon.path}"/></svg>`;

// Cover: a pegboard with the title in the middle and tech stickers scattered around it.
const STICKERS: [{ path: string; hex: string }, number, number, number, number][] = [
  // icon, left %, top %, size mm, rotation deg
  [si.siPython, 9, 14, 24, -10], [si.siPytorch, 25, 6, 17, 8], [si.siTensorflow, 80, 9, 20, 12], [si.siHuggingface, 66, 3, 15, -6],
  [si.siDocker, 88, 58, 19, -8], [si.siReact, 5, 50, 18, 14], [si.siOpencv, 15, 77, 19, -12], [si.siPostgresql, 33, 85, 16, 6],
  [si.siGo, 62, 86, 17, -4], [si.siNextdotjs, 76, 78, 16, 10], [si.siPandas, 92, 82, 15, -14], [si.siFastapi, 47, 3, 13, 18],
];
function cover() {
  const roles = ['AI Engineer', 'Software Engineer'];
  const head = single
    ? `<h1 class="cv-h1 is-single">${esc(projects[0].title)}</h1>`
    : `<h1 class="cv-h1"><span class="cv-word">Portfolio</span></h1>`;
  return `<section class="page pg-cover" data-label="Cover"><div class="page-inner">
    <svg class="cv-cable" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 62 C 14 40, 22 92, 40 70 S 58 18, 72 40 S 92 70, 100 32" /></svg>
    ${STICKERS.map(([icon, x, y, size, r], i) => `<span class="stk" style="left:${x}%;top:${y}%;--s:${size}mm;--r:${r}deg;--i:${i}">${logo(icon)}</span>`).join('')}
    <div class="cv-center">
      <span class="sel sel-a">${esc(single ? 'Case study' : roles[0])}<i></i><i></i><i></i><i></i></span>
      ${head}
      ${single ? '' : `<span class="sel sel-b">${esc(roles[1])}<i></i><i></i><i></i><i></i></span>`}
      <svg class="cv-cursor" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2 L21 10.5 L12.6 12.6 L10.5 21 Z"/></svg>
      <span class="cv-name"><span class="cv-gem"></span>${esc(P.name)}</span>
      <p class="cv-sub">${esc(single ? projects[0].subtitle : `${content.about.education.degree}, ${content.about.education.school}`)}</p>
    </div>
  </div></section>`;
}

function toolkitHtml() {
  return `<div class="tk">${TOOLKIT.map((g) => `<div class="tk-row" data-seg="${g.id}"><h3>${esc(g.title)}</h3><ul>${g.tools.map(([icon, label]) => `<li>${logo(icon)}<span>${esc(label ?? icon.title)}</span></li>`).join('')}</ul></div>`).join('')}</div>`;
}

function about() {
  const e = content.about.education;
  return page('pg-about', `
    <figure class="ab-portrait"><img src="${esc(P.portrait.src)}" alt="${esc(P.portrait.alt)}" /></figure>
    <div class="ab-head">
      <p class="ab-kicker">About me</p>
      <h2>AI engineer and<br>software engineer.</h2>
      <p class="ab-intro">${esc(P.intro)}</p>
      <ul class="ab-facts">
        <li><b>Study</b>${esc(e.degree)}, ${esc(e.school)} · ${esc(e.period)}</li>
        <li><b>Based in</b>${esc(P.location)}</li>
        <li><b>Contact</b>${esc(P.email)}</li>
      </ul>
    </div>
    <div class="ab-tools">
      <p class="ab-kicker">What I build with</p>
      ${toolkitHtml()}
    </div>`, 'About');
}

function experience() {
  const items = content.experience.map((x, i) => `<li>
      <p class="mono">${esc(x.period)}</p>
      <h3>${esc(x.role)}</h3>
      ${x.org ? `<p class="ex-org">${esc(x.org)}</p>` : ''}
      <p class="ex-sum">${esc(x.summary)}</p>
      ${(DETAILED || i === 0) && i < (V ? 2 : 5) ? list(x.points) : ''}
    </li>`).join('');
  return page('pg-exp', `<h2>Experience</h2><ol class="ex-list">${items}</ol>`, 'Experience');
}

// ---------- project slides: one project, one page, its own colours ----------
// Live apps get device mockups; everything else leads with a frame of the project's live demo.
const APP: Record<string, { desktop?: string; mobile?: string; mobile2?: string; caption: string }> = {
  'cmre-sentra': { desktop: 'img/print/cmre-sentra-app-desktop.jpg', mobile: 'img/print/cmre-sentra-app-mobile.jpg', caption: 'SENTRA, the deployed web app (sentrahub.tech)' },
  'plant-classification': { mobile: 'img/print/plant-classification-app-mobile.jpg', caption: 'Jelajah Kebun, the field app (jelajah-kebun.vercel.app)' },
  mapan: { desktop: 'img/real/mapan-dashboard.webp', caption: 'MAPAN dashboard, regional poverty view' },
  'posture-screening': { mobile: 'img/print/posture-app-result.jpg', mobile2: 'img/print/posture-app-home.jpg', caption: 'Ergo app, the Android app: result and home screens' },
};
// What each demo frame is drawn from, so a reader never mistakes a sketch for model output.
const DEMO_SRC: Record<string, string> = {
  'cmre-sentra': 'Live demo: t-SNE of the 4,244 competition photos after CMRE',
  'plant-classification': 'Live demo: real Jelajah Kebun photos; bar lengths illustrative',
  osteojepa: 'Live demo over a generated radiograph',
  'brain-tumor-segmentation': 'Live demo: real BraTS slices and the model’s own masks',
  'llm-routing': 'Live demo: schematic of the routing policy, reported numbers',
  'cd-ter': 'Live demo: the 40 BioEmu conformations of UniProt P62593',
  'xray-to-ct': 'Live demo over a generated radiograph',
  'posture-screening': 'Live demo: schematic pose, simplified REBA score',
  'cinema-forecasting': 'Live demo: schematic demand curve, reported numbers',
  'paddy-property': 'Live demo over a generated satellite tile',
  'go-judi': 'Live demo: schematic link graph, names masked',
  'customer-analytics': 'Live demo: schematic pipeline, reported numbers',
  mapan: 'Live demo: BPS poverty rates for 38 regencies and cities',
  'javanese-ocr': 'Live demo: schematic of the recognition pipeline',
};
const demoSrc = (p: Project) => `img/print/${p.id}-demo.jpg`;

function lum(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const c = [16, 8, 0].map((sh) => { const v = ((n >> sh) & 255) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function themeVars(p: Project) {
  const t = THEMES[p.id] ?? { bg: '#f7f7f5', ink: '#23262d', mute: '#5f6872', a: '#2a8fa6', b: '#b8487a', c: '#a8662a', d: '#d6d9dc' };
  const onA = lum(t.a) > 0.4 ? '#111216' : '#ffffff';
  return `--t-bg:${t.bg};--t-ink:${t.ink};--t-a:${t.a};--t-b:${t.b};--t-c:${t.c};--t-on-a:${onA};--t-dark:${lum(t.bg) < 0.2 ? 1 : 0}`;
}
const chips = (p: Project) => {
  const lead = /team lead/i.test(p.context) || /^team lead/i.test(p.role);
  const ctx = p.context.replace(/\s*\(team lead\)\s*/i, '').replace(/,\s*solo$/i, '');
  return `<p class="sl-chips"><span class="chip chip-award">${esc(ctx)}</span><span class="chip">${esc(p.period)}</span>${lead ? '<span class="chip">Team lead</span>' : ''}${/solo/i.test(p.context + p.role) ? '<span class="chip">Solo</span>' : ''}</p>`;
};
const did = (p: Project) => [p.role.replace(/^(team lead|solo)\.\s*/i, ''), p.methodology].filter(Boolean).join(' ');
const story = (p: Project, full = false) => `<dl class="story">
  <div><dt>The problem</dt><dd>${esc(p.problem)}</dd></div>
  <div><dt>What I did</dt><dd>${esc(full ? did(p) : (p.role.replace(/^(team lead|solo)\.\s*/i, '') || p.methodology))}</dd></div>
</dl>`;
const stack = (p: Project) => `<ul class="stack">${p.technologies.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
const linkRow = (p: Project) => (p.links.length ? `<p class="sl-links">${p.links.map((l) => `<a href="${esc(absUrl(l.href))}">${esc(l.label)} ↗</a>`).join('')}</p>` : '');
const thumbs = (p: Project, n: number) => {
  const ev = p.visuals.filter((v) => v.evidence && v.type !== 'certificate' && v.type !== 'product' && v.type !== 'app').slice(0, n);
  return ev.length ? `<div class="sl-thumbs">${ev.map((v) => `<figure><img src="${esc(v.src)}" alt="${esc(v.alt)}" /><figcaption>${esc(v.caption)}</figcaption></figure>`).join('')}</div>` : '';
};

function slideVisual(p: Project, thumbCount = 3) {
  const app = APP[p.id];
  const demo = `<figure class="sl-demo"><img src="${demoSrc(p)}" alt="${esc(`${p.title}: live demo frame`)}" /><figcaption>${esc(DEMO_SRC[p.id] ?? 'Live demo frame')}</figcaption></figure>`;
  if (app) {
    const laptop = app.desktop ? `<div class="mk-laptop"><div class="mk-screen"><img src="${esc(app.desktop)}" alt="${esc(app.caption)}" /></div><div class="mk-base"></div></div>` : '';
    const phone = [app.mobile, app.mobile2].filter(Boolean).map((m, k) => `<div class="mk-phone${k ? ' mk-phone-2' : ''}"><div class="mk-phone-screen"><img src="${esc(m!)}" alt="${esc(app.caption)}" /></div></div>`).join('');
    return `<div class="sl-visual is-app${app.desktop ? '' : ' is-phone-only'}">
      <figure class="mk">${laptop}${phone}<figcaption>${esc(app.caption)}</figcaption></figure>
      ${app.desktop ? thumbs(p, 2) || demo : demo}
    </div>`;
  }
  return `<div class="sl-visual">${demo}${thumbs(p, thumbCount)}</div>`;
}

const SLIDE_BG: Record<string, string> = {
  'cmre-sentra': 'img/gen/proj-ewaste.jpg', 'plant-classification': 'img/demo/plant/plant-13.webp', osteojepa: 'img/gen/proj-wrist.jpg',
  'brain-tumor-segmentation': 'img/gen/proj-mri.jpg', 'cd-ter': 'img/gen/proj-protein.jpg', 'xray-to-ct': 'img/gen/proj-xray.jpg',
  'paddy-property': 'img/real/paddy-tile.webp', mapan: 'img/gen/proj-satellite.jpg',
  'javanese-ocr': 'img/gen/proj-manuscript.jpg',
};
// Decorative backdrop only (faded under the content).
// Demo stills carry UI text that reads as noise behind the slide, so photo-less projects get the prism photo.
const slideBg = (p: Project) => SLIDE_BG[p.id] ?? 'img/gen/prism-cover.jpg';

function slide(p: Project) {
  return `<section class="page pg-slide" style="${themeVars(p)}" data-label="${esc(p.title)}">
    <div class="pg-bg" style="background-image:url('${slideBg(p)}')"></div>
    <div class="page-inner">
      <div class="sl-text">
        ${chips(p)}
        <h2>${esc(p.title)}</h2>
        <p class="sl-sub">${esc(p.subtitle)}</p>
        ${story(p)}
        ${outcomes(p.results, { limit: 3 })}
        ${flow(p.architecture)}
        ${stack(p)}${linkRow(p)}
      </div>
      ${slideVisual(p)}
    </div>
  </section>`;
}

function projectTechnical(p: Project) {
  return `<article class="tc" style="${themeVars(p)}">
    <header class="tc-band"><div class="tc-band-bg" style="background-image:url('${slideBg(p)}')"></div>
      ${chips(p)}
      <h2>${esc(p.title)}</h2>
      <p class="sl-sub">${esc(p.subtitle)}</p>
      ${outcomes(p.results, { limit: 3 })}
    </header>
    <div class="tc-body">
      <div class="tc-main">
        <p class="tc-lead">${esc(p.summary)}</p>
        ${story(p, true)}
        ${p.results.length > 3 ? block('More results', `<ul class="more-results">${p.results.slice(3).map((r) => `<li><b>${esc(fmt(r.after, r.unit))}</b> ${esc(r.label)}${r.note ? `, ${esc(r.note)}` : ''}</li>`).join('')}</ul>`) : ''}
        ${p.notes?.length ? block('Notes', list(p.notes)) : ''}
        ${p.limitations.length ? block('Limitations', list(p.limitations)) : ''}
      </div>
      <div class="tc-side">${slideVisual(p, 2)}</div>
    </div>
    ${p.architecture.length ? `<section class="tc-pipe"><p class="tc-pipe-title">How it works</p><ol class="pipe">${p.architecture.map((st, k) => `<li><b>${String(k + 1).padStart(2, '0')}</b><span>${esc(st)}</span></li>`).join('')}</ol></section>` : ''}
    <footer class="tc-foot">${stack(p)}${linkRow(p)}</footer>
  </article>`;
}

function projectTechnicalConcise(p: Project) {
  return `<article class="tc tc-half" style="${themeVars(p)}">
    <header class="tc-band"><div class="tc-band-bg" style="background-image:url('${slideBg(p)}')"></div>
      ${chips(p)}
      <h2>${esc(p.title)}</h2>
      <p class="sl-sub">${esc(p.subtitle)}</p>
    </header>
    <div class="tc-half-body">
      <div>${story(p)}${outcomes(p.results, { limit: 3 })}</div>
      <figure class="sl-demo"><img src="${demoSrc(p)}" alt="${esc(`${p.title}: live demo frame`)}" /><figcaption>${esc(DEMO_SRC[p.id] ?? 'Live demo frame')}</figcaption></figure>
    </div>
  </article>`;
}

function projectPages() {
  if (!projects.length) return '';
  if (V) return projects.map(slide).join('');
  if (DETAILED || single) return projects.map((p) => page('pg-tech', projectTechnical(p), p.title, '')).join('');
  const out: string[] = [];
  for (let i = 0; i < projects.length; i += 2) out.push(page('pg-tech pg-tech-pair', projects.slice(i, i + 2).map(projectTechnicalConcise).join(''), projects[i].title, ''));
  return out.join('');
}

function research() {
  const r = content.research;
  return page('pg-research', `<h2>Research questions</h2><p class="lede">${esc(r.intro)}</p>
    <ol class="rq">${r.questions.map((x) => {
      const p = projectById(x.project)!;
      const pair = p.results.filter((y) => y.before !== undefined).slice(0, 1);
      return `<li><h3>${esc(x.question)}</h3><p>${esc(x.method)} <span class="rq-proj">${esc(p.title)}</span></p>${pair.map((y) => `<p class="rq-result"><b>${esc(fmt(y.after, y.unit))}</b> ${esc(y.label)} (was ${esc(fmt(y.before!, y.unit))})</p>`).join('')}</li>`;
    }).join('')}</ol>
    <p class="rq-pub">${r.publications.map((x) => `<strong>${esc(x.title)}.</strong> ${esc(x.status)}`).join(' ')}</p>`, 'Research');
}

function achievements() {
  const certs = content.achievements.filter((a) => a.image);
  return page('pg-ach', `<h2>Recognition</h2>
    <div class="ac-cols">
      <div>
        <ol class="ac-list">${content.achievements.map((a) => `<li><span class="mono">${esc(a.year)}</span><div><strong>${esc(a.title)}</strong>, ${esc(a.event)}${a.org ? `, ${esc(a.org)}` : ''}${a.lead ? ' (team lead)' : ''}</div></li>`).join('')}</ol>
        <h3>Certifications and training</h3>
        <ul class="ac-certs">${content.certifications.map((c) => `<li><span class="mono">${esc(c.year)}</span> ${esc(c.title)}${c.org ? `, ${esc(c.org)}` : ''}</li>`).join('')}</ul>
      </div>
      <div class="ac-images">${certs.map((a) => `<figure><img src="${esc(a.image!.src)}" alt="${esc(a.image!.alt)}" /><figcaption>${esc(a.event)}</figcaption></figure>`).join('')}</div>
    </div>`, 'Recognition');
}

function contact(qr: string) {
  const url = content.site.url;
  return page('pg-contact', `
    <div class="ct-text">
      <h2>Let’s build what’s next.</h2>
      <p class="lede">Open to internships, research collaboration, and competition teams.</p>
      <dl class="ct-list">
        <div><dt>Email</dt><dd><a href="mailto:${esc(P.email)}">${esc(P.email)}</a></dd></div>
        ${P.links.map((l) => `<div><dt>${esc(l.label)}</dt><dd><a href="${esc(l.href)}">${esc(l.text)}</a></dd></div>`).join('')}
        <div><dt>Portfolio</dt><dd><a href="${esc(url)}">${esc(url.replace(/^https?:\/\//, ''))}</a></dd></div>
      </dl>
    </div>
    <figure class="ct-qr">${qr}<figcaption>Scan for the interactive portfolio</figcaption></figure>`, 'Contact');
}

// ---------- assemble ----------
async function build() {
  const qr = cfg.sections.includes('contact') ? await QRCode.toString(content.site.url, { type: 'svg', margin: 0, color: { dark: '#23262dff', light: '#00000000' } }) : '';
  const map: Record<string, () => string> = { cover, about, experience, projects: projectPages, research, achievements, contact: () => contact(qr) };
  const order = SECTIONS.map((s) => s.id).filter((id) => cfg.sections.includes(id));
  const root = document.getElementById('doc')!;
  root.innerHTML = order.map((id) => map[id]()).join('') || page('pg-empty', '<h2>Nothing selected</h2><p>Choose at least one section in Portfolio Studio.</p>');

  const pages = [...root.querySelectorAll<HTMLElement>('.page')];

  await document.fonts.ready;
  await Promise.all([...root.querySelectorAll('img')].map((img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = () => r(null); }))));

  // Detailed technical pages: grow the type step by step until the page is full (or the scale tops out).
  const MM = 96 / 25.4;
  for (const tc of root.querySelectorAll<HTMLElement>('.pg-tech .tc:not(.tc-half)')) {
    const free = () => tc.clientHeight - [...tc.children].reduce((a, k) => a + (k as HTMLElement).offsetHeight, 0) - 4 * MM * (tc.children.length - 1);
    let k = 1;
    while (k < 1.5 && free() > 6 * MM) { k += 0.04; tc.style.setProperty('--k', k.toFixed(2)); }
    if (free() < 0) tc.style.setProperty('--k', (k - 0.04).toFixed(2));
  }

  // Report any page whose content does not fit, so the build can fail loudly instead of clipping.
  const overflow = pages.filter((pg) => {
    const inner = pg.querySelector<HTMLElement>('.page-inner')!;
    return inner.scrollHeight > inner.clientHeight + 2 || inner.scrollWidth > inner.clientWidth + 2;
  }).map((pg) => pg.dataset.label || '?');
  if (overflow.length) console.warn('Print: content overflows on', overflow);
  window.__printReport = { pages: pages.length, overflow };

  if (window.self !== window.top) {
    const fit = () => { document.body.style.zoom = String(Math.min(1, (window.innerWidth - 24) / pages[0].offsetWidth)); };
    fit();
    window.addEventListener('resize', fit);
  }
  window.__printReady = true;
  if (q.get('print') === '1') setTimeout(() => window.print(), 300);
}

build();

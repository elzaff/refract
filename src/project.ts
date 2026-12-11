import './styles/base.css';
import './styles/site.css';
import './styles/project.css';
import { content, esc, dimMarks, fmt, projectById } from './lib/content';
import { outcomes, flow, plate } from './lib/figures';
import { mountChrome, wireCollect, collectButton } from './lib/chrome';
import { caseStudyPdf, upgradeCaseLinks } from './lib/pdf-links';
import { arriveFromBurst } from './lib/burst';
import { DEMOS, run } from './demos/kit';

const arrived = arriveFromBurst();

const root = document.querySelector<HTMLElement>('[data-project]')!;
const id = new URLSearchParams(location.search).get('id') ?? '';
const p = projectById(id);

if (!p) {
  document.title = 'Project not found · Fazle Mawla Wahyuhanda';
  root.innerHTML = `<div class="wrap pj-missing">
    <h1>That project is not in this portfolio.</h1>
    <p>The link may be old. Every project is listed on the home page.</p>
    <a class="btn btn-primary" href="index.html#projects">See all projects</a>
  </div>`;
} else {
  document.title = `${p.title} · Fazle Mawla Wahyuhanda`;
  const list = content.projects;
  const i = list.indexOf(p);
  const prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];
  const lead = p.visuals.find((v) => v.type !== 'certificate' && v.type !== 'app');
  const evidence = p.visuals.filter((v) => v.evidence && v.type !== 'app');
  const appShots = p.visuals.filter((v) => v.type === 'app');
  const sections: [string, string, string][] = [
    ['overview', 'Overview', `<p class="pj-lead">${esc(p.summary)}</p>`],
    ['app', 'The app', appShots.length ? `<div class="pj-phones">${appShots.map((v, k) => `<figure class="pj-phone" style="--k:${k}"><div class="pj-phone-frame"><img src="${esc(v.src)}" alt="${esc(v.alt)}" loading="lazy" /></div><figcaption>${esc(v.caption)}</figcaption></figure>`).join('')}</div>` : ''],
    ['problem', 'Problem', p.problem ? `<p>${esc(p.problem)}</p>` : ''],
    ['role', 'My contribution', p.role ? `<p>${esc(p.role)}</p>` : ''],
    ['approach', 'Approach', p.methodology ? `<p>${esc(p.methodology)}</p>` : ''],
    ['workflow', 'Workflow', p.architecture.length ? flow(p.architecture) : ''],
    ['results', 'Results', p.results.length ? outcomes(p.results) + (p.notes?.length ? `<ul class="pj-notes">${p.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '') : ''],
    ['limits', 'Limitations', p.limitations.length ? `<ul class="pj-list">${p.limitations.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''],
    ['evidence', 'Evidence', evidence.length ? `<div class="pj-evidence">${evidence.map((v) => `<figure><a href="${esc(v.src)}" target="_blank" rel="noopener"><img src="${esc(v.src)}" alt="${esc(v.alt)}" loading="lazy" /></a><figcaption>${esc(v.caption)}</figcaption></figure>`).join('')}</div>` : ''],
    ['stack', 'Technologies', `<ul class="pj-tech">${p.technologies.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`],
    ['links', 'Links', p.links.length ? `<ul class="pj-links">${p.links.map((l) => `<li><a class="link-arrow" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join('')}</ul>` : ''],
  ].filter(([, , html]) => html) as [string, string, string][];
  if (DEMOS[p.id]) {
    const at = sections.findIndex(([sid]) => sid === 'results');
    sections.splice(at < 0 ? sections.length : at, 0, ['demo', 'How it works', `<figure class="pj-demo">
      <div class="pj-demo-stage"><canvas class="pj-demo-canvas" role="img" data-demo></canvas></div>
      <div class="pj-demo-bar"><div data-demo-ctl></div><p class="pj-demo-hint" data-demo-hint></p></div>
      <figcaption>Runs live in the browser on the project’s own data where it exists; images marked generated are illustrations. Numbers are the reported results.</figcaption>
    </figure>`]);
  }

  const top = p.results.find((x) => x.before !== undefined) ?? p.results[0];
  root.innerHTML = `<article class="pj" data-dim="${p.dimensions[0]}">
    <div class="wrap pj-top">
    <header class="pj-head">
      <a class="pill pj-back" href="index.html#projects" data-pop>All projects</a>
      <h1 data-pop style="--i:1">${esc(p.title)}</h1>
      <p class="pj-sub" data-pop style="--i:2">${esc(p.subtitle)}</p>
      <ul class="pj-chips" data-pop style="--i:3" aria-label="Project facts">
        <li class="mono">${esc(p.period)}</li>
        <li>${esc(p.context)}</li>
        <li><span class="marks">${dimMarks(p.dimensions)}</span>${esc(p.category)}</li>
      </ul>
      ${top ? `<p class="pj-hero-metric" data-pop style="--i:4"><strong>${esc(fmt(top.after, top.unit))}</strong><span>${esc(top.label)}${top.before !== undefined ? ` · baseline ${esc(fmt(top.before, top.unit))}` : ''}</span></p>` : ''}
      <div class="pj-actions" data-pop style="--i:5">
        ${collectButton(p.id, p.title)}
        <a class="btn btn-quiet" href="${caseStudyPdf(p.id)}" data-case-pdf>Case study PDF</a>
        ${p.links.map((l) => `<a class="btn btn-quiet" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label.replace(/ \(PDF\)$/, ''))} ↗</a>`).join('')}
      </div>
    </header>
    <figure class="pj-figure" data-pop style="--i:3">${lead
      ? `<div class="pj-plate${lead.type === 'deck' && !DEMOS[p.id] ? ' is-slide' : ''}"><img src="${esc(lead.src)}" alt="${esc(lead.alt)}" width="1600" height="1067" /></div><figcaption>${esc(lead.caption)}</figcaption>`
      : `<div class="pj-plate">${plate(p)}</div><figcaption>Diagram drawn from the project's reported workflow and results.</figcaption>`}</figure>
    </div>
    <div class="wrap pj-body">
      <nav class="pj-toc" aria-label="On this page"><ul>${sections.map(([sid, label]) => `<li><a href="#${sid}">${label}</a></li>`).join('')}</ul></nav>
      <div class="pj-sections">${sections.map(([sid, label, html]) => `<section id="${sid}" class="pj-section" data-pop><h2>${label}</h2>${html}</section>`).join('')}</div>
    </div>
    <nav class="wrap pj-pager" aria-label="More projects">
      <a href="project.html?id=${prev.id}"><span>Previous</span>${esc(prev.title)}</a>
      <a href="project.html?id=${next.id}"><span>Next</span>${esc(next.title)}</a>
    </nav>
  </article>`;
}

mountChrome(false);
const pops = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); pops.unobserve(e.target); } }), { threshold: 0.1 });
// Hold the entrance until the burst starts to clear, so the page assembles in view instead of under the cover.
void arrived.then(() => { document.body.classList.add('is-arriving'); document.querySelectorAll('[data-pop]').forEach((el) => pops.observe(el)); });
wireCollect();
if (p) upgradeCaseLinks(p.id);

// ---- Per-project animation: a looping hero sketch and a demo with one control ----
if (p && DEMOS[p.id]) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  DEMOS[p.id]().then(({ default: make }) => {
    const plateEl = root.querySelector<HTMLElement>('.pj-top .pj-plate');
    if (plateEl) {
      const hero = make(p);
      const c = document.createElement('canvas');
      c.className = 'pj-anim'; c.setAttribute('aria-hidden', 'true');
      plateEl.classList.add('pj-live'); plateEl.style.background = hero.pal.bg;
      plateEl.append(c);
      run(c, hero, { auto: true, reduced, onReady: () => {
        plateEl.classList.add('is-live');
        const cap = plateEl.parentElement?.querySelector('figcaption');
        if (cap) cap.textContent = reduced ? 'How it works, as a still frame.' : 'How it works, running live.';
      } });
    }
    const dc = root.querySelector<HTMLCanvasElement>('[data-demo]');
    if (!dc) return;
    const demo = make(p);
    dc.parentElement!.style.background = demo.pal.bg;
    dc.setAttribute('aria-label', demo.hint);
    root.querySelector('[data-demo-hint]')!.textContent = demo.hint;
    const inst = run(dc, demo, { auto: false, reduced });
    const ctl = root.querySelector<HTMLElement>('[data-demo-ctl]')!;
    if (demo.ctl.kind === 'toggle') {
      ctl.innerHTML = `<div class="seg" role="group" aria-label="Demo control"><button type="button" aria-pressed="true">${esc(demo.ctl.off)}</button><button type="button" aria-pressed="false">${esc(demo.ctl.on)}</button></div>`;
      const [a, b] = ctl.querySelectorAll('button');
      const pick = (on: boolean) => { a.setAttribute('aria-pressed', String(!on)); b.setAttribute('aria-pressed', String(on)); inst.set(on ? 1 : 0); };
      a.addEventListener('click', () => pick(false)); b.addEventListener('click', () => pick(true));
    } else {
      ctl.innerHTML = `<label class="demo-slider"><span class="ds-label">${esc(demo.ctl.label)}</span><span class="ds-end">${esc(demo.ctl.lo)}</span><input type="range" min="0" max="100" value="0" /><span class="ds-end">${esc(demo.ctl.hi)}</span></label>`;
      const r = ctl.querySelector('input')!;
      r.addEventListener('input', () => inst.set(+r.value / 100));
    }
  }).catch(() => { /* the placeholder image stays */ });
}

import { content, esc, projectById, type Project } from './lib/content';
import { TOOLKIT, brand } from './lib/toolkit';

const href = (p: Project) => `project.html?id=${encodeURIComponent(p.id)}`;
const title = (text: string) => `<h2 class="view-title" data-pop><span class="rise">${text}</span></h2>`;

export function projects() {
  const ps = content.projects;
  return `<div class="wrap proj-head">
      ${title('The <em>work</em>')}
      <div class="filters" role="group" aria-label="Filter projects" data-pop style="--i:1">
        <button type="button" class="filter" data-filter="all" aria-pressed="true">All</button>
        ${content.dimensions.map((d) => `<button type="button" class="filter" data-filter="${d.id}" data-dim="${d.id}" aria-pressed="false"><span class="dim-mark" data-dim="${d.id}"></span>${esc(d.label)}</button>`).join('')}
      </div>
      <p class="visually-hidden" aria-live="polite" data-filter-status></p>
    </div>
    <div class="field">
      <canvas class="field-canvas" data-field aria-hidden="true"></canvas>
      <div class="gem-hits" data-gem-hits>
        ${ps.map((p) => `<a class="gem-hit" data-gem="${esc(p.id)}" data-dims="${p.dimensions.join(' ')}" href="${href(p)}"><span class="visually-hidden">${esc(p.title)}: ${esc(p.subtitle)}</span></a>`).join('')}
        <div class="gem-card" data-gem-card aria-hidden="true"></div>
      </div>
    </div>
    <ul class="gem-list wrap">${ps.map((p) => `<li data-dims="${p.dimensions.join(' ')}"><a href="${href(p)}" data-dim="${p.dimensions[0]}">
      <span class="gl-gem" aria-hidden="true"></span><strong>${esc(p.title)}</strong><span>${esc(p.subtitle)}</span>
    </a></li>`).join('')}</ul>`;
}

const MONTHS = 'JanFebMarAprMayJunJulAugSepOctNovDec';
/** Sort key from a period's end: "Jun 2026 – Present" > "Aug 2026 – Dec 2026" > "Sep 2026". */
const endKey = (period: string) => {
  if (/present/i.test(period)) return 1e6;
  const m = [...period.matchAll(/([A-Z][a-z]{2}) (\d{4})/g)].at(-1);
  return m ? +m[2] * 12 + MONTHS.indexOf(m[1]) / 3 : 0;
};
const startKey = (period: string) => { const m = period.match(/([A-Z][a-z]{2}) (\d{4})/); return m ? +m[2] * 12 + MONTHS.indexOf(m[1]) / 3 : 0; };

type Step = { period: string; role: string; org: string; points: string[]; projects?: string[] };
/** One entry per role: main roles keep their curated order; grouped earlier roles are split and follow, newest first. */
function timeline(): Step[] {
  const main = content.experience.filter((x) => !x.roles);
  const earlier = content.experience.flatMap((x) => (x.roles ?? []).map((r): Step => ({ period: r.period, role: r.role, org: r.org, points: [r.point] })))
    .sort((a, b) => endKey(b.period) - endKey(a.period) || startKey(b.period) - startKey(a.period));
  return [...main, ...earlier];
}

export function journey() {
  return `<div class="wrap">
    ${title('The <em>journey</em>')}
    <div class="track" data-track>
      <svg class="journey-path" aria-hidden="true" preserveAspectRatio="none"><defs><linearGradient id="jg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#45c3de"/><stop offset="0.35" stop-color="#c46ad8"/><stop offset="0.65" stop-color="#ff6b98"/><stop offset="0.9" stop-color="#ffa04f"/><stop offset="1" stop-color="#ffe2a8"/></linearGradient></defs><path data-path stroke="url(#jg)"/></svg>
      <div class="ground" data-ground aria-hidden="true"><span></span></div>
      <canvas class="faller" data-faller aria-hidden="true"></canvas>
      <ol class="timeline">${timeline().map((x, i) => `<li class="tl-item${i % 2 ? ' is-right' : ''}" data-step>
        <div class="tl-card">
          <p class="tl-period mono">${esc(x.period)}</p>
          <h3>${esc(x.role)}</h3>
          ${x.org ? `<p class="tl-org">${esc(x.org)}</p>` : ''}
          <ul class="tl-points">${x.points.map((pt) => `<li>${esc(pt)}</li>`).join('')}</ul>
          ${x.projects ? `<p class="tl-links">${x.projects.map((id) => `<a class="pill" href="project.html?id=${id}">${esc(projectById(id)!.title)}</a>`).join('')}</p>` : ''}
        </div>
      </li>`).join('')}</ol>
    </div>
  </div>`;
}

const rank = (t: string) => (/1st place|juara 1/i.test(t) ? 'gold' : /honou?rable/i.test(t) ? 'silver' : 'crystal');

export function recognition() {
  return `<div class="wrap">
    ${title('<em>Recognition</em>')}
    <ul class="awards">${content.achievements.map((a, i) => `<li class="award" data-rank="${rank(a.title)}" data-pop style="--i:${i}">
      <div class="aw-card" data-tilt>
        ${a.image ? `<a class="aw-cert" href="${esc(a.image.src)}" target="_blank" rel="noopener"><img src="${esc(a.image.src)}" alt="${esc(a.image.alt)}" loading="lazy" width="640" height="452" /><span class="visually-hidden"> (opens full size)</span></a>` : '<span class="aw-cert is-empty" aria-hidden="true"><span class="gl-gem"></span></span>'}
        <span class="aw-foil" aria-hidden="true"></span>
        <span class="aw-rank">${esc(a.title)}</span>
      </div>
      <p class="aw-event">${esc(a.event)}${a.lead ? ' · <strong>Team lead</strong>' : ''}</p>
    </li>`).join('')}</ul>
    <details class="certs" data-pop>
      <summary>Certifications and training (${content.certifications.length})</summary>
      <ul>${content.certifications.map((c) => `<li><span class="mono">${esc(c.year)}</span> ${esc(c.title)}${c.org ? `, ${esc(c.org)}` : ''}</li>`).join('')}</ul>
    </details>
  </div>`;
}

function toolkit() {
  return TOOLKIT.map((g) => `<div class="tk-group" data-seg="${g.id}">
      <h4 class="tk-title" data-pop><span class="tk-gem" aria-hidden="true"></span>${g.title}</h4>
      <ul class="tools">${g.tools.map(([icon, label], i) => `<li class="tool" data-pop style="--i:${i % 10};--brand:${brand(icon.hex)}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon.path}"/></svg>
        <span class="tool-name">${esc(label ?? icon.title)}</span>
      </li>`).join('')}</ul>
    </div>`).join('');
}

export function about() {
  const p = content.profile, e = content.about.education;
  return `<div class="wrap">
    <div class="about-grid">
      <div class="about-text">
        <p class="about-role" data-pop>AI engineer <span aria-hidden="true">·</span> Software engineer</p>
        <h2 class="about-name" data-pop><span class="rise">Fazle <small>Mawla</small></span><span class="rise indent">Wahyuhanda</span></h2>
        <p class="about-lead" data-pop style="--i:2">${esc(content.about.statement)}</p>
        <p class="about-edu" data-pop style="--i:3">${esc(e.degree)} · ${esc(e.school)}</p>
        <ul class="focus" data-pop style="--i:4">${content.capabilities.map((c) => `<li data-dim="${c.id}"><span class="dim-mark" data-dim="${c.id}"></span>${esc(c.title)}</li>`).join('')}</ul>
        <ul class="about-contact" data-pop style="--i:5"><li><a class="pill pill-dark" href="mailto:${esc(p.email)}">Say hello</a></li>${p.links.map((l) => `<li><a class="pill" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join('')}</ul>
      </div>
      <figure class="about-portrait" data-pop style="--i:1">
        <img src="${esc(p.portrait.src)}" alt="${esc(p.portrait.alt)}" width="1100" height="1650" loading="lazy" />
      </figure>
    </div>
    <section class="about-block" aria-labelledby="tk">
      <h3 id="tk" class="block-title" data-pop>What I build <em>with</em></h3>
      ${toolkit()}
    </section>
  </div>`;
}

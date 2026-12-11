import './styles/base.css';
import './styles/site.css';
import { content, dimension, esc, projectById, type DimensionId } from './lib/content';
import { mountChrome } from './lib/chrome';
import { burst } from './lib/burst';
import * as S from './sections';
import type { BandId, FanLayout, HeroStage } from './prism/hero';
import type { GemField, GemSpot } from './prism/field';
import type { MiniGem } from './prism/mini';

type View = 'home' | BandId;
const VIEWS: BandId[] = ['projects', 'journey', 'recognition', 'about'];
const LABEL: Record<BandId, string> = { projects: 'Projects', journey: 'Journey', recognition: 'Recognition', about: 'About me' };
/** Each view takes the colour of its band in the fan. */
const LIGHT: Record<BandId, string> = { projects: '#ffa04f', journey: '#ff6b98', recognition: '#d65cb0', about: '#45c3de' };

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const body = document.body;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
// Intro plays on every visit and reload; skipped only when arriving from another page of this site.
const seen = (() => { try { const r = new URL(document.referrer); return r.origin === location.origin && !/\/(index\.html)?$/.test(r.pathname); } catch { return false; } })();
const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();

// ---- Content -------------------------------------------------------------
const renderers: Record<BandId, () => string> = { projects: S.projects, journey: S.journey, recognition: S.recognition, about: S.about };
VIEWS.forEach((v) => { $(`[data-view-id="${v}"]`).innerHTML = renderers[v](); });
$('[data-hero-id]').textContent = `${content.profile.name} · AI Engineering, ITS`;
mountChrome(true);

const pops = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); pops.unobserve(e.target); } });
}, { threshold: 0.15 });
const armPops = (root: ParentNode) => root.querySelectorAll('[data-pop]:not(.is-in)').forEach((el) => pops.observe(el));

// ---- Projects: crystals on the ground ---------------------------------------
let field: GemField | null = null;
let fieldReady: Promise<void> | null = null;
const card = $('[data-gem-card]');
const hits = $('[data-gem-hits]');
let hovered: string | null = null;
let spots: GemSpot[] = [];

function setFilter(id: DimensionId | 'all') {
  document.querySelectorAll<HTMLButtonElement>('.filter').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === id)));
  field?.setFilter(id);
  document.querySelectorAll<HTMLElement>('[data-dims]').forEach((el) => {
    const on = id === 'all' || el.dataset.dims!.split(' ').includes(id);
    el.classList.toggle('is-off', !on);
    if (el.matches('a')) { el.tabIndex = on ? 0 : -1; el.setAttribute('aria-hidden', String(!on)); }
  });
  const n = content.projects.filter((p) => id === 'all' || p.dimensions.includes(id)).length;
  $('[data-filter-status]').textContent = `Showing ${n} projects: ${id === 'all' ? 'all work' : dimension(id).label}.`;
}
document.querySelectorAll<HTMLButtonElement>('.filter').forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.filter as DimensionId)));

function showCard(id: string | null) {
  hovered = id;
  field?.setHover(id);
  card.classList.toggle('is-on', !!id);
  if (!id) return;
  const p = projectById(id)!;
  card.dataset.dim = p.dimensions[0];
  card.innerHTML = `<h3>${esc(p.title)}</h3><p class="gc-sub">${esc(p.subtitle)}</p><p class="gc-open">${mobile ? 'Tap again to open' : 'Click to open'}</p>`;
  placeCard();
}
function placeCard() {
  const s = spots.find((x) => x.id === hovered);
  if (!s) return;
  const box = hits.getBoundingClientRect();
  const cw = card.offsetWidth, chh = card.offsetHeight;
  const above = s.y - s.r - chh - 10 > 0;
  const x = Math.min(Math.max(s.x - cw / 2, 8), box.width - cw - 8);
  const y = above ? s.y - s.r - chh - 6 : s.y + s.r + 6;
  card.style.transform = `translate(${x}px, ${y}px)`;
  card.style.transformOrigin = `${s.x - x}px ${above ? '100%' : '0%'}`;
}
function layoutHits(next: GemSpot[]) {
  spots = next;
  next.forEach((s) => {
    const a = hits.querySelector<HTMLElement>(`[data-gem="${s.id}"]`);
    if (!a) return;
    a.style.transform = `translate(${s.x - s.r}px, ${s.y - s.r}px)`;
    a.style.width = a.style.height = `${s.r * 2}px`;
  });
  if (hovered) placeCard();
}
hits.addEventListener('pointerover', (e) => { const a = (e.target as HTMLElement).closest<HTMLElement>('[data-gem]'); if (a && e.pointerType !== 'touch') showCard(a.dataset.gem!); });
hits.addEventListener('pointerleave', () => showCard(null));
hits.addEventListener('focusin', (e) => showCard((e.target as HTMLElement).dataset.gem ?? null));
hits.addEventListener('focusout', () => showCard(null));
hits.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-gem]');
  if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  // Touch: the first tap shows the overview, the second opens it.
  if (mobile && hovered !== a.dataset.gem) { showCard(a.dataset.gem!); return; }
  const r = a.getBoundingClientRect();
  showCard(null); // the overview card would sit on top of the light
  burst(r.left + r.width / 2, r.top + r.height / 2, '#ffffff', () => { location.href = a.href; }, { leave: true, mode: 'beam' });
});

function startField() {
  if (!webgl) { body.classList.add('no-gems'); return Promise.resolve(); }
  return fieldReady ??= import('./prism/field').then(({ createField }) => {
    field = createField($<HTMLCanvasElement>('[data-field]'), content.projects.map((p) => ({ id: p.id, dim: p.dimensions[0], dims: p.dimensions, featured: p.featured })), { mobile, reduced, onLayout: layoutHits });
  });
}

// ---- Journey: a crystal falls along a winding light path and lands at the end -----
let mini: MiniGem | null = null;
let fall = 0, fallRaf = 0, lastFall = 0, tilt = 0;
const track = $('[data-track]'), faller = $('[data-faller]'), ground = $('[data-ground]');
const pathEl = $<SVGPathElement>('[data-path]'), pathSvg = pathEl.ownerSVGElement!;
const steps = [...document.querySelectorAll<HTMLElement>('[data-step]')];
const narrowTrack = matchMedia('(max-width: 760px)');
let lut: { x: number; y: number; l: number }[] = [], stepTop: number[] = [], total = 1;
/** S-curves through each card's gutter, swinging away from the card; ends on the ground. */
function buildPath() {
  const w = track.clientWidth, h = track.clientHeight;
  if (!w) return;
  const tr = track.getBoundingClientRect();
  stepTop = steps.map((s) => s.getBoundingClientRect().top - tr.top);
  const cx = narrowTrack.matches ? 22 : w / 2, amp = narrowTrack.matches ? 12 : Math.min(80, w * 0.065);
  const pts = [[cx, 0], ...steps.map((s, i) => [cx + (i % 2 ? -amp : amp), stepTop[i] + s.offsetHeight * 0.45]), [cx, h - 110]];
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (y1 - y0) / 2;
    d += ` C${x0},${y0 + m} ${x1},${y1 - m} ${x1},${y1}`;
  }
  pathSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  pathEl.setAttribute('d', d);
  total = pathEl.getTotalLength();
  lut = Array.from({ length: 401 }, (_, i) => { const l = (total * i) / 400, p = pathEl.getPointAtLength(l); return { x: p.x, y: p.y, l }; });
  pathEl.style.strokeDasharray = `${total} ${total}`;
  const end = pts[pts.length - 1];
  ground.style.transform = `translate(${end[0]}px, ${end[1] + 34}px)`;
}
new ResizeObserver(buildPath).observe(track);
function journeyTick() {
  if (!lut.length) buildPath();
  const end = lut[lut.length - 1]?.y ?? 0;
  const r = track.getBoundingClientRect();
  const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const target = atBottom ? end : Math.max(0, Math.min(end, innerHeight * 0.55 - r.top));
  fall += (target - fall) * (reduced ? 1 : 0.09);
  const v = fall - lastFall; lastFall = fall;
  // Point on the path at this depth (y rises monotonically along it).
  let i = 1;
  while (i < lut.length - 1 && lut[i].y < fall) i++;
  const p0 = lut[i - 1] ?? { x: 0, y: 0, l: 0 }, p1 = lut[i] ?? p0;
  const k = p1.y > p0.y ? Math.max(0, Math.min(1, (fall - p0.y) / (p1.y - p0.y))) : 0;
  const x = p0.x + (p1.x - p0.x) * k, l = fall < 0 ? 0 : p0.l + (p1.l - p0.l) * k;
  const landed = fall >= end - 2;
  track.classList.toggle('is-landed', landed);
  // Leans into the curve while falling; tips over onto its side once it lands.
  tilt += ((landed ? 1.25 : -Math.atan2(p1.x - p0.x, p1.y - p0.y || 1)) - tilt) * (reduced ? 1 : 0.14);
  mini?.setSpeed(landed ? 0 : v);
  faller.style.transform = `translate(${x}px, ${fall + (landed ? 14 : 0)}px) translate(-50%, -50%) rotate(${tilt}rad)`;
  pathEl.style.strokeDashoffset = `${total - l}`;
  steps.forEach((s, j) => s.classList.toggle('is-lit', stepTop[j] + 24 < fall));
  fallRaf = requestAnimationFrame(journeyTick);
}
async function startJourney() {
  fall = lastFall = reduced ? 0 : -220;
  steps.forEach((s) => s.classList.remove('is-lit'));
  buildPath();
  if (webgl && !mini) mini = (await import('./prism/mini')).createMiniGem(faller as HTMLCanvasElement);
  mini?.setRunning(true);
  cancelAnimationFrame(fallRaf);
  journeyTick();
}

// ---- Recognition: cards tilt toward the pointer, foil follows it -----------------
document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
  if (reduced) return;
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${x * 100}%`); el.style.setProperty('--my', `${y * 100}%`);
    el.style.setProperty('--ry', `${(x - 0.5) * 14}deg`); el.style.setProperty('--rx', `${(0.5 - y) * 12}deg`);
  });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
});

// ---- Views ----------------------------------------------------------------
let hero: HeroStage | null = null;
let view: View = 'home';
const fromHash = (): View => { const h = location.hash.slice(1); return (VIEWS as string[]).includes(h) ? h as BandId : 'home'; };

function reveal() {
  body.classList.remove('is-intro');
  body.classList.add('is-revealed');
}

function show(next: View) {
  view = next;
  body.dataset.view = next;
  $('[data-stage]').hidden = next !== 'home';
  VIEWS.forEach((v) => { $(`[data-view-id="${v}"]`).hidden = v !== next; });
  document.querySelectorAll<HTMLAnchorElement>('.site-nav a[href^="#"]').forEach((a) => a.toggleAttribute('aria-current', a.hash === `#${next}`));
  window.scrollTo({ top: 0, behavior: 'instant' });
  hero?.setRunning(next === 'home' && !document.hidden);
  field?.setRunning(next === 'projects');
  mini?.setRunning(next === 'journey');
  if (next !== 'journey') cancelAnimationFrame(fallRaf);
  showCard(null);
  if (next === 'home') { document.title = 'Fazle Mawla Wahyuhanda · Portfolio'; return; }
  document.title = `${LABEL[next]} · Fazle Mawla Wahyuhanda`;
  const root = $(`[data-view-id="${next}"]`);
  root.querySelectorAll('.is-in').forEach((el) => el.classList.remove('is-in'));
  requestAnimationFrame(() => armPops(root));
  root.querySelector<HTMLElement>('.view-title, .about-name')?.setAttribute('tabindex', '-1');
  root.querySelector<HTMLElement>('.view-title, .about-name')?.focus({ preventScroll: true });
  if (next === 'projects') startField().then(() => { field?.setRunning(true); field?.enter(); });
  if (next === 'journey') startJourney();
}

let quiet = false; // set when a burst already covered the change
window.addEventListener('hashchange', () => {
  const next = fromHash();
  if (next === view) return;
  if (quiet || reduced) { quiet = false; show(next); return; }
  burst(innerWidth / 2, innerHeight / 2, next === 'home' ? '#c3c6cb' : LIGHT[next], () => show(next));
});

// ---- Intro / hero ---------------------------------------------------------
const fan = $('[data-fan]');
fan.innerHTML = (['projects', 'journey', 'recognition', 'about'] as BandId[]).map((id) => `<a class="band" href="#${id}" data-band="${id}">${LABEL[id]}</a>`).join('');

function placeBands(f: FanLayout | null) {
  fan.classList.toggle('is-live', !!f);
  if (!f) return;
  const d = Math.min(f.reach * 0.5, 560);
  fan.querySelectorAll<HTMLElement>('[data-band]').forEach((el) => {
    const a = f.angle[el.dataset.band as BandId];
    const x = f.x + Math.cos(a) * d, y = f.y - Math.sin(a) * d;
    // left/top, not translate: hover `scale` then grows the label in place instead of flinging it.
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    el.style.transform = `rotate(${-a}rad) translate(-12%, -50%)`;
  });
}

function staticMode() {
  body.classList.add('is-static');
  $('[data-fallback]').hidden = false;
  const video = $<HTMLVideoElement>('[data-fallback-video]');
  if (!reduced) { video.preload = 'auto'; video.play().catch(() => { /* poster stays */ }); }
  reveal();
}

async function start() {
  const first = fromHash();
  if (!webgl) staticMode();
  else if (seen || reduced || first !== 'home') reveal();
  // The intro locks scrolling, so a restored mid-page position would leave the page stuck there.
  else { history.scrollRestoration = 'manual'; window.scrollTo(0, 0); }
  show(first);
  if (!webgl) return;
  try {
    const { createHero } = await import('./prism/hero');
    hero = createHero($<HTMLCanvasElement>('[data-canvas]'), {
      revealed: body.classList.contains('is-revealed'), mobile, reduced,
      onRevealed: () => { reveal(); $<HTMLElement>('.hero-title').focus({ preventScroll: true }); },
      onLayout: placeBands,
    });
    body.classList.add('is-3d');
    hero.setRunning(view === 'home');
    document.addEventListener('visibilitychange', () => hero?.setRunning(view === 'home' && !document.hidden));
  } catch (err) {
    console.warn('Portfolio: 3D unavailable, using the recorded loop.', err);
    staticMode();
  }
}

$('[data-awaken]').addEventListener('click', () => { hero?.awaken(); body.classList.add('is-waking'); });
$('[data-skip]').addEventListener('click', () => { hero ? hero.skip() : reveal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && body.classList.contains('is-intro')) $<HTMLButtonElement>('[data-skip]').click(); });

fan.addEventListener('pointerover', (e) => hero?.setHover(((e.target as HTMLElement).closest('[data-band]') as HTMLElement | null)?.dataset.band as BandId ?? null));
fan.addEventListener('pointerleave', () => hero?.setHover(null));
fan.addEventListener('focusin', (e) => hero?.setHover((e.target as HTMLElement).dataset.band as BandId));
fan.addEventListener('focusout', () => hero?.setHover(null));
fan.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-band]');
  if (!b || reduced) return;
  e.preventDefault();
  const id = b.dataset.band as BandId;
  burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, LIGHT[id], () => { quiet = true; location.hash = id; });
});

start();

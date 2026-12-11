import { content, esc, prismGlyph } from './content';

const KEY = 'refract:collection';

export const collection = {
  get(): string[] {
    try {
      const ids = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(ids) ? ids.filter((id) => content.projects.some((p) => p.id === id)) : [];
    } catch {
      return [];
    }
  },
  set(ids: string[]) {
    try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* private mode: collection lives for this page only */ }
    document.dispatchEvent(new CustomEvent('collection:change', { detail: ids }));
  },
  has(id: string) { return this.get().includes(id); },
  toggle(id: string) {
    const ids = this.get();
    this.set(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
    return this.has(id);
  },
};

const NAV = [['Projects', 'projects'], ['Journey', 'journey'], ['Recognition', 'recognition'], ['About me', 'about']];

/** Site header. On the home page links are in-page anchors; elsewhere they point back home. */
export function header(home: boolean) {
  const base = home ? '' : 'index.html';
  return `<header class="site-header" data-header>
    <a class="home-btn" href="${home ? '#' : 'index.html'}" aria-label="Back to the crystal">${prismGlyph('brand-glyph')}</a>
    <div class="header-tools">
    <nav id="site-nav" class="site-nav" aria-label="Main">
      <ul>${NAV.map(([label, id]) => `<li><a href="${base}#${id}">${label}</a></li>`).join('')}</ul>
      <a class="nav-studio" href="studio.html">Portfolio PDF<span class="count" data-count aria-label="collected projects"></span></a>
    </nav>
    <button class="theme-btn" type="button" data-theme-toggle aria-label="Switch to dark mode">
      <svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>
      <svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z"/></svg>
    </button>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">
      <span class="nav-toggle-bars" aria-hidden="true"></span><span class="visually-hidden">Menu</span>
    </button>
    </div>
  </header>`;
}

const THEME_KEY = 'refract:theme';
const dark = () => document.documentElement.dataset.theme === 'dark';
function applyTheme(t: 'dark' | 'light') {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0e1015' : '#f7f7f5');
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'));
}

export function mountChrome(home: boolean) {
  document.body.insertAdjacentHTML('afterbegin', header(home));
  applyTheme(dark() ? 'dark' : 'light');
  document.querySelector('[data-theme-toggle]')!.addEventListener('click', () => {
    const t = dark() ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, t); } catch { /* private mode: theme lasts this page */ }
    applyTheme(t);
  });
  // Follow the OS until the visitor picks a theme themselves.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch { /* ignore */ }
    if (!saved) applyTheme(e.matches ? 'dark' : 'light');
  });
  const toggle = document.querySelector<HTMLButtonElement>('.nav-toggle')!;
  const nav = document.getElementById('site-nav')!;
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  });
  nav.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); }
  });
  const paint = () => {
    const n = collection.get().length;
    document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
      el.textContent = n ? String(n) : '';
      el.hidden = !n;
    });
  };
  paint();
  document.addEventListener('collection:change', paint);
  window.addEventListener('storage', paint);
}

/** Wire every [data-collect] button on the page. */
export function wireCollect(root: ParentNode = document) {
  const paint = (btn: HTMLButtonElement) => {
    const on = collection.has(btn.dataset.collect!);
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('.collect-label')!.textContent = on ? 'Collected' : 'Collect';
  };
  root.querySelectorAll<HTMLButtonElement>('[data-collect]').forEach((btn) => {
    paint(btn);
    btn.addEventListener('click', () => { collection.toggle(btn.dataset.collect!); });
  });
  document.addEventListener('collection:change', () => root.querySelectorAll<HTMLButtonElement>('[data-collect]').forEach(paint));
}

export const collectButton = (id: string, title: string) =>
  `<button type="button" class="collect" data-collect="${esc(id)}" aria-pressed="false" aria-label="Collect ${esc(title)} for your PDF portfolio">
    ${prismGlyph('collect-glyph')}<span class="collect-label">Collect</span>
  </button>`;

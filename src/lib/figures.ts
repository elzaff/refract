import { esc, fmt, type Result } from './content';

/**
 * Results as outcome cards: one big number, what it measures in plain words, and the starting point.
 * Recruiters read the number first and the label second, so nothing else competes (no axes, no rules).
 */
export function outcomes(results: Result[], { limit }: { limit?: number } = {}) {
  const cards = (limit ? results.slice(0, limit) : results).map((r, i) => {
    const from = r.before !== undefined ? `<span class="oc-from">was ${esc(fmt(r.before, r.unit))}</span>` : '';
    return `<div class="oc${i === 0 ? ' oc-lead' : ''}">
      <strong class="oc-value">${esc(fmt(r.after, r.unit))}</strong>
      <span class="oc-label">${esc(r.label)}</span>
      ${from}${r.note ? `<span class="oc-note">${esc(r.note)}</span>` : ''}
    </div>`;
  });
  return `<div class="outcomes">${cards.join('')}</div>`;
}

/** Workflow as numbered steps that read left to right, like a sentence. */
export function flow(steps: string[], vertical = false) {
  return `<ol class="steps${vertical ? ' steps-v' : ''}">${steps.map((s, i) => `<li><b>${i + 1}</b>${esc(s)}</li>`).join('')}</ol>`;
}

/** Typographic plate for projects without imagery: the workflow as a light path plus the headline result. Drawn from content only. */
export function plate(p: { title: string; architecture: string[]; results: Result[] }) {
  const r = p.results.find((x) => x.before !== undefined) ?? p.results[0];
  const head = r
    ? `<div class="plate-result"><span class="plate-label">${esc(r.label)}</span><strong>${esc(fmt(r.after, r.unit))}</strong>${r.before !== undefined ? `<span class="plate-from">from ${esc(fmt(r.before, r.unit))}</span>` : ''}</div>`
    : '';
  return `<div class="plate" role="img" aria-label="${esc(`Workflow diagram for ${p.title}`)}">
    ${head}
    <ol class="plate-flow">${p.architecture.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    <span class="plate-note">Workflow diagram</span>
  </div>`;
}

import data from '../content/portfolio.json';

export type DimensionId = 'ai' | 'research' | 'product' | 'systems';

export interface Result {
  label: string;
  before?: number;
  after: number;
  unit?: string;
  better: 'higher' | 'lower' | 'zero';
  note?: string;
}

export interface Visual {
  src: string;
  alt: string;
  caption: string;
  type: string;
  evidence: boolean;
}

export interface Project {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  dimensions: DimensionId[];
  year: string;
  period: string;
  context: string;
  featured: boolean;
  pdfLayout: 'product' | 'research' | 'systems' | 'data';
  summary: string;
  problem: string;
  role: string;
  methodology: string;
  architecture: string[];
  results: Result[];
  limitations: string[];
  learnings: string[];
  notes?: string[];
  technologies: string[];
  visuals: Visual[];
  links: { label: string; href: string }[];
}

export const content = data as unknown as {
  site: { tagline: string; url: string; urlConfirmed: boolean; edition: string };
  profile: {
    name: string; shortName: string; role: string; identities: string[]; location: string; intro: string;
    portrait: { src: string; alt: string }; email: string; links: { label: string; href: string; text: string }[];
  };
  about: {
    statement: string; paragraphs: string[]; principles: { title: string; text: string }[];
    education: { school: string; degree: string; period: string; gpa: string; coursework: string[] };
  };
  dimensions: { id: DimensionId; label: string; color: string }[];
  experience: { id: string; period: string; role: string; org: string; kind: string; summary: string; points: string[]; projects?: string[]; roles?: { role: string; org: string; period: string; point: string }[] }[];
  projects: Project[];
  research: { intro: string; questions: { question: string; method: string; project: string }[]; publications: { title: string; status: string; project: string }[] };
  capabilities: { id: DimensionId; title: string; items: string[] }[];
  alsoWorkedWith: string[];
  achievements: { year: string; title: string; event: string; org: string; lead: boolean; project?: string; image?: { src: string; alt: string } }[];
  certifications: { year: string; title: string; org: string }[];
};

export const projectById = (id: string) => content.projects.find((p) => p.id === id);
export const dimension = (id: DimensionId) => content.dimensions.find((d) => d.id === id)!;

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** Format a metric with its unit; large numbers get thousands separators. */
export function fmt(v: number, unit = '') {
  const n = Math.abs(v) >= 1000 ? v.toLocaleString('en-US') : String(v);
  if (!unit) return n;
  if (unit.startsWith('%') || unit === 'th') return n + unit; // "52.1%", "22% lower", "5th"
  return `${n} ${unit}`;
}

/** Small prism mark used as list marker and brand glyph. */
export const prismGlyph = (cls = 'glyph') =>
  `<svg class="${cls}" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 1.5 22.5 20.5H1.5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`;

export const dimMarks = (ids: DimensionId[]) =>
  ids.map((id) => `<span class="dim-mark" data-dim="${id}" title="${esc(dimension(id).label)}"><span class="visually-hidden">${esc(dimension(id).label)}</span></span>`).join('');

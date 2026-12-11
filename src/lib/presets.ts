import data from '../content/presets.json';
import { content } from './content';
import type { PdfConfig } from './pdf-links';

export const SECTIONS = data.sections;
export const PRESETS = data.presets as {
  id: string; label: string; audience: string; format: PdfConfig['format']; detail: PdfConfig['detail']; sections: string[]; projects: string;
}[];

export function presetProjects(rule: string): string[] {
  const all = content.projects;
  if (rule === 'featured') return all.filter((p) => p.featured).map((p) => p.id);
  if (rule.startsWith('dimension:')) {
    const d = rule.slice(10);
    return all.filter((p) => (p.dimensions as string[]).includes(d)).map((p) => p.id);
  }
  return all.map((p) => p.id);
}

export function presetConfig(id: string, format?: PdfConfig['format']): PdfConfig {
  const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0];
  return { format: format ?? p.format, detail: p.detail, sections: [...p.sections], projects: presetProjects(p.projects) };
}

export const presetFile = (id: string, format: string) => `pdf/Fazle-Portfolio-${id}-${format}.pdf`;

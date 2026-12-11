/**
 * Prebuilt PDFs live in /pdf (written by `npm run pdf`). Their manifest lists what exists;
 * anything not prebuilt falls back to the print template plus the browser's Save as PDF.
 */
export interface PdfConfig {
  format: 'visual' | 'technical';
  detail: 'concise' | 'detailed';
  sections: string[];
  projects: string[];
}

export const printUrl = (c: PdfConfig, autoprint = false) => {
  const q = new URLSearchParams({ format: c.format, detail: c.detail, sections: c.sections.join(','), projects: c.projects.join(',') });
  if (autoprint) q.set('print', '1');
  return `print.html?${q}`;
};

export const caseStudyConfig = (id: string): PdfConfig => ({ format: 'technical', detail: 'detailed', sections: ['projects'], projects: [id] });
export const caseStudyFile = (id: string) => `pdf/Fazle-CaseStudy-${id}.pdf`;
export const caseStudyPdf = (id: string) => printUrl(caseStudyConfig(id), true);

export interface Manifest { generated: string; files: { file: string; title: string; preset?: string; format: string; pages: number; bytes: number; project?: string }[] }

export async function loadManifest(): Promise<Manifest | null> {
  try {
    const r = await fetch('pdf/manifest.json', { cache: 'no-cache' });
    return r.ok ? ((await r.json()) as Manifest) : null;
  } catch {
    return null;
  }
}

/** Point [data-case-pdf] links at the prebuilt file when it exists. */
export async function upgradeCaseLinks(id: string) {
  const m = await loadManifest();
  const hit = m?.files.find((f) => f.file === caseStudyFile(id));
  if (!hit) return;
  document.querySelectorAll<HTMLAnchorElement>('[data-case-pdf]').forEach((a) => {
    a.href = hit.file;
    a.setAttribute('download', '');
    a.textContent = `Case study PDF · ${Math.max(1, Math.round(hit.bytes / 1024))} KB`;
  });
}

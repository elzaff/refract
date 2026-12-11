import * as si from 'simple-icons';

export type Icon = { path: string; hex: string; title: string };
/** Tools by segment, each one seen in a repo or project of mine (GitHub and local workspace). */
export const TOOLKIT: { id: string; title: string; tools: [Icon, string?][] }[] = [
  { id: 'ai', title: 'AI & ML', tools: [[si.siPytorch], [si.siTensorflow], [si.siHuggingface, 'Hugging Face'], [si.siScikitlearn, 'scikit-learn'], [si.siOpencv], [si.siYolo, 'YOLO'], [si.siModal]] },
  { id: 'data', title: 'Data', tools: [[si.siPandas], [si.siApachespark, 'PySpark'], [si.siApacheairflow, 'Airflow'], [si.siClickhouse], [si.siPostgresql]] },
  { id: 'software', title: 'Software', tools: [[si.siPython], [si.siTypescript], [si.siGo], [si.siReact], [si.siNextdotjs, 'Next.js'], [si.siFastapi], [si.siDocker], [si.siGit], [si.siLinux]] },
];
/** Brand colour for the hover fill; near-white or near-black brands fall back to charcoal. */
export const brand = (hex: string) => { const n = parseInt(hex, 16), l = ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; return l > 0.85 || l < 0.08 ? '#23262d' : `#${hex}`; };


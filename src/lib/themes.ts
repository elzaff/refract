// One palette per project, taken from its deck or app. Drives the live demo and the PDF slide.
export type Theme = { bg: string; ink: string; mute: string; a: string; b: string; c: string; d: string };

export const THEMES: Record<string, Theme> = {
  'brain-tumor-segmentation': { bg: '#0b0a09', ink: '#fbf9f5', mute: '#8a8a8e', a: '#f6c343', b: '#e5484d', c: '#46a758', d: '#a79588' },
  'cd-ter': { bg: '#08171d', ink: '#e0f2f1', mute: '#5f8d90', a: '#4fb3bf', b: '#ff6fae', c: '#ffd166', d: '#16414a' },
  'cinema-forecasting': { bg: '#f2f4fc', ink: '#1d2a6b', mute: '#7a8bc7', a: '#3b4fd1', b: '#f06292', c: '#f2994a', d: '#c7cfec' },
  'cmre-sentra': { bg: '#eef6f4', ink: '#22324a', mute: '#6f8d8c', a: '#2a9d8f', b: '#f2b632', c: '#e76f51', d: '#374a6c' },
  'customer-analytics': { bg: '#f7f9fb', ink: '#2e353b', mute: '#8a92a3', a: '#509ee3', b: '#ffcc01', c: '#017cee', d: '#ed6e6e' },
  'go-judi': { bg: '#14110f', ink: '#f3ebe2', mute: '#8a7d70', a: '#6c9a8b', b: '#e5383b', c: '#f4a261', d: '#2a2420' },
  'mapan': { bg: '#111113', ink: '#eee8d6', mute: '#7b7b7b', a: '#f2c14e', b: '#e07a2e', c: '#b3202a', d: '#2d353d' },
  'javanese-ocr': { bg: '#20150e', ink: '#f5e9d3', mute: '#a48a6c', a: '#c9a66b', b: '#ffcf5a', c: '#5fe0d0', d: '#3d2a1c' },
  'osteojepa': { bg: '#0b141c', ink: '#e6f1f7', mute: '#6d8799', a: '#38bdf8', b: '#f43f5e', c: '#fbbf24', d: '#1e3a4c' },
  'paddy-property': { bg: '#1f2733', ink: '#e8ece6', mute: '#8b9a98', a: '#9be15d', b: '#e2b44c', c: '#58a4b0', d: '#38525e' },
  'plant-classification': { bg: '#123526', ink: '#fdf4e4', mute: '#9abb90', a: '#d8e6cb', b: '#e0533d', c: '#e9b44c', d: '#296a47' },
  'posture-screening': { bg: '#eef3f2', ink: '#16302e', mute: '#7f9794', a: '#0f9d8a', b: '#ff7a45', c: '#e5484d', d: '#ffd166' },
  'llm-routing': { bg: '#14121a', ink: '#f2eee6', mute: '#8b8598', a: '#3ddc84', b: '#ffb020', c: '#a78bfa', d: '#ff5d5d' },
  'xray-to-ct': { bg: '#09131f', ink: '#e0e7ef', mute: '#6b819a', a: '#a9bcd0', b: '#ff9f43', c: '#5ec2e8', d: '#1b2d42' },
};

# Refract

Interactive portfolio of Fazle Mawla Wahyuhanda, AI engineering student at ITS. A 3D crystal splits light into a spectrum, and each band of that spectrum opens part of the portfolio.

## What's inside

- **Home**: click the crystal. It shakes, refracts light and moves aside, and the rainbow becomes the menu: Projects, Journey, Recognition, About me.
- **Projects**: crystals thrown onto a floor. Hover one for a short overview, click it to open the project.
- **Project pages**: 14 case studies, each with a live demo in the browser built from the project's own data where it exists (CMRE embeddings, BraTS slices, BioEmu conformers, BPS poverty map and more).
- **Journey, Recognition, About me**: experience timeline, awards and certificates, profile and toolkit.
- **Portfolio Studio**: choose sections and projects, then save a Visual (landscape) or Technical (portrait) PDF. Ready-made presets and one-page case studies sit in `public/pdf/`.
- Light and dark themes. Reduced-motion and no-WebGL fallbacks.

Images marked "Generated illustration" are AI-made placeholders, never evidence. Metrics are the reported results.

## Stack

Vite, TypeScript, Three.js, Canvas 2D. PDFs are printed from `print.html` with Playwright (Edge).

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check and build to dist/
npm run pdf        # print the preset and case-study PDFs (needs Microsoft Edge)
```

Two optional scripts: `npm run capture` refreshes the demo stills and app screenshots used in the PDFs (needs `npm run dev` running), and `npm run record-loop` re-records the hero fallback video (needs a build and ffmpeg).

## Layout

```
src/content/portfolio.json   all portfolio content (projects, experience, awards)
src/prism/                   3D crystal, spectrum and crystal field
src/demos/                   one live demo per project
src/print.ts                 PDF layouts
public/                      images, data, decks, generated PDFs
```

---
name: Portfolio
description: Refracting data into intelligence. A mist studio where one clear crystal throws a spectrum and the work floats as cut gems.
colors:
  stage: "#c3c6cb"
  mist: "#c5c9ce"
  mist-soft: "#dfe2e5"
  soft-white: "#f7f7f5"
  paper: "#ffffff"
  charcoal: "#23262d"
  charcoal-hover: "#393d46"
  body-ink: "#3a3e46"
  secondary: "#5f6872"
  muted: "#7d858e"
  rule: "#d6d9dc"
  light-ai: "#45c3de"
  light-research: "#ff6b98"
  light-product: "#ffa04f"
  light-systems: "#d65cb0"
  gem-ai: "#5fb4ec"
  gem-research: "#ff6fa3"
  gem-product: "#ffa04f"
  gem-systems: "#c46ad8"
  gem-clear: "#cfe9f5"
  cyan: "#7ad9ec"
  rose: "#ed8fb8"
  magenta: "#d978b5"
  amber: "#f2b77e"
  cyan-ink: "#2a8fa6"
  rose-ink: "#b8487a"
  magenta-ink: "#8e3580"
  amber-ink: "#a8662a"
typography:
  display:
    fontFamily: "Unbounded Variable, Unbounded, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 1.6rem + 3.6vw, 5.2rem)"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Unbounded Variable, Unbounded, system-ui, sans-serif"
    fontSize: "clamp(2.8rem, 2rem + 4vw, 5.6rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Unbounded Variable, Unbounded, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 1.2rem + 0.8vw, 2rem)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  band:
    fontFamily: "Unbounded Variable, Unbounded, system-ui, sans-serif"
    fontSize: "clamp(1.4rem, 0.9rem + 1.6vw, 2.4rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.005em"
  body:
    fontFamily: "Manrope Variable, Manrope, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.62
    fontFeature: "'ss01', 'cv11'"
  label:
    fontFamily: "Manrope Variable, Manrope, system-ui, sans-serif"
    fontSize: "0.93rem"
    fontWeight: 500
    lineHeight: 1
  measure:
    fontFamily: "JetBrains Mono Variable, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    letterSpacing: "0"
    fontFeature: "'tnum'"
  print-display:
    fontFamily: "Manrope Variable, Manrope, system-ui, sans-serif"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.03em"
rounded:
  pill: "999px"
  badge: "1rem"
  media: "1.2rem"
  card: "1.4rem"
  card-lg: "1.6rem"
  plate: "2rem"
spacing:
  gutter: "clamp(1.25rem, 4vw, 3.5rem)"
  max: "1320px"
  section: "clamp(5rem, 10vw, 8.5rem)"
  section-head: "clamp(2rem, 4vw, 3.5rem)"
  grid-gap: "1rem"
  control-height: "2.6rem"
components:
  button-glass:
    backgroundColor: "rgba(255, 255, 255, 0.62)"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.pill}"
    padding: "0 1.15rem"
    height: "2.6rem"
    typography: "{typography.label}"
  button-glass-hover:
    backgroundColor: "{colors.paper}"
  button-primary:
    backgroundColor: "{colors.charcoal}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 1.15rem"
    height: "2.6rem"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.charcoal-hover}"
  filter-pill:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.pill}"
    padding: "0 1rem"
    height: "2.5rem"
  filter-pill-active:
    backgroundColor: "{colors.charcoal}"
    textColor: "{colors.paper}"
  collect-toggle:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.pill}"
    padding: "0 1rem"
    height: "2.6rem"
  collect-toggle-pressed:
    backgroundColor: "{colors.charcoal}"
    textColor: "{colors.paper}"
  card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card-lg}"
    padding: "1.4rem"
  gem-card:
    backgroundColor: "rgba(255, 255, 255, 0.86)"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.card}"
    padding: "1.1rem 1.2rem 1.2rem"
    width: "19rem"
  count-badge:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.badge}"
    typography: "{typography.measure}"
---

# Design System: Portfolio

## Overview

**Creative North Star: "The Mist Studio and the Gem"**

A flat grey studio sweep holds one clear crystal. Tap it: it trembles, takes a white beam from the left, slides aside and throws a wide spectrum fan across the screen. The four areas of work are written straight onto the light in the wide display face, with no legend or chips. Below the stage the work is a field of floating cut gems, each one a project, tinted by its wavelength and lit with star sparkles.

The surface language is soft and tactile: a wide geometric display face (Unbounded) for every heading, glass pills that float over the scene, rounded paper cards, and springy motion that overshoots a little and settles. Colour lives in light (the fan, gem pools, washes, bursts) and in thin tints on chips; type stays charcoal on mist or soft white. The print layer (Visual and Technical PDFs) shares the three faces. Each project gets one slide (Visual, A4 landscape) or one page with a coloured band (Technical, A4 portrait) in that project's own palette from `src/lib/themes.ts`, the same palette its live demo uses.

**Key Characteristics:**
- Mist stage and soft-white floor in light; ink stage (#0e1015) and paper #171a21 in dark. Theme follows the OS, with a sun/moon toggle in the header stored as `refract:theme`. Print and PDF stay light.
- Unbounded for all headings, with a light-weight secondary-colour clause for emphasis; Manrope for reading; JetBrains Mono for measured values.
- Everything interactive is a pill (999px); content containers are rounded cards (1.2-2rem).
- Four wavelength lights, one per area of work, used as light and as faint tints, never as text colour.
- Spring easing on every hover, entrance and pop; a colour burst crosses between views.

## Colors

A cool grey studio lit by four saturated wavelengths.

### Primary
- **Studio Charcoal** (charcoal): all type, primary pills, active filters, pressed collect toggle, focus outline, open-project tag. Hover lifts to charcoal-hover.

### Secondary (the four wavelengths)
Each area of work has a light colour (the fan, bursts, washes, tints), a gem tint (the 3D glass), and an ink step (small marks on white).
- **AI Light** (light-ai / gem-ai / cyan-ink): AI Engineering.
- **Research Light** (light-research / gem-research / rose-ink): Research.
- **Product Light** (light-product / gem-product / amber-ink): Product & Innovation.
- **Systems Light** (light-systems / gem-systems / magenta-ink): Software & Systems.
- **Clear Crystal** (gem-clear): the hero crystal's glass only.
- **Figure tints** (cyan, rose, magenta, amber): the softer v1 tints, kept for shared figures (workflow hairline, plate beam), text selection and the pressed collect glyph. They are also the print accents.

### Neutral
- **Stage** (stage): hero stage, contact band, footer. The hero shader draws the same mist with a lighter centre.
- **Soft White** (soft-white): page ground. Projects fade from it to a cooler grey (#e7e9ec); Experience sits on #eceef0.
- **Paper** (paper): cards, filter pills, collect toggles, glass-pill hover fill.
- **Mist / Mist Soft** (mist, mist-soft): scrollbar, inactive marks, portrait and plate backgrounds.
- **Body Ink** (body-ink): long lists and project prose.
- **Secondary Gray** (secondary): metadata, captions, ledes; clears 4.5:1 on soft white.
- **Muted Gray** (muted): arrows and disabled text only.
- **Rule** (rule): card borders and hairlines. Glass edges use charcoal at 14% (glass-line).

### Named Rules
**The Light-Not-Ink Rule.** Wavelength colours appear as light: the fan, gem glass and pools, header washes, burst floods, 14-22% tints on chips and question cards, a 3px inset top edge on the gem card. Text is never set in a light colour, and no button is filled with one.

**The Ink-on-White Rule.** A dimension mark that must read on white (the small triangle) uses the -ink step; on a charcoal pill it switches to the light colour.

## Typography

**Display Font:** Unbounded Variable, 500-600 (300 for the emphasised clause)
**Body Font:** Manrope Variable
**Label/Mono Font:** JetBrains Mono Variable

**Character:** A wide, chunky geometric display face with tight tracking (gem/game energy), against a soft rounded grotesque. The turn in a phrase drops to weight 300 in the secondary colour ("into intelligence."). Unbounded has no italic: never set it italic.

### Hierarchy
- **Display** (400, clamp 2.6-5.2rem, 0.95): hero title, two masked lines. The about name (to 8.4rem, 0.88) and contact title (to 7.4rem, 0.9) are larger, with an indented second line.
- **Headline** (400, clamp 2.8-5.6rem, 1.02): section titles, one phrase with a light-weight clause.
- **Title** (400, 1.45-2.2rem, 1.05-1.08): card, question, timeline, award and gem-card headings; project section heads (2-2.9rem).
- **Band** (Unbounded 500, clamp 0.95-1.6rem, white with a soft charcoal text-shadow): the four selections written on the spectrum fan.
- **Big figures** (display 600, 2.1-4.6rem): stat tiles, gem-card metric, project hero metric.
- **Body** (400, 1.0625rem, 1.62): prose capped at 34-64ch.
- **Label** (500, 0.82-0.93rem): pills, filters, chips, summaries. Sentence case.
- **Measure** (mono 400, 0.8125rem, tabular): periods, years, counts, list metrics. Results are never mono: they are outcome cards (display 600 number, plain-language label, "was X" for the starting point).

### Named Rules
**The Wide-Headings Rule.** Every heading is Unbounded at 500-600; emphasis is a 300-weight clause in the secondary colour, never italic. Unbounded runs about 1.5x wider than a text face, so size headings down rather than letting them wrap into images.

**The Measured-Mono Rule.** Mono only for dated or measured values. Headline numbers that sell a result are set in the display face.

**The Print-Stays-Light Rule.** PDFs use the same base tokens and faces but never the dark theme: print.html loads no theme script. Project slides take their own palette instead.

**The Pegboard Rule.** Every PDF page sits on a pegboard (6 mm dot grid) with a faded photo on the right half, masked by a left-to-right gradient: the prism photo on general pages, the project's own photo (or its demo still) on project pages. These photos are decoration, never evidence. No footers or page numbers. The cover is a pegboard with "Portfolio ’26" centred, two role tags in selection boxes with corner handles, a cursor, a blue name pill, a polaroid portrait and brand-logo stickers (white rounded tile, white outline ring, drop shadow, slight rotation) scattered around a dashed cable. About is general (intro, study, location, contact) and carries the toolkit as logo chips; there is no separate Capabilities page.

**The Recruiter-Scan Rule.** A project slide reads in the order a screener scans: award and role chips, title, one-line subtitle, "The problem" and "What I did" in a sentence each, at most three outcome cards (the first filled with the project accent), the workflow as numbered step chips, then the stack. No dumbbells, axes or hairline tables for results. The visual column shows real evidence: device mockups for live apps (SENTRA, Jelajah Kebun, MAPAN), a still of the project's live demo captured by `scripts/capture-print-assets.mjs`, and real deck slides or figures as thumbnails. Every demo still is captioned with what it is drawn from.

## Layout

A 1320px wrap with a fluid gutter. The stage is full-bleed at 100svh (min 560px); the hero copy sits bottom-left, the crystal at about 27% / 40% after it opens. Sections pad clamp(5-8.5rem). Grids are auto-fill cards with a 1rem gap (questions 22rem, awards 17rem, no-WebGL gems 15rem); capabilities run four columns, two under 1080px and one under 760px. About and contact are asymmetric splits (7/5, 6/5). The projects field is a full-width canvas (clamp(560px, 86vh, 900px)).

The header is three floating pieces: brand pill left, nav pill group and a charcoal Portfolio PDF pill right. It hides during the intro.

Project pages: a two-column top (title and facts, tilted image plate) from 1100px, then a 12rem sticky pill TOC beside a 54rem column, hidden under 860px. Breakpoints: 1100, 1080, 960 (nav collapses to a glass sheet; splits stack), 860, 760.

## Elevation & Depth

Depth comes from the 3D scenes, glass blur and a few soft shadows on lifted objects. Pills and cards are flat at rest; they lift through transform, not shadow.

### Shadow Vocabulary
- **Gem card** (`0 24px 48px -24px rgba(35,38,45,0.45)` plus `inset 0 3px 0` in the project light): the hover overview over the field.
- **Certificate lift** (`0 20px 40px -24px rgba(35,38,45,0.5)`): award certificate on hover.
- **Project plate** (`0 40px 80px -50px rgba(35,38,45,0.55)`): lead image on project pages.
- **Print page** (`0 6px 30px rgba(35,38,45,0.25)`): on-screen PDF preview only.

### Named Rules
**The Glass-Floats Rule.** Anything floating over a scene (header pills, intro cue, field hint, gem card, mobile nav sheet) is glass: white at 62-90% with a 12-16px backdrop blur and a hairline edge.

## Shapes

Round and soft. Pills (999px) for every button, filter, chip, nav link, summary and tag; 1.4rem for cards and the gem card; 1.6rem for question, capability and pager cards; 1.2rem for certificates and evidence; 2rem for the portrait and project plates (1.4rem on mobile). The triangle survives as the small dimension mark and brand glyph. The no-WebGL gem is a CSS hexagonal crystal (clip-path) with a white-to-light gradient. Burst sparks are four-point stars.

## Components

### Buttons
- **Shape:** pill (999px), 2.6rem tall, 1px glass-line border.
- **Glass (default):** translucent white with 12px blur; hover fills paper.
- **Primary:** charcoal fill, paper text; hover charcoal-hover.
- **Ghost:** transparent, no blur.
- **Motion:** hover lifts 2px and scales 1.04 on the spring; press scales 0.96 in 0.1s. Focus is a 2px charcoal outline at 3px offset.

### Chips
- **Skill and tech chips:** pill, 14-16% light tint over paper with a 40% light border; hover pops 1.06.
- **Filter pills:** paper with a triangle mark; active is charcoal with the mark switched to the light colour.

### Cards / Containers
- **Style:** paper, 1px rule border, rounded 1.4-1.6rem, padding 1.2-1.6rem. Question cards carry a 22% light wash at the top. Hovered link cards tilt (translateY -4px, rotate -1deg, scale 1.02).

### Navigation
Brand pill (700, 0.2em tracking) with the triangle glyph; nav links in one glass pill, each link a pill that fills paper and pops on hover; Portfolio PDF is a charcoal pill with a mono count badge. Below 960px a round glass toggle opens a 1.6rem glass sheet that springs from the top right.

### Hero sequence (signature)
The crystal idles with a slow spin, bob and pointer tilt, under a display line and a "Tap the crystal" glass cue. A click (or Enter) makes it tremble (about 0.95s), draws a white beam in from the left edge, flashes, slides the crystal left on a back-ease, and opens a shader spectrum fan (cyan through magenta, pink and orange to warm white). The four bands are written on the fan in Unbounded and pop in staggered; hovering one brightens its band of light and underlines it. Skip intro and Escape jump to the end; Replay restarts. The intro plays once per browser.

### Colour burst (signature)
Crossing views (a band to projects, a gem to its page) floods the screen from the click point in that area's light: a radial white-to-light gradient revealed by clip-path circle (0.6s), plus 22 four-point star sparks. It fades out on the next view, and on arrival at another page.

### Gem field (signature)
Projects are faceted WebGL crystals floating over soft colour pools, with occasional star sparkles on facet corners. They spring in when the field enters view, bob and spin; filtered-out gems shrink to 45% and sink back. Hover or focus grows a gem 1.22x and shows the glass gem card (dimension marks, year, display title, subtitle, display metric, "Open" tag). Real links sit over every gem, so tab focus works; on touch the first tap shows the card and the second opens it. Without WebGL the field is replaced by a grid of paper cards with CSS gems.

### Pop-in
Content marked for pop-in springs up from 28px and scale 0.92 when it scrolls into view, staggered 70ms by index; heading lines rise out of a 2deg tilt.

## Do's and Don'ts

### Do:
- **Do** set headings in Unbounded 500-600 with one 300-weight clause; never italicise Unbounded.
- **Do** make every control a pill (999px) and every container a rounded card (1.2-2rem).
- **Do** use the spring (cubic-bezier(0.34, 1.56, 0.64, 1)) for hover, entrance and pop; use the plain ease for opacity.
- **Do** give every motion a reduced-motion path: the hero opens already revealed and still, gems stop bobbing, pops and converging shards show at rest, the burst is skipped.
- **Do** caption every generated image as generated and illustrative ("Illustrative image, generated." on the web, "Generated illustration" in print); evidence images come only from the author's own assets.
- **Do** show only measured, reported metrics; leave a metric out rather than estimate it.

### Don't:
- **Don't** set text in a wavelength light colour or fill a button with one.
- **Don't** add a legend or chip row to the spectrum fan; the bands are the labels.
- **Don't** use square corners (2-3px) for new web controls.
- **Don't** add a dark theme or dark hero.
- **Don't** publish the phone number; contact is email and profile links.

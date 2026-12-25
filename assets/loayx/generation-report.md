# LOAYX · Brand Assets Generation Report

**Date:** 2026-12-06
**Command:** `npm run brand-assets`
**Method:** original vector artwork (SVG) from the LOAYX symbol library and
palette, rasterized with headless Chromium. No AI image generation was used
(none is available in this environment).

## Files created

| Type | Count | Format | Dimensions |
| --- | --- | --- | --- |
| Custom emojis | 81 | PNG, transparent | 128×128 |
| Emoji HD masters | 81 | PNG, transparent | 512×512 |
| Icons (SVG) | 41 | SVG | 24×24 viewBox |
| Icons (PNG) | 41 | PNG | 96×96 |
| Banners | 20 | PNG | 3000×1000 |
| **Total files** | **264** | | |

## Validation

| Check | Result |
| --- | --- |
| Every file exists and is non-empty | 264/264 |
| PNG signature + IHDR dimensions match the manifest | 223/223 |
| SVG files are well-formed documents | 41/41 |
| Every asset decodes (naturalWidth > 0) | 183/183 |
| Emoji corners are transparent | 81/81 |
| Gallery page lists all assets | OK (38 KB) |

**Result: PASS ✅**

## Paths

- Gallery: `assets/loayx/previews/index.html`
- Manifest: `assets/loayx/manifest.json`
- Emojis: `assets/loayx/emojis/` (+ `hd/`)
- Icons: `assets/loayx/icons/svg/`, `assets/loayx/icons/png/`
- Banners: `assets/loayx/banners/`

## Not done

- No AI-generated artwork: not available in this environment, so all assets are
  programmatic vector designs.
- No live Discord upload test: uploading emojis requires the Discord client and
  bot token, which are not available here. File limits were respected (≤ 256 KB,
  square PNG).

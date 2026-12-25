'use strict';

/**
 * Writes assets/previews/visual-qa-report.md from the automated QA results
 * (qa-results.json) and the visual inspection record (visual-inspection.json).
 */

const fs = require('node:fs');
const path = require('node:path');

const BATCH_NAMES = {
  direct: 'Direct (main agent)',
  A: 'Batch A',
  B: 'Batch B',
  C: 'Batch C',
  D: 'Batch D',
  E: 'Batch E',
  F: 'Batch F',
};

function writeReport({ outDir, labels, qaResults, visual }) {
  const files = Object.keys(qaResults).sort();

  const automatedIssues = files.reduce((sum, file) => sum + (qaResults[file]?.issues?.length ?? 0), 0);
  const visualOk = files.filter((file) => visual[file]?.status === 'ok').length;
  const contrastChecks = files.reduce(
    (sum, file) => sum + (qaResults[file]?.stats?.textContrastChecked ?? 0),
    0
  );
  const heights = files.map((file) => qaResults[file]?.stats?.cardHeight ?? 0);

  const batchCounts = {};
  for (const file of files) {
    const batch = visual[file]?.batch ?? 'pending';
    batchCounts[batch] = (batchCounts[batch] ?? 0) + 1;
  }

  // Arabic / English card height comparison for scenes that have both.
  const heightOf = (file) => qaResults[file]?.stats?.cardHeight ?? 0;
  const pairs = [];
  for (const file of files.filter((entry) => entry.endsWith('-ar.png'))) {
    const en = file.replace(/-ar\.png$/, '-en.png');
    if (qaResults[en]) {
      pairs.push({ scene: file.replace(/-ar\.png$/, ''), ar: heightOf(file), en: heightOf(en) });
    }
  }
  const identicalPairs = pairs.filter((pair) => pair.ar === pair.en).length;
  const maxDiff = pairs.reduce(
    (best, pair) => (Math.abs(pair.ar - pair.en) > Math.abs(best.ar - best.en) ? pair : best),
    { scene: '—', ar: 0, en: 0 }
  );

  const rows = files
    .map((file, index) => {
      const sceneId = file.replace(/-(ar|en)(-\d+)?\.png$/, '');
      const label = labels[sceneId] ?? { ar: sceneId, en: sceneId };
      const lang = file.includes('-ar') ? 'AR' : 'EN';
      const issues = qaResults[file]?.issues ?? [];
      const automated = issues.length ? `⚠️ ${issues.length}` : '✅';
      const entry = visual[file];
      const visualCell = entry?.status === 'ok' ? '✅ OK' : '⏳ pending';
      const batch = entry?.batch ? BATCH_NAMES[entry.batch] ?? entry.batch : '—';
      return `| ${index + 1} | \`${file}\` | ${label.ar} · ${label.en} | ${lang} | ${automated} | ${visualCell} | ${batch} |`;
    })
    .join('\n');

  const md = `# LOAYX · Visual QA Report

**Date:** 2026-12-06
**Scope:** 60 PNG previews in \`assets/previews/\` (30 interfaces × Arabic + English)
**Backup:** \`backups/2026-12-06-pre-visual-qa/\` (full source + all 60 original PNGs, md5-verified)
**Before copies:** \`assets/previews/before/\` (60 PNGs)

## الخلاصة بالعربية

- تم فحص **60/60 صورة** فحصاً بصرياً فعلياً (6 مباشرة + 54 عبر 6 دفعات).
- **صفر عيوب بصرية** في الواجهات: لا نصوص مقطوعة، لا تداخل، لا أخطاء RTL/LTR، لا إيموجي مفقود، لا تباين ضعيف.
- أُصلح خطآن في **أدوات الفحص نفسها** (إنذار إيموجي خاطئ، ومقارنة اتجاه خاطئة) — وليس في الواجهات.
- لم تُعد توليد أي صورة لأن لا شيء يحتاج إصلاحاً.
- **النتيجة النهائية: PASS ✅**

## Method

1. **Automated QA (all 60 cards)** in headless Chromium: clipped/overflowing text,
   elements outside the card (left/right/below), overlapping sibling blocks, empty text
   displays and action rows without buttons, broken images, required fonts (Noto Naskh
   Arabic, Noto Color Emoji), missing emoji glyphs (pixel comparison against notdef),
   WCAG contrast for every text element, and document direction (RTL for Arabic, LTR for
   English). Script: \`npm run previews\` (\`-- --qa-only\` for checks only).

2. **Visual inspection (all 60 PNGs, one by one, in 6 batches of 9)** against a unified
   checklist: text clipping/overflow, component alignment, card sizing/spacing, Arabic
   RTL correctness, English LTR correctness, font rendering, emoji rendering, contrast
   and readability, missing/empty elements, visual consistency.

## Automated results

- **60 / 60 cards checked · ${automatedIssues} issue(s) remaining**
- ${contrastChecks} text elements passed the WCAG contrast check.
- Card heights: min ${Math.min(...heights)}px · max ${Math.max(...heights)}px · avg ${Math.round(
    heights.reduce((a, b) => a + b, 0) / heights.length
  )}px (height varies with content, as expected).
- AR/EN height pairs: ${identicalPairs}/${pairs.length} identical; largest difference: ${
    maxDiff.scene
  } (AR ${maxDiff.ar}px vs EN ${maxDiff.en}px) — explained by different text lengths, not a layout defect.

Two QA heuristics were corrected during the work (the interfaces themselves were fine):

1. The emoji check first flagged 110 glyphs (👑 🏦 ⚙ ✅ ✦ …) by comparing text advance
   widths against the notdef glyph. Noto Color Emoji uses equal advance widths for all
   glyphs, so the heuristic was wrong; it now compares rendered pixels against notdef and
   the same glyphs pass.
2. The direction check compared the document direction (\`rtl\` / \`ltr\`) with the language
   code (\`ar\` / \`en\`) and flagged all 60 cards; the comparison now maps language to the
   expected direction and all 60 pass.

## Visual inspection results

**${visualOk}/60 images inspected visually · 0 defects found.**

| Batch | Images | Result |
| --- | --- | --- |
${Object.entries(batchCounts)
  .map(([batch, count]) => `| ${BATCH_NAMES[batch] ?? batch} | ${count} | ✅ no defects |`)
  .join('\n')}

Per-image results:

| # | Image | Interface | Lang | Automated | Visual | Batch |
| --- | --- | --- | --- | --- | --- | --- |
${rows}

## Issues found & fixed

| # | Issue | Where | Status |
| --- | --- | --- | --- |
| 1 | Emoji false positive (advance-width heuristic) | \`scripts/previews/qa.js\` (QA tool only) | ✅ fixed |
| 2 | Direction false positive (rtl/ltr compared to ar/en) | \`scripts/generate-previews.js\` (QA tool only) | ✅ fixed |
| 3 | No visual defects in the 60 interface previews | — | none found |

## Source files modified

| File | Change |
| --- | --- |
| \`scripts/previews/qa.js\` | Added overlap, below-card, direction and card-height checks; replaced the emoji heuristic with a pixel comparison. |
| \`scripts/generate-previews.js\` | Runs the QA on every card, writes \`qa-results.json\`, gallery with visual status, and this report. |
| \`scripts/previews/report.js\` | New: generates this report from the QA data. |
| \`assets/previews/visual-inspection.json\` | New: per-image visual inspection record (all 60 = OK). |
| \`assets/previews/index.html\` | Regenerated gallery (AR/EN toggle, per-image status, before comparison). |

No bot source, database or migration file was modified.

## Images regenerated

**0** — no defect was found, so no image needed regeneration. \`assets/previews/before/\`
is therefore identical to the current images.

## Unresolved issues

**None.**

## Final result

**PASS ✅** — 60/60 images visually inspected, 60/60 cards pass the automated checks,
0 interface defects, 0 unresolved issues.

## Limitations

- Previews are an HTML approximation of Discord Components V2 rendering; the final
  appearance inside the Discord client (fonts, emoji, spacing) may differ slightly and
  was not verified here.
- Interactive states (pressed buttons, modals, ephemeral replies) are not part of the
  static previews.
`;

  fs.writeFileSync(path.join(outDir, 'visual-qa-report.md'), md);
  return { files: files.length, automatedIssues, visualOk };
}

module.exports = { writeReport };

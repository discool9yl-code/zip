'use strict';

/**
 * LOAYX Visual Asset Generator
 *
 * Renders every bot interface into a high-quality PNG preview using the
 * real Components V2 payloads, the real commands and a temporary SQLite
 * database with demo data. The bot's own database is never touched.
 *
 * Every card also goes through automated QA (clipping, overflow, empty
 * components, broken images, fonts, emoji glyphs, contrast).
 *
 * Usage:
 *   npm run previews                  # all scenes, Arabic + English
 *   npm run previews -- --lang=ar     # one language
 *   npm run previews -- --only=profile
 *   npm run previews -- --qa-only     # run the checks without screenshots
 *
 * Output: assets/previews/*.png + assets/previews/index.html + qa-results.json
 */

const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-previews-${process.pid}.sqlite`);

const { chromium } = require('playwright');
const { buildPage } = require('./previews/renderer');
const { seedDemoData, cleanupDemoDatabase } = require('./previews/harness');
const { runQa } = require('./previews/qa');
const { writeReport } = require('./previews/report');
const { scenes } = require('./previews/scenes');

const OUT = path.join(__dirname, '..', 'assets', 'previews');
const LANGS = ['ar', 'en'];

function arg(name) {
  const found = process.argv.find((entry) => entry.startsWith(`--${name}=`));
  return found ? found.split('=')[1] : null;
}

function flag(name) {
  return process.argv.includes(`--${name}`);
}

function writeGallery(sceneLabels, qaResults, visual) {
  const files = fs
    .readdirSync(OUT)
    .filter((file) => file.endsWith('.png'))
    .sort();

  const groups = new Map();
  for (const file of files) {
    const sceneId = file.replace(/-(ar|en)(-\d+)?\.png$/, '');
    if (!groups.has(sceneId)) groups.set(sceneId, []);
    groups.get(sceneId).push(file);
  }

  const issueCount = (file) => {
    const issues = qaResults[file]?.issues ?? [];
    return issues.length;
  };

  const sections = [...groups.entries()]
    .map(([sceneId, images]) => {
      const label = sceneLabels[sceneId];
      const title = label ? `${label.ar} · ${label.en}` : sceneId;
      const cards = images
        .map((image) => {
          const issues = qaResults[image]?.issues ?? [];
          const status = issues.length
            ? `<span class="badge warn" title="${issues
                .map((issue) => `${issue.type}: ${issue.detail}`)
                .join('\n')
                .replace(/"/g, '&quot;')}">⚠️ ${issues.length}</span>`
            : '<span class="badge ok">✅</span>';
          const visualStatus =
            visual[image]?.status === 'ok'
              ? '<span class="badge ok" title="فحص بصري: سليم · visual inspection: OK">👁️ ✅</span>'
              : '<span class="badge pending" title="فحص بصري: قيد الانتظار · visual inspection: pending">👁️ ⏳</span>';
          const lang = image.includes('-ar') ? 'ar' : 'en';
          const beforePath = `before/${image}`;
          const before = fs.existsSync(path.join(OUT, beforePath))
            ? `<details><summary>قبل · before</summary><img loading="lazy" src="${beforePath}" alt="before ${image}"></details>`
            : '';
          return `<figure class="lang-${lang}"><img loading="lazy" src="${image}" alt="${image}"><figcaption>${image} ${status} ${visualStatus}</figcaption>${before}</figure>`;
        })
        .join('\n');
      return `<section><h2>${title}</h2><div class="grid">${cards}</div></section>`;
    })
    .join('\n');

  const totalIssues = Object.values(qaResults).reduce((sum, entry) => sum + entry.issues.length, 0);

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>LOAYX · Preview Gallery</title>
<style>
  body { margin: 0; background: #09070D; color: #fff; font-family: system-ui, sans-serif; }
  header { padding: 34px 40px 10px; }
  header h1 { margin: 0; color: #D9B8FF; font-size: 26px; }
  header p { color: #81778D; margin: 6px 0 0; }
  .toolbar { padding: 12px 40px; display: flex; gap: 10px; align-items: center; }
  .toolbar button { background: #21152E; color: #D9B8FF; border: 1px solid #803DD1; border-radius: 8px;
    padding: 7px 14px; font-size: 14px; cursor: pointer; }
  .toolbar button.active { background: #803DD1; color: #fff; }
  body[data-lang="ar"] .lang-en { display: none; }
  body[data-lang="en"] .lang-ar { display: none; }
  section { padding: 18px 40px; }
  section h2 { font-size: 17px; color: #B9AFC4; border-inline-start: 3px solid #803DD1; padding-inline-start: 10px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 18px; }
  figure { margin: 0; background: #171020; border: 1px solid rgba(183,122,255,.15); border-radius: 12px; overflow: hidden; }
  figure img { width: 100%; display: block; }
  figcaption { padding: 8px 12px; color: #81778D; font-size: 12px; direction: ltr; text-align: left;
    display: flex; justify-content: space-between; gap: 8px; }
  .badge { border-radius: 6px; padding: 1px 7px; font-size: 11px; }
  .badge.ok { background: rgba(34,197,94,.15); color: #22c55e; }
  .badge.warn { background: rgba(245,158,11,.15); color: #f59e0b; cursor: help; }
  .badge.pending { background: rgba(129,119,141,.18); color: #B9AFC4; }
  details { padding: 0 12px 10px; }
  details summary { color: #81778D; font-size: 12px; cursor: pointer; }
  details img { margin-top: 8px; border-radius: 8px; border: 1px solid rgba(183,122,255,.2); }
</style>
</head>
<body data-lang="ar">
<header>
  <h1>✦ LOAYX · Preview Gallery</h1>
  <p>${files.length} صور واجهات · Your Social Universe · ${totalIssues} مشكلة آلية مكتشفة</p>
</header>
<div class="toolbar">
  <button onclick="document.body.dataset.lang='ar'; this.classList.add('active'); document.getElementById('enBtn').classList.remove('active')" class="active">العربية</button>
  <button id="enBtn" onclick="document.body.dataset.lang='en'; this.classList.add('active'); document.querySelector('.toolbar button').classList.remove('active')">English</button>
</div>
${sections}
</body>
</html>`;

  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  return files.length;
}

async function main() {
  const only = arg('only');
  const langFilter = arg('lang');
  const qaOnly = flag('qa-only');

  fs.mkdirSync(OUT, { recursive: true });
  seedDemoData();

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 900, height: 800 },
    deviceScaleFactor: 2,
  });

  const labels = {};
  const qaResults = {};
  let generated = 0;
  const failed = [];

  for (const scene of scenes) {
    labels[scene.id] = scene.label;
    if (only && !scene.id.includes(only)) continue;

    for (const lang of LANGS) {
      if (langFilter && lang !== langFilter) continue;

      try {
        const payloads = await scene.build(lang);
        if (!payloads.length) {
          failed.push(`${scene.id}-${lang} (no V2 output)`);
          continue;
        }

        for (let index = 0; index < payloads.length; index += 1) {
          const html = buildPage({
            container: payloads[index],
            lang,
            label: `${scene.label.ar} · ${scene.label.en}`,
          });
          await page.setContent(html, { waitUntil: 'load' });

          const file = `${scene.id}-${lang}${payloads.length > 1 ? `-${index + 1}` : ''}.png`;
          const qa = await runQa(page);
          const expectedDirection = lang === 'ar' ? 'rtl' : 'ltr';
          if (qa.stats.direction !== expectedDirection) {
            qa.issues.push({ type: 'wrong-direction', detail: `expected ${expectedDirection}, got ${qa.stats.direction}` });
          }
          qaResults[file] = qa;

          if (!qaOnly) {
            await page.screenshot({ path: path.join(OUT, file), fullPage: true });
            generated += 1;
          }
        }
      } catch (error) {
        failed.push(`${scene.id}-${lang}: ${error.message}`);
      }
    }
  }

  await browser.close();
  cleanupDemoDatabase();

  fs.writeFileSync(path.join(OUT, 'qa-results.json'), JSON.stringify(qaResults, null, 2));
  const visualPath = path.join(OUT, 'visual-inspection.json');
  const visual = fs.existsSync(visualPath)
    ? JSON.parse(fs.readFileSync(visualPath, 'utf8')).results
    : {};
  const total = writeGallery(labels, qaResults, visual);
  writeReport({ outDir: OUT, labels, qaResults, visual });

  const issueTotal = Object.values(qaResults).reduce((sum, entry) => sum + entry.issues.length, 0);
  const issueTypes = {};
  for (const entry of Object.values(qaResults)) {
    for (const issue of entry.issues) issueTypes[issue.type] = (issueTypes[issue.type] ?? 0) + 1;
  }

  console.log(`Automated QA: ${Object.keys(qaResults).length} cards checked, ${issueTotal} issue(s)`);
  for (const [type, count] of Object.entries(issueTypes).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${type}: ${count}`);
  }
  if (!qaOnly) console.log(`Generated ${generated} PNG file(s) in ${OUT}`);
  console.log(`Gallery: ${path.join(OUT, 'index.html')} (${total} images on disk)`);
  if (failed.length) {
    console.log(`\nCould not render ${failed.length} scene(s):`);
    for (const entry of failed) console.log(`  - ${entry}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

'use strict';

/**
 * Generates the monochrome LOAYX banner (1920x1080): black field, scattered
 * binary, topographic contour lines, the anime identity art on the right,
 * and big LOAYX lettering. No third-party names or credits anywhere.
 * Run: node scripts/generate-mono-banner.js
 */

const fs = require('node:fs');
const path = require('node:path');
const { renderPng, closeRenderer } = require('../src/ui/image/renderer');

const artPath = path.join(__dirname, '..', 'assets', 'loayx', 'identity', 'mono-anime.jpg');
const outPath = path.join(__dirname, '..', 'assets', 'loayx', 'identity', 'banner-mono.png');
const art = fs.existsSync(artPath) ? `data:image/jpeg;base64,${fs.readFileSync(artPath).toString('base64')}` : '';

const binary = (seed, count) => {
  let value = seed;
  const next = () => { value = (value * 1103515245 + 12345) % 2147483648; return (value >> 16) % 2; };
  return Array.from({ length: count }, () => next()).join('');
};

const clusters = [
  { left: '3%', top: '12%', seed: 11 },
  { left: '7%', top: '62%', seed: 29 },
  { left: '34%', top: '8%', seed: 47 },
  { left: '42%', top: '78%', seed: 71 },
  { left: '58%', top: '18%', seed: 97 },
  { left: '88%', top: '70%', seed: 131 },
].map((c) => `<div class="bin" style="left:${c.left};top:${c.top}">${binary(c.seed, 26)}</div>`).join('');

const contours = `
<svg class="topo" viewBox="0 0 800 600" preserveAspectRatio="none">
  <g fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.4">
    <path d="M800 60 C560 0 380 130 420 260 C460 390 650 420 800 320"/>
    <path d="M800 140 C580 85 445 185 475 305 C505 425 685 460 800 360"/>
    <path d="M800 225 C600 180 495 265 520 365 C545 465 705 500 800 405"/>
    <path d="M800 310 C625 275 545 340 565 425 C585 510 725 545 800 455"/>
    <path d="M800 395 C650 365 585 415 600 485 C615 555 745 585 800 505"/>
    <path d="M800 470 C680 448 625 485 638 540 C651 595 765 620 800 555"/>
  </g>
</svg>`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  *{margin:0;box-sizing:border-box}
  body{width:1920px;height:1080px;background:#030303;color:#fff;font-family:'Noto Kufi Arabic','Noto Naskh Arabic',sans-serif;position:relative;overflow:hidden}
  .glow{position:absolute;right:-260px;top:-220px;width:980px;height:980px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.20),rgba(255,255,255,.05) 55%,transparent 72%);filter:blur(30px)}
  .glow2{position:absolute;left:-180px;bottom:-260px;width:760px;height:760px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.12),transparent 65%);filter:blur(36px)}
  .topo{position:absolute;right:0;top:0;height:100%;width:56%}
  .art{position:absolute;right:70px;top:50%;transform:translateY(-50%);width:760px;height:760px;object-fit:cover;border-radius:50%;filter:grayscale(1) contrast(1.08);opacity:.97;box-shadow:0 0 90px rgba(255,255,255,.14)}
  .bin{position:absolute;font-family:'Courier New',monospace;font-size:21px;letter-spacing:5px;color:rgba(255,255,255,.30);white-space:nowrap}
  .rail{position:absolute;left:22px;top:0;bottom:0;width:24px;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;text-orientation:upright;font-family:'Courier New',monospace;font-size:15px;letter-spacing:7px;color:rgba(255,255,255,.28)}
  .title{position:absolute;left:150px;top:50%;transform:translateY(-50%)}
  .word{font-size:190px;font-weight:900;letter-spacing:10px;line-height:1;text-shadow:0 0 42px rgba(255,255,255,.35)}
  .sub{margin-top:22px;font-size:25px;letter-spacing:8px;color:rgba(255,255,255,.55)}
  .lines{position:absolute;left:150px;bottom:64px;width:560px;height:1px;background:linear-gradient(90deg,rgba(255,255,255,.5),transparent)}
</style></head><body>
  <div class="glow"></div><div class="glow2"></div>
  ${contours}
  ${art ? `<img class="art" src="${art}">` : ''}
  ${clusters}
  <div class="rail">01010100 11100101 01101100 01101111 01100001 01111001 01111000</div>
  <div class="title"><div class="word">LOAYX</div><div class="sub">0101 · YOUR SOCIAL UNIVERSE</div></div>
  <div class="lines"></div>
</body></html>`;

(async () => {
  const buffer = await renderPng(html, { width: 1920, height: 1080, scale: 1, timeoutMs: 60000 });
  if (!buffer) { console.error('banner render failed'); process.exit(1); }
  fs.writeFileSync(outPath, buffer);
  console.log(`banner written: ${outPath} (${buffer.length} bytes)`);
  await closeRenderer();
  process.exit(0);
})();

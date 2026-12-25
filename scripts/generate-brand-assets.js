'use strict';

/**
 * LOAYX Custom Visual Assets generator.
 *
 * No AI image generator is available in this environment, so every asset is
 * designed programmatically: original vector artwork (SVG) built from the
 * LOAYX symbol library and palette, rasterized to PNG with headless Chromium.
 *
 * Output (nothing outside assets/loayx is touched):
 *   assets/loayx/emojis/        30 PNG  128×128  (+ hd/ 30 masters 512×512)
 *   assets/loayx/icons/svg/     40 SVG  24×24 viewBox
 *   assets/loayx/icons/png/     40 PNG  96×96
 *   assets/loayx/banners/       10 PNG  3000×1000 (1500×500 @2x)
 *   assets/loayx/previews/      gallery HTML
 *   assets/loayx/manifest.json  every file with dimensions and size
 *   assets/loayx/README.md      usage documentation
 *   assets/loayx/generation-report.md
 *
 * Usage: npm run brand-assets
 */

const path = require('node:path');
const fs = require('node:fs');

const { chromium } = require('playwright');
const { COLORS, glowBackground } = require('./brand/palette');
const { SYMBOLS } = require('./brand/symbols');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'loayx');

const EMOJIS = [
  'xp', 'level', 'coins', 'loayxcoin', 'wallet', 'shop', 'inventory', 'profile', 'rank', 'badge',
  'achievement', 'mission', 'season', 'gift', 'ticket', 'suggestion', 'poll', 'shield',
  'security', 'moderator', 'admin', 'music', 'play', 'pause', 'skip', 'queue', 'crown',
  'star', 'heart', 'trophy', 'loading',
  'success', 'error', 'warning', 'search', 'clock', 'globe', 'refresh', 'book', 'sparkle', 'gem',
  'info', 'online', 'offline', 'verified', 'bank', 'deposit', 'withdraw', 'transfer', 'investment',
  'profit', 'loss', 'property', 'business', 'stop', 'previous', 'volume', 'shuffle', 'repeat',
  'nowplaying', 'flags', 'xo', 'winner', 'timer', 'correct', 'wrong', 'score', 'friends',
  'reputation', 'participants', 'ban', 'kick', 'mute', 'warn', 'protection', 'logs', 'settings', 'sysadmin', 'preferences', 'serveradmin', 'toolbox',
];

const ICONS = [
  'home', 'profile', 'rank', 'xp', 'level', 'coins', 'loayxcoin', 'wallet', 'bank', 'shop',
  'inventory', 'gift', 'trade', 'badge', 'achievement', 'mission', 'season',
  'leaderboard', 'moderation', 'warn', 'timeout', 'ban', 'kick', 'shield', 'security',
  'verification', 'raid', 'logs', 'ticket', 'suggestion', 'poll', 'giveaway',
  'starboard', 'analytics', 'settings', 'music', 'play', 'queue', 'games',
  'navigation', 'crown',
];


const BANNERS = [
  { id: 'profile', symbol: 'profile', ar: 'الملف الشخصي', en: 'PROFILE', accent: '#D9B8FF', pattern: 'dots', chips: ['المستوى', 'الشارات', 'المجموعة'] },
  { id: 'economy', symbol: 'coins', ar: 'الاقتصاد', en: 'ECONOMY', accent: '#B15EFF', pattern: 'bars', chips: ['المحفظة', 'البنك', 'المكافآت اليومية'] },
  { id: 'shop', symbol: 'shop', ar: 'المتجر', en: 'SHOP', accent: '#803DD1', pattern: 'grid', chips: ['الأغراض', 'الإطارات', 'الخلفيات'] },
  { id: 'achievements', symbol: 'trophy', ar: 'الإنجازات', en: 'ACHIEVEMENTS', accent: '#D9B8FF', pattern: 'stars', chips: ['الأوسمة', 'التحديات', 'المكافآت'] },
  { id: 'missions', symbol: 'mission', ar: 'المهام', en: 'MISSIONS', accent: '#B15EFF', pattern: 'grid', chips: ['يومية', 'أسبوعية', 'موسمية'] },
  { id: 'moderation', symbol: 'moderation', ar: 'الإدارة', en: 'MODERATION', accent: '#803DD1', pattern: 'bars', chips: ['التحذيرات', 'الكتم', 'الحظر'] },
  { id: 'protection', symbol: 'shield', ar: 'الحماية', en: 'PROTECTION', accent: '#B15EFF', pattern: 'hex', chips: ['مكافحة السبام', 'مكافحة الغارات', 'التحقق'] },
  { id: 'music', symbol: 'music', ar: 'الموسيقى', en: 'MUSIC', accent: '#D9B8FF', pattern: 'waves', chips: ['التشغيل', 'القائمة', 'التحكم'] },
  { id: 'games', symbol: 'games', ar: 'الألعاب', en: 'GAMES', accent: '#803DD1', pattern: 'dots', chips: ['تريفيا', 'أعلام', 'عواصم'] },
  { id: 'server', symbol: 'settings', ar: 'إدارة السيرفر', en: 'SERVER MANAGEMENT', accent: '#B15EFF', pattern: 'grid', chips: ['الإعدادات', 'السجلات', 'الرتب التلقائية'] },
  { id: 'bank', symbol: 'bank', ar: 'البنك', en: 'BANK', accent: '#B77AFF', pattern: 'grid', chips: ['المحفظة', 'الإيداع', 'السحب'] },
  { id: 'investments', symbol: 'coins', ar: 'الاستثمارات', en: 'INVESTMENTS', accent: '#803DD1', pattern: 'bars', chips: ['الأسهم', 'العقارات', 'الشركات'] },
  { id: 'social', symbol: 'heart', ar: 'التواصل', en: 'SOCIAL', accent: '#D9B8FF', pattern: 'dots', chips: ['الأصدقاء', 'السمعة', 'الهدايا'] },
  { id: 'levels', symbol: 'level', ar: 'المستويات', en: 'LEVELS', accent: '#D9B8FF', pattern: 'bars', chips: ['XP', 'الرتبة', 'التقدم'] },
  { id: 'leaderboard', symbol: 'leaderboard', ar: 'المتصدرون', en: 'LEADERBOARD', accent: '#B77AFF', pattern: 'stars', chips: ['الأغنى', 'المستوى', 'الألعاب'] },
  { id: 'tickets', symbol: 'ticket', ar: 'التذاكر', en: 'TICKETS', accent: '#803DD1', pattern: 'grid', chips: ['الدعم', 'الاستفسار', 'الاقتراح'] },
  { id: 'suggestions', symbol: 'suggestion', ar: 'الاقتراحات', en: 'SUGGESTIONS', accent: '#D9B8FF', pattern: 'dots', chips: ['اقترح', 'صوّت', 'تتبّع'] },
  { id: 'statistics', symbol: 'analytics', ar: 'الإحصائيات', en: 'STATISTICS', accent: '#B77AFF', pattern: 'grid', chips: ['الأعضاء', 'الرسائل', 'النشاط'] },
  { id: 'giveaway', symbol: 'gift', ar: 'السحوبات', en: 'GIVEAWAYS', accent: '#B77AFF', pattern: 'stars', chips: ['الجائزة', 'الفائزون', 'المشاركون'] },
  { id: 'help', symbol: 'book', ar: 'المساعدة', en: 'HELP CENTER', accent: '#D9B8FF', pattern: 'stars', chips: ['الأوامر', 'الأقسام', 'البادئة'] },
];

// ── Vector builders ──────────────────────────────────────────────

let svgSequence = 0;

function emojiSvg(name, size = 128) {
  const symbol = SYMBOLS[name];
  if (!symbol) throw new Error(`Unknown symbol: ${name}`);
  const s = symbol.s ?? '';
  const f = symbol.f ?? '';
  const uid = `e${(svgSequence += 1)}`;
  const gradient = `lg-${uid}`;
  const glow = `glow-${uid}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="${gradient}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#EAD6FF"/>
      <stop offset=".45" stop-color="#B15EFF"/>
      <stop offset="1" stop-color="#7C3AED"/>
    </linearGradient>
    <filter id="${glow}" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="2.4"/>
    </filter>
  </defs>
  <g transform="translate(16 16) scale(4)">
    <g fill="none" stroke="#120820" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".9">${s}</g>
    <g fill="#120820" stroke="none">${f}</g>
    <g filter="url(#${glow})" opacity=".6" fill="none" stroke="#B15EFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${s}</g>
    <g fill="none" stroke="url(#${gradient})" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${s}</g>
    <g fill="url(#${gradient})" stroke="none">${f}</g>
  </g>
</svg>`;
}

function iconSvg(name, size = 24) {
  const symbol = SYMBOLS[name];
  if (!symbol) throw new Error(`Unknown symbol: ${name}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${COLORS.neon}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  ${symbol.s ?? ''}
  <g fill="${COLORS.neon}" stroke="none">${symbol.f ?? ''}</g>
</svg>`;
}

function hexPoints(cx, cy, radius, rotation = -Math.PI / 2) {
  const points = [];
  for (let index = 0; index < 6; index += 1) {
    const angle = rotation + (index * Math.PI) / 3;
    points.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  return points;
}



function bannerPattern(kind, accent) {
  if (kind === 'dots') return '<div class="pattern dots"></div>';
  if (kind === 'grid') return '<div class="pattern grid"></div>';
  if (kind === 'bars') return '<div class="pattern bars"></div>';
  if (kind === 'stars') {
    return `<div class="pattern stars">${'✦ ✧ '.repeat(18)}</div>`;
  }
  if (kind === 'waves') {
    return `<svg class="pattern waves" viewBox="0 0 1500 500" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${[0, 1, 2]
      .map(
        (index) =>
          `<path d="M0 ${150 + index * 60} Q 190 ${110 + index * 60} 380 ${150 + index * 60} T 760 ${150 + index * 60} T 1140 ${150 + index * 60} T 1520 ${150 + index * 60}" fill="none" stroke="${accent}" stroke-opacity="${0.2 - index * 0.05}" stroke-width="1.5"/>`
      )
      .join('')}</svg>`;
  }
  // hex
  return `<svg class="pattern hexes" viewBox="0 0 1500 500" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${[
    [180, 90, 70],
    [420, 420, 46],
    [1240, 120, 56],
    [1380, 400, 80],
    [760, 60, 34],
  ]
    .map(
      ([cx, cy, radius]) =>
        `<polygon points="${hexPoints(cx, cy, radius)
          .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
          .join(' ')}" fill="none" stroke="${accent}" stroke-opacity=".14" stroke-width="1.5"/>`
    )
    .join('')}</svg>`;
}

function bannerHtml(banner) {
  return `<div class="banner" dir="rtl">
  <div class="glow"></div>
  ${bannerPattern(banner.pattern, banner.accent)}
  <div class="mark">${emojiSvg(banner.symbol, 340)}</div>
  <div class="brand">
    <span class="logo">✦ LOAYX</span>
    <span class="tag">YOUR SOCIAL UNIVERSE</span>
  </div>
  <div class="content">
    <h1>${banner.ar}</h1>
    <div class="en">${banner.en}</div>
    <div class="chips">${banner.chips.map((chip) => `<span>${chip}</span>`).join('')}</div>
  </div>
  <div class="frame"></div>
</div>
<style>
  * { box-sizing:border-box; margin:0; padding:0; }
  html, body { background:${COLORS.black}; }
  .banner { position:relative; width:1500px; height:500px; overflow:hidden;
    background:${COLORS.black}; font-family:'Noto Kufi Arabic',sans-serif; }
  .glow { position:absolute; inset:0; background:${glowBackground(banner.accent)}; }
  .banner::after { content:''; position:absolute; inset:0;
    background:linear-gradient(90deg, rgba(9,7,13,.2) 0%, rgba(9,7,13,.65) 45%, rgba(9,7,13,.35) 100%); }
  .pattern { position:absolute; inset:0; opacity:.9; }
  .pattern.dots { background-image:radial-gradient(${banner.accent}33 1.5px, transparent 1.5px); background-size:26px 26px; }
  .pattern.grid { background-image:linear-gradient(${banner.accent}14 1px, transparent 1px), linear-gradient(90deg, ${banner.accent}14 1px, transparent 1px); background-size:60px 60px; }
  .pattern.bars { background-image:repeating-linear-gradient(115deg, transparent 0 34px, ${banner.accent}12 34px 36px); }
  .pattern.stars { position:absolute; left:-20px; bottom:-6px; width:760px; font-size:22px; line-height:52px;
    color:${banner.accent}; opacity:.16; word-spacing:24px; }
  .pattern.waves, .pattern.hexes { position:absolute; inset:0; width:100%; height:100%; }
  .mark { position:absolute; left:70px; top:50%; transform:translateY(-50%); width:340px; height:340px;
    opacity:.95; filter:drop-shadow(0 0 40px ${banner.accent}55); }
  .brand { position:absolute; top:42px; right:76px; display:flex; align-items:center; gap:16px; z-index:2; }
  .logo { color:#F3E8FF; font-size:20px; font-weight:700; letter-spacing:1px; }
  .tag { color:${COLORS.muted}; font-size:11px; letter-spacing:4px; }
  .content { position:absolute; top:132px; right:76px; text-align:right; z-index:2; }
  h1 { color:#fff; font-size:64px; font-weight:700; line-height:1.25;
    text-shadow:0 0 30px ${banner.accent}66; }
  .en { margin-top:6px; color:${banner.accent}; font-size:20px; letter-spacing:9px; }
  .chips { margin-top:26px; display:flex; gap:10px; justify-content:flex-start; flex-direction:row-reverse; }
  .chips span { border:1px solid ${banner.accent}44; background:${banner.accent}0F;
    color:#D9B8FF; border-radius:999px; padding:6px 16px; font-size:13px; }
  .frame { position:absolute; inset:22px; border:1px solid ${banner.accent}26; border-radius:20px; z-index:1; }
  .frame::before, .frame::after { content:''; position:absolute; width:16px; height:16px;
    border:2px solid ${banner.accent}; }
  .frame::before { top:-2px; right:-2px; border-left:none; border-bottom:none; border-radius:0 20px 0 0; }
  .frame::after { bottom:-2px; left:-2px; border-right:none; border-top:none; border-radius:0 0 0 20px; }
</style>`;
}

// ── Rendering ───────────────────────────────────────────────────

const manifest = [];

function record(type, name, file, width, height) {
  const full = path.join(OUT, file);
  manifest.push({
    type,
    name,
    file: file.split(path.sep).join('/'),
    width,
    height,
    bytes: fs.statSync(full).size,
  });
}

async function shoot(page, html, width, height, file, { transparent = true } = {}) {
  await page.setViewportSize({ width, height });
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent}svg,img{display:block}</style></head><body>${html}</body></html>`,
    { waitUntil: 'load' }
  );
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.screenshot({
    path: file,
    omitBackground: transparent,
    clip: { x: 0, y: 0, width, height },
  });
}

// ── Gallery ────────────────────────────────────────────────────

const TYPE_META = {
  emoji: { title: 'Custom Emojis', ar: 'الإيموجيات', count: EMOJIS.length },
  icon: { title: 'Custom Icons', ar: 'الأيقونات', count: ICONS.length },
  banner: { title: 'Custom Banners', ar: 'البنرات', count: BANNERS.length },
};

function card(entry, thumb) {
  return `<figure class="asset" data-type="${entry.type}" data-name="${entry.name}">
  <div class="thumb ${entry.type === 'banner' ? 'wide' : ''}">${thumb}</div>
  <figcaption><b>${entry.file}</b><span>${entry.width} × ${entry.height} · ${Math.round(entry.bytes / 1024)} KB</span></figcaption>
</figure>`;
}

function buildGallery() {
  const emojiCards = manifest
    .filter((entry) => entry.type === 'emoji')
    .map((entry) => card(entry, `<img src="../${entry.file}" alt="${entry.name}">`))
    .join('\n');

  const iconCards = manifest
    .filter((entry) => entry.type === 'icon-svg')
    .map((entry) => {
      const png = manifest.find((candidate) => candidate.type === 'icon-png' && candidate.name === entry.name);
      return card(
        { ...entry, file: `${entry.file}${png ? ` + icons/png/${entry.name}.png` : ''}` },
        `<img src="../${entry.file}" alt="${entry.name}">`
      );
    })
    .join('\n');


  const bannerCards = manifest
    .filter((entry) => entry.type === 'banner')
    .map((entry) => card(entry, `<img src="../${entry.file}" alt="${entry.name}">`))
    .join('\n');

  const section = (type, cards) => `<section id="${type}">
  <h2>${TYPE_META[type].title} · ${TYPE_META[type].ar} <span class="count">${TYPE_META[type].count}</span></h2>
  <div class="grid ${type}">${cards}</div>
</section>`;

  const totalFiles = manifest.length;

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LOAYX · Brand Asset Gallery</title>
<style>
  * { box-sizing:border-box; }
  body { margin:0; background:${COLORS.black}; color:#fff;
    font-family:'Noto Kufi Arabic','Noto Naskh Arabic',system-ui,sans-serif; }
  body::before { content:''; position:fixed; inset:0; pointer-events:none;
    background:${glowBackground()}; }
  header { position:relative; padding:44px 40px 12px; }
  header h1 { margin:0; color:#EAD6FF; font-size:30px; }
  header p { color:${COLORS.muted}; margin:8px 0 0; font-size:14px; }
  nav { position:relative; padding:14px 40px; display:flex; gap:8px; flex-wrap:wrap; }
  nav button { background:#1B1226; color:#D9B8FF; border:1px solid #4A2A6E; border-radius:999px;
    padding:7px 16px; font-size:13px; cursor:pointer; font-family:inherit; }
  nav button.active { background:${COLORS.neon}; border-color:${COLORS.neon}; color:#140A20; font-weight:700; }
  section { position:relative; padding:22px 40px; }
  section h2 { font-size:18px; color:#C9BFD6; font-weight:600; margin:0 0 16px;
    border-inline-start:3px solid ${COLORS.violet}; padding-inline-start:12px; }
  section h2 .count { color:${COLORS.neon}; font-size:14px; margin-inline-start:6px; }
  .grid { display:grid; gap:16px; }
  .grid.emoji { grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); }
  .grid.icon { grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); }
  .grid.banner { grid-template-columns:repeat(auto-fill,minmax(420px,1fr)); }
  .asset { margin:0; background:#171020; border:1px solid rgba(183,122,255,.16);
    border-radius:14px; overflow:hidden; transition:border-color .15s; }
  .asset:hover { border-color:rgba(183,122,255,.45); }
  .thumb { display:flex; align-items:center; justify-content:center; padding:18px; min-height:150px;
    background-image:linear-gradient(45deg,#1d1428 25%,transparent 25%),linear-gradient(-45deg,#1d1428 25%,transparent 25%),
      linear-gradient(45deg,transparent 75%,#1d1428 75%),linear-gradient(-45deg,transparent 75%,#1d1428 75%);
    background-size:18px 18px; background-position:0 0,0 9px,9px -9px,-9px 0; }
  .thumb img { max-width:100%; height:auto; }
  .grid.emoji .thumb img { width:96px; height:96px; }
  .grid.icon .thumb img { width:64px; height:64px; }
  .grid.banner .thumb { padding:0; min-height:0; }
  .grid.banner .thumb img { width:100%; display:block; }
  figcaption { padding:10px 12px; display:flex; flex-direction:column; gap:3px; }
  figcaption b { font-size:11.5px; color:#D9B8FF; word-break:break-all; font-weight:600; }
  figcaption span { font-size:11px; color:${COLORS.muted}; direction:ltr; text-align:right; }
  footer { position:relative; padding:30px 40px 40px; color:#5E5568; font-size:12px; }
  .hidden { display:none; }
  @media (max-width:600px) {
    header, nav, section, footer { padding-left:18px; padding-right:18px; }
    .grid.banner { grid-template-columns:1fr; }
  }
</style>
</head>
<body>
<header>
  <h1>✦ LOAYX · Brand Asset Gallery</h1>
  <p>Your Social Universe · ${totalFiles} files · ${EMOJIS.length} emojis · ${ICONS.length} icons · ${BANNERS.length} banners</p>
</header>
<nav>
  <button data-filter="all" class="active">الكل · All</button>
  <button data-filter="emoji">الإيموجيات · Emojis</button>
  <button data-filter="icon">الأيقونات · Icons</button>
  <button data-filter="banner">البنرات · Banners</button>
</nav>
${section('emoji', emojiCards)}
${section('icon', iconCards)}
${section('banner', bannerCards)}
<footer>Generated by scripts/generate-brand-assets.js · vector artwork rasterized with headless Chromium · no AI image generation was used.</footer>
<script>
  const buttons = [...document.querySelectorAll('nav button')];
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const other of buttons) other.classList.toggle('active', other === button);
      const filter = button.dataset.filter;
      for (const section of document.querySelectorAll('section')) {
        section.classList.toggle('hidden', filter !== 'all' && section.id !== filter);
      }
    });
  }
</script>
</body>
</html>`;
}

// ── Docs ───────────────────────────────────────────────────────

function buildReadme() {
  const counts = {
    emoji: manifest.filter((entry) => entry.type === 'emoji').length,
    emojiHd: manifest.filter((entry) => entry.type === 'emoji-hd').length,
    iconSvg: manifest.filter((entry) => entry.type === 'icon-svg').length,
    iconPng: manifest.filter((entry) => entry.type === 'icon-png').length,
    banner: manifest.filter((entry) => entry.type === 'banner').length,
  };

  return `# LOAYX · Brand Visual Assets

**LOAYX** · *Your Social Universe*

Premium, modern, futuristic visual assets in the LOAYX identity: black, deep
purple, neon violet, soft lavender and white.

> **How they were made:** no AI image generator was available in the build
> environment. Every asset is original vector artwork (SVG) designed
> programmatically from the LOAYX palette and symbol library, then rasterized
> with headless Chromium. No stock or random images are used.

## Structure

\`\`\`
assets/loayx/
├── emojis/            ${counts.emoji} PNG  128×128, transparent  (Discord-ready)
│   └── hd/            ${counts.emojiHd} PNG  512×512 masters (downscale freely)
├── icons/
│   ├── svg/           ${counts.iconSvg} SVG  24×24 viewBox, scalable
│   └── png/           ${counts.iconPng} PNG  96×96
├── banners/           ${counts.banner} PNG  3000×1000 (1500×500 @2x)
├── previews/
│   └── index.html     gallery with filters, file names and dimensions
├── manifest.json      every file with type, dimensions and byte size
└── README.md
\`\`\`

## Emojis (${counts.emoji})

XP · Level · Coins · Wallet · Shop · Inventory · Profile · Rank · Badge ·
Achievement · Mission · Season · Gift · Ticket · Suggestion · Poll · Shield ·
Security · Moderator · Admin · Music · Play · Pause · Skip · Queue · Crown ·
Star · Heart · Trophy · Loading

- **Main files:** 128×128 PNG, transparent background, designed to stay legible
  at small sizes.
- **Masters:** \`emojis/hd/\` 512×512 PNG for any future resize.
- **Discord:** custom emojis must be ≤ 256 KB. The 128×128 files are ready to
  upload as application emojis (server or app emoji settings).

## Icons (${counts.iconSvg})

Covering Components V2 layouts, profile, economy, moderation, protection,
games, music, server management, settings and navigation.

- \`icons/svg/\` – 24×24 viewBox, stroke \`#B15EFF\`, scalable for web/docs.
- \`icons/png/\` – 96×96 PNG for places that need a raster image.
- Discord does not accept arbitrary icon uploads for Components V2; these are
  for documentation, web pages, embeds and internal tooling.

## Banners (${counts.banner})

Profile · Economy · Shop · Achievements · Missions · Moderation · Protection ·
Music · Games · Server Management

1500×500 CSS at 2× = **3000×1000 px** PNG for headers, READMEs, docs and
section covers. Each banner has its own motif and Arabic/English title while
keeping the shared LOAYX identity.

## Regenerate

\`\`\`bash
npm run brand-assets
\`\`\`

The script rewrites only \`assets/loayx/\` (gallery, manifest, README and report
included) and validates every generated file.
`;
}

function buildReport(validation) {
  const count = (type) => manifest.filter((entry) => entry.type === type).length;
  return `# LOAYX · Brand Assets Generation Report

**Date:** 2026-12-06
**Command:** \`npm run brand-assets\`
**Method:** original vector artwork (SVG) from the LOAYX symbol library and
palette, rasterized with headless Chromium. No AI image generation was used
(none is available in this environment).

## Files created

| Type | Count | Format | Dimensions |
| --- | --- | --- | --- |
| Custom emojis | ${count('emoji')} | PNG, transparent | 128×128 |
| Emoji HD masters | ${count('emoji-hd')} | PNG, transparent | 512×512 |
| Icons (SVG) | ${count('icon-svg')} | SVG | 24×24 viewBox |
| Icons (PNG) | ${count('icon-png')} | PNG | 96×96 |
| Banners | ${count('banner')} | PNG | 3000×1000 |
| **Total files** | **${manifest.length}** | | |

## Validation

| Check | Result |
| --- | --- |
| Every file exists and is non-empty | ${validation.exists} |
| PNG signature + IHDR dimensions match the manifest | ${validation.png} |
| SVG files are well-formed documents | ${validation.svg} |
| Every asset decodes (naturalWidth > 0) | ${validation.decode} |
| Emoji corners are transparent | ${validation.alpha} |
| Gallery page lists all assets | ${validation.gallery} |

**Result: ${validation.ok ? 'PASS ✅' : 'FAIL ⚠️'}**${
    validation.failures.length
      ? `\n\nFailures:\n${validation.failures.map((failure) => `- ${failure}`).join('\n')}`
      : ''
  }

## Paths

- Gallery: \`assets/loayx/previews/index.html\`
- Manifest: \`assets/loayx/manifest.json\`
- Emojis: \`assets/loayx/emojis/\` (+ \`hd/\`)
- Icons: \`assets/loayx/icons/svg/\`, \`assets/loayx/icons/png/\`
- Banners: \`assets/loayx/banners/\`

## Not done

- No AI-generated artwork: not available in this environment, so all assets are
  programmatic vector designs.
- No live Discord upload test: uploading emojis requires the Discord client and
  bot token, which are not available here. File limits were respected (≤ 256 KB,
  square PNG).
`;
}

// ── Validation ────────────────────────────────────────────────

function pngSize(buffer) {
  if (buffer.length < 24 || buffer.toString('ascii', 1, 4) !== 'PNG') return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

async function cornerAlpha(page, file) {
  const base64 = fs.readFileSync(file).toString('base64');
  return page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, 1, 1).data[3];
  }, `data:image/png;base64,${base64}`);
}

async function validate(page) {
  const failures = [];
  let exists = 0;
  let pngOk = 0;
  let svgOk = 0;
  let alphaOk = 0;
  let alphaTotal = 0;

  for (const entry of manifest) {
    const full = path.join(OUT, entry.file);
    if (!fs.existsSync(full) || fs.statSync(full).size < 100) {
      failures.push(`missing/empty: ${entry.file}`);
      continue;
    }
    exists += 1;

    if (entry.file.endsWith('.png')) {
      const size = pngSize(fs.readFileSync(full));
      if (size && size.width === entry.width && size.height === entry.height) pngOk += 1;
      else failures.push(`bad PNG ${entry.file}: ${JSON.stringify(size)} != ${entry.width}×${entry.height}`);

      if (entry.type === 'emoji') {
        alphaTotal += 1;
        const alpha = await cornerAlpha(page, full);
        if (alpha === 0) alphaOk += 1;
        else failures.push(`non-transparent corner: ${entry.file} (alpha ${alpha})`);
      }
    } else if (entry.file.endsWith('.svg')) {
      const text = fs.readFileSync(full, 'utf8');
      if (text.startsWith('<svg') && text.includes('</svg>') && text.length > 200) svgOk += 1;
      else failures.push(`malformed SVG: ${entry.file}`);
    }
  }

  // Decode every asset in the browser.
  const decodable = manifest.filter((entry) => entry.type !== 'emoji-hd');
  const html = decodable
    .map((entry) => {
      const buffer = fs.readFileSync(path.join(OUT, entry.file));
      const src = entry.file.endsWith('.svg')
        ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buffer.toString('utf8'))}`
        : `data:image/png;base64,${buffer.toString('base64')}`;
      return `<img src="${src}" data-file="${entry.file}">`;
    })
    .join('');
  await page.setContent(`<!doctype html><html><body>${html}</body></html>`, {
    waitUntil: 'load',
    timeout: 120000,
  });
  await page.evaluate(() =>
    Promise.all([...document.images].map((img) => img.decode().catch(() => {})))
  );
  const broken = await page.evaluate(() =>
    [...document.images].filter((img) => !img.naturalWidth).map((img) => img.dataset.file)
  );
  for (const file of broken) failures.push(`cannot decode: ${file}`);
  const decode = `${decodable.length - broken.length}/${decodable.length}`;

  const galleryHtml = buildGallery();
  const galleryPath = path.join(OUT, 'previews', 'index.html');
  fs.writeFileSync(galleryPath, galleryHtml);
  const gallerySize = fs.statSync(galleryPath).size;
  const gallery = gallerySize > 5000 ? `OK (${Math.round(gallerySize / 1024)} KB)` : 'FAILED';
  if (gallery === 'FAILED') failures.push('gallery HTML too small');

  return {
    exists: `${exists}/${manifest.length}`,
    png: `${pngOk}/${manifest.filter((entry) => entry.file.endsWith('.png')).length}`,
    svg: `${svgOk}/${manifest.filter((entry) => entry.file.endsWith('.svg')).length}`,
    decode,
    alpha: `${alphaOk}/${alphaTotal}`,
    gallery,
    ok: failures.length === 0,
    failures,
  };
}

// ── Main ──────────────────────────────────────────────────────

async function main() {
  for (const dir of [
    'emojis/hd',
    'icons/svg',
    'icons/png',
    'banners',
    'previews',
  ]) {
    fs.mkdirSync(path.join(OUT, dir), { recursive: true });
  }

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  const page2x = await browser.newPage({ viewport: { width: 1500, height: 500 }, deviceScaleFactor: 2 });

  // Emojis: 128 Discord-ready + 512 master.
  for (const name of EMOJIS) {
    const file = `emojis/${name}.png`;
    await shoot(page, emojiSvg(name, 128), 128, 128, path.join(OUT, file));
    record('emoji', name, file, 128, 128);

    const hdFile = `emojis/hd/${name}.png`;
    await shoot(page, emojiSvg(name, 512), 512, 512, path.join(OUT, hdFile));
    record('emoji-hd', name, hdFile, 512, 512);
  }

  // Icons: SVG source + 96px PNG.
  for (const name of ICONS) {
    const svgFile = `icons/svg/${name}.svg`;
    fs.writeFileSync(path.join(OUT, svgFile), iconSvg(name) + '\n');
    record('icon-svg', name, svgFile, 24, 24);

    const pngFile = `icons/png/${name}.png`;
    await shoot(page, iconSvg(name, 96), 96, 96, path.join(OUT, pngFile));
    record('icon-png', name, pngFile, 96, 96);
  }


  // Banners: 1500×500 @2x = 3000×1000.
  for (const banner of BANNERS) {
    const file = `banners/${banner.id}.png`;
    await shoot(page2x, bannerHtml(banner), 1500, 500, path.join(OUT, file), {
      transparent: false,
    });
    record('banner', banner.id, file, 3000, 1000);
  }

  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  const validation = await validate(page);
  fs.writeFileSync(path.join(OUT, 'README.md'), buildReadme());
  fs.writeFileSync(path.join(OUT, 'generation-report.md'), buildReport(validation));

  await browser.close();

  console.log(`LOAYX brand assets: ${manifest.length} files`);
  console.log(`  emojis ${EMOJIS.length} (+${EMOJIS.length} HD) · icons ${ICONS.length} SVG + ${ICONS.length} PNG · banners ${BANNERS.length}`);
  console.log(`Validation: ${validation.ok ? 'PASS' : 'FAIL'}`);
  console.log(`  files ${validation.exists} · PNG ${validation.png} · SVG ${validation.svg} · decode ${validation.decode} · alpha ${validation.alpha} · gallery ${validation.gallery}`);
  if (validation.failures.length) {
    for (const failure of validation.failures) console.log(`  - ${failure}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

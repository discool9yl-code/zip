'use strict';

/**
 * LOAYX image templates.
 *
 * One shared visual language for every generated PNG: black/violet LOAYX
 * identity, Arabic RTL and English LTR, long-text protection and no external
 * design system per feature.
 */

const fs = require('node:fs');
const path = require('node:path');

let ART_DATA_URI = '';
try {
  const artPath = path.join(__dirname, '..', '..', '..', 'assets', 'loayx', 'identity', 'mono-anime.jpg');
  ART_DATA_URI = `data:image/jpeg;base64,${fs.readFileSync(artPath).toString('base64')}`;
} catch {
  ART_DATA_URI = '';
}

const FONT_STACK =
  "'Noto Kufi Arabic','Noto Naskh Arabic','Noto Color Emoji',sans-serif";

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Minimal Discord-flavoured markdown: **bold**, `code`, *italic*. */
function formatInline(text) {
  let html = escapeHtml(text);
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  html = html.replace(/⟦coin⟧/g, '<span class="loayx-coin">L</span>');
  html = html.replace(/\n/g, '<br>');
  return html;
}

const BASE_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; }
  body {
    background: #050505; color: #fff; font-family: ${FONT_STACK};
    padding: 26px; display: flex;
    background-image:
      radial-gradient(760px 380px at 8% -12%, rgba(255,255,255,.13), transparent 62%),
      radial-gradient(620px 340px at 100% 0%, rgba(255,255,255,.08), transparent 58%),
      radial-gradient(560px 460px at 50% 130%, rgba(255,255,255,.06), transparent 62%),
      repeating-linear-gradient(0deg, rgba(255,255,255,.022) 0 1px, transparent 1px 5px);
  }
  .card {
    flex: 1; position: relative; overflow: hidden;
    display: flex; flex-direction: column;
    padding: 28px 32px 22px 58px;
    border: 1px solid rgba(255,255,255,.22);
    border-inline-start: 5px solid var(--accent, #FFFFFF);
    border-radius: 20px;
    background: linear-gradient(160deg, #161616 0%, #0B0B0B 58%, #060606 100%);
    box-shadow: 0 22px 70px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.04);
  }
  .card {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='520' height='520' viewBox='0 0 520 520'%3E%3Cg fill='none' stroke='rgba(255,255,255,0.07)' stroke-width='1.2'%3E%3Cpath d='M520 40 C420 10 340 90 360 170 C380 250 470 260 520 220'/%3E%3Cpath d='M520 110 C440 80 380 140 395 205 C410 270 480 290 520 265'/%3E%3Cpath d='M520 185 C460 160 415 200 425 250 C435 300 490 320 520 305'/%3E%3Cpath d='M520 265 C475 245 445 270 450 305 C455 340 495 355 520 345'/%3E%3Cpath d='M520 330 C490 320 470 335 475 360 C480 385 505 395 520 390'/%3E%3C/g%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right center;
    background-size: 62% auto;
  }
  .scatter {
    position: absolute; font-family: 'Courier New', monospace; font-size: 10px; letter-spacing: 3px;
    color: rgba(255,255,255,.13); white-space: nowrap; pointer-events: none; line-height: 1.9;
  }
  .scatter.a { left: 76px; top: 14px; }
  .scatter.b { left: 110px; bottom: 12px; }
  .card::before {
    content: ''; position: absolute; inset-inline-end: -90px; bottom: -140px;
    width: 380px; height: 380px; border-radius: 50%;
    background: radial-gradient(circle, rgba(255,255,255,.20), rgba(255,255,255,.05) 55%, transparent 72%);
    filter: blur(28px); pointer-events: none;
  }
  .bg-art {
    position: absolute; right: -30px; bottom: -24px;
    height: 88%; width: auto; opacity: .08; pointer-events: none;
    filter: grayscale(1) blur(2px) contrast(1.05);
  }
  .binary {
    position: absolute; left: 14px; top: 0; bottom: 0; width: 20px;
    display: flex; align-items: center; justify-content: center;
    writing-mode: vertical-rl; text-orientation: upright;
    font-family: 'Courier New', monospace; font-size: 11px; letter-spacing: 5px;
    color: rgba(255,255,255,.22); white-space: nowrap; user-select: none;
  }
  .binary::after {
    content: ''; position: absolute; left: 26px; top: 18px; bottom: 18px; width: 1px;
    background: linear-gradient(180deg, transparent, rgba(255,255,255,.28), transparent);
  }
  .card::after {
    content: ''; position: absolute; inset-inline-end: -130px; top: -150px;
    width: 360px; height: 360px; border-radius: 50%;
    border: 1px solid rgba(255,255,255,.14);
    box-shadow: 0 0 0 34px rgba(255,255,255,.05), 0 0 0 78px rgba(255,255,255,.03);
    pointer-events: none;
  }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
  .logo { color: #C9C9C9; font-weight: 700; font-size: 17px; letter-spacing: .5px; white-space: nowrap; }
  .badge {
    border: 1px solid rgba(255,255,255,.32); background: rgba(255,255,255,.10);
    color: #C9C9C9; border-radius: 999px; padding: 4px 13px; font-size: 12px;
    letter-spacing: 1px; white-space: nowrap;
  }
  .head { margin-top: 16px; text-align: start; }
  .title { font-size: 32px; font-weight: 700; line-height: 1.45; }
  .subtitle { color: #9A9A9A; font-size: 13.5px; margin-top: 4px; letter-spacing: .3px; }
  .body {
    margin-top: 16px; flex: 1; min-height: 0; overflow: hidden;
    font-size: 21px; line-height: 1.8; overflow-wrap: anywhere; text-align: start;
  }
  .body.long { font-size: 17px; line-height: 1.9; }
  .body.short { font-size: 25px; }
  .body h1 { font-size: 30px; line-height: 1.5; margin-bottom: 6px; }
  .body h2 { font-size: 25px; line-height: 1.5; margin-bottom: 4px; }
  .body strong { color: #FFFFFF; }
  .body code {
    background: #111111; border: 1px solid rgba(255,255,255,.10);
    border-radius: 6px; padding: 1px 7px; color: #C9C9C9; font-size: .9em;
  }
  .body em { color: #B5B5B5; }
  .hero { display: flex; align-items: center; gap: 16px; margin-bottom: 12px; }
  .hero img, .hero .fallback {
    width: 132px; height: 132px; border-radius: 16px; flex: none;
    border: 1px solid rgba(255,255,255,.40); object-fit: cover;
    filter: grayscale(1) contrast(1.06);
    box-shadow: 0 12px 34px rgba(0,0,0,.60);
  }
  .hero .fallback {
    display: flex; align-items: center; justify-content: center;
    background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.28), rgba(255,255,255,.08) 60%, transparent 80%), #111111;
    color: #C9C9C9; font-weight: 800; font-size: 22px; letter-spacing: 2px;
  }
  .loayx-coin {
    display: inline-flex; align-items: center; justify-content: center;
    width: .95em; height: .95em; border-radius: 50%; vertical-align: -.08em;
    background: linear-gradient(135deg, #FFFFFF 0%, #A8A8A8 55%, #5C5C5C 100%);
    color: #0A0A0A; font-size: .62em; font-weight: 800; line-height: 1;
    border: 1px solid rgba(255,255,255,.35);
    box-shadow: 0 0 10px rgba(255,255,255,.45);
  }
  .lines { display: flex; flex-direction: column; gap: 7px; }
  .lines .row { display: flex; gap: 10px; align-items: baseline; }
  .lines .row .k { color: #9A9A9A; min-width: 130px; }
  .lines .row .v { color: #fff; font-weight: 600; }
  .footer {
    display: flex; justify-content: space-between; gap: 12px;
    color: #6E6E6E; font-size: 11.5px; margin-top: 14px; letter-spacing: .4px;
  }
  .bar { height: 6px; border-radius: 999px; background: rgba(255,255,255,.08); margin-top: 14px; overflow: hidden; }
  .bar > span { display: block; height: 100%; border-radius: 999px;
    background: linear-gradient(90deg, #F5F5F5, #FFFFFF); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .chip { border: 1px solid rgba(255,255,255,.25); background: rgba(255,255,255,.08);
    color: #C9C9C9; border-radius: 999px; padding: 4px 12px; font-size: 12px; }
`;

/**
 * Renders the shared LOAYX card shell.
 * `body` must already be safe HTML (use formatInline for user text).
 */
function baseCard({
  lang = 'en',
  title = '',
  subtitle = '',
  badge = '',
  body = '',
  footer = '',
  accent = '#FFFFFF',
  progress = null,
  chips = [],
  extraCss = '',
}) {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const text = String(body ?? '');
  const lengthClass = text.length > 420 ? 'long' : text.length < 90 ? 'short' : '';

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head><meta charset="utf-8"><style>${BASE_CSS}${extraCss}</style></head>
<body style="--accent:${escapeHtml(accent)}">
  <div class="card">
    ${ART_DATA_URI ? `<img class="bg-art" src="${ART_DATA_URI}" alt="">` : ''}
    <div class="scatter a" aria-hidden="true">0101 0011<br>1100 0101</div>
    <div class="scatter b" aria-hidden="true">0110 1001<br>1010 0010</div>
    <div class="binary" aria-hidden="true">01010100 11100101 01101100 01101111 01100001 01111001 01111000</div>
    <div class="top">
      <span class="logo">✦ LOAYX</span>
      ${badge ? `<span class="badge">${escapeHtml(badge)}</span>` : ''}
    </div>
    <div class="head">
      ${title ? `<div class="title">${formatInline(title)}</div>` : ''}
      ${subtitle ? `<div class="subtitle">${formatInline(subtitle)}</div>` : ''}
    </div>
    <div class="body ${lengthClass}">${body}</div>
    ${progress === null ? '' : `<div class="bar"><span style="width:${Math.max(0, Math.min(100, progress))}%"></span></div>`}
    ${
      chips.length
        ? `<div class="chips">${chips.map((chip) => `<span class="chip">${escapeHtml(chip)}</span>`).join('')}</div>`
        : ''
    }
    <div class="footer">
      <span>${escapeHtml(footer)}</span>
      <span>LOAYX · 0101</span>
    </div>
  </div>
</body>
</html>`;
}

module.exports = { baseCard, escapeHtml, formatInline, FONT_STACK };

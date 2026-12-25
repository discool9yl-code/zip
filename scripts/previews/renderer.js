'use strict';

/** Components V2 JSON → LOAYX-styled HTML. */

const BUTTON_STYLES = {
  1: 'primary',
  2: 'secondary',
  3: 'success',
  4: 'danger',
  5: 'link',
};

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function avatarDataUri(initials, from, to) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/>
    </linearGradient></defs>
    <rect width="256" height="256" rx="52" fill="url(#g)"/>
    <text x="50%" y="55%" font-family="Noto Kufi Arabic, sans-serif" font-size="112" font-weight="700"
      fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function relativeTime(date, lang) {
  const minutes = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60_000));
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (lang === 'ar') {
    if (days > 0) return `قبل ${days} يوم`;
    if (hours > 0) return `قبل ${hours} ساعة`;
    return `قبل ${minutes} دقيقة`;
  }
  if (days > 0) return `${days} days ago`;
  if (hours > 0) return `${hours} hours ago`;
  return `${minutes} minutes ago`;
}

function formatTimestamp(ts, style, lang) {
  const date = new Date(ts * 1000);
  const locale = lang === 'ar' ? 'ar' : 'en';
  if (style === 'R') return relativeTime(date, lang);
  if (style === 'D') return date.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' });
  if (style === 'd') return date.toLocaleDateString(locale);
  if (style === 't') return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  if (style === 'T') return date.toLocaleTimeString(locale);
  return date.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
}

function inline(text, ctx) {
  let html = escapeHtml(text);

  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  html = html.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');

  html = html.replace(/&lt;@!?(\d+)&gt;/g, (match, id) =>
    `<span class="mention">@${ctx.names[id] ?? 'user'}</span>`
  );
  html = html.replace(/&lt;#(\d+)&gt;/g, (match, id) =>
    `<span class="mention">#${ctx.channels[id] ?? 'channel'}</span>`
  );
  html = html.replace(/&lt;@&amp;?(\d+)&gt;/g, (match, id) =>
    `<span class="mention">@${ctx.roles[id] ?? 'role'}</span>`
  );
  html = html.replace(/&lt;t:(\d+)(?::([DRdTtFf]))?&gt;/g, (match, ts, style) =>
    `<span class="timestamp">${formatTimestamp(Number(ts), style, ctx.lang)}</span>`
  );

  return html;
}

function markdownToHtml(content, ctx) {
  const output = [];
  for (const line of String(content).split('\n')) {
    if (/^### /.test(line)) output.push(`<h3>${inline(line.slice(4), ctx)}</h3>`);
    else if (/^## /.test(line)) output.push(`<h2>${inline(line.slice(3), ctx)}</h2>`);
    else if (/^# /.test(line)) output.push(`<h1>${inline(line.slice(2), ctx)}</h1>`);
    else if (/^-# /.test(line)) output.push(`<div class="subtext">${inline(line.slice(3), ctx)}</div>`);
    else if (/^&gt; |^> /.test(line)) output.push(`<blockquote>${inline(line.replace(/^(&gt;|>) ?/, ''), ctx)}</blockquote>`);
    else if (line.trim() === '') output.push('<div class="spacer"></div>');
    else output.push(`<div class="line">${inline(line, ctx)}</div>`);
  }
  return output.join('\n');
}

function renderButton(component) {
  const style = BUTTON_STYLES[component.style] ?? 'secondary';
  const emoji = component.emoji?.name ? `<span class="emoji">${component.emoji.name}</span>` : '';
  return `<button class="btn ${style}" ${component.disabled ? 'disabled' : ''}>${emoji}${escapeHtml(component.label ?? '')}</button>`;
}

function renderComponent(component, ctx) {
  switch (component.type) {
    case 17: {
      const accent = `#${(component.accent_color ?? 0xb15eff).toString(16).padStart(6, '0')}`;
      return `<div class="container" style="--accent:${accent}">${(component.components ?? [])
        .map((child) => renderComponent(child, ctx))
        .join('')}</div>`;
    }
    case 9:
      return `<div class="section"><div class="section-content">${(component.components ?? [])
        .map((child) => renderComponent(child, ctx))
        .join('')}</div>${component.accessory ? renderComponent(component.accessory, ctx) : ''}</div>`;
    case 10:
      return `<div class="text-display">${markdownToHtml(component.content, ctx)}</div>`;
    case 14:
      return `<hr class="separator ${component.spacing === 2 ? 'large' : ''}">`;
    case 1:
      return `<div class="action-row">${(component.components ?? [])
        .map((child) => renderComponent(child, ctx))
        .join('')}</div>`;
    case 2:
      return renderButton(component);
    case 11:
      return `<img class="thumbnail" src="${component.media.url}" alt="">`;
    case 12:
      return `<div class="media-gallery">${(component.items ?? [])
        .map((item) => `<img src="${item.media.url}" alt="">`)
        .join('')}</div>`;
    default:
      return '';
  }
}

/** Normalizes builders / payloads into a container JSON. */
function toContainerJson(payload) {
  const json = payload?.toJSON ? payload.toJSON() : payload;
  if (json?.components?.length && json.type === undefined && !json.flags) {
    return json.components[0]?.toJSON ? json.components[0].toJSON() : json.components[0];
  }
  if (Array.isArray(json?.components) && json.flags) {
    const first = json.components[0];
    return first?.toJSON ? first.toJSON() : first;
  }
  if (json?.type === 17) return json;
  return json;
}

const PAGE_CSS = `
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  min-height: 100vh;
  background: #09070D;
  color: #FFFFFF;
  font-family: 'Noto Naskh Arabic', 'Noto Kufi Arabic', 'Noto Color Emoji', sans-serif;
  position: relative;
  overflow-x: hidden;
}
body::before {
  content: '';
  position: fixed; inset: 0;
  background:
    radial-gradient(900px 420px at 12% -8%, rgba(128,61,209,.35), transparent 60%),
    radial-gradient(700px 380px at 100% 0%, rgba(183,122,255,.18), transparent 55%),
    radial-gradient(600px 500px at 50% 120%, rgba(128,61,209,.14), transparent 60%);
  pointer-events: none;
}
.wrap { position: relative; width: 860px; margin: 0 auto; padding: 30px 30px 40px; }
.brandbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;
  color: #B9AFC4; font-family: 'Noto Kufi Arabic', sans-serif; font-size: 13px; letter-spacing: .5px; }
.brandbar .logo { color: #D9B8FF; font-weight: 700; font-size: 15px; }
.container {
  background: linear-gradient(180deg, #1B1226 0%, #15101F 100%);
  border: 1px solid rgba(183,122,255,.16);
  border-inline-start: 4px solid var(--accent, #B15EFF);
  border-radius: 14px;
  padding: 22px 24px;
  box-shadow: 0 18px 60px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.04);
}
text, .line, .text-display { font-size: 15.5px; line-height: 1.8; }
h1, h2, h3 { font-family: 'Noto Kufi Arabic', sans-serif; margin: 6px 0; line-height: 1.5; }
h1 { font-size: 25px; } h2 { font-size: 20px; } h3 { font-size: 16.5px; }
.subtext { color: #81778D; font-size: 12.5px; }
.spacer { height: 10px; }
.separator { border: none; border-top: 1px solid rgba(255,255,255,.08); margin: 12px 0; }
.separator.large { margin: 18px 0; }
.section { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; }
.section-content { flex: 1; min-width: 0; }
.thumbnail { width: 92px; height: 92px; border-radius: 12px; object-fit: cover;
  border: 1px solid rgba(183,122,255,.25); }
.action-row { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
.btn { border: none; border-radius: 8px; padding: 9px 16px; color: #fff; font-size: 14px;
  font-family: inherit; display: inline-flex; align-items: center; gap: 6px; }
.btn.primary { background: #5865F2; }
.btn.secondary { background: #4E5058; }
.btn.success { background: #248046; }
.btn.danger { background: #DA373C; }
.btn.link { background: #4E5058; }
.btn:disabled { opacity: .45; }
.emoji { font-family: 'Noto Color Emoji', sans-serif; }
.mention { background: rgba(88,101,242,.22); color: #D9B8FF; border-radius: 4px; padding: 1px 5px; }
.timestamp { color: #B9AFC4; }
code { background: #0F0A16; border: 1px solid rgba(255,255,255,.06); border-radius: 4px;
  padding: 1px 5px; font-family: 'DejaVu Sans Mono', monospace; font-size: 13px; color: #D9B8FF; }
blockquote { margin: 6px 0; padding: 2px 12px; border-inline-start: 3px solid #803DD1; color: #C9BFD6; }
.media-gallery img { width: 100%; border-radius: 10px; margin-top: 6px; }
del { color: #81778D; }
`;

function buildPage({ container, lang, label }) {
  const ctx = { lang, names: {}, channels: {}, roles: {} };
  const html = renderComponent(toContainerJson(container), ctx);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head><meta charset="utf-8"><style>${PAGE_CSS}</style></head>
<body>
  <div class="wrap">
    <div class="brandbar">
      <span class="logo">✦ LOAYX</span>
      <span>${label ?? ''}</span>
    </div>
    ${html}
  </div>
</body>
</html>`;
}

module.exports = { buildPage, renderComponent, markdownToHtml, toContainerJson, avatarDataUri };

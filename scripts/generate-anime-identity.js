'use strict';

/**
 * Anime-style LOAYX bot identity (vector, programmatic).
 * Output: assets/loayx/identity/avatar-anime.png + banner-anime.png
 * Optionally applies the avatar to the bot (--apply).
 */

const fs = require('node:fs');
const path = require('node:path');
const { renderPng, closeRenderer } = require('../src/ui/image/renderer');

const OUT = path.join(__dirname, '..', 'assets', 'loayx', 'identity');
const FONT = "'Noto Kufi Arabic','Noto Naskh Arabic','Noto Color Emoji',sans-serif";

function portrait(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="hair" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#3B1D63"/><stop offset=".55" stop-color="#803DD1"/><stop offset="1" stop-color="#B77AFF"/>
      </linearGradient>
      <linearGradient id="eye" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#EAD6FF"/><stop offset=".5" stop-color="#B77AFF"/><stop offset="1" stop-color="#5B21B6"/>
      </linearGradient>
      <linearGradient id="dress" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#21152E"/><stop offset="1" stop-color="#09070D"/>
      </linearGradient>
    </defs>
    <circle cx="512" cy="512" r="430" fill="none" stroke="#B77AFF" stroke-opacity=".16" stroke-width="2"/>
    <circle cx="512" cy="512" r="360" fill="none" stroke="#B77AFF" stroke-opacity=".10" stroke-width="1.5"/>
    <path d="M300 430 C205 520 185 720 250 880 C300 770 320 610 335 505 Z" fill="url(#hair)"/>
    <path d="M724 430 C819 520 839 720 774 880 C724 770 704 610 689 505 Z" fill="url(#hair)"/>
    <ellipse cx="512" cy="530" rx="285" ry="315" fill="url(#hair)"/>
    <rect x="470" y="650" width="84" height="100" rx="34" fill="#E7C4B2"/>
    <path d="M270 1024 C285 850 380 755 512 755 C644 755 739 850 754 1024 Z" fill="url(#dress)"/>
    <path d="M432 768 L512 852 L592 768" fill="none" stroke="#B77AFF" stroke-width="7" stroke-linejoin="round"/>
    <ellipse cx="332" cy="545" rx="30" ry="46" fill="#F7E3D6"/>
    <ellipse cx="692" cy="545" rx="30" ry="46" fill="#F7E3D6"/>
    <ellipse cx="512" cy="525" rx="182" ry="202" fill="#F7E3D6"/>
    <path d="M330 480 C348 305 470 252 512 252 C556 252 676 305 694 480 C658 405 620 382 590 382 C570 424 540 444 512 444 C484 444 454 424 434 382 C404 382 366 405 330 480 Z" fill="url(#hair)"/>
    <path d="M330 480 C302 570 302 660 322 730 C352 660 352 570 352 510 Z" fill="url(#hair)"/>
    <path d="M694 480 C722 570 722 660 702 730 C672 660 672 570 672 510 Z" fill="url(#hair)"/>
    <path d="M392 458 Q432 438 470 452" stroke="#4C2A6B" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M554 452 Q592 438 632 458" stroke="#4C2A6B" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M382 522 Q430 482 478 522 Q430 567 382 522 Z" fill="#FFFFFF"/>
    <circle cx="432" cy="524" r="35" fill="url(#eye)"/>
    <circle cx="432" cy="524" r="15" fill="#1B0F2A"/>
    <circle cx="420" cy="511" r="10" fill="#FFFFFF"/>
    <path d="M377 514 Q430 470 483 514" stroke="#2A1445" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M546 522 Q594 482 642 522 Q594 567 546 522 Z" fill="#FFFFFF"/>
    <circle cx="592" cy="524" r="35" fill="url(#eye)"/>
    <circle cx="592" cy="524" r="15" fill="#1B0F2A"/>
    <circle cx="580" cy="511" r="10" fill="#FFFFFF"/>
    <path d="M541 514 Q594 470 647 514" stroke="#2A1445" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M510 574 q7 9 -2 15" stroke="#E0BCAA" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M488 624 Q512 644 536 624" stroke="#C97A8E" stroke-width="8" fill="none" stroke-linecap="round"/>
    <ellipse cx="402" cy="590" rx="30" ry="13" fill="#F2A7B8" opacity=".45"/>
    <ellipse cx="622" cy="590" rx="30" ry="13" fill="#F2A7B8" opacity=".45"/>
    <path d="M666 356 l26 26 -26 26 -26 -26 Z" fill="#D9B8FF"/>
    <path d="M120 200 l10 20 -20 -10 Z" fill="#D9B8FF" opacity=".7"/>
    <path d="M900 760 l8 16 -16 -8 Z" fill="#B77AFF" opacity=".6"/>
  </svg>`;
}

const BACKDROP = `background:#09070D; background-image:
  radial-gradient(900px 700px at 18% -10%, rgba(128,61,209,.55), transparent 65%),
  radial-gradient(800px 600px at 100% 110%, rgba(183,122,255,.28), transparent 60%);`;

function avatarHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    *{margin:0;padding:0;box-sizing:border-box} html,body{width:1024px;height:1024px}
    body{${BACKDROP}display:flex;align-items:center;justify-content:center;overflow:hidden;font-family:${FONT}}
    .ring{position:absolute;width:880px;height:880px;border-radius:50%;border:8px solid transparent;
      background:linear-gradient(135deg,#EAD6FF,#B77AFF 40%,#803DD1 70%,#2A1445) border-box;
      -webkit-mask:linear-gradient(#000 0 0) padding-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
  </style></head><body>
    <div class="ring"></div>
    ${portrait(740)}
  </body></html>`;
}

function bannerHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    *{margin:0;padding:0;box-sizing:border-box} html,body{width:1920px;height:1080px}
    body{${BACKDROP}display:flex;align-items:center;font-family:${FONT};color:#fff;overflow:hidden}
    .stage{position:relative;width:100%;height:100%;display:flex;align-items:center;padding:0 140px;gap:110px}
    .orbit{position:absolute;right:-220px;top:-260px;width:1100px;height:1100px;border-radius:50%;
      border:1px solid rgba(183,122,255,.22);box-shadow:0 0 0 90px rgba(183,122,255,.05),0 0 0 200px rgba(183,122,255,.03)}
    .copy{position:relative;z-index:2}
    .eyebrow{display:flex;align-items:center;gap:14px;color:#D9B8FF;font-size:26px;letter-spacing:10px;font-weight:600}
    .dash{width:64px;height:2px;background:linear-gradient(90deg,#B77AFF,transparent)}
    h1{margin-top:26px;font-size:220px;font-weight:800;letter-spacing:8px;line-height:1;
      background:linear-gradient(160deg,#FFF 8%,#EAD6FF 40%,#B77AFF 72%,#803DD1 100%);
      -webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 18px 60px rgba(128,61,209,.55))}
    .tagline{margin-top:30px;font-size:56px;color:#E9DBFF}
    .tagline b{color:#B77AFF}
    .chips{display:flex;gap:18px;margin-top:52px}
    .chip{border:1px solid rgba(217,184,255,.35);background:rgba(183,122,255,.10);border-radius:999px;padding:12px 30px;font-size:24px;color:#D9B8FF}
    .frame{position:relative;z-index:2;width:680px;height:680px;border-radius:50%;display:flex;align-items:center;justify-content:center;
      border:3px solid rgba(183,122,255,.5);box-shadow:0 0 90px rgba(128,61,209,.5), inset 0 0 80px rgba(128,61,209,.35);
      background:radial-gradient(circle at 50% 40%, rgba(183,122,255,.22), rgba(9,7,13,.9) 70%)}
    .foot{position:absolute;left:140px;bottom:64px;color:#6F6579;font-size:22px;letter-spacing:3px}
    .foot b{color:#B9AFC4}
  </style></head><body>
    <div class="stage">
      <div class="orbit"></div>
      <div class="copy">
        <div class="eyebrow"><span class="dash"></span>ANIME IDENTITY · LOAYX</div>
        <h1>LOAYX</h1>
        <div class="tagline">Your <b>Social</b> Universe.</div>
        <div class="chips"><span class="chip">ARABIC FIRST</span><span class="chip">PREMIUM UI</span><span class="chip">SOCIAL RPG</span></div>
      </div>
      <div class="frame">${portrait(560)}</div>
      <div class="foot"><b>LOAYX</b> · SOCIAL RPG · BLACK · ROYAL PURPLE · LAVENDER</div>
    </div>
  </body></html>`;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const avatar = await renderPng(avatarHtml(), { width: 1024, height: 1024, scale: 1 });
  const banner = await renderPng(bannerHtml(), { width: 1920, height: 1080, scale: 1 });
  if (!avatar || !banner) throw new Error('render failed');
  fs.writeFileSync(path.join(OUT, 'avatar-anime.png'), avatar);
  fs.writeFileSync(path.join(OUT, 'banner-anime.png'), banner);
  console.log('avatar-anime.png', avatar.length, 'bytes | banner-anime.png', banner.length, 'bytes');
  await closeRenderer();

  if (process.argv.includes('--apply')) {
    require('../node_modules/dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
    const { Client, GatewayIntentBits } = require('discord.js');
    const client = new Client({ intents: [GatewayIntentBits.Guilds] });
    await client.login(process.env.DISCORD_TOKEN);
    try {
      const user = await client.user.setAvatar(avatar);
      console.log('AVATAR APPLIED ->', user.displayAvatarURL({ size: 1024 }).slice(0, 90));
    } catch (error) {
      console.log('AVATAR APPLY FAILED:', error.message);
    } finally {
      client.destroy();
    }
  }
})().catch((error) => { console.error(error.message); process.exit(1); });

'use strict';

/**
 * LOAYX official bot identity: avatar + profile banner.
 *
 * Original programmatic artwork in the LOAYX palette (black #09070D,
 * royal purple #803DD1, neon #B77AFF, lavender #D9B8FF, white).
 * Output: assets/loayx/identity/{avatar,banner}.png
 *
 * Usage: npm run bot-identity
 */

const fs = require('node:fs');
const path = require('node:path');
const { renderPng, closeRenderer } = require('../src/ui/image/renderer');

const OUT = path.join(__dirname, '..', 'assets', 'loayx', 'identity');
const FONT = "'Noto Kufi Arabic','Noto Naskh Arabic','Noto Color Emoji',sans-serif";

const BACKDROP = `
  background: #09070D;
  background-image:
    radial-gradient(900px 700px at 18% -10%, rgba(128,61,209,.55), transparent 65%),
    radial-gradient(800px 600px at 100% 110%, rgba(183,122,255,.28), transparent 60%),
    radial-gradient(1200px 900px at 50% 50%, rgba(128,61,209,.16), transparent 70%);
`;

function avatarHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 1024px; height: 1024px; }
    body { ${BACKDROP} display: flex; align-items: center; justify-content: center;
      font-family: ${FONT}; overflow: hidden; }
    .mark { position: relative; width: 620px; height: 620px; display: flex; align-items: center; justify-content: center; }
    .ring { position: absolute; inset: 0; border-radius: 50%;
      border: 10px solid transparent;
      background: linear-gradient(135deg, #EAD6FF, #B77AFF 40%, #803DD1 70%, #3B1D63) border-box;
      -webkit-mask: linear-gradient(#000 0 0) padding-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor; mask-composite: exclude; }
    .ring2 { position: absolute; inset: 44px; border-radius: 50%;
      border: 2px solid rgba(217,184,255,.35); }
    .glow { position: absolute; inset: 70px; border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, rgba(183,122,255,.45), rgba(128,61,209,.12) 55%, transparent 72%);
      filter: blur(12px); }
    .letter { position: relative; font-size: 360px; font-weight: 800; line-height: 1; color: #fff;
      text-shadow: 0 0 60px rgba(183,122,255,.85), 0 0 140px rgba(128,61,209,.65);
      padding-bottom: 40px; letter-spacing: -8px; }
    .letter span { background: linear-gradient(160deg, #FFF 10%, #D9B8FF 55%, #B77AFF 90%);
      -webkit-background-clip: text; background-clip: text; color: transparent; }
    .gem { position: absolute; top: -22px; left: 50%; transform: translateX(-50%);
      width: 58px; height: 58px; background: linear-gradient(135deg, #EAD6FF, #B77AFF 55%, #803DD1);
      clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); filter: drop-shadow(0 0 22px rgba(183,122,255,.8)); }
    .spark { position: absolute; color: #D9B8FF; font-size: 30px; opacity: .9; }
    .s1 { top: 70px; right: 44px; } .s2 { bottom: 86px; left: 40px; font-size: 22px; opacity: .6; }
    .s3 { top: 190px; left: -6px; font-size: 18px; opacity: .5; }
  </style></head><body>
    <div class="mark">
      <div class="glow"></div>
      <div class="ring"></div>
      <div class="ring2"></div>
      <div class="gem"></div>
      <div class="spark s1">✦</div>
      <div class="spark s2">✦</div>
      <div class="spark s3">✧</div>
      <div class="letter"><span>L</span></div>
    </div>
  </body></html>`;
}

function bannerHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 1920px; height: 1080px; }
    body { ${BACKDROP} display: flex; align-items: center; font-family: ${FONT}; overflow: hidden; color: #fff; }
    .stage { position: relative; width: 100%; height: 100%; display: flex; align-items: center; padding: 0 150px; gap: 120px; }
    .orbit { position: absolute; right: -240px; top: -260px; width: 1100px; height: 1100px; border-radius: 50%;
      border: 1px solid rgba(183,122,255,.22);
      box-shadow: 0 0 0 90px rgba(183,122,255,.05), 0 0 0 200px rgba(183,122,255,.03), 0 0 0 330px rgba(183,122,255,.018); }
    .orbit2 { position: absolute; left: -180px; bottom: -420px; width: 900px; height: 900px; border-radius: 50%;
      background: radial-gradient(circle, rgba(128,61,209,.30), transparent 66%); }
    .copy { position: relative; z-index: 2; }
    .eyebrow { display: flex; align-items: center; gap: 14px; color: #D9B8FF; font-size: 26px; letter-spacing: 10px; font-weight: 600; }
    .eyebrow .dash { width: 64px; height: 2px; background: linear-gradient(90deg, #B77AFF, transparent); }
    h1 { margin-top: 26px; font-size: 230px; font-weight: 800; letter-spacing: 10px; line-height: 1;
      background: linear-gradient(160deg, #FFF 8%, #EAD6FF 40%, #B77AFF 72%, #803DD1 100%);
      -webkit-background-clip: text; background-clip: text; color: transparent;
      filter: drop-shadow(0 18px 60px rgba(128,61,209,.55)); }
    .tagline { margin-top: 34px; font-size: 58px; font-weight: 500; color: #E9DBFF; letter-spacing: 2px; }
    .tagline b { color: #B77AFF; font-weight: 700; }
    .chips { display: flex; gap: 18px; margin-top: 56px; }
    .chip { border: 1px solid rgba(217,184,255,.35); background: rgba(183,122,255,.10);
      border-radius: 999px; padding: 12px 30px; font-size: 24px; color: #D9B8FF; letter-spacing: 1px; }
    .sigil { position: relative; z-index: 2; width: 560px; height: 560px; display: flex; align-items: center; justify-content: center; flex: none; }
    .sigil .ring { position: absolute; inset: 0; border-radius: 50%;
      border: 6px solid transparent;
      background: linear-gradient(135deg, #EAD6FF, #B77AFF 40%, #803DD1 72%, #2A1445) border-box;
      -webkit-mask: linear-gradient(#000 0 0) padding-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor; mask-composite: exclude; }
    .sigil .ring2 { position: absolute; inset: 34px; border-radius: 50%; border: 2px solid rgba(217,184,255,.30); }
    .sigil .core { position: absolute; inset: 70px; border-radius: 50%;
      background: radial-gradient(circle at 38% 32%, rgba(183,122,255,.42), rgba(128,61,209,.10) 58%, transparent 75%); }
    .sigil .l { position: relative; font-size: 300px; font-weight: 800; letter-spacing: -6px; padding-bottom: 34px;
      background: linear-gradient(160deg, #FFF 10%, #D9B8FF 55%, #B77AFF 90%);
      -webkit-background-clip: text; background-clip: text; color: transparent;
      filter: drop-shadow(0 0 60px rgba(183,122,255,.6)); }
    .foot { position: absolute; left: 150px; bottom: 66px; display: flex; gap: 34px; color: #6F6579; font-size: 22px; letter-spacing: 3px; }
    .foot b { color: #B9AFC4; font-weight: 600; }
  </style></head><body>
    <div class="stage">
      <div class="orbit"></div>
      <div class="orbit2"></div>
      <div class="copy">
        <div class="eyebrow"><span class="dash"></span>SOCIAL RPG · DISCORD</div>
        <h1>LOAYX</h1>
        <div class="tagline">Your <b>Social</b> Universe.</div>
        <div class="chips"><span class="chip">ARABIC FIRST</span><span class="chip">108 COMMANDS</span><span class="chip">PREMIUM UI</span></div>
      </div>
      <div class="sigil">
        <div class="core"></div>
        <div class="ring"></div>
        <div class="ring2"></div>
        <div class="l">L</div>
      </div>
      <div class="foot"><span><b>LOAYX</b> · SOCIAL RPG</span><span>BLACK · ROYAL PURPLE · LAVENDER</span></div>
    </div>
  </body></html>`;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  const avatar = await renderPng(avatarHtml(), { width: 1024, height: 1024, scale: 1 });
  if (!avatar) throw new Error('avatar render failed');
  fs.writeFileSync(path.join(OUT, 'avatar.png'), avatar);

  const banner = await renderPng(bannerHtml(), { width: 1920, height: 1080, scale: 1 });
  if (!banner) throw new Error('banner render failed');
  fs.writeFileSync(path.join(OUT, 'banner.png'), banner);

  console.log(`avatar.png ${avatar.length} bytes · banner.png ${banner.length} bytes`);
  console.log(`written to ${OUT}`);
  await closeRenderer();
})();

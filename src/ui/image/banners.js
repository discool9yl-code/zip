'use strict';

/**
 * Dynamic informational banners.
 *
 * A banner is a real interface, not decoration: it combines the member avatar,
 * identity, live stats, progress and section identity in one premium card.
 * Every value passed here comes from the bot's real database.
 */

const { SECTIONS, findEmoji, findIcon } = require('../../brand/catalog');
const { baseCard, escapeHtml, formatInline } = require('./template');
const { renderPng } = require('./renderer');

const ACCENTS = { neon: '#FFFFFF', lavender: '#C9C9C9', purple: '#F5F5F5', white: '#FFFFFF' };

const sectionLabel = (section, lang) => SECTIONS[section]?.[lang] ?? SECTIONS[section]?.en ?? section;
const sectionEmoji = (section) => {
  const name = SECTIONS[section]?.emoji;
  return findEmoji(name)?.unicode ?? findIcon(name)?.unicode ?? '✦';
};
const sectionAccent = (section) => ACCENTS[SECTIONS[section]?.accent] ?? ACCENTS.neon;

const BANNER_CSS = `
  .who { display: flex; align-items: center; gap: 20px; }
  .avatar {
    position: relative; flex: none; width: 112px; height: 112px; border-radius: 50%;
    overflow: hidden; display: flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, #F5F5F5, #FFFFFF);
    border: 2px solid rgba(255,255,255,.5); color: #fff; font-size: 38px; font-weight: 700;
    box-shadow: 0 0 30px rgba(255,255,255,.35);
  }
  .avatar img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .who .name { font-size: 34px; font-weight: 700; line-height: 1.3; }
  .who .sub { color: #B9AFC4; font-size: 15px; margin-top: 2px; }
  .who .badge2 {
    display: inline-block; margin-top: 8px; border: 1px solid rgba(255,255,255,.3);
    border-radius: 999px; padding: 3px 12px; color: #C9C9C9; font-size: 12px;
  }
  .grid { display: flex; flex-wrap: wrap; gap: 4px 26px; margin-top: 18px; }
  .cell {
    flex: 1 1 44%; min-width: 38%; display: flex; justify-content: space-between; gap: 14px;
    padding: 7px 0; border-bottom: 1px solid rgba(255,255,255,.14); font-size: 17px;
  }
  .cell .k { color: #B9AFC4; white-space: nowrap; }
  .cell .v { font-weight: 700; color: #fff; text-align: end; overflow-wrap: anywhere; }
`;

/**
 * Renders one informational banner.
 * @param {object} options
 * @param {string} options.section  brand section id (profile, bank, games, ...)
 * @param {string} options.name     member / panel display name
 * @param {string} [options.subtitle]
 * @param {string} [options.avatarUrl] real Discord avatar URL (optional)
 * @param {Array<{label: string, value: string}>} [options.rows] real data rows
 */
async function renderInfoBanner({
  lang = 'en',
  section = 'help',
  name = '',
  subtitle = '',
  badge = '',
  avatarUrl = null,
  rows = [],
  chips = [],
  progress = null,
  progressLabel = '',
  footer = '',
  width = 1500,
  height = 460,
}) {
  const initials =
    String(name || 'LO')
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'LO';

  const avatar = `<div class="avatar"><span>${escapeHtml(initials)}</span>${
    avatarUrl ? `<img src="${escapeHtml(avatarUrl)}" alt="" onerror="this.remove()">` : ''
  }</div>`;

  const cells = rows
    .map(
      (row) =>
        `<div class="cell"><span class="k">${formatInline(row.label)}</span><span class="v">${formatInline(row.value)}</span></div>`
    )
    .join('');

  const html = baseCard({
    lang,
    title: `${sectionEmoji(section)} ${sectionLabel(section, lang)}`,
    subtitle: progressLabel,
    badge,
    body: `
      <div class="who">${avatar}
        <div>
          <div class="name">${escapeHtml(name)}</div>
          <div class="sub">${escapeHtml(subtitle)}</div>
          ${badge ? '' : `<span class="badge2">LOAYX · Your Social Universe</span>`}
        </div>
      </div>
      <div class="grid">${cells}</div>`,
    footer,
    accent: sectionAccent(section),
    progress,
    chips,
    extraCss: BANNER_CSS,
  });

  return renderPng(html, { width, height });
}

/** All sections that can render an informational banner. */
function supportedSections() {
  return Object.keys(SECTIONS);
}

module.exports = { renderInfoBanner, supportedSections, sectionLabel, sectionEmoji };

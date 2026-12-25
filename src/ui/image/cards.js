'use strict';

/**
 * Dynamic LOAYX cards rendered to PNG.
 * Every card is data-driven - no static screenshots.
 */

const { t } = require('../../i18n');
const { baseCard, escapeHtml, formatInline } = require('./template');
const { renderPng } = require('./renderer');

/**
 * Generic information card shared by economy / profile / server interfaces.
 * `rows` is a list of { label, value } pairs.
 */
async function renderInfoCard({
  lang = 'en',
  title,
  subtitle = '',
  badge = '',
  rows = [],
  text = '',
  accent = '#FFFFFF',
  footer = '',
  chips = [],
  progress = null,
  width = 900,
  height = 520,
  art = '',
}) {
  const body = `
    ${art}
    ${text ? `<div>${formatInline(text)}</div>` : ''}
    ${
      rows.length
        ? `<div class="lines" style="margin-top:12px">${rows
            .map(
              (row) =>
                `<div class="row"><span class="k">${formatInline(row.label)}</span><span class="v">${formatInline(row.value)}</span></div>`
            )
            .join('')}</div>`
        : ''
    }`;

  const html = baseCard({
    lang,
    title,
    subtitle,
    badge,
    body,
    footer: footer || t(lang, 'brand.tagline'),
    accent,
    progress,
    chips,
  });
  return renderPng(html, { width, height });
}

/** Question card for the typing games: question, hint and time limit. */
async function renderGameQuestion({
  lang,
  title,
  prompt,
  hint = null,
  seconds = 30,
  round = 1,
  accent = '#FFFFFF',
}) {
  const body = `
    ${formatInline(prompt)}
    ${
      hint
        ? `<div style="margin-top:16px;color:#B9AFC4;font-size:16px">${escapeHtml(
            t(lang, 'games.hint')
          )} · ${formatInline(hint)}</div>`
        : ''
    }`;

  const html = baseCard({
    lang,
    title,
    subtitle: `${t(lang, 'brand.name')} · ${t(lang, 'brand.tagline')}`,
    badge: `#${round}`,
    body,
    footer: t(lang, 'games.timeLimit', { seconds }),
    accent,
    progress: 100,
  });
  return renderPng(html, { width: 900, height: 520 });
}

/** Result card shown after a round ends (win or timeout). */
async function renderGameResult({ lang, won, title, rows = [], accent }) {
  const html = baseCard({
    lang,
    title,
    badge: won ? '✓' : '⏱',
    body: `<div class="lines">${rows
      .map(
        (row) =>
          `<div class="row"><span class="k">${formatInline(row.label)}</span><span class="v">${formatInline(
            row.value
          )}</span></div>`
      )
      .join('')}</div>`,
    footer: t(lang, 'brand.tagline'),
    accent: accent ?? (won ? '#22C55E' : '#F59E0B'),
  });
  return renderPng(html, { width: 900, height: 420 });
}

module.exports = { renderInfoCard, renderGameQuestion, renderGameResult };

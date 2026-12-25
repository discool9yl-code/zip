'use strict';

/** Image UIs for the quiz/board games (flags, XO). */

const { t } = require('../../i18n');
const { baseCard, escapeHtml } = require('./template');
const { renderPng } = require('./renderer');

async function renderFlagQuestion({ lang, title, flag, prompt, seconds = 20, round = 1 }) {
  const html = baseCard({
    lang,
    title,
    subtitle: `${t(lang, 'brand.name')} · ${t(lang, 'brand.tagline')}`,
    badge: `#${round}`,
    body: `<div style="font-size:130px;line-height:1.1;text-align:center;margin:4px 0 12px">${escapeHtml(flag)}</div>
      <div style="text-align:center;font-size:19px;color:#C9BFD6">${escapeHtml(prompt)}</div>`,
    footer: t(lang, 'games.timeLimit', { seconds }),
    progress: 100,
  });
  return renderPng(html, { width: 900, height: 520 });
}

async function renderFlagResult({ lang, won, flag, country, user }) {
  const html = baseCard({
    lang,
    title: won ? t(lang, 'games.correctTitle') : t(lang, 'games.timeoutTitle'),
    badge: won ? '✓' : '⏱',
    body: `<div style="font-size:100px;text-align:center;line-height:1.2">${escapeHtml(flag)}</div>
      <div style="text-align:center;font-size:28px;font-weight:700">${escapeHtml(country)}</div>
      <div style="text-align:center;color:#B9AFC4;margin-top:6px;font-size:16px">${escapeHtml(user)}</div>`,
    accent: won ? '#22C55E' : '#F59E0B',
  });
  return renderPng(html, { width: 900, height: 420 });
}

const BOARD_CSS = `
  .board { display: grid; grid-template-columns: repeat(3, 170px); gap: 12px; justify-content: center; margin-top: 8px; }
  .board .cell {
    width: 170px; height: 150px; border-radius: 16px; display: flex; align-items: center; justify-content: center;
    background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.28);
    font-size: 92px; font-weight: 700; color: #fff;
  }
  .board .cell.x { color: #FFFFFF; text-shadow: 0 0 26px rgba(255,255,255,.5); }
  .board .cell.o { color: #C9C9C9; text-shadow: 0 0 26px rgba(255,255,255,.45); }
  .board .cell.win { background: rgba(34,197,94,.16); border-color: rgba(34,197,94,.6); }
  .turn { text-align: center; margin-top: 16px; font-size: 18px; color: #C9BFD6; }
`;

async function renderXoBoard({ lang, board, currentPlayer, winner, status }) {
  const marks = board.map((mark) => (mark === 'x' ? '✕' : mark === 'o' ? '◯' : ''));
  const html = baseCard({
    lang,
    title: t(lang, 'games.xoTitle'),
    badge: winner === 'draw' ? '=' : winner ? '✓' : '…',
    body: `<div class="board">${marks
      .map((mark, index) => `<div class="cell ${board[index] ?? ''}">${mark}</div>`)
      .join('')}</div>
      <div class="turn">${escapeHtml(status ?? '')}${
        currentPlayer && !winner ? ` · <@${escapeHtml(currentPlayer)}>` : ''
      }</div>`,
    accent: winner ? (winner === 'draw' ? '#FFFFFF' : '#22C55E') : '#FFFFFF',
    extraCss: BOARD_CSS,
  });
  return renderPng(html, { width: 900, height: 640 });
}

module.exports = { renderFlagQuestion, renderFlagResult, renderXoBoard };

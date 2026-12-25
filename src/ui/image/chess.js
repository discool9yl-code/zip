'use strict';

/** Chess board PNG: monochrome grid drawn by the central renderer. */

const { baseCard, escapeHtml } = require('./template');
const { renderPng } = require('./renderer');
const chess = require('../../systems/chess');

async function renderChessBoard({ lang, state, title }) {
  const cells = [];
  for (let r = 0; r < 8; r += 1) {
    for (let f = 0; f < 8; f += 1) {
      const piece = state.board[r * 8 + f];
      const light = (r + f) % 2 === 0;
      const glyph = piece ? chess.GLYPHS[piece.c][piece.t] : '';
      const color = piece ? (piece.c === 'w' ? '#f5f5f5' : '#0a0a0a') : '';
      const shadow = piece?.c === 'b' ? 'text-shadow:0 0 3px rgba(255,255,255,.65)' : 'text-shadow:0 2px 8px rgba(0,0,0,.6)';
      cells.push(`<div class="sq ${light ? 'l' : 'd'}" style="color:${color};${shadow}">${glyph}</div>`);
    }
  }
  const files = 'abcdefgh'.split('').map((f) => `<div class="coord">${f}</div>`).join('');
  const ranks = [8, 7, 6, 5, 4, 3, 2, 1].map((r) => `<div class="coord">${r}</div>`).join('');
  const html = baseCard({
    lang,
    title: title || 'LOAYX · Chess',
    badge: 'CHESS',
    body: `<div class="boardwrap"><div class="ranks">${ranks}</div><div class="grid">${cells.join('')}</div></div><div class="files">${files}</div>`,
    footer: 'LOAYX · 0101',
    extraCss: `
      .boardwrap{display:flex;gap:8px;align-items:stretch}
      .ranks{display:flex;flex-direction:column;justify-content:space-around}
      .coord{color:#8a8a8a;font-size:12px;text-align:center;min-width:14px}
      .grid{display:grid;grid-template-columns:repeat(8,52px);gap:2px}
      .sq{width:52px;height:52px;display:flex;align-items:center;justify-content:center;font-size:36px;border-radius:4px}
      .sq.l{background:#2a2a2a}.sq.d{background:#0d0d0d;border:1px solid rgba(255,255,255,.14)}
      .files{display:grid;grid-template-columns:repeat(8,54px);margin:6px 0 0 22px}
    `,
  });
  return renderPng(html, { width: 900, height: 760 });
}

module.exports = { renderChessBoard };

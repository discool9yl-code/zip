'use strict';

const { ButtonStyle } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { addGameResult } = require('../../database/games');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS } = require('../../ui/theme');

const sessions = new Map();
const MIN_PLAYERS = 3;

function buildCard(session, lang) {
  const ar = lang === 'ar';
  const players = [...session.players].map((id) => `<@${id}>${session.eliminated.has(id) ? ' 💀' : ''}`).join(' · ') || (ar ? 'لا أحد بعد' : 'Nobody yet');
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## 🪑 ${ar ? 'لعبة الكراسي' : 'Musical chairs'}`))
    .addTextDisplayComponents(textDisplay('-# `01010100` · `11100101` · LOAYX ✦'))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay([
      `**${ar ? 'اللاعبين' : 'Players'}** · ${players}`,
      session.phase === 'lobby' && (ar ? 'اضغط «أنا معكم»، وصاحب الروم يبدأ الموسيقى.' : 'Press "I\'m in", then the host starts the music.'),
      session.phase === 'music' && (ar ? '🎵 الموسيقى شغالة… تتوقف فجأة! جهّز يدك على الكراسي 🪑' : '🎵 Music playing… it stops suddenly! Ready on the chairs 🪑'),
      session.phase === 'seats' && (ar ? '🪑 **الكراسي!** اضغط كرسي قبل غيرك — اللي ما يجلس ينحذف!' : '🪑 **Chairs!** Grab a seat before others — no seat, eliminated!'),
      session.phase === 'over' && `<@${session.winnerId}> ${ar ? 'فاز بالكراسي كلها! 🏆' : 'won all the chairs! 🏆'}`,
    ].filter(Boolean).join('\n')));

  if (session.phase === 'lobby') {
    container.addActionRowComponents(buttonRow([
      button({ id: `chairs:join:${session.id}`, label: ar ? 'أنا معكم' : "I'm in", style: ButtonStyle.Primary }),
      button({ id: `chairs:start:${session.id}`, label: ar ? 'شغّل الموسيقى' : 'Start music', style: ButtonStyle.Success }),
    ]));
  }
  if (session.phase === 'seats') {
    const seats = session.aliveCount - 1;
    const buttons = [];
    for (let i = 0; i < seats; i += 1) {
      buttons.push(button({ id: `chairs:seat:${session.id}:${i}`, label: '🪑', style: ButtonStyle.Secondary, ...(session.seated.has(i) ? { disabled: true } : {}) }));
    }
    for (let i = 0; i < buttons.length; i += 5) {
      container.addActionRowComponents(buttonRow(buttons.slice(i, i + 5)));
    }
  }
  if (session.phase === 'over') {
    container.addActionRowComponents(buttonRow([
      button({ id: `chairs:again:${session.id}`, label: ar ? 'العب مرة ثانية' : 'Play again', style: ButtonStyle.Success }),
    ]));
  }
  return container;
}

function refresh(session) {
  session.message?.edit(v2Payload(buildCard(session, session.lang))).catch(() => {});
}

function startMusic(session) {
  session.phase = 'music';
  session.seated.clear();
  session.seatedBy = new Map();
  refresh(session);
  clearTimeout(session.timer);
  session.timer = setTimeout(() => {
    session.phase = 'seats';
    refresh(session);
    clearTimeout(session.timer);
    session.timer = setTimeout(() => settleRound(session), 8000);
    session.timer.unref?.();
  }, 3500 + Math.random() * 2500);
  session.timer.unref?.();
}

function settleRound(session) {
  clearTimeout(session.timer);
  const seatedUsers = new Set(session.seatedBy.values());
  for (const id of session.players) {
    if (!session.eliminated.has(id) && !seatedUsers.has(id)) session.eliminated.add(id);
  }
  const alive = [...session.players].filter((id) => !session.eliminated.has(id));
  session.aliveCount = alive.length;
  if (alive.length <= 1) {
    session.phase = 'over';
    session.winnerId = alive[0] ?? null;
    if (session.winnerId) {
      try { addGameResult(session.winnerId, 'chairs', 15, 1); } catch {}
    }
    refresh(session);
    return;
  }
  startMusic(session);
}

module.exports = {
  name: 'chairs',
  aliases: ['كراسي'],
  category: 'games',
  description: 'Musical chairs: grab a seat when the music stops (3+ players)',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const id = Math.random().toString(36).slice(2, 9);
    const session = {
      id, starterId: message.author.id,
      players: new Set([message.author.id]),
      eliminated: new Set(), seated: new Set(), seatedBy: new Map(),
      phase: 'lobby', aliveCount: 1, winnerId: null, timer: null, message: null, lang,
    };
    sessions.set(id, session);
    session.message = await message.reply(v2Payload(buildCard(session, lang)));
    const cleanup = setTimeout(() => sessions.delete(id), 15 * 60_000);
    cleanup.unref?.();
  },

  sessions, buildCard, startMusic, settleRound, refresh, MIN_PLAYERS,
};

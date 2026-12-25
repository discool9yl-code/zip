'use strict';

const { ButtonStyle, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const mafia = require('../../systems/mafia');
const { addGameResult } = require('../../database/games');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');

const sessions = new Map();
const MIN_PLAYERS = 4;

function buildCard(session, lang) {
  const ar = lang === 'ar';
  const players = [...session.players].map((id) => `<@${id}>${session.dead.has(id) ? ' 💀' : ''}`).join(' · ') || (ar ? 'لا أحد بعد' : 'Nobody yet');
  const container = baseContainer(COLORS.danger)
    .addTextDisplayComponents(textDisplay(`## 🌙 ${ar ? 'لعبة المافيا' : 'Mafia'}`))
    .addTextDisplayComponents(textDisplay('-# `01010100` · `11100101` · LOAYX'))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay([
      `**${ar ? 'اللاعبين' : 'Players'}** (${session.players.size}) · ${players}`,
      session.phase === 'lobby' && (ar ? 'اضغط «أنا معكم» للانضمام، وصاحب الروم يبدأ.' : 'Press "I\'m in" to join; the host starts.'),
      session.phase === 'night' && (ar ? '🌙 **ليلاً** — كل لاعب يضغط «إجراء ليلي» لتنفيذ دوره بسرية، ثم صاحب الروم يبدأ اليوم.' : '🌙 **Night** — everyone presses "Night action" privately, then the host starts the day.'),
      session.phase === 'day' && (ar ? '☀️ **نهاراً** — صوّتوا على المشتبه من القائمة تحت.' : '☀️ **Day** — vote for a suspect below.'),
      session.phase === 'over' && session.winnerText,
    ].filter(Boolean).join('\n')));

  const rows = [];
  if (session.phase === 'lobby') {
    rows.push(buttonRow([
      button({ id: `mafia:join:${session.id}`, label: ar ? 'أنا معكم' : "I'm in", style: ButtonStyle.Primary }),
      button({ id: `mafia:start:${session.id}`, label: ar ? 'بدء اللعبة' : 'Start game', style: ButtonStyle.Danger }),
    ]));
  }
  if (session.phase === 'night' || session.phase === 'day' || session.phase === 'over') {
    rows.push(buttonRow([
      button({ id: `mafia:role:${session.id}`, label: ar ? '🎭 دوري' : '🎭 My role', style: ButtonStyle.Secondary }),
      ...(session.phase === 'night' ? [button({ id: `mafia:action:${session.id}`, label: ar ? '🌙 إجراء ليلي' : '🌙 Night action', style: ButtonStyle.Primary })] : []),
      ...(session.phase === 'night' ? [button({ id: `mafia:today:${session.id}`, label: ar ? '🌅 بدء اليوم' : '🌅 Start day', style: ButtonStyle.Success })] : []),
      ...(session.phase === 'day' ? [button({ id: `mafia:closevote:${session.id}`, label: ar ? 'إنهاء التصويت' : 'Close vote', style: ButtonStyle.Success })] : []),
    ]));
  }
  if (session.phase === 'day') {
    const alive = mafia.alivePlayers(session.state, [...session.players]);
    if (alive.length > 1) {
      const select = new StringSelectMenuBuilder()
        .setCustomId(`mafia:vote:${session.id}`)
        .setPlaceholder(ar ? 'صوّت على مشتبه…' : 'Vote a suspect…');
      for (const id of alive.slice(0, 25)) select.addOptions({ label: id, value: id });
      rows.push(new ActionRowBuilder().addComponents(select));
    }
  }
  for (const row of rows) container.addActionRowComponents(row);
  return container;
}

function finish(session, winner, lang) {
  session.phase = 'over';
  const ar = lang === 'ar';
  session.winnerText = winner === 'mafia'
    ? (ar ? '🏆 فازت **المافيا**!' : '🏆 **Mafia** wins!')
    : (ar ? '🏆 فاز **المواطنون**!' : '🏆 **Citizens** win!');
  const mafiaWinner = winner === 'mafia';
  for (const id of session.players) {
    const won = (session.state.roles.get(id) === 'mafia') === mafiaWinner;
    try { addGameResult(id, 'mafia', won ? 15 : 0, won ? 1 : 0); } catch {}
  }
  session.message?.edit(v2Payload(buildCard(session, lang))).catch(() => {});
}

module.exports = {
  name: 'mafia',
  aliases: ['مافيا'],
  category: 'games',
  description: 'Mafia party game: secret roles, night actions, day voting (4+ players)',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const id = Math.random().toString(36).slice(2, 9);
    const session = {
      id,
      starterId: message.author.id,
      players: new Set([message.author.id]),
      phase: 'lobby',
      state: null,
      night: { killTarget: null, saveTarget: null, checked: new Map() },
      votes: new Map(),
      winnerText: '',
      lang,
      message: null,
    };
    sessions.set(id, session);
    const sent = await message.reply(v2Payload(buildCard(session, lang)));
    session.message = sent;
    const cleanup = setTimeout(() => sessions.delete(id), 30 * 60_000);
    cleanup.unref?.();
  },

  sessions,
  buildCard,
  finish,
  MIN_PLAYERS,
};

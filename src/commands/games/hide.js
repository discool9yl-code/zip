'use strict';

const { ButtonStyle } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { addGameResult } = require('../../database/games');
const { addCoins } = require('../../database/economy');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS } = require('../../ui/theme');

const sessions = new Map();
const DOORS = 10;

function buildCard(session, lang) {
  const ar = lang === 'ar';
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## 🚪 ${ar ? 'الغميضة' : 'Hide & seek'}`))
    .addTextDisplayComponents(textDisplay('-# `01010100` · `11100101` · LOAYX ✦'))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(
      session.phase === 'over'
        ? (session.finderId ? `${ar ? 'وجدها' : 'Found it'}: <@${session.finderId}> 🎉 ${ar ? 'الباب' : 'Door'} **${session.secret}**` : `${ar ? 'انتهت المحاولات! كان الباب' : 'Out of tries! It was door'} **${session.secret}**`)
        : (ar ? 'اختبأت ورا باب من العشرة… خمنوا واحد واحد! اللي يلقاها يفوز 🏆' : 'Hidden behind one of 10 doors… guess one by one! Finder wins 🏆')
    ));
  for (let start = 1; start <= DOORS; start += 5) {
    const row = [];
    for (let d = start; d < start + 5; d += 1) {
      row.push(button({
        id: `hide:door:${session.id}:${d}`,
        label: session.phase === 'over' && d === session.secret ? '🎉' : String(d),
        style: session.phase === 'over' ? ButtonStyle.Secondary : ButtonStyle.Primary,
        ...(session.phase === 'over' ? { disabled: true } : {}),
      }));
    }
    container.addActionRowComponents(buttonRow(row));
  }
  if (session.phase === 'over') {
    container.addActionRowComponents(buttonRow([
      button({ id: `hide:again:${session.id}`, label: ar ? 'جولة جديدة' : 'New round', style: ButtonStyle.Success }),
    ]));
  }
  return container;
}

function newRound(session) {
  session.secret = 1 + Math.floor(Math.random() * DOORS);
  session.guessed = new Set();
  session.phase = 'playing';
  session.finderId = null;
}

module.exports = {
  name: 'hide',
  aliases: ['غميضة'],
  category: 'games',
  description: 'One hidden door out of 10 — first finder wins the round',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const id = Math.random().toString(36).slice(2, 9);
    const session = {
      id, starterId: message.author.id, phase: 'playing', secret: 1 + Math.floor(Math.random() * DOORS),
      guessed: new Set(), finderId: null, lang, message: null,
    };
    sessions.set(id, session);
    session.message = await message.reply(v2Payload(buildCard(session, lang)));
    const cleanup = setTimeout(() => sessions.delete(id), 10 * 60_000);
    cleanup.unref?.();
  },

  sessions, buildCard, newRound, DOORS,
  finishRound(session, finderId) {
    session.phase = 'over';
    session.finderId = finderId;
    if (finderId) {
      try { addGameResult(finderId, 'hide', 10, 1); addCoins(finderId, 5); } catch {}
    }
    session.message?.edit(v2Payload(buildCard(session, session.lang))).catch(() => {});
  },
};

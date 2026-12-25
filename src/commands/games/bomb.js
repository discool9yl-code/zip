'use strict';

const { ButtonStyle } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { addGameResult } = require('../../database/games');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');

const sessions = new Map();

function fuseMs(random = Math.random) {
  return 10_000 + Math.floor(random() * 15_000);
}

function buildCard(session, lang) {
  const ar = lang === 'ar';
  const players = [...session.players].map((id) => `<@${id}>`).join(' · ') || (ar ? 'لا أحد بعد' : 'Nobody yet');
  const container = baseContainer(COLORS.danger)
    .addTextDisplayComponents(textDisplay(`## 💣 ${ar ? 'القنبلة' : 'The Bomb'}`))
    .addTextDisplayComponents(textDisplay('-# `01010100` · `11100101` · LOAYX ✦'))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay([
      `**${ar ? 'اللاعبين' : 'Players'}** · ${players}`,
      session.phase === 'lobby'
        ? (ar ? 'اضغط «أنا معكم» ثم «شغّل القنبلة» من صاحب الروم.' : 'Press "I\'m in", then the host starts the bomb.')
        : session.phase === 'running'
          ? `${ar ? 'مع' : 'With'} <@${session.holderId}> 💣 ${ar ? '— مررها بسرعة قبل تنفجر!' : '— pass it fast before it blows!'}`
          : `💥 ${session.loserId ? `<@${session.loserId}>` : ''} ${ar ? 'انفجرت عليه!' : 'got blown up!'}`,
    ].join('\n')));

  if (session.phase === 'lobby') {
    container.addActionRowComponents(buttonRow([
      button({ id: `bomb:join:${session.id}`, label: ar ? 'أنا معكم' : "I'm in", style: ButtonStyle.Primary }),
      button({ id: `bomb:start:${session.id}`, label: ar ? 'شغّل القنبلة' : 'Light the bomb', style: ButtonStyle.Danger, ...(session.players.size < 2 ? {} : {}) }),
    ]));
  } else if (session.phase === 'running') {
    container.addActionRowComponents(buttonRow([
      button({ id: `bomb:pass:${session.id}`, label: ar ? 'مرر القنبلة 💣' : 'Pass the bomb 💣', style: ButtonStyle.Danger }),
    ]));
  } else {
    container.addActionRowComponents(buttonRow([
      button({ id: `bomb:again:${session.id}`, label: ar ? 'العب مرة ثانية' : 'Play again', style: ButtonStyle.Success }),
    ]));
  }
  return container;
}

function explode(session, lang) {
  session.phase = 'over';
  session.loserId = session.holderId;
  clearTimeout(session.timer);
  try { addGameResult(session.loserId, 'bomb', -5, 0); } catch {}
  for (const id of session.players) {
    if (id !== session.loserId) { try { addGameResult(id, 'bomb', 5, 1); } catch {} }
  }
  session.message?.edit(v2Payload(buildCard(session, lang))).catch(() => {});
}

module.exports = {
  name: 'bomb',
  aliases: ['قنبلة'],
  category: 'games',
  description: 'Pass the bomb before it explodes — last holder loses points',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const id = Math.random().toString(36).slice(2, 9);
    const session = {
      id,
      starterId: message.author.id,
      players: new Set([message.author.id]),
      phase: 'lobby',
      holderId: null,
      loserId: null,
      timer: null,
      message: null,
      lang,
      channelId: message.channel.id,
    };
    sessions.set(id, session);
    const sent = await message.reply(v2Payload(buildCard(session, lang)));
    session.message = sent;
    const cleanup = setTimeout(() => sessions.delete(id), 10 * 60_000);
    cleanup.unref?.();
    session.cleanup = cleanup;
  },

  sessions,
  buildCard,
  fuseMs,
  explode,
};

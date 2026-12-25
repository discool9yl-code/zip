'use strict';

const { ButtonStyle, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { tallyVotes } = require('../../systems/mafia');
const { addGameResult } = require('../../database/games');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS } = require('../../ui/theme');

const sessions = new Map();
const MIN_PLAYERS = 3;

// [main word, outsider word] — similar enough to bluff, different enough to catch.
const WORD_PAIRS = [
  ['قهوة', 'شاي'],
  ['قط', 'كلب'],
  ['بحر', 'نهر'],
  ['طائرة', 'قطار'],
  ['كتاب', 'مجلة'],
  ['تفاح', 'موز'],
  ['جوال', 'تابلت'],
  ['سيارة', 'دراجة'],
  ['شمس', 'قمر'],
  ['ثلج', 'برد'],
  ['مدرسة', 'جامعة'],
  ['موزي', 'أغنية'],
];

function buildCard(session, lang) {
  const ar = lang === 'ar';
  const players = [...session.players].map((x) => `<@${x}>`).join(' · ') || (ar ? 'لا أحد بعد' : 'Nobody yet');
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## 🎭 ${ar ? 'الغريب' : 'The Outsider'}`))
    .addTextDisplayComponents(textDisplay('-# `01010100` · `11100101` · LOAYX ✦'))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay([
      `**${ar ? 'اللاعبين' : 'Players'}** (${session.players.size}) · ${players}`,
      session.phase === 'lobby' && (ar ? 'انضموا، وصاحب الروم يبدا.' : 'Join up, the host starts.'),
      session.phase === 'discuss' && (ar ? '🎤 ناقشوا الكلمة الجماعية! الغريب عنده كلمة مختلفة شوي — لا تفضحون كلمتكم مباشرة.' : '🎤 Discuss the shared word! The outsider has a different word — don\'t reveal yours outright.'),
      session.phase === 'vote' && (ar ? '🗳️ صوّتوا مين الغريب؟' : '🗳️ Vote who the outsider is?'),
      session.phase === 'over' && session.resultText,
    ].filter(Boolean).join('\n')));

  if (session.phase === 'lobby') {
    container.addActionRowComponents(buttonRow([
      button({ id: `outsider:join:${session.id}`, label: ar ? 'أنا معكم' : "I'm in", style: ButtonStyle.Primary }),
      button({ id: `outsider:start:${session.id}`, label: ar ? 'بدء اللعبة' : 'Start', style: ButtonStyle.Success }),
    ]));
  }
  if (session.phase === 'discuss' || session.phase === 'vote') {
    const row = [button({ id: `outsider:word:${session.id}`, label: ar ? '🎭 كلمتي' : '🎭 My word', style: ButtonStyle.Secondary })];
    if (session.phase === 'discuss') row.push(button({ id: `outsider:tovote:${session.id}`, label: ar ? 'بدء التصويت' : 'Start voting', style: ButtonStyle.Primary }));
    if (session.phase === 'vote') row.push(button({ id: `outsider:close:${session.id}`, label: ar ? 'إنهاء التصويت' : 'Close vote', style: ButtonStyle.Success }));
    container.addActionRowComponents(buttonRow(row));
  }
  if (session.phase === 'vote') {
    const select = new StringSelectMenuBuilder()
      .setCustomId(`outsider:vote:${session.id}`)
      .setPlaceholder(ar ? 'مين الغريب؟' : 'Who is the outsider?');
    for (const p of [...session.players].slice(0, 25)) select.addOptions({ label: p, value: p });
    container.addActionRowComponents(new ActionRowBuilder().addComponents(select));
  }
  if (session.phase === 'over') {
    container.addActionRowComponents(buttonRow([
      button({ id: `outsider:again:${session.id}`, label: ar ? 'العب مرة ثانية' : 'Play again', style: ButtonStyle.Success }),
    ]));
  }
  return container;
}

function finish(session, lang) {
  const ar = lang === 'ar';
  const voted = tallyVotes(session.votes, [...session.players]);
  const caught = voted !== null && voted === session.outsiderId;
  session.phase = 'over';
  session.resultText = caught
    ? (ar ? `🎉 انكشف الغريب! كان <@${session.outsiderId}> — البقية فازوا!` : `🎉 Outsider caught: <@${session.outsiderId}> — everyone else wins!`)
    : (ar ? `😈 فلت الغريب <@${session.outsiderId}>! كلمة البقية **${session.pair[0]}** وكلمته **${session.pair[1]}**` : `😈 The outsider <@${session.outsiderId}> escaped! Their word was **${session.pair[1]}**, others had **${session.pair[0]}**`);
  for (const id of session.players) {
    const won = caught ? id !== session.outsiderId : id === session.outsiderId;
    try { addGameResult(id, 'outsider', won ? 12 : 0, won ? 1 : 0); } catch {}
  }
  session.message?.edit(v2Payload(buildCard(session, lang))).catch(() => {});
}

module.exports = {
  name: 'outsider',
  aliases: ['غريب', 'براالسالفة', 'برا'],
  category: 'games',
  description: 'The outsider has a different word — discuss, then vote them out (3+ players)',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const id = Math.random().toString(36).slice(2, 9);
    const session = {
      id, starterId: message.author.id, players: new Set([message.author.id]),
      phase: 'lobby', pair: null, outsiderId: null, votes: new Map(), resultText: '', lang, message: null,
    };
    sessions.set(id, session);
    session.message = await message.reply(v2Payload(buildCard(session, lang)));
    const cleanup = setTimeout(() => sessions.delete(id), 20 * 60_000);
    cleanup.unref?.();
  },

  sessions, buildCard, finish, WORD_PAIRS, MIN_PLAYERS,
};

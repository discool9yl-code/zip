'use strict';

const { ButtonStyle } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { pickWyr, createWyrSession, tallyWyr } = require('../../systems/socialGames');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { getEmoji } = require('../../brand');

const sessions = new Map();
const SESSION_TTL_MS = 5 * 60_000;

function buildCard(session, lang, id) {
  const { a, b } = tallyWyr(session);
  const pair = lang === 'ar' ? session.pair.ar : session.pair.en;
  const pct = (n) => (a + b > 0 ? Math.round((n / (a + b)) * 100) : 0);
  return baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${ICONS.game} ${lang === 'ar' ? 'لو خيروك؟' : 'Would you rather?'}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(`**أ)** ${pair[0]}\n**ب)** ${pair[1]}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(lang === 'ar'
      ? `-# الأصوات · أ: **${a}** (${pct(a)}%) · ب: **${b}** (${pct(b)}%) · المجموع ${a + b}`
      : `-# Votes · A: **${a}** (${pct(a)}%) · B: **${b}** (${pct(b)}%) · Total ${a + b}`))
    .addActionRowComponents(buttonRow([
      button({ id: `wyr:vote:${id}:a`, label: lang === 'ar' ? 'أختر أ' : 'Pick A', style: ButtonStyle.Primary, emoji: getEmoji('games') }),
      button({ id: `wyr:vote:${id}:b`, label: lang === 'ar' ? 'أختر ب' : 'Pick B', style: ButtonStyle.Secondary, emoji: getEmojiObjectSafe() }),
    ]));
}

function getEmojiObjectSafe() {
  try {
    return require('../../brand').getEmojiObject('games');
  } catch {
    return undefined;
  }
}

module.exports = {
  name: 'wyr',
  aliases: ['لوخيروك', 'لو_خيروك'],
  category: 'games',
  description: 'Would you rather? A voting question for the whole channel',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const { pair } = pickWyr();
    const session = createWyrSession(pair);
    const id = Math.random().toString(36).slice(2, 9);
    sessions.set(id, session);
    const timer = setTimeout(() => sessions.delete(id), SESSION_TTL_MS);
    timer.unref?.();

    await message.reply(v2Payload(buildCard(session, lang, id)));
  },

  // Used by the button handler.
  buildCard,
  sessions,
};

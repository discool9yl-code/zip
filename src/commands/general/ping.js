'use strict';

const { config } = require('../../config');
const { getUser } = require('../../database/users');
const { t } = require('../../i18n');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { getEmoji } = require('../../brand');

module.exports = {
  name: 'ping',
  aliases: ['pi'],
  category: 'general',
  description: 'Check the bot connection speed',

  async execute(message) {
    const lang = getUser(message.author.id)?.language || config.defaultLanguage;
    const roundtrip = Date.now() - message.createdTimestamp;
    const websocket = Math.round(message.client.ws.ping);
    const pauses = message.client.pauseStats ?? { count: 0, totalMs: 0 };

    const container = baseContainer(COLORS.neon)
      .addTextDisplayComponents(textDisplay(`## ${getEmoji('info')} ${t(lang, 'ping.title')}`))
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(
          [
            `**${t(lang, 'ping.roundtrip')}** · \`${roundtrip}ms\``,
            `**${t(lang, 'ping.websocket')}** · \`${websocket}ms\``,
            `**${t(lang, 'ping.pauses')}** · \`${pauses.count}\` (${Math.round(pauses.totalMs / 1000)}s)`,
            '',
            `${websocket >= 0 ? getEmoji('online') : getEmoji('offline')} ${t(lang, 'ping.online')}`,
            (() => { const { voice } = require('../../i18n/persona'); const ms = Math.max(websocket, 0); return voice(lang, websocket >= 0 && websocket < 200 ? 'pingFast' : 'pingSlow', 'Ping {ms}ms', { ms }); })(),
          ].join('\n')
        )
      );

    await message.reply(v2Payload(container));
  },
};

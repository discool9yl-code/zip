'use strict';

const { resolveLang } = require('../../utils/lang');
const { resolvePrefix } = require('../../database/guilds');
const { config } = require('../../config');
const { buildHelpPage, renderHelpImage } = require('../../ui/help');
const { imagePayloadWithRows } = require('../../ui/image');
const { v2Payload } = require('../../ui/components');

module.exports = {
  name: 'help',
  aliases: ['h', 'commands'],
  category: 'general',
  description: 'See everything LOAYX can do',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    // Channels without Attach Files must still get a working help page.
    const canAttach = message.channel
      .permissionsFor(message.guild?.members?.me ?? message.author)
      ?.has('AttachFiles') ?? false;
    const container = buildHelpPage({
      commands: message.client.commands,
      lang,
      prefix: resolvePrefix(message.guild?.id, config.prefix),
      category: 'general',
      ownerId: message.author.id,
      media: canAttach,
    });

    const image = await renderHelpImage({
      commands: message.client.commands,
      lang,
      prefix: resolvePrefix(message.guild?.id, config.prefix),
      category: 'general',
    });
    if (image) return message.reply(imagePayloadWithRows(image, 'loayx-help.png', container));

    await message.reply(v2Payload(container, { files: container.brandFiles ?? [] }));
  },
};

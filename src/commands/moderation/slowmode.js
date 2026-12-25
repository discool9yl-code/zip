'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { buildErrorNotice, buildSuccessNotice } = require('../../ui/notice');

module.exports = {
  name: 'slowmode',
  category: 'moderation',
  description: 'Set how many seconds members must wait between messages',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageChannels, lang))) return;

    const seconds = Number(args[0]);
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 21600) {
      return message.reply(buildErrorNotice(lang, 'mod.slowmodeInvalid'));
    }

    await message.channel.setRateLimitPerUser(seconds);
    await message.reply(
      buildSuccessNotice(lang, 'mod.slowmodeTitle', 'mod.slowmodeDone', { seconds })
    );
  },
};

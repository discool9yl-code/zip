'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { buildErrorNotice, buildSuccessNotice } = require('../../ui/notice');

const URL_PATTERN = /https?:\/\//i;

module.exports = {
  name: 'purge',
  aliases: ['prune'],
  category: 'moderation',
  description: 'Delete messages: !purge <1-100> | user @x | bots | links | images',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageMessages, lang))) return;

    let filter = 'all';
    let targetUser = null;
    let countArg = args[0];

    const first = (args[0] || '').toLowerCase();
    if (['user', 'bots', 'links', 'images'].includes(first)) {
      filter = first;
      if (filter === 'user') {
        targetUser = message.mentions.users.first();
        if (!targetUser) return message.reply(buildErrorNotice(lang, 'mod.purgeUserMissing'));
      }
      countArg = args[filter === 'user' ? 2 : 1];
    }

    const count = Number(countArg);
    if (!Number.isInteger(count) || count < 1 || count > 100) {
      return message.reply(buildErrorNotice(lang, 'mod.purgeInvalid'));
    }

    const fetched = await message.channel.messages.fetch({ limit: count });
    const filtered = fetched.filter((entry) => {
      if (entry.id === message.id) return false;
      if (filter === 'bots') return entry.author.bot;
      if (filter === 'links') return URL_PATTERN.test(entry.content);
      if (filter === 'images') return entry.attachments.some((file) => file.contentType?.startsWith('image/'));
      if (filter === 'user') return entry.author.id === targetUser.id;
      return true;
    });

    if (!filtered.size) return message.reply(buildErrorNotice(lang, 'mod.purgeNothing'));

    const deleted = await message.channel.bulkDelete(filtered, true);
    await message.reply(
      buildSuccessNotice(lang, 'mod.purgeTitle', 'mod.purgeDone', { count: deleted.size })
    );
  },
};

'use strict';

const { Events } = require('discord.js');
const { sendLog } = require('../systems/logging');

module.exports = {
  name: Events.MessageDelete,

  async execute(message) {
    if (!message.guild || message.author?.bot) return;

    await sendLog(message.guild, 'messageDelete', 'Message deleted', [
      `**Author** · ${message.author ? `<@${message.author.id}>` : '-'}`,
      `**Channel** · <#${message.channelId}>`,
      `**Content** · ${(message.content || '-').slice(0, 500)}`,
    ]);
  },
};

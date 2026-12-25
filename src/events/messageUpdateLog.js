'use strict';

const { Events } = require('discord.js');
const { sendLog } = require('../systems/logging');

module.exports = {
  name: Events.MessageUpdate,

  async execute(oldMessage, newMessage) {
    if (!newMessage.guild || newMessage.author?.bot) return;
    if (oldMessage.content === newMessage.content) return;

    await sendLog(newMessage.guild, 'messageEdit', 'Message edited', [
      `**Author** · <@${newMessage.author.id}>`,
      `**Channel** · <#${newMessage.channelId}>`,
      `**Before** · ${(oldMessage.content || '-').slice(0, 300)}`,
      `**After** · ${(newMessage.content || '-').slice(0, 300)}`,
    ]);
  },
};

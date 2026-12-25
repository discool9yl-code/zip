'use strict';

const { resolveLang } = require('../../utils/lang');
const { parseDuration } = require('../../utils/time');
const { createPoll, setPollMessage, getResults } = require('../../database/polls');
const { buildPollCard } = require('../../ui/server');
const { v2Payload } = require('../../ui/components');
const { buildErrorNotice } = require('../../ui/notice');

module.exports = {
  name: 'poll',
  aliases: ['تصويت'],
  category: 'guild',
  description: 'Create a poll: !poll <question> | <option1> | <option2> ... [| 1h]',

  // Permission model: creating a poll is intentionally open to every member.
  // Ending a poll is restricted to its author in src/buttons/poll.js.
  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));

    const parts = args.join(' ').split('|').map((part) => part.trim()).filter(Boolean);
    const question = parts[0];
    let options = parts.slice(1);
    let durationMs = null;

    const last = options[options.length - 1];
    if (last && parseDuration(last)) {
      durationMs = parseDuration(last);
      options = options.slice(0, -1);
    }

    if (!question || options.length < 2 || options.length > 10) {
      return message.reply(buildErrorNotice(lang, 'server.pollUsage'));
    }

    const poll = createPoll({
      guildId: message.guild.id,
      channelId: message.channel.id,
      authorId: message.author.id,
      question,
      options,
      durationMs,
    });

    const sent = await message.channel.send(
      v2Payload(
        buildPollCard({
          poll,
          results: getResults(poll.id),
          lang,
          authorId: message.author.id,
        })
      )
    );
    setPollMessage(poll.id, sent.id);
  },
};

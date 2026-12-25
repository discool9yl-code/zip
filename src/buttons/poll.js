'use strict';

const { resolveLang } = require('../utils/lang');
const { getPoll, vote, getResults, endPoll } = require('../database/polls');
const { buildPollCard } = require('../ui/server');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'poll',

  async execute(interaction) {
    const [, action, pollId, extra] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const poll = getPoll(Number(pollId));

    if (!poll) {
      await interaction.reply(buildErrorNotice(lang, 'errors.generic', { ephemeral: true }));
      return;
    }

    if (action === 'vote') {
      const result = vote(poll.id, interaction.user.id, Number(extra));
      if (!result.ok) {
        await interaction.reply(buildErrorNotice(lang, 'server.pollEnded', { ephemeral: true }));
        return;
      }
    }

    if (action === 'end') {
      if (interaction.user.id !== extra) {
        await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
        return;
      }
      endPoll(poll.id);
    }

    const updated = getPoll(poll.id);
    await interaction.update({
      components: [
        buildPollCard({
          poll: updated,
          results: getResults(poll.id),
          lang,
          authorId: poll.author_id,
        }),
      ],
    });
  },
};

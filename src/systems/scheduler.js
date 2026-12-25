'use strict';

const { trackMessage } = require('../database/analytics');

/**
 * Starts the background timers for giveaways and polls.
 * Every minute: ends expired giveaways and polls and edits their messages.
 */
function startScheduler(client) {
  const { listPendingGiveaways, endGiveaway, pickWinners } = require('../database/giveaways');
  const { listPendingPolls, endPoll, getResults } = require('../database/polls');
  const { buildGiveawayCard, buildPollCard } = require('../ui/server');
  const { resolveLang } = require('../utils/lang');
  const { logger } = require('../utils/logger');

  const timer = setInterval(async () => {
    try {
      for (const giveaway of listPendingGiveaways()) {
        const ended = endGiveaway(giveaway.id);
        const winners = pickWinners(giveaway.id);
        const channel = client.channels.cache.get(giveaway.channel_id);
        if (!channel || !giveaway.message_id) continue;

        const message = await channel.messages.fetch(giveaway.message_id).catch(() => null);
        if (!message) continue;

        const lang = resolveLang(giveaway.host_id, giveaway.guild_id);
        await message
          .edit({
            components: [
              buildGiveawayCard({
                giveaway: { ...ended, ended: 1 },
                entries: winners.length,
                lang,
                ended: true,
                winners,
              }),
            ],
          })
          .catch(() => {});

        if (winners.length) {
          await channel
            .send(`🎉 **${giveaway.prize}** → ${winners.map((id) => `<@${id}>`).join(', ')}`)
            .catch(() => {});
        }
      }

      for (const pollId of listPendingPolls()) {
        const poll = endPoll(pollId);
        const channel = client.channels.cache.get(poll.channel_id);
        if (!channel || !poll.message_id) continue;
        const message = await channel.messages.fetch(poll.message_id).catch(() => null);
        if (!message) continue;
        const lang = resolveLang(poll.author_id, poll.guild_id);
        await message
          .edit({
            components: [
              buildPollCard({ poll, results: getResults(pollId), lang, authorId: poll.author_id }),
            ],
          })
          .catch(() => {});
      }
    } catch (error) {
      logger.error(`Scheduler error: ${error.message}`);
    }
  }, 60_000);

  timer.unref();
  return timer;
}

module.exports = { startScheduler, trackMessage };

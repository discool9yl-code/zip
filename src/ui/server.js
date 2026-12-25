'use strict';

const { ButtonStyle } = require('discord.js');
const { t } = require('../i18n');
const { getEmoji, getEmojiObject } = require('../brand');
const { COLORS } = require('./theme');
const { baseContainer, button, buttonRow, separator, textDisplay } = require('./components');

function countdown(endsAt) {
  return `<t:${Math.floor(endsAt / 1000)}:R>`;
}

/** Giveaway card, rebuilt every time an entry changes. */
function buildGiveawayCard({ giveaway, entries, lang, ended = false, winners = [] }) {
  const container = baseContainer(ended ? COLORS.purple : COLORS.neon)
    .addTextDisplayComponents(
      textDisplay(`## ${getEmoji('gift')} ${ended ? t(lang, 'server.giveawayEnded') : t(lang, 'server.giveawayTitle')}`)
    )
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(
        [
          `**${t(lang, 'server.prize')}** · ${giveaway.prize}`,
          `**${t(lang, 'server.host')}** · <@${giveaway.host_id}>`,
          `**${t(lang, 'server.winners')}** · ${giveaway.winners}`,
          `**${t(lang, 'server.entries')}** · ${entries}`,
          ended
            ? `**${t(lang, 'server.wonBy')}** · ${winners.length ? winners.map((id) => `<@${id}>`).join(', ') : t(lang, 'server.noWinners')}`
            : `${getEmoji('clock')} **${t(lang, 'server.ends')}** · ${countdown(giveaway.ends_at)}`,
        ].join('\n')
      )
    );

  if (!ended) {
    container.addActionRowComponents(
      buttonRow([
        button({
          id: `giveaway:join:${giveaway.id}`,
          label: t(lang, 'server.join'),
          style: ButtonStyle.Success,
        }),
        button({
          id: `giveaway:leave:${giveaway.id}`,
          label: t(lang, 'server.leave'),
          style: ButtonStyle.Secondary,
        }),
      ])
    );
  }

  return container;
}

/** Poll card with result bars. */
function buildPollCard({ poll, results, lang, authorId }) {
  const { counts, total } = results;
  const lines = poll.options
    .map((option, index) => {
      const percent = total ? Math.round((counts[index] / total) * 100) : 0;
      const filled = Math.round(percent / 10);
      const bar = '▰'.repeat(filled) + '▱'.repeat(10 - filled);
      return `**${index + 1}. ${option}**\n${bar} ${percent}% · ${counts[index]}`;
    })
    .join('\n');

  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('poll')} ${poll.question}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(lines))
    .addTextDisplayComponents(
      textDisplay(
        poll.ended
          ? `**${t(lang, 'server.pollEnded')}** · ${t(lang, 'server.totalVotes')}: ${total}`
          : `${t(lang, 'server.totalVotes')}: ${total} · ${getEmoji('clock')} ${t(lang, 'server.ends')}: ${countdown(poll.ends_at ?? Date.now())}`
      )
    );

  if (!poll.ended) {
    const buttons = poll.options.map((option, index) =>
      button({ id: `poll:vote:${poll.id}:${index}`, label: String(index + 1), style: ButtonStyle.Secondary })
    );
    for (let index = 0; index < buttons.length; index += 5) {
      container.addActionRowComponents(buttonRow(buttons.slice(index, index + 5)));
    }
  }

  if (authorId) {
    container.addActionRowComponents(
      buttonRow([
        button({ id: `poll:results:${poll.id}:${authorId}`, label: t(lang, 'server.refresh'), style: ButtonStyle.Primary }),
        ...(poll.ended
          ? []
          : [button({ id: `poll:end:${poll.id}:${authorId}`, label: t(lang, 'server.endPoll'), style: ButtonStyle.Danger })]),
      ])
    );
  }

  return container;
}

/** Suggestion card with votes and moderator actions. */
function buildSuggestionCard({ suggestion, votes, lang, canManage = false }) {
  const statusLabel = {
    pending: `${getEmoji('loading')} ${t(lang, 'server.pending')}`,
    accepted: `${getEmoji('success')} ${t(lang, 'server.accepted')}`,
    rejected: `${getEmoji('error')} ${t(lang, 'server.rejected')}`,
  }[suggestion.status];

  const container = baseContainer(
    suggestion.status === 'accepted'
      ? COLORS.success
      : suggestion.status === 'rejected'
        ? COLORS.danger
        : COLORS.neon
  )
    .addTextDisplayComponents(
      textDisplay(`## ${getEmoji('suggestion')} ${t(lang, 'server.suggestionTitle')} #${suggestion.id}`)
    )
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(
        [
          suggestion.content,
          '',
          `**${t(lang, 'server.author')}** · <@${suggestion.author_id}>`,
          `**${t(lang, 'server.status')}** · ${statusLabel}`,
          suggestion.reason ? `**${t(lang, 'server.reason')}** · ${suggestion.reason}` : null,
          `**${t(lang, 'server.votes')}** · ${getEmoji('reputation')} ${votes.up} · ${getEmoji('wrong')} ${votes.down}`,
        ]
          .filter(Boolean)
          .join('\n')
      )
    );

  const rows = [];
  if (suggestion.status === 'pending') {
    rows.push(
      buttonRow([
        button({ id: `suggest:up:${suggestion.id}`, label: '↑', emoji: getEmojiObject('reputation'), style: ButtonStyle.Success }),
        button({ id: `suggest:down:${suggestion.id}`, label: '↓', emoji: getEmojiObject('wrong'), style: ButtonStyle.Danger }),
      ])
    );
  }
  if (canManage && suggestion.status === 'pending') {
    rows.push(
      buttonRow([
        button({ id: `suggest:accept:${suggestion.id}`, label: t(lang, 'server.accept'), style: ButtonStyle.Success }),
        button({ id: `suggest:reject:${suggestion.id}`, label: t(lang, 'server.reject'), style: ButtonStyle.Danger }),
      ])
    );
  }
  for (const row of rows) container.addActionRowComponents(row);

  return container;
}

module.exports = { buildGiveawayCard, buildPollCard, buildSuggestionCard };

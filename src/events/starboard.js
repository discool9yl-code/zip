'use strict';

const { Events } = require('discord.js');
const { getStarboardConfig, getStarEntry, upsertStarEntry, deleteStarEntry } = require('../database/starboard');
const { baseContainer, separator, textDisplay, v2Payload } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');

const STAR = '⭐';

function countStars(message) {
  const reaction = message.reactions.cache.get(STAR);
  return reaction ? reaction.count - (reaction.me ? 1 : 0) : 0;
}

async function renderStarboard(guild, source) {
  const config = getStarboardConfig(guild.id);
  if (!config.channel_id) return;

  if (config.excludedChannels.includes(source.channel.id)) return;
  if (source.member && config.excludedRoles.some((id) => source.member.roles.cache.has(id))) return;

  const stars = countStars(source);
  if (stars < 1) return;

  const entry = getStarEntry(guild.id, source.id);
  const channel = guild.channels.cache.get(config.channel_id);
  if (!channel?.isTextBased()) return;

  if (stars >= config.threshold) {
    const container = baseContainer(COLORS.warning)
      .addTextDisplayComponents(
        textDisplay(`${STAR} **${stars}** · ${source.author ? `<@${source.author.id}>` : '-'} · <#${source.channel.id}>`)
      )
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(textDisplay((source.content || '-').slice(0, 1800)));

    const payload = v2Payload(container);
    if (entry?.starboard_message_id) {
      const existing = await channel.messages.fetch(entry.starboard_message_id).catch(() => null);
      if (existing) {
        await existing.edit(payload).catch(() => {});
        upsertStarEntry(guild.id, source.id, {
          starboardMessageId: existing.id,
          authorId: source.author?.id ?? '-',
          sourceChannelId: source.channel.id,
          stars,
        });
        return;
      }
    }

    const sent = await channel.send(payload).catch(() => null);
    if (sent) {
      upsertStarEntry(guild.id, source.id, {
        starboardMessageId: sent.id,
        authorId: source.author?.id ?? '-',
        sourceChannelId: source.channel.id,
        stars,
      });
    }
    return;
  }

  if (entry?.starboard_message_id && stars < config.threshold) {
    const existing = await channel.messages.fetch(entry.starboard_message_id).catch(() => null);
    await existing?.delete().catch(() => {});
    deleteStarEntry(guild.id, source.id);
  }
}

module.exports = {
  name: Events.MessageReactionAdd,

  async execute(reaction, user) {
    if (user.bot || reaction.emoji.name !== STAR) return;
    if (reaction.partial) await reaction.fetch().catch(() => {});
    if (reaction.message.partial) await reaction.message.fetch().catch(() => {});
    if (!reaction.message.guild) return;

    await renderStarboard(reaction.message.guild, reaction.message);
  },
};

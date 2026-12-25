'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const {
  getSuggestionConfig,
  createSuggestion,
  setSuggestionMessage,
  getSuggestionVotes,
} = require('../../database/suggestions');
const { buildSuggestionCard } = require('../../ui/server');
const { renderInfoCard, imagePayloadWithRows } = require('../../ui/image');
const { baseContainer, textDisplay, v2Payload } = require('../../ui/components');
const { AttachmentBuilder, MediaGalleryBuilder } = require('discord.js');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

/** Member avatar as a data URI so Chromium never fetches it remotely. */
async function avatarDataUri(user) {
  try {
    const url = user.displayAvatarURL({ size: 256, extension: 'png' });
    const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return null;
    const type = (response.headers.get('content-type') || 'image/png').split(';')[0];
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.length || bytes.length > 1_000_000) return null;
    return `data:${type};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
}

module.exports = {
  name: 'suggest',
  aliases: ['اقترح', 'اقتراح'],
  category: 'guild',
  description: 'Send a suggestion to the suggestions channel',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));

    const content = args.join(' ').trim();
    if (!content) return message.reply(buildErrorNotice(lang, 'server.suggestUsage'));

    const config = getSuggestionConfig(message.guild.id);
    const channel = config.channel_id
      ? message.guild.channels.cache.get(config.channel_id)
      : null;
    if (!channel?.isTextBased()) return message.reply(buildErrorNotice(lang, 'server.suggestNoChannel'));

    const suggestion = createSuggestion(message.guild.id, message.author.id, content.slice(0, 1000));
    const container = buildSuggestionCard({
      suggestion,
      votes: getSuggestionVotes(suggestion.id),
      lang,
      canManage: message.member.permissions.has(PermissionsBitField.Flags.ManageGuild),
    });
    const avatar = await avatarDataUri(message.author);
    const image = await renderInfoCard({
      lang,
      title: t(lang, 'server.suggestionTitle'),
      subtitle: message.author.username,
      badge: `#${suggestion.id}`,
      art: avatar ? `<div class="hero"><img src="${avatar}" alt=""></div>` : '',
      text: content,
      footer: t(lang, 'brand.footer'),
      height: 560,
    });
    const sent = image
      ? await channel.send(imagePayloadWithRows(image, 'loayx-suggestion.png', container))
      : await channel.send(v2Payload(container));
    setSuggestionMessage(suggestion.id, sent.id);

    // No noisy channel reply: a clean DM card instead (silently skipped if DMs are closed).
    const dmImage = await renderInfoCard({
      lang,
      title: t(lang, 'server.suggestionTitle'),
      subtitle: `#${suggestion.id}`,
      badge: t(lang, 'server.pending'),
      art: avatar ? `<div class="hero"><img src="${avatar}" alt=""></div>` : '',
      text: content,
      footer: `#${channel.name ?? channel.id}`,
      height: 560,
    });
    const dmContainer = baseContainer(COLORS.neon)
      .addTextDisplayComponents(textDisplay(`## ${getEmoji('suggestion')} ${t(lang, 'server.suggestionTitle')}`))
      .addTextDisplayComponents(
        textDisplay(t(lang, 'server.suggestionSent', { id: suggestion.id, channel: `<#${channel.id}>` }))
      );
    const dmFiles = [];
    if (dmImage) {
      dmContainer.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({ media: { url: 'attachment://loayx-suggestion-dm.png' } })
      );
      dmFiles.push(new AttachmentBuilder(dmImage, { name: 'loayx-suggestion-dm.png' }));
    }
    if (typeof message.author.send === 'function') {
      await message.author.send(v2Payload(dmContainer, { files: dmFiles })).catch(() => {});
    }
  },
};

'use strict';

const { AttachmentBuilder, MediaGalleryBuilder } = require('discord.js');
const { ensureUser } = require('../../database/users');
const { getRank } = require('../../database/levels');
const { buildProfileView } = require('../../ui/profile');
const { getEmoji } = require('../../brand');
const { v2Payload } = require('../../ui/components');
const { renderInfoBanner } = require('../../ui/image');
const { t } = require('../../i18n');

module.exports = {
  name: 'profile',
  aliases: ['p2', 'me'],
  category: 'profile',
  description: 'View a LOAYX profile',

  async execute(message) {
    const target = message.mentions.users.first() ?? message.author;
    const record = ensureUser(target.id, target.username);
    const lang = record.language;
    const container = buildProfileView({ user: target, record, lang });

    // Dynamic information banner built from the member's real data.
    const rank = getRank(target.id);
    const banner = await renderInfoBanner({
      lang,
      section: 'profile',
      name: target.username,
      subtitle: record.title ? `${record.title} · @${target.username}` : `@${target.username}`,
      avatarUrl: target.displayAvatarURL({ size: 256, extension: 'png' }),
      rows: [
        { label: t(lang, 'profile.level'), value: String(rank.level) },
        { label: 'XP', value: `${rank.progress} / ${rank.needed}` },
        { label: t(lang, 'economy.wallet'), value: `${record.coins} ${getEmoji('loayxcoin')}` },
        { label: t(lang, 'economy.bank'), value: `${record.bank} ${getEmoji('loayxcoin')}` },
        { label: t(lang, 'profile.reputation'), value: String(record.reputation) },
        { label: lang === 'ar' ? 'الرسائل' : 'Messages', value: String(record.message_count ?? 0) },
      ],
      progress: rank.needed ? Math.round((rank.progress / rank.needed) * 100) : 0,
      progressLabel: `${rank.progress}/${rank.needed} XP`,
      chips: [t(lang, 'brand.name'), t(lang, 'brand.tagline')],
      footer: t(lang, 'brand.footer'),
    });

    const files = [];
    if (banner) {
      container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({ media: { url: 'attachment://loayx-profile.png' } })
      );
      files.push(new AttachmentBuilder(banner, { name: 'loayx-profile.png' }));
    }

    await message.reply(v2Payload(container, { files }));
  },
};

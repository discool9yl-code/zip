'use strict';

const { resolveLang } = require('../../utils/lang');
const { listFriends } = require('../../database/friends');
const { buildNotice } = require('../../ui/notice');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { getEmoji } = require('../../brand');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'friends',
  category: 'social',
  description: 'Show your friends list',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const friends = listFriends(message.author.id);

    if (friends.length) {
      const rows = await Promise.all(
        friends.map(async (id, index) => {
          const user = await message.client.users.fetch(id).catch(() => null);
          return { label: `#${index + 1}`, value: user?.username ?? id };
        })
      );
      const image = await renderInfoCard({
        lang,
        title: t(lang, 'friends.title'),
        subtitle: message.author.username,
        badge: String(friends.length),
        rows,
        footer: t(lang, 'brand.footer'),
      });
      if (image) return message.reply(imagePayload(image, 'loayx-friends.png'));
    }

    await message.reply(
      buildNotice({
        title: `${getEmoji('friends')} ${t(lang, 'friends.title')}`,
        media: { type: 'banner', name: 'social' },
        message: friends.length
          ? friends.map((id) => `• <@${id}>`).join('\n')
          : t(lang, 'friends.empty'),
        color: COLORS.neon,
      })
    );
  },
};

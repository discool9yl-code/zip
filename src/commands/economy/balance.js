'use strict';

const { resolveLang } = require('../../utils/lang');
const { getBalance } = require('../../database/economy');
const { buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'balance',
  aliases: ['bal', 'wallet', 'رصيدي', 'فلوسي', 'محفظتي', 'رصيد'],
  category: 'economy',
  description: 'Show your coin balance',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const { coins, bank } = getBalance(message.author.id);

    const image = await renderInfoCard({
      lang,
      title: t(lang, 'economy.balanceTitle'),
      subtitle: message.author.username,
      badge: t(lang, 'brand.name'),
      rows: [
        { label: t(lang, 'economy.wallet'), value: `${getEmoji('coins')} ${coins}` },
        { label: t(lang, 'economy.bank'), value: `${bank}` },
        { label: t(lang, 'economy.total'), value: `${coins + bank}` },
      ],
      accent: '#FFFFFF',
      footer: t(lang, 'brand.footer'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-balance.png'));

    await message.reply(
      buildNotice({
        title: `${getEmoji('wallet')} ${t(lang, 'economy.balanceTitle')}`,
        media: { type: 'banner', name: 'economy' },
        message: [
          `**${t(lang, 'economy.wallet')}** · ${getEmoji('coins')} ${coins}`,
          `**${t(lang, 'economy.bank')}** · ${bank}`,
          `**${t(lang, 'economy.total')}** · ${coins + bank}`,
        ].join('\n'),
        color: COLORS.neon,
      })
    );
  },
};

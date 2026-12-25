'use strict';

const { resolveLang } = require('../../utils/lang');
const { useItem } = require('../../database/shop');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'use',
  aliases: ['استخدم'],
  category: 'economy',
  description: 'Equip an item title from your inventory',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const itemId = (args[0] || '').toLowerCase();
    if (!itemId) return message.reply(buildErrorNotice(lang, 'shop.itemMissing'));

    const result = useItem(message.author.id, itemId, lang);
    if (!result.ok) {
      return message.reply(
        buildErrorNotice(lang, result.reason === 'not-owned' ? 'shop.notOwned' : 'shop.itemMissing')
      );
    }

    await message.reply(
      buildNotice({
        title: `${ICONS.crown} ${t(lang, 'shop.useTitle')}`,
        message: t(lang, 'shop.useDone', { title: result.title }),
        color: COLORS.success,
      })
    );
  },
};

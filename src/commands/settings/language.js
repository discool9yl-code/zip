'use strict';

const { config } = require('../../config');
const { ensureUser, setUserLanguage } = require('../../database/users');
const { t } = require('../../i18n');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');

module.exports = {
  name: 'language',
  aliases: ['lang'],
  category: 'settings',
  description: 'Choose the language LOAYX speaks to you',

  async execute(message, args) {
    ensureUser(message.author.id, message.author.username);
    const chosen = (args[0] || '').toLowerCase();

    if (!['en', 'ar'].includes(chosen)) {
      const record = ensureUser(message.author.id, message.author.username);
      const lang = record.language;
      const container = baseContainer(COLORS.neon)
        .addTextDisplayComponents(textDisplay(`## ${ICONS.globe} ${t(lang, 'language.title')}`))
        .addSeparatorComponents(separator())
        .addTextDisplayComponents(
          textDisplay(
            [
              `**${t(lang, 'language.current')}** · ${
                lang === 'ar' ? t(lang, 'language.optionArabic') : t(lang, 'language.optionEnglish')
              }`,
              '',
              `${ICONS.sparkle} ${t(lang, 'language.usage', { prefix: config.prefix })}`,
            ].join('\n')
          )
        );
      await message.reply(v2Payload(container));
      return;
    }

    const record = setUserLanguage(message.author.id, chosen);
    const lang = record.language;

    const container = baseContainer(COLORS.neon)
      .addTextDisplayComponents(textDisplay(`## ${ICONS.globe} ${t(lang, 'language.title')}`))
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(
          [
            `**${t(lang, 'language.current')}** · ${
              lang === 'ar' ? t(lang, 'language.optionArabic') : t(lang, 'language.optionEnglish')
            }`,
            '',
            `${ICONS.sparkle} ${t(lang, 'language.changed')}`,
          ].join('\n')
        )
      );

    await message.reply(v2Payload(container));
  },
};

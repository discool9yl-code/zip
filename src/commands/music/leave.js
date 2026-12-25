'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { destroySession } = require('../../music/manager');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'leave',
  aliases: ['اطلع', 'اخرج', 'dc', 'off'],
  category: 'music',
  description: 'Leave the voice channel and end the session',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    destroySession(message.guild.id);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.leaveTitle')}`,
        message: t(lang, 'music.left'),
        color: COLORS.success,
      })
    );
  },
};

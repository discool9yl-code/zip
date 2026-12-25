'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { goPrevious } = require('../../music/manager');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'previous',
  aliases: ['السابق', 'prev'],
  category: 'music',
  description: 'Play the previous song',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const played = goPrevious(context.session);
    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.previousTitle')}`,
        message: t(lang, played ? 'music.previousPlayed' : 'music.noPrevious'),
        color: played ? COLORS.success : COLORS.warning,
      })
    );
  },
};

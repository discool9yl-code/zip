'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { setVolume, ensurePanel } = require('../../music/manager');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'volume',
  aliases: ['الصوت', 'صوت'],
  category: 'music',
  description: 'Set the music volume (1-100)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const value = Number(args[0]);
    if (!Number.isInteger(value) || value < 1 || value > 100) {
      return message.reply(
        buildNotice({
          title: `${ICONS.note} ${t(lang, 'music.volumeTitle')}`,
          message: t(lang, 'music.volumeCurrent', { volume: context.session.state.volume }),
          color: COLORS.neon,
        })
      );
    }

    const volume = setVolume(context.session, value);
    await ensurePanel(context.session, lang);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.volumeTitle')}`,
        message: t(lang, 'music.volumeSet', { volume }),
        color: COLORS.success,
      })
    );
  },
};

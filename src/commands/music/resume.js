'use strict';

const { AudioPlayerStatus } = require('@discordjs/voice');
const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { ensurePanel } = require('../../music/manager');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'resume',
  aliases: ['كمل', 'متابعة'],
  category: 'music',
  description: 'Resume the paused song',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const { session } = context;
    if (!session.state.current) return message.reply(buildErrorNotice(lang, 'music.nothingPlaying'));

    if (session.player.state.status !== AudioPlayerStatus.Paused) {
      return message.reply(buildErrorNotice(lang, 'music.nothingPaused'));
    }

    session.player.unpause();
    await ensurePanel(session, lang);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.resumeTitle')}`,
        message: t(lang, 'music.resumed'),
        color: COLORS.success,
      })
    );
  },
};

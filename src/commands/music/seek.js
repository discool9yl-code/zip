'use strict';

const { resolveLang } = require('../../utils/lang');
const { parseTimestamp } = require('../../utils/time');
const { requireVoice } = require('../../music/guard');
const { seek, ensurePanel } = require('../../music/manager');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'seek',
  aliases: ['تقدم', 'تقديم'],
  category: 'music',
  description: 'Jump to a position in the song (seconds or m:ss)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const seconds = parseTimestamp(args[0]);
    if (seconds === null) return message.reply(buildErrorNotice(lang, 'music.seekUsage'));

    const done = seek(context.session, seconds);
    if (done) await ensurePanel(context.session, lang);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.seekTitle')}`,
        message: t(lang, done ? 'music.seekDone' : 'music.nothingPlaying', {
          time: args[0],
        }),
        color: done ? COLORS.success : COLORS.warning,
      })
    );
  },
};

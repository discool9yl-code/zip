'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { removeTrack } = require('../../music/queue');
const { ensurePanel } = require('../../music/manager');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'remove',
  aliases: ['شيل', 'احذف'],
  category: 'music',
  description: 'Remove a song from the queue by its number',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const position = Number(args[0]);
    if (!Number.isInteger(position)) return message.reply(buildErrorNotice(lang, 'music.removeUsage'));

    const result = removeTrack(context.session.state, position);
    if (!result.ok) return message.reply(buildErrorNotice(lang, 'music.removeInvalid'));

    await ensurePanel(context.session, lang);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.removeTitle')}`,
        message: t(lang, 'music.removeDone', { title: result.track.title }),
        color: COLORS.success,
      })
    );
  },
};

'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { createSession, ensurePanel } = require('../../music/manager');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'join',
  aliases: ['ادخل'],
  category: 'music',
  description: 'Join your voice channel without playing anything',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang, { needSession: false });
    if (!context) return;

    const session =
      context.session ??
      createSession({
        client: message.client,
        guild: message.guild,
        voiceChannel: context.memberChannel,
        textChannel: message.channel,
        volume: context.config.default_volume,
      });
    session.ownerId = session.ownerId ?? message.author.id;
    await ensurePanel(session, lang);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.joinTitle')}`,
        message: t(lang, 'music.joined', { channel: `<#${context.memberChannel.id}>` }),
        color: COLORS.success,
      })
    );
  },
};

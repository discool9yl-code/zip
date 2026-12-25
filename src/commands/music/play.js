'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { resolveTrack } = require('../../music/sources');
const { addTrack, advance } = require('../../music/queue');
const { createSession, playTrack, ensurePanel } = require('../../music/manager');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'play',
  aliases: ['p', 'شغل', 'تشغيل'],
  category: 'music',
  description: 'Play a song URL, file or search text',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang, { needSession: false });
    if (!context) return;

    const query = args.join(' ').trim();
    if (!query) return message.reply(buildErrorNotice(lang, 'music.playUsage'));

    const resolved = await resolveTrack(query);
    if (resolved.error) {
      const key = resolved.error === 'ytdlp-missing' ? 'music.ytdlpMissing' : 'music.invalidSource';
      return message.reply(buildErrorNotice(lang, key));
    }

    const track = {
      ...resolved,
      requesterId: message.author.id,
      requesterName: message.author.username,
      requestedAt: Date.now(),
    };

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

    const added = addTrack(session.state, track);
    if (!added.ok) return message.reply(buildErrorNotice(lang, 'music.duplicate'));

    const wasIdle = !session.state.current;
    if (wasIdle) {
      const next = advance(session.state);
      playTrack(session, next.track);
    }

    await ensurePanel(session, lang);

    if (!wasIdle) {
      await message.reply(
        buildNotice({
          title: `${ICONS.note} ${t(lang, 'music.addedTitle')}`,
          message: t(lang, 'music.added', { title: track.title, position: session.state.queue.length }),
          color: COLORS.neon,
        })
      );
    }
  },
};

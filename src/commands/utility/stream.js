'use strict';

const { resolveLang } = require('../../utils/lang');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

/**
 * Discord does not let bots open a camera or Go Live / share their screen:
 * that capability exists only in user clients, never in the bot API.
 * This command says so honestly and offers what the bot CAN do in voice.
 */
module.exports = {
  name: 'stream',
  aliases: ['share', 'screen', 'كاميرا', 'شير'],
  category: 'utility',
  description: 'Can LOAYX open a camera or share screen? (Discord limits)',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);

    return message.reply(buildNotice({
      title: `${ICONS.sparkle} ${ar('الشير والكاميرا', 'Screen share & camera')}`,
      message: [
        voice(lang, 'streamHonest', 'Discord does not allow bots to open a camera or share their screen.'),
        '',
        ar('اللي أقدر أسويه لك بالروم الصوتي:', 'What I CAN do in voice:'),
        ar('• `!join` أدخل الروم معكم', '• `!join` join your voice channel'),
        ar('• `!play <أغنية>` موسيقى بصوت نقي 96kbps + فلاتر `!filter`', '• `!play <song>` music at 96kbps with `!filter` effects'),
        ar('• تفتح أنت الشير من جهازك وكلنا نشوفه بالروم نفسه', '• You share from your own device and everyone watches in the same channel'),
      ].join('\n'),
      color: COLORS.neon,
    }));
  },
};

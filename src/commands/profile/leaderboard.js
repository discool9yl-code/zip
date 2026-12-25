'use strict';

const { resolveLang } = require('../../utils/lang');
const { getXpLeaderboard } = require('../../database/profile');
const { buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { renderInfoBanner, imagePayloadWithRows } = require('../../ui/image');
const { baseContainer, button, buttonRow } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

const MEDALS = ['🥇', '🥈', '🥉'];

module.exports = {
  name: 'leaderboard',
  aliases: ['top', 'lb'],
  category: 'profile',
  description: 'Show the XP leaderboard',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    // Only this server's members: other servers' members must never leak here.
    const members = new Set(require('../../database/memberGuilds').idsFor(message.guild.id));
    const rows = getXpLeaderboard(100).filter((row) => members.has(row.id)).slice(0, 10);

    const lines = rows.length
      ? rows
          .map((row, index) => {
            const place = MEDALS[index] ?? `#${index + 1}`;
            return `${place} **${row.username ?? row.id}** · Lv ${row.level} · ${row.xp} XP`;
          })
          .join('\n')
      : t(lang, 'profile.leaderboardEmpty');

    const banner = await renderInfoBanner({
      lang,
      section: 'leaderboard',
      name: t(lang, 'profile.leaderboardTitle'),
      subtitle: 'Top 10 · LOAYX',
      rows: rows.length
        ? rows.map((row, index) => ({
            label: `${MEDALS[index] ?? `#${index + 1}`} ${row.username ?? row.id}`,
            value: `Lv ${row.level} · ${row.xp} XP`,
          }))
        : [{ label: 'LOAYX', value: t(lang, 'profile.leaderboardEmpty') }],
      footer: t(lang, 'brand.footer'),
    });
    const controls = baseContainer().addActionRowComponents(
      buttonRow([
        button({ id: `lb:xp:${message.author.id}`, label: 'XP', style: 1, emoji: getEmoji('level') }),
        button({ id: `lb:wealth:${message.author.id}`, label: lang === 'ar' ? 'الأغنى' : 'Wealth', style: 2, emoji: getEmoji('crown') }),
        button({ id: `lb:games:${message.author.id}`, label: lang === 'ar' ? 'الألعاب' : 'Games', style: 2, emoji: getEmoji('games') }),
        button({ id: `lb:stolen:${message.author.id}`, label: lang === 'ar' ? 'السرقات' : 'Heists', style: 2, emoji: getEmoji('warning') }),
      ])
    );
    if (banner) return message.reply(imagePayloadWithRows(banner, 'loayx-leaderboard.png', controls));

    await message.reply(
      buildNotice({
        title: `${getEmoji('crown')} ${t(lang, 'profile.leaderboardTitle')}`,
        message: lines,
        color: COLORS.neon,
      })
    );
  },
};

'use strict';

const { resolveLang } = require('../../utils/lang');
const jobs = require('../../database/jobs');
const { JOBS, salaryFor } = require('../../data/jobs');
const { buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../../src/brand');
const { COLORS } = require('../../ui/theme');

const ar = (lang, a, b) => (lang === 'ar' ? a : b);
const money = (n) => Number(n ?? 0).toLocaleString('en-US');
const name = (job, lang) => (lang === 'ar' ? job.ar : job.en);

module.exports = {
  // Disabled per owner request: the jobs system is retired but kept for a
  // possible return. Tables and member data are untouched.
  enabled: false,
  name: 'job',
  aliases: ['وظيفة', 'وظائف', 'عمل'],
  category: 'economy',
  description: 'Jobs: list, apply, work, quit, status',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const guildId = message.guild.id;
    const userId = message.author.id;
    const action = (args[0] || 'list').toLowerCase();
    const notice = (title, text, color = COLORS.neon) => message.reply(buildNotice({ title: `${getEmoji('business')} ${title}`, message: text, color }));

    if (action === 'apply' || action === 'تقديم') {
      const job = JOBS.find((entry) => entry.id === (args[1] || '').toLowerCase());
      if (!job) return notice(ar(lang, 'الوظائف', 'Jobs'), ar(lang, 'اكتب: `!job apply <id>`\n', 'Use: `!job apply <id>`\n') + JOBS.map((j) => `\`${j.id}\` · ${name(j, lang)}`).join('\n'), COLORS.warning);
      const result = jobs.hire(guildId, userId, job.id);
      if (!result.ok) {
        const msg = result.reason === 'employed' ? ar(lang, 'عندك وظيفة نشطة، استقل أولاً.', 'You already have a job, quit first.') : ar(lang, 'وظيفة غير معروفة.', 'Unknown job.');
        return notice(ar(lang, 'التوظيف', 'Hiring'), msg, COLORS.warning);
      }
      return notice(ar(lang, 'تم التوظيف', 'Hired'), ar(lang, `اشتغلت ${name(job, lang)} · الراتب الأساسي ${money(job.salary)}`, `You are now ${name(job, lang)} · base salary ${money(job.salary)}`), COLORS.success);
    }

    if (action === 'work' || action === 'دوام') {
      const result = jobs.work(guildId, userId);
      if (!result.ok) {
        const msg = result.reason === 'nojob'
          ? ar(lang, 'ما عندك وظيفة. `!job list` ثم `!job apply <id>`', 'No job yet. `!job list` then `!job apply <id>`')
          : ar(lang, `انتظر \`${result.wait}\` ثانية قبل الدوام التالي.`, `Wait \`${result.wait}\` seconds before working again.`);
        return notice(ar(lang, 'الدوام', 'Work'), msg, COLORS.warning);
      }
      return notice(ar(lang, 'تم الدوام', 'Shift complete'), ar(lang, `ربحت **${money(result.salary)}** · XP ${result.xp} · المستوى ${result.level}${result.promoted ? ' · ترقية!' : ''}`, `Earned **${money(result.salary)}** · XP ${result.xp} · level ${result.level}${result.promoted ? ' · promoted!' : ''}`), COLORS.success);
    }

    if (action === 'quit' || action === 'استقالة') {
      const left = jobs.quit(guildId, userId);
      return notice(ar(lang, 'الاستقالة', 'Quit'), left ? ar(lang, 'استقلت من وظيفتك.', 'You left your job.') : ar(lang, 'ما عندك وظيفة نشطة.', 'No active job.'), left ? COLORS.success : COLORS.warning);
    }

    if (action === 'info' || action === 'حالتي') {
      const entry = jobs.getActiveJob(guildId, userId);
      if (!entry) return notice(ar(lang, 'وظيفتي', 'My job'), ar(lang, 'ما عندك وظيفة نشطة.', 'No active job.'), COLORS.warning);
      const job = JOBS.find((j) => j.id === entry.job_id);
      return notice(ar(lang, 'وظيفتي', 'My job'), ar(lang, `${name(job, lang)} · المستوى ${entry.level} · XP ${entry.xp} · إجمالي الدخل ${money(entry.total_earned)}\nالراتب الحالي: ${money(salaryFor(job, entry.level))}`, `${name(job, lang)} · level ${entry.level} · XP ${entry.xp} · total ${money(entry.total_earned)}\nCurrent salary: ${money(salaryFor(job, entry.level))}`));
    }

    return notice(
      ar(lang, 'الوظائف', 'Jobs'),
      JOBS.map((job) => `${getEmoji('rank')} \`${job.id}\` · **${name(job, lang)}** · ${money(job.salary)}`).join('\n') +
        ar(lang, '\n\n`!job apply <id>` · `!job work` · `!job info` · `!job quit`', '\n\n`!job apply <id>` · `!job work` · `!job info` · `!job quit`')
    );
  },
};

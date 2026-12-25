'use strict';

const { resolveLang } = require('../../utils/lang');
const { checkCooldown } = require('../../utils/cooldowns');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

const OFFLINE_LINES = [
  'مزاجي اليوم كسول ولا عندي مخصنات ذكاء 😂 سوّل عن الأسعار أرد عليك صح، غيرها اسأل بشر.',
  'الذكاء الاصطناعي مطفي عندي (ما فيه مفتاح)، بس عندي شخصية 😎 اسألني عن أوامر البوت.',
  'هههههه لا تشغلني بشغل الذكاء، أنا بوت ألعاب واقتصاد 😂 جرّب `!help`',
];

/**
 * Optional AI replies (NovaNight-style), powered by the Anthropic API only
 * when ANTHROPIC_API_KEY is configured. Without a key it answers honestly
 * in character instead of pretending to think.
 */
module.exports = {
  name: 'ai',
  aliases: ['ذكاء', 'اسأل'],
  category: 'utility',
  description: 'Ask LOAYX a question (uses your Anthropic key when configured)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = lang === 'ar';
    const question = args.join(' ').trim();
    const title = `${ICONS.sparkle} ${ar ? 'اسأل LOAYX' : 'Ask LOAYX'}`;

    if (!question) {
      return message.reply(buildNotice({ title, message: voice(lang, 'error', 'Ask me something: !ai <question>'), color: COLORS.warning }));
    }

    const wait = checkCooldown(`ai:${message.author.id}`, 10_000);
    if (wait > 0) {
      return message.reply(buildNotice({ title, message: voice(lang, 'cooldown', 'Wait a bit.', { seconds: wait }), color: COLORS.warning }));
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return message.reply(buildNotice({
        title,
        message: OFFLINE_LINES[Math.floor(Math.random() * OFFLINE_LINES.length)],
        color: COLORS.neon,
      }));
    }

    await message.channel.sendTyping().catch(() => {});
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001',
          max_tokens: 500,
          system: lang === 'ar'
            ? 'أنت LOAYX، بوت ديسكورد بأسلوب سعودي ودي ومحترم. أجب باختصار واضح لا يتجاوز ثلاثة أسطر. إذا سُئلت عن أوامر البوت قل: استخدم !help.'
            : 'You are LOAYX, a friendly Discord bot. Answer briefly in at most three lines. If asked about commands, say: use !help.',
          messages: [{ role: 'user', content: question.slice(0, 1000) }],
        }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const text = (data.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
      return message.reply(buildNotice({
        title,
        message: (text || voice(lang, 'error', 'No answer.')).slice(0, 1800),
        color: COLORS.neon,
      }));
    } catch (error) {
      return message.reply(buildNotice({
        title,
        message: `${voice(lang, 'error', 'The AI is busy right now.')}\n-# ${String(error.message).slice(0, 120)}`,
        color: COLORS.warning,
      }));
    }
  },
};

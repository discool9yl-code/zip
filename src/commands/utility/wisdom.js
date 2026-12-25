'use strict';

const { resolveLang } = require('../../utils/lang');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

const WISDOMS = {
  ar: [
    ['خير الكلام ما قل ودل', '— مثل عربي'],
    ['من جدّ وجد، ومن زرع حصد', '— مثل عربي'],
    ['الصبر مفتاح الفرج', '— مثل عربي'],
    ['العقل زينة', '— مثل عربي'],
    ['من حفر حفرة لأخيه وقع فيها', '— مثل عربي'],
    ['درهم وقاية خير من قنطار علاج', '— مثل عربي'],
    ['اتق شر من أحسنت إليه', '— مثل عربي'],
    ['العلم في الصغر كالنقش على الحجر', '— مثل عربي'],
    ['إذا تمنيت شيئاً فاعمل له، ولا تنتظر أن يأتيك', '— حكمة'],
    ['الوقت كالسيف، إن لم تقطعه قطعك', '— مثل عربي'],
  ],
  en: [
    ['Slow and steady wins the race', '— Aesop'],
    ['Patience is a virtue', '— Proverb'],
    ['Knowledge is power', '— Francis Bacon'],
    ['Actions speak louder than words', '— Proverb'],
    ['Time is money', '— Benjamin Franklin'],
    ['Better late than never', '— Proverb'],
  ],
};

let lastIndex = -1;

module.exports = {
  name: 'wisdom',
  aliases: ['حكمة', 'حكمه'],
  category: 'utility',
  description: 'A random wisdom quote',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const list = WISDOMS[lang] ?? WISDOMS.en;
    let index = Math.floor(Math.random() * list.length);
    if (list.length > 1 && index === lastIndex) index = (index + 1) % list.length;
    lastIndex = index;
    const [text, author] = list[index];
    await message.reply(buildNotice({
      title: `${ICONS.sparkle} ${lang === 'ar' ? 'حكمة' : 'Wisdom'}`,
      message: `${voice(lang, 'generic', 'Here you go:')}\n\n> ${text}\n-# ${author}`,
      color: COLORS.neon,
    }));
  },
};

'use strict';

const { resolveLang } = require('../../utils/lang');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

const JOKES = {
  ar: [
    'مرة واحد راح للدكتور قاله: يا دكتور كل ما أشرب قهوة عيني توجعني. قاله الدكتور: جرّب تشيل الملعقة من الكوب 😂',
    'مرة واحد بخيل مات، كتبوا على قبره: خسرنا رجلاً عزيزاً… بس الحمد لله ما عنده ورثة 😭',
    'مرة واحد محشش سألوه: ليش لابس نظارة سوداء بالليل؟ قال: عشان أشوف المستقبل مظلم 😎',
    'مرة مدرس سأل طالب: ما هو أكبر حيوان؟ قال الطالب: الفيل. قال المدرس: غلط، أكبر حيوان هو اللي ما يذاكر 😂',
    'مرة واحد راح للبقالة قال: عندكم سكر؟ قالوا: ايه. قال: الله يشفيكم 😂',
    'مرة واحد غبي اشترى ساعة، ضبطها على توقيت لندن عشان يصير عنده ساعة عالمية ⌚',
    'مرة واحد طلع فوق العمارة وصاح: أنا ملك العالم! جاره قال: انزل يا مجنون الشمس حارة 😂',
    'مرة واحد نام على الشارع، مر عليه شرطي سأله: وش تسوي هنا؟ قال: أنا في إجازة، والشارع فندقي 😴',
  ],
  en: [
    'Why did the scarecrow win an award? Because he was outstanding in his field 🌾',
    'I told my wife she was drawing her eyebrows too high. She looked surprised 😂',
    'Why don\'t scientists trust atoms? Because they make up everything ⚛️',
    'I\'m reading a book about anti-gravity. It\'s impossible to put down 📚',
    'Why did the coffee file a police report? It got mugged ☕',
    'What do you call a fish without eyes? A fsh 🐟',
  ],
};

let lastIndex = -1;

module.exports = {
  name: 'joke',
  aliases: ['نكتة', 'نكته'],
  category: 'games',
  description: 'A random joke',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const list = JOKES[lang] ?? JOKES.en;
    let index = Math.floor(Math.random() * list.length);
    if (list.length > 1 && index === lastIndex) index = (index + 1) % list.length;
    lastIndex = index;
    await message.reply(buildNotice({
      title: `${ICONS.sparkle} ${lang === 'ar' ? 'نكتة' : 'Joke'}`,
      message: `${list[index]}\n-# ${voice(lang, 'funny', 'Classic')}`,
      color: COLORS.neon,
    }));
  },
};

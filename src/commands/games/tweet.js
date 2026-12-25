'use strict';

const { resolveLang } = require('../../utils/lang');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

const TWEETS = {
  ar: [
    'أنا مو كسول، أنا أستمتع بتوفير الطاقة 😴',
    'أكلت اليوم ثلاث وجبات ووجبة خفيفة.. الخفيفة كانت برجر 😋',
    'أمي قالت "روح ذاكر" قلتها "بحلم بالنجاح" 😂',
    'أحلى شعور لما النت يرجع بعد ما طفى 💔',
    'جوالي صار أغلى مني، لو ضاع أبكي عليه مو علي 😭',
    'أنا شخص اجتماعي، بس اجتماعي مع النوم 🛌',
    'الدوام أحلى شي فيه وقت الانصراف 🚶',
    'قلت أببدأ أسبوع صحي.. بدأنا بالبطاطس المقلية 🍟',
  ],
  en: [
    'I\'m not lazy, I\'m just conserving energy 😴',
    'My phone is worth more than me at this point 📱',
    'Adulting is checking if the wifi is back before checking if you\'re okay 😂',
    'I workout once a month... if I remember 💪',
    'Monday called, I declined the call ☎️',
    'My bed is a magical place where I remember everything I forgot to do 📝',
  ],
};

let lastIndex = -1;

module.exports = {
  name: 'tweet',
  aliases: ['تويت', 'تويته'],
  category: 'games',
  description: 'A random funny tweet-style line',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const list = TWEETS[lang] ?? TWEETS.en;
    let index = Math.floor(Math.random() * list.length);
    if (list.length > 1 && index === lastIndex) index = (index + 1) % list.length;
    lastIndex = index;
    await message.reply(buildNotice({
      title: `${ICONS.sparkle} ${lang === 'ar' ? 'تويتة' : 'Tweet'}`,
      message: `> ${list[index]}\n-# ${voice(lang, 'funny', 'Random funny line')}`,
      color: COLORS.neon,
    }));
  },
};

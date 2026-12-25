'use strict';

const { ButtonStyle } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { addGameResult } = require('../../database/games');
const { addCoins } = require('../../database/economy');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS } = require('../../ui/theme');

module.exports = {
  name: 'button',
  aliases: ['زر'],
  category: 'games',
  description: 'Reaction game: press the button the moment it appears',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = lang === 'ar';
    const id = Math.random().toString(36).slice(2, 9);
    const delay = 3000 + Math.floor(Math.random() * 8000);

    const waiting = baseContainer(COLORS.danger)
      .addTextDisplayComponents(textDisplay(`## 🔴 ${ar ? 'لعبة الزر' : 'The Button Game'}`))
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(textDisplay(ar ? 'استعد… الزر بيظهر فجأة! لا تستعجل 😂' : 'Get ready… the button appears suddenly! Don\'t jump early 😂'));
    const sent = await message.reply(v2Payload(waiting));

    await new Promise((resolve) => setTimeout(resolve, delay));

    const live = baseContainer(COLORS.success)
      .addTextDisplayComponents(textDisplay(`## 🔴 ${ar ? 'لعبة الزر' : 'The Button Game'}`))
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(textDisplay(ar ? '**الآن!** اضغط الزر بأسرع ما عندك ⚡' : '**NOW!** Smash that button ⚡'))
      .addActionRowComponents(buttonRow([
        button({ id: `buttongame:press:${id}`, label: ar ? 'اضغطني!' : 'Press me!', style: ButtonStyle.Danger }),
      ]));
    await sent.edit(v2Payload(live)).catch(() => {});

    let click = null;
    try {
      click = await sent.awaitMessageComponent({ time: 8000 });
    } catch {
      click = null;
    }

    if (!click) {
      const missed = baseContainer(COLORS.warning)
        .addTextDisplayComponents(textDisplay(`## 🔴 ${ar ? 'لعبة الزر' : 'The Button Game'}`))
        .addTextDisplayComponents(textDisplay(ar ? 'راحت عليكم… محد ضغط 😴 جرّبوا مرة ثانية `!button`' : 'Too slow… nobody pressed 😴 try `!button` again'));
      await sent.edit(v2Payload(missed)).catch(() => {});
      return;
    }

    try { addGameResult(click.user.id, 'button', 10, 1); addCoins(click.user.id, 5); } catch {}
    const done = baseContainer(COLORS.success)
      .addTextDisplayComponents(textDisplay(`## 🔴 ${ar ? 'لعبة الزر' : 'The Button Game'}`))
      .addTextDisplayComponents(textDisplay(`🏆 <@${click.user.id}> ${ar ? 'ضغطها أول واحد! +**10**' : 'pressed first! +**10**'}`));
    await click.update(v2Payload(done)).catch(() => {});
  },
};

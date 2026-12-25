'use strict';
const { ActionRowBuilder, ButtonStyle, ModalBuilder, PermissionsBitField, StringSelectMenuBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { baseContainer, button, buttonRow, textDisplay, v2Payload } = require('../ui/components');
const { getCommandSettings, updateCommandSettings } = require('../database/commandSettings');
const { getGuildSettings, updateGuildSettings } = require('../database/guilds');
const db = require('../database/custom');
const { config } = require('../config');

const PROTECTED = new Set(['control', 'help']);
const select = (id, placeholder, options) => new ActionRowBuilder().addComponents(
  new StringSelectMenuBuilder().setCustomId(id).setPlaceholder(placeholder).addOptions(options));
const card = (text, ...rows) => {
  const c = baseContainer().addTextDisplayComponents(textDisplay(text));
  if (rows.length) c.addActionRowComponents(...rows);
  return c;
};
const back = () => button({ id: 'control:home', label: 'رجوع' });

function home(guildId, client) {
  const prefix = getGuildSettings(guildId).prefix || config.prefix;
  const custom = db.list(guildId, 'custom');
  const rows = [];
  rows.push(buttonRow([
    button({ id: 'control:cats', label: 'الأوامر', style: ButtonStyle.Primary }),
    button({ id: 'control:ask:add', label: 'أضف أمر', style: ButtonStyle.Success }),
    button({ id: 'control:ask:nick', label: 'اسم البوت' }),
    button({ id: 'control:ask:prefix', label: 'البادئة' }),
  ]));
  rows.push(buttonRow([
    button({ id: 'control:ask:color', label: 'لون التصميم' }),
    button({ id: 'control:ask:roomname', label: 'اسم الرومات المؤقتة' }),
  ]));
  if (custom.length) rows.push(select('control:custom', 'أوامرك المضافة', custom.slice(0, 25).map((r) => ({ label: r.name, value: r.name }))));
  return card(`## لوحة التحكم\nالبادئة: \`${prefix}\` · أوامر مضافة: ${custom.length}`, ...rows);
}

function categories(client) {
  const names = [...new Set([...client.commands.values()].map((c) => c.category ?? 'other'))];
  return card('## اختر القسم', select('control:cat', 'القسم', names.slice(0, 25).map((n) => ({ label: n, value: n }))), buttonRow([back()]));
}

function commandList(client, category, page = 0) {
  const all = [...client.commands.values()].filter((c) => (c.category ?? 'other') === category).map((c) => c.name).sort();
  const pages = Math.ceil(all.length / 25) || 1;
  const p = Math.min(Math.max(page, 0), pages - 1);
  const buttons = [back()];
  if (pages > 1) buttons.push(button({ id: `control:page:${category}:${(p + 1) % pages}`, label: `صفحة ${p + 1}/${pages}` }));
  return card(`## ${category}`, select('control:cmd', 'الأمر', all.slice(p * 25, p * 25 + 25).map((n) => ({ label: n, value: n }))), buttonRow(buttons));
}

function commandCard(guildId, name) {
  const on = Boolean(getCommandSettings(guildId, name).enabled);
  const renamed = db.get(guildId, 'rename', name);
  const buttons = [];
  if (!PROTECTED.has(name)) buttons.push(button({ id: `control:toggle:${name}`, label: on ? 'طفّي الأمر' : 'شغّل الأمر', style: on ? ButtonStyle.Danger : ButtonStyle.Success }));
  buttons.push(button({ id: `control:ask:rename:${name}`, label: 'غيّر اسمه' }));
  if (renamed) buttons.push(button({ id: `control:reset:${name}`, label: 'الاسم الأصلي' }));
  buttons.push(back());
  return card(`## ${name}\nالحالة: ${on ? '🟢 شغال' : '🔴 طافي'}\nالاسم الحالي: \`${renamed ?? name}\``, buttonRow(buttons));
}

const FIELDS = {
  add: [['name', 'اسم الأمر (كلمة وحدة)', 30], ['text', 'رد البوت', 1500, true]],
  edit: [['text', 'الرد الجديد', 1500, true]],
  nick: [['text', 'اسم البوت في هالسيرفر', 32]],
  prefix: [['text', 'البادئة الجديدة', 5]],
  color: [['text', 'اللون بصيغة hex مثل #ff0000', 7]],
  roomname: [['text', 'مثال: روم {user}', 90]],
  rename: [['text', 'الاسم الجديد (كلمة وحدة)', 30]],
};

const validName = (guildId, client, name) =>
  /^\S{1,30}$/.test(name) && !client.commands.has(name) && !client.aliases.has(name)
  && !db.get(guildId, 'custom', name) && !db.list(guildId, 'rename').some((r) => r.value === name);

async function submit(interaction, client, kind, target) {
  const g = interaction.guildId;
  const value = interaction.fields.getTextInputValue('text').trim();
  const say = (text) => interaction.reply(v2Payload(card(text), { ephemeral: true }));
  if (!value) return say('الخانة فاضية');
  if (kind === 'add') {
    const name = interaction.fields.getTextInputValue('name').trim().toLowerCase();
    if (!validName(g, client, name)) return say('الاسم مستخدم أو فيه مسافة');
    db.set(g, 'custom', name, value);
  } else if (kind === 'edit') db.set(g, 'custom', target, value);
  else if (kind === 'rename') {
    const name = value.toLowerCase();
    if (!validName(g, client, name)) return say('الاسم مستخدم أو فيه مسافة');
    db.set(g, 'rename', target, name);
  } else if (kind === 'prefix') {
    if (/\s/.test(value)) return say('بدون مسافات');
    updateGuildSettings(g, { prefix: value });
  } else if (kind === 'color') {
    const hex = value.replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(hex)) return say('اكتب لون مثل #ff0000');
    db.set(g, 'setting', 'accent', String(parseInt(hex, 16)));
  } else if (kind === 'roomname') db.set(g, 'setting', 'roomname', value);
  else if (kind === 'nick') {
    const ok = await interaction.guild.members.editMe({ nick: value }).then(() => true, () => false);
    if (!ok) return say('ما قدرت أغير الاسم، تأكد من صلاحية Change Nickname');
  }
  return say('✅ انحفظ');
}

module.exports = {
  id: 'control',
  home,
  async execute(interaction, client) {
    if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageGuild)) {
      return interaction.reply(v2Payload(card('هذي للإدارة فقط'), { ephemeral: true }));
    }
    const g = interaction.guildId;
    const [, action, a, b] = interaction.customId.split(':');
    const value = interaction.values?.[0];
    const show = (c) => interaction.update(v2Payload(c));

    if (action === 'ask') {
      const modal = new ModalBuilder().setCustomId(`control:save:${a}${b ? `:${b}` : ''}`).setTitle('لوحة التحكم');
      for (const [id, label, max, long] of FIELDS[a]) {
        modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId(id).setLabel(label).setMaxLength(max).setStyle(long ? TextInputStyle.Paragraph : TextInputStyle.Short)));
      }
      return interaction.showModal(modal);
    }
    if (action === 'save') return submit(interaction, client, a, b);
    if (action === 'home') return show(home(g));
    if (action === 'cats') return show(categories(client));
    if (action === 'cat') return show(commandList(client, value));
    if (action === 'page') return show(commandList(client, a, Number(b)));
    if (action === 'cmd') return show(commandCard(g, value));
    if (action === 'toggle' && !PROTECTED.has(a)) {
      updateCommandSettings(g, a, { enabled: !getCommandSettings(g, a).enabled });
      return show(commandCard(g, a));
    }
    if (action === 'reset') {
      db.remove(g, 'rename', a);
      return show(commandCard(g, a));
    }
    if (action === 'custom') {
      return show(card(`## ${value}\n${db.get(g, 'custom', value)}`.slice(0, 3900), buttonRow([
        button({ id: `control:ask:edit:${value}`, label: 'عدّل الرد' }),
        button({ id: `control:del:${value}`, label: 'احذف', style: ButtonStyle.Danger }),
        back(),
      ])));
    }
    if (action === 'del') {
      db.remove(g, 'custom', a);
      return show(home(g));
    }
  },
};

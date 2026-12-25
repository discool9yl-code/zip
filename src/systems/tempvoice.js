'use strict';

const { ActionRowBuilder, ButtonStyle, SectionBuilder, StringSelectMenuBuilder, ThumbnailBuilder } = require('discord.js');
const { baseContainer, button, buttonRow, separator, textDisplay } = require('../ui/components');
const { COLORS } = require('../ui/theme');
const { getEmoji } = require('../brand');
const tempvoiceDb = require('../database/tempvoice');

const LIMIT_CYCLE = [0, 2, 3, 5, 10];

function nextLimit(current) {
  const index = LIMIT_CYCLE.indexOf(LIMIT_CYCLE.includes(current) ? current : 0);
  return LIMIT_CYCLE[(index + 1) % LIMIT_CYCLE.length];
}

/** Long answer: is this member the temp-room owner (or an admin)? */
function canControl(record, member) {
  if (!record || !member) return false;
  if (member.id === record.owner_id) return true;
  if (tempvoiceDb.isTrusted(record.channel_id, member.id)) return true;
  return Boolean(member.permissions?.has?.('ManageChannels'));
}

function buildPanel({ channel, record, lang }) {
  const ar = lang === 'ar';
  const everyone = channel.permissionOverwrites.cache.get(channel.guild.roles.everyone.id);
  const locked = everyone?.deny?.has('Connect') ?? false;
  const members = [...channel.members.values()].filter((m) => !m.user.bot);
  const others = members.filter((m) => m.id !== record.owner_id);

  const trusted = tempvoiceDb.listTrusted(channel.id);
  const cleanName = channel.name.replace(/^[🎧\s|]+/, '').trim() || channel.name;
  const ownerMember = channel.members.get(record.owner_id) ?? channel.guild.members.cache.get(record.owner_id);
  const avatarUrl = ownerMember?.displayAvatarURL?.() ?? channel.guild.iconURL?.() ?? '';
  const infoLines = [
    `${getEmoji('profile')} ${ar ? 'المالك' : 'Owner'} · <@${record.owner_id}>`,
    `${ar ? 'الحالة' : 'Status'} · ${locked ? (ar ? '🔒 مقفلة' : '🔒 Locked') : (ar ? '🔓 مفتوحة' : '🔓 Open')}`,
    `${ar ? 'حد الأعضاء' : 'Member limit'} · ${channel.userLimit === 0 ? '∞' : channel.userLimit}`,
    `${getEmoji('friends')} ${ar ? 'الأعضاء' : 'Members'} · ${channel.members.size}`,
    trusted.length ? `${getEmoji('shield')} ${ar ? 'الموثوقون' : 'Trusted'} · ${trusted.map((id) => `<@${id}>`).join(' ')}` : '',
    record.waiting_enabled ? `⏳ ${ar ? 'غرفة الانتظار مفعلة' : 'Waiting room on'}` : '',
  ].filter(Boolean).join('\n');
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('music')} ${cleanName}`))
    .addTextDisplayComponents(textDisplay('-# `01010100` · `11100101` · LOAYX ✦'))
    .addSeparatorComponents(separator());
  if (avatarUrl.startsWith('http')) {
    container.addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(textDisplay(infoLines))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatarUrl))
    );
  } else {
    container.addTextDisplayComponents(textDisplay(infoLines));
  }
  container.addSeparatorComponents(separator());

  container.addActionRowComponents(buttonRow([
    button({ id: `tempvoice:lock:${channel.id}`, label: locked ? (ar ? 'فتح الدخول' : 'Unlock') : (ar ? 'قفل الدخول' : 'Lock'), style: locked ? ButtonStyle.Success : ButtonStyle.Primary }),
    button({ id: `tempvoice:limit:${channel.id}`, label: ar ? 'الحد التالي' : 'Next limit', style: ButtonStyle.Secondary }),
    button({ id: 'form:open:tempvoice-rename', label: ar ? 'تغيير الاسم' : 'Rename', style: ButtonStyle.Secondary }),
  ]));

  if (others.length) {
    const kick = new StringSelectMenuBuilder()
      .setCustomId(`tempvoice:kick:${channel.id}`)
      .setPlaceholder(ar ? 'طرد عضو من الروم…' : 'Kick a member…');
    for (const m of others.slice(0, 25)) kick.addOptions({ label: m.user.username, value: m.id });
    container.addActionRowComponents(new ActionRowBuilder().addComponents(kick));

    const transfer = new StringSelectMenuBuilder()
      .setCustomId(`tempvoice:transfer:${channel.id}`)
      .setPlaceholder(ar ? 'نقل الملكية إلى…' : 'Transfer ownership to…');
    for (const m of others.slice(0, 25)) transfer.addOptions({ label: m.user.username, value: m.id });
    container.addActionRowComponents(new ActionRowBuilder().addComponents(transfer));
  }

  const viewOverwrite = channel.permissionOverwrites.cache.get(channel.guild.roles.everyone.id);
  const hidden = viewOverwrite?.deny?.has('ViewChannel') ?? false;
  container.addActionRowComponents(buttonRow([
    button({ id: `tempvoice:hide:${channel.id}`, label: hidden ? (ar ? 'إظهار الروم' : 'Unhide') : (ar ? 'إخفاء الروم' : 'Hide'), style: ButtonStyle.Secondary }),
    button({ id: `tempvoice:waiting:${channel.id}`, label: ar ? 'غرفة انتظار' : 'Waiting room', style: record.waiting_enabled ? ButtonStyle.Success : ButtonStyle.Secondary }),
    button({ id: `tempvoice:untrust:${channel.id}`, label: ar ? 'إدارة الموثوقين' : 'Manage trusted', style: ButtonStyle.Secondary }),
  ]));

  if (others.length) {
    const trust = new StringSelectMenuBuilder()
      .setCustomId(`tempvoice:trust:${channel.id}`)
      .setPlaceholder(ar ? 'أضف عضو موثوق…' : 'Trust a member…');
    for (const m of others.filter((x) => !trusted.includes(x.id)).slice(0, 25)) trust.addOptions({ label: m.user.username, value: m.id });
    if (trust.options.length) container.addActionRowComponents(new ActionRowBuilder().addComponents(trust));
  }

  container.addActionRowComponents(buttonRow([
    button({ id: `tempvoice:delete:${channel.id}`, label: ar ? 'حذف الروم' : 'Delete room', style: ButtonStyle.Danger }),
  ]));

  return container;
}

async function refreshPanel(channel, lang) {
  const record = tempvoiceDb.getTempChannel(channel.id);
  if (!record?.panel_message_id) return;
  const message = await channel.messages.fetch(record.panel_message_id).catch(() => null);
  if (!message) return;
  const { v2Payload } = require('../ui/components');
  await message.edit(v2Payload(buildPanel({ channel, record, lang }))).catch(() => {});
}

async function deleteTempChannel(channel) {
  const record = tempvoiceDb.getTempChannel(channel.id);
  if (record?.waiting_channel_id) {
    await channel.guild.channels.cache.get(record.waiting_channel_id)?.delete('LOAYX temp voice: owner room deleted').catch(() => {});
  }
  tempvoiceDb.clearTrusted(channel.id);
  tempvoiceDb.unregisterTempChannel(channel.id);
  await channel.delete('LOAYX temp voice: empty room').catch(() => {});
}

module.exports = { LIMIT_CYCLE, nextLimit, canControl, buildPanel, refreshPanel, deleteTempChannel };

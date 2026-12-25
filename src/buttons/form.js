'use strict';

/**
 * Guided forms (modals) for commands whose prefix syntax is hard to type.
 *
 * Flow: a V2 card offers a button -> the button opens a Discord modal with
 * labelled fields -> submitting the modal performs the action.
 */

const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
  UserSelectMenuBuilder,
  PermissionsBitField,
} = require('discord.js');
const { resolveLang } = require('../utils/lang');
const { addAutoReply, removeAutoReply } = require('../database/autoreplies');
const { buildErrorNotice, buildNotice } = require('../ui/notice');
const { baseContainer, textDisplay, v2Payload } = require('../ui/components');
const { getGuildSettings, updateGuildSettings } = require('../database/guilds');
const { getTicketByChannel, getTicketConfig, updateTicketConfig } = require('../database/tickets');
const { logTicket } = require('../systems/logging');
const { COLORS, ICONS } = require('../ui/theme');
const staffDb = require('../database/staff');
const tempvoiceDb = require('../database/tempvoice');
const { canControl: tvCanControl, refreshPanel } = require('../systems/tempvoice');
const { t } = require('../i18n');

function field(id, label, { required = true, value = '', max = 200, paragraph = false } = {}) {
  const input = new TextInputBuilder()
    .setCustomId(id)
    .setLabel(label.slice(0, 45))
    .setStyle(paragraph ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(required)
    .setMaxLength(max);
  if (value) input.setValue(value);
  return new ActionRowBuilder().addComponents(input);
}

const renames = new Map();
const FORMS = {
  'tempvoice-rename': {
    title: 'اسم الروم / Room name',
    fields: () => [field('name', 'الاسم الجديد', { max: 90 })],
    submit: async (interaction, values, lang) => {
      const record = tempvoiceDb.getTempChannel(interaction.channelId);
      if (!record || !tvCanControl(record, interaction.member)) {
        return { error: true, title: '🎧', message: lang === 'ar' ? 'مو رومك ولا تملك صلاحية تغييره 😂' : 'Not your room.' };
      }
      const name = values.name.trim().slice(0, 90);
      if (!name) return { error: true, title: '🎧', message: lang === 'ar' ? 'اكتب اسم' : 'Enter a name' };
      // Discord allows 2 renames per channel every 10 minutes; a third one hangs.
      const recent = (renames.get(interaction.channelId) ?? []).filter((at) => Date.now() - at < 600_000);
      if (recent.length >= 2) {
        const minutes = Math.ceil((600_000 - (Date.now() - recent[0])) / 60_000);
        return { error: true, title: '🎧', message: lang === 'ar' ? `ديسكورد يسمح بتغييرين كل 10 دقايق. جرّب بعد ${minutes} دقيقة.` : `Discord allows 2 renames per 10 minutes. Try in ${minutes} min.` };
      }
      await interaction.deferReply();
      const done = await Promise.race([
        interaction.channel.setName(name).then(() => true, () => false),
        new Promise((resolve) => setTimeout(resolve, 8000, false).unref()),
      ]);
      if (!done) return { error: true, title: '🎧', message: lang === 'ar' ? 'ما تغيّر الاسم: يا حد ديسكورد يا صلاحية البوت.' : 'Rename failed (rate limit or permissions).' };
      renames.set(interaction.channelId, [...recent, Date.now()]);
      await refreshPanel(interaction.channel, lang);
      return { title: '🎧', message: name };
    },
  },
  'staff-apply': {
    title: 'التقديم على الطاقم / Staff application',
    fields: () => [
      field('experience', 'خبرتك وسنواتك (إن وجدت)', { paragraph: true, max: 500 }),
      field('why', 'ليش تبي تنضم للطاقم؟', { paragraph: true, max: 600 }),
      field('age', 'عمرك التقريبي', { required: false, max: 20 }),
    ],
    submit: async (interaction, values, lang) => {
      const config = staffDb.getStaffConfig(interaction.guildId);
      if (!config.review_channel_id) {
        return { error: true, title: '🛡', message: lang === 'ar' ? 'التقديمات مو مفعلة بهالسيرفر بعد (الإدارة تضبطها بـ !staff setup)' : 'Applications are not set up yet (`!staff setup`).' };
      }
      if (staffDb.hasPendingApplication(interaction.guildId, interaction.user.id)) {
        return { error: true, title: '🛡', message: lang === 'ar' ? 'عندك تقديم قيد المراجعة أصلاً، اصبر علينا 😂' : 'You already have a pending application.' };
      }
      if (staffDb.getStaffMember(interaction.guildId, interaction.user.id)) {
        return { error: true, title: '🛡', message: lang === 'ar' ? 'أنت بالطاقم أصلاً يا وحش 😂' : 'You are already staff.' };
      }
      const answers = `الخبرة: ${values.experience.trim()}\nليش؟: ${values.why.trim()}${values.age ? `\nالعمر: ${values.age.trim()}` : ''}`;
      const appId = staffDb.createApplication(interaction.guildId, interaction.user.id, answers);
      const { buttonRow, button: mkButton } = require('../ui/components');
      const { ButtonStyle: BS } = require('discord.js');
      const container = baseContainer(COLORS.neon)
        .addTextDisplayComponents(textDisplay(`## 🛡 تقديم طاقم جديد #${appId}`))
        .addTextDisplayComponents(textDisplay('-# `01010100` · `11100101` · LOAYX ✦'))
        .addTextDisplayComponents(textDisplay(`**العضو** · <@${interaction.user.id}>\n\n${answers}`))
        .addActionRowComponents(buttonRow([
          mkButton({ id: `staff:review:${appId}:accept`, label: 'قبول', style: BS.Success }),
          mkButton({ id: `staff:review:${appId}:decline`, label: 'رفض', style: BS.Danger }),
        ]));
      const reviewChannel = interaction.guild.channels.cache.get(config.review_channel_id);
      await reviewChannel?.send(v2Payload(container)).catch(() => {});
      return { title: '🛡', message: lang === 'ar' ? 'وصل تقديمك للإدارة، بنرد عليك قريب إن شاء الله 🙏' : 'Your application was sent to the team.' };
    },
  },
  'autoreply-add': {
    title: 'إضافة رد تلقائي',
    fields: () => [
      field('trigger', 'الكلمة أو العبارة', { max: 80 }),
      field('response', 'الرد', { paragraph: true, max: 800 }),
    ],
    submit: (interaction, values, lang) => {
      addAutoReply(interaction.guildId, values.trigger.trim(), values.response.trim());
      return { title: t(lang, 'autoreply.title'), message: t(lang, 'autoreply.added', { trigger: values.trigger.trim(), response: values.response.trim() }) };
    },
  },
  giveaway: {
    title: 'إنشاء سحب / Giveaway',
    fields: () => [
      field('prize', 'الجائزة / Prize', { max: 120 }),
      field('duration', 'المدة / Duration (مثال: 1h أو 30m)', { max: 20 }),
      field('winners', 'عدد الفائزين / Winners (افتراضي 1)', { required: false, max: 3 }),
    ],
    submit: async (interaction, values, lang) => {
      const { parseDuration } = require('../utils/time');
      const { createGiveaway, setGiveawayMessage, countEntries } = require('../database/giveaways');
      const { buildGiveawayCard } = require('../ui/server');
      const { v2Payload } = require('../ui/components');

      const durationMs = parseDuration(values.duration);
      const winnerCount = Number(values.winners || 1);
      if (!durationMs || !Number.isInteger(winnerCount) || winnerCount < 1) {
        return { error: true, title: t(lang, 'server.giveawayTitle'), message: t(lang, 'server.giveawayUsage') };
      }
      const giveaway = createGiveaway({
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        hostId: interaction.user.id,
        prize: values.prize.trim(),
        winners: winnerCount,
        durationMs,
      });
      const sent = await interaction.channel.send(v2Payload(buildGiveawayCard({ giveaway, entries: 0, lang })));
      setGiveawayMessage(giveaway.id, sent.id);
      countEntries(giveaway.id);
      return { title: t(lang, 'server.giveawayTitle'), message: '#' + giveaway.id };
    },
  },
  'autoreply-remove': {
    title: 'حذف رد تلقائي',
    fields: () => [field('trigger', 'الكلمة أو العبارة', { max: 80 })],
    submit: (interaction, values, lang) => {
      const removed = removeAutoReply(interaction.guildId, values.trigger.trim());
      if (!removed) return { error: true, title: t(lang, 'autoreply.title'), message: t(lang, 'autoreply.notFound') };
      return { title: t(lang, 'autoreply.title'), message: t(lang, 'autoreply.removed', { trigger: values.trigger.trim() }) };
    },
  },
};

const CHANNEL_FORMS = {
  'welcome-channel': {
    title: 'روم الترحيب / Welcome channel',
    placeholder: 'اختر روم الترحيب',
    apply: (guildId, id) => updateGuildSettings(guildId, { welcome_channel_id: id }),
  },
  'ticket-channel': {
    title: 'روم لوحة التذاكر / Ticket panel channel',
    placeholder: 'اختر روم التذاكر',
    apply: async (guildId, id, interaction) => {
      updateTicketConfig(guildId, { panel_channel: id });
      // Post the real ticket panel into the channel the admin just picked.
      const channel = interaction.guild?.channels?.cache?.get(id)
        ?? await interaction.guild?.channels?.fetch(id).catch(() => null);
      if (!channel?.isTextBased()) return;
      const ticketCommand = require('../commands/guild/ticket');
      const fakeMessage = {
        guild: interaction.guild,
        author: interaction.user,
        member: interaction.member,
        mentions: { channels: { first: () => channel } },
        reply: async () => {},
      };
      await ticketCommand.execute(fakeMessage, ['panel'], interaction.client);
    },
  },
};

module.exports = {
  id: 'form',

  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const [, step, kind] = interaction.customId.split(':');
    const channelForm = CHANNEL_FORMS[kind];
    if (channelForm) {
      if (step === 'open' && interaction.isButton()) {
        const container = baseContainer()
          .addTextDisplayComponents(textDisplay(`## ${channelForm.title}`))
          .addActionRowComponents(
            new ActionRowBuilder().addComponents(
              new ChannelSelectMenuBuilder()
                .setCustomId(`form:select:${kind}`)
                .setPlaceholder(channelForm.placeholder)
                .addChannelTypes(ChannelType.GuildText)
            )
          );
        await interaction.reply(v2Payload(container));
        return;
      }
      if (step === 'select' && interaction.isChannelSelectMenu()) {
        const channelId = interaction.values[0];
        await channelForm.apply(interaction.guildId, channelId, interaction);
        await interaction.reply(
          buildNotice({ title: channelForm.title, message: `<#${channelId}>`, color: COLORS.success })
        );
        return;
      }
    }

    if (kind?.startsWith('ticket-')) {
      const action = kind.slice('ticket-'.length);
      // Authorize inside the handler (hiding buttons is not a permission check).
      const ticket = getTicketByChannel(interaction.channelId);
      const isOwner = ticket && ticket.user_id === interaction.user.id;
      const isStaff = interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageChannels)
        ?? interaction.member?.permissions?.has(PermissionsBitField.Flags.ManageChannels)
        ?? false;
      if (!isOwner && !isStaff) {
        if (interaction.isRepliable()) {
          await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true })).catch(() => {});
        }
        return;
      }
      if (step === 'open' && interaction.isButton()) {
        if (action === 'rename') {
          const modal = new ModalBuilder().setCustomId('form:submit:ticket-rename').setTitle('تغيير اسم التذكرة');
          modal.addComponents(field('name', 'الاسم الجديد', { max: 80 }));
          return interaction.showModal(modal);
        }
        if (action === 'add' || action === 'remove-member') {
          const container = baseContainer()
            .addTextDisplayComponents(textDisplay('## إضافة عضو إلى التذكرة'))
            .addActionRowComponents(
              new ActionRowBuilder().addComponents(
                new UserSelectMenuBuilder().setCustomId(`form:selectuser:ticket-${action}`).setPlaceholder(action === 'add' ? 'اختر العضو' : 'اختر العضو لإزالته')
              )
            );
          return interaction.reply(v2Payload(container));
        }
        const config = getTicketConfig(interaction.guildId);
        const role = config.support_role ? '<@&' + config.support_role + '>' : '-';
        void logTicket(interaction.guild, {
          action: action === 'admin' ? 'admin' : 'help',
          actorId: interaction.user.id,
          ownerId: ticket?.user_id ?? interaction.user.id,
          ticketId: ticket?.id,
          channelId: interaction.channelId,
        });
        return interaction.reply(
          buildNotice({
            title: action === 'admin' ? 'طلب إداري' : 'طلب مساعدة',
            message: role,
            color: COLORS.neon,
          })
        );
      }
      if (step === 'submit' && action === 'rename' && interaction.isModalSubmit()) {
        const name = interaction.fields.getTextInputValue('name').trim();
        const oldName = interaction.channel.name;
        await interaction.channel.setName('ticket-' + name.slice(0, 80));
        void logTicket(interaction.guild, {
          action: 'rename',
          actorId: interaction.user.id,
          ownerId: ticket?.user_id ?? interaction.user.id,
          ticketId: ticket?.id,
          channelId: interaction.channelId,
          details: { from: oldName, to: 'ticket-' + name.slice(0, 80) },
        });
        return interaction.reply(buildNotice({ title: 'تغيير الاسم', message: name, color: COLORS.success }));
      }
      if (step === 'selectuser' && (action === 'add' || action === 'remove-member') && interaction.isUserSelectMenu()) {
        const userId = interaction.values[0];
        if (action === 'remove-member') {
          await interaction.channel.permissionOverwrites.delete(userId);
          void logTicket(interaction.guild, {
            action: 'remove',
            actorId: interaction.user.id,
            ownerId: ticket?.user_id ?? interaction.user.id,
            ticketId: ticket?.id,
            channelId: interaction.channelId,
            details: { member: '<@' + userId + '>' },
          });
          return interaction.reply(buildNotice({ title: 'إزالة عضو', message: '<@' + userId + '>', color: COLORS.success }));
        }
        await interaction.channel.permissionOverwrites.edit(userId, {
          ViewChannel: true,
          SendMessages: true,
          ReadMessageHistory: true,
        });
        void logTicket(interaction.guild, {
          action: 'add',
          actorId: interaction.user.id,
          ownerId: ticket?.user_id ?? interaction.user.id,
          ticketId: ticket?.id,
          channelId: interaction.channelId,
          details: { member: '<@' + userId + '>' },
        });
        return interaction.reply(buildNotice({ title: 'إضافة عضو', message: '<@' + userId + '>', color: COLORS.success }));
      }
      return;
    }

    const form = FORMS[kind];

    if (!form) {
      if (interaction.isRepliable()) {
        await interaction.reply(buildErrorNotice(lang, 'errors.generic', { ephemeral: true })).catch(() => {});
      }
      return;
    }

    if (step === 'open' && interaction.isButton()) {
      const modal = new ModalBuilder().setCustomId(`form:submit:${kind}`).setTitle(form.title);
      for (const row of form.fields()) modal.addComponents(row);
      await interaction.showModal(modal);
      return;
    }

    if (step === 'submit' && interaction.isModalSubmit()) {
      const values = {};
      for (const row of form.fields()) {
        const id = row.components[0].data.custom_id;
        values[id] = interaction.fields.getTextInputValue(id);
      }
      const result = await form.submit(interaction, values, lang);
      await interaction[interaction.deferred ? 'editReply' : 'reply'](
        buildNotice({
          title: `${result.error ? ICONS.shield : ICONS.sparkle} ${result.title}`,
          message: result.message,
          color: result.error ? COLORS.warning : COLORS.success,
        })
      );
    }
  },
};

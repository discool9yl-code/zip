'use strict';

const { Events, PermissionsBitField } = require('discord.js');
const { config } = require('../config');
const { getUser, incrementMessageCount } = require('../database/users');
const { getGuildSettings } = require('../database/guilds');
const { findAutoReply } = require('../database/autoreplies');
const { addXp } = require('../database/levels');
const { checkCommandAccess } = require('../database/commandSettings');
const { getProtection } = require('../database/protection');
const { checkSpam, notifySecurity } = require('../systems/protection');
const { trackMessage } = require('../database/analytics');
const { getEmoji } = require('../brand');
const { trackActivity } = require('../systems/missions');
const { routeBank, routeMusic } = require('../systems/router');
const { COMMAND_IDENTITY } = require('../brand/catalog');
const { checkAchievements } = require('../systems/achievements');
const { resolveLang } = require('../utils/lang');
const { checkCooldown } = require('../utils/cooldowns');
const { suggestCommand } = require('../utils/suggest');
const { t } = require('../i18n');
const { buildNotice, buildErrorNotice } = require('../ui/notice');
const { COLORS, ICONS } = require('../ui/theme');
const { logger } = require('../utils/logger');

const INVITE_PATTERN = /(discord\.gg\/|discord(app)?\.com\/invite\/)/i;

const { context } = require('../utils/context');
const customDb = require('../database/custom');
const patched = new WeakSet();
const SLOW = new Set(['play', 'voicetest', 'profile', 'bank', 'leaderboard']);

const xpCooldowns = new Map();
const XP_COOLDOWN_MS = 45_000;

async function notifyAchievements(message, lang) {
  const newly = checkAchievements(message.author.id);
  if (!newly.length) return;

  await message.channel
    .send(
      buildNotice({
        title: `${ICONS.crown} ${t(lang, 'achievements.unlockedTitle')}`,
        message:
          t(lang, 'achievements.unlocked', { user: `<@${message.author.id}>` }) +
          '\n' +
          newly.map((entry) => `${entry.icon} **${t(lang, `achievements.list.${entry.id}`)}**`).join('\n'),
        color: COLORS.neon,
      })
    )
    .catch(() => {});
}

async function grantXp(message, lang) {
  // Levels are opt-in per server: an admin enables them with !xp on first.
  if (message.guild && !getGuildSettings(message.guild.id).xp_enabled) return;
  const now = Date.now();
  if ((xpCooldowns.get(message.author.id) ?? 0) > now) return;
  xpCooldowns.set(message.author.id, now + XP_COOLDOWN_MS);

  const result = addXp(message.author.id, 5 + Math.floor(Math.random() * 16));
  trackActivity(message.author.id, 'xp', result.gained ?? 0);
  await notifyAchievements(message, lang);

  if (!result.levelUp) return;

  await message.channel
    .send(
      buildNotice({
        title: `${ICONS.sparkle} ${t(lang, 'levels.levelUpTitle')}`,
        message: t(lang, 'levels.levelUp', { user: `<@${message.author.id}>`, level: result.level }),
        color: COLORS.neon,
      })
    )
    .catch(() => {});
}

/**
 * Prefixes the command's identity emoji to the first Text Display of every V2
 * payload it sends, so all 109 commands get their own emoji without touching
 * each command file.
 */
function withCommandIdentity(message, commandName) {
  const identity = COMMAND_IDENTITY[commandName];
  if (!identity) return () => {};
  const glyph = getEmoji(identity.emoji);

  const decorate = (payload) => {
    if (!payload || typeof payload !== 'object' || !payload.components) return payload;
    const visit = (component) => {
      if (!component) return false;
      const data = component.data ?? component;
      if ((data.type ?? component.type) === 10) {
        data.content = `${glyph} ${data.content}`;
        return true;
      }
      for (const child of data.components ?? component.components ?? []) if (visit(child)) return true;
      return false;
    };
    for (const component of payload.components) if (visit(component)) break;
    return payload;
  };

  const originalReply = message.reply.bind(message);
  message.reply = (payload, ...rest) => originalReply(decorate(payload), ...rest);
  const store = context.getStore();
  if (store) store.decorate = decorate;
  // Patch each channel once; the decorator comes from the current request only.
  const channel = message.channel;
  if (channel?.send && !patched.has(channel)) {
    patched.add(channel);
    const send = channel.send.bind(channel);
    channel.send = (payload, ...rest) => send(context.getStore()?.decorate?.(payload) ?? payload, ...rest);
  }

  return () => {
    message.reply = originalReply;
    if (store) delete store.decorate;
  };
}

async function runCommand(message, command, args, client, lang) {
  const access = checkCommandAccess(message.guild.id, command.name, {
    channelId: message.channel.id,
    member: message.member,
  });
  if (access === 'disabled') return;
  if (access) {
    await message
      .reply(
        buildErrorNotice(lang, access === 'channel' ? 'errors.commandChannel' : 'errors.commandRole')
      )
      .catch(() => {});
    return;
  }

  // Optional games-only channel (set with !games channel #chan).
  const guildSettingsForGames = getGuildSettings(message.guild.id);
  if (command.category === 'games' && guildSettingsForGames.games_channel_id && message.channel.id !== guildSettingsForGames.games_channel_id && command.name !== 'games') {
    await message.reply(buildNotice({
      title: `${ICONS.game} ${t(lang, 'games.statsTitle')}`,
      message: `<#${guildSettingsForGames.games_channel_id}> 🎮`,
      color: COLORS.warning,
    })).catch(() => {});
    return;
  }

  const cooldown = checkCooldown(
    `cmd:${message.author.id}:${command.name}`,
    command.cooldown ?? 2000
  );
  if (cooldown > 0) {
    const { voice } = require('../i18n/persona');
    await message
      .reply(buildNotice({ title: `${ICONS.sparkle} ${t(lang, 'errors.title')}`, message: voice(lang, 'cooldown', 'Wait {seconds} seconds.', { seconds: cooldown }), color: COLORS.warning }))
      .catch(() => {});
    return;
  }

  const startedAt = Date.now();
  const deliveryLag = startedAt - message.createdTimestamp;
  if (deliveryLag > 1000) {
    logger.warn(
      `Late delivery: message took ${deliveryLag}ms to reach the bot ` +
        '(phone may be sleeping, network slow, or multiple bot instances running).'
    );
  }

  if (SLOW.has(command.name)) message.channel.sendTyping?.()?.catch(() => {});
  const restoreIdentity = withCommandIdentity(message, command.name);
  try {
    await command.execute(message, args, client);
    trackActivity(message.author.id, 'commands', 1);
    await notifyAchievements(message, lang);
    const took = Date.now() - startedAt;
    if (took > 1000) logger.warn(`Command "${command.name}" took ${took}ms to finish.`);
  } catch (error) {
    logger.error(`Command "${command.name}" failed: ${error.stack || error}`);
    const { voice } = require('../i18n/persona');
    await message
      .reply(buildNotice({ title: `${ICONS.sparkle} LOAYX`, message: voice(lang, 'roastFail', 'Something broke, try again.'), color: COLORS.danger }))
      .catch(() => {});
  } finally {
    restoreIdentity();
  }
}

module.exports = {
  withCommandIdentity,
  name: Events.MessageCreate,

  async execute(message, client) {
    if (message.author.bot || !message.guild) return;
    const accent = customDb.get(message.guild.id, 'setting', 'accent');
    return context.run({ accent: accent ? Number(accent) : null }, () => this.handle(message, client));
  },

  async handle(message, client) {

    // A transient DB lock must never take the whole bot down.
    try {
      incrementMessageCount(message.author.id);
      trackMessage(message.guild.id, message.author.id);
      require('../database/memberGuilds').touch(message.guild.id, message.author.id);
    } catch (error) {
      logger.warn(`Message bookkeeping failed: ${error.message}`);
    }

    // --- Security: block Discord invite links -------------------------------
    const settings = getGuildSettings(message.guild.id);
    const prefix = settings.prefix || config.prefix;
    const isStaff = message.member?.permissions.has(PermissionsBitField.Flags.ManageMessages);

    // --- Security: anti-spam -------------------------------------------------
    const protection = getProtection(message.guild.id);
    if (protection.antispam && !isStaff && checkSpam(message.guild.id, message.author.id)) {
      await message.delete().catch(() => {});
      await message.member?.timeout(60_000, 'Anti-spam').catch(() => {});
      await notifySecurity(message.guild, 'spam', `<@${message.author.id}> flooded the chat`);
      return;
    }

    if (settings.antilink && !isStaff && INVITE_PATTERN.test(message.content)) {
      await message.delete().catch(() => {});
      const lang = resolveLang(message.author.id, message.guild.id);
      await message.channel
        .send(
          buildNotice({
            title: `${ICONS.shield} ${t(lang, 'antilink.title')}`,
            message: t(lang, 'antilink.deleted', { user: `<@${message.author.id}>` }),
            color: COLORS.danger,
          })
        )
        .catch(() => {});
      return;
    }

    // --- Honeypot trap channel ----------------------------------------------
    if (settings.honeypot_channel_id && message.channel.id === settings.honeypot_channel_id && !isStaff && /(https?:\/\/|discord\.gg\/|discord(app)?\.com\/invite\/|\.gg\/|\.com\/)/i.test(message.content)) {
      const { addSecurityEvent } = require('../database/protection');
      addSecurityEvent(message.guild.id, 'honeypot', `${message.author.tag} posted a link in the trap channel`);
      await message.delete().catch(() => {});
      await message.member?.timeout(10 * 60_000, 'Honeypot link trap').catch(() => {});
      await notifySecurity(message.guild, 'honeypot', `${message.author.tag} caught in the honeypot channel`);
      return;
    }

    // --- Auto replies + XP ---------------------------------------------------
    if (!message.content.startsWith(prefix)) {
      const lang = resolveLang(message.author.id, message.guild.id);
      trackActivity(message.author.id, 'messages', 1);
      await grantXp(message, lang);
      const autoReply = findAutoReply(message.guild.id, message.content);
      if (autoReply) {
        const mention = settings.autoreply_mention === 0 ? [] : [message.author.id];
        await message.reply({ content: autoReply.response, allowedMentions: { users: mention } }).catch(() => {});
        if (settings.autoreply_delete) await message.delete().catch(() => {});
      }

      // Dedicated channels: bank first, then music, each without a prefix.
      if (settings.bank_channel_id && message.channel.id === settings.bank_channel_id) {
        const routed = routeBank(message.content, client);
        if (routed) return runCommand(message, routed.command, routed.args, client, lang);
      }
      if (settings.music_channel_id && message.channel.id === settings.music_channel_id) {
        const routed = routeMusic(message.content, client);
        if (routed) return runCommand(message, routed.command, routed.args, client, lang);
      }
      return;
    }

    // --- Prefix commands ----------------------------------------------------
    const args = message.content.slice(prefix.length).trim().split(/\s+/);
    const commandName = (args.shift() || '').toLowerCase();
    if (!commandName) return;

    const lang = resolveLang(message.author.id, message.guild.id);
    const command = customDb.findCommand(client, message.guild.id, commandName);
    const custom = command ? null : customDb.get(message.guild.id, 'custom', commandName);
    if (custom) {
      if (checkCooldown(`custom:${message.author.id}:${commandName}`, 2000) === 0) {
        await message.reply({ content: custom, allowedMentions: { parse: [] } }).catch(() => {});
      }
      return;
    }

    if (!command) {
      if (checkCooldown(`unknown:${message.author.id}`, 5000) === 0) {
        const suggestion = suggestCommand(commandName, [...client.commands.keys()]);
        const { voice } = require('../i18n/persona');
        const base = t(lang, suggestion ? 'errors.didYouMean' : 'errors.unknownCommand', { prefix, command: suggestion ? `${prefix}${suggestion}` : '' });
        await message
          .reply(
            buildNotice({
              title: `${ICONS.sparkle} ${t(lang, 'errors.title')}`,
              message: suggestion ? base : `${voice(lang, 'unknownCmd', base)}\n-# ${base}`,
              color: COLORS.warning,
              icon: suggestion ? getEmoji('search') : ICONS.sparkle,
            })
          )
          .catch(() => {});
      }
      return;
    }

    await runCommand(message, command, args, client, lang);
  },
};

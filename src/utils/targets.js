'use strict';

/**
 * Finds a guild member from a mention, a raw user ID, or a username.
 * Returns null when nothing matches.
 */
async function resolveMember(message, input) {
  if (!input) return null;
  if (!message.guild) return null;

  const mentioned = message.mentions.members?.first();
  if (mentioned) return mentioned;

  const id = input.replace(/[<@!>]/g, '');
  if (/^\d{17,20}$/.test(id)) {
    return message.guild.members.fetch(id).catch(() => null);
  }

  const lower = input.toLowerCase();
  const cached = message.guild.members.cache.find(
    (member) =>
      member.user.username.toLowerCase() === lower ||
      member.displayName.toLowerCase() === lower
  );
  return cached ?? null;
}

/** Finds a Discord user (works outside the guild too). */
async function resolveUser(message, input) {
  if (!input) return null;

  const mentioned = message.mentions.users.first();
  if (mentioned) return mentioned;

  const id = input.replace(/[<@!>]/g, '');
  if (/^\d{17,20}$/.test(id)) {
    return message.client.users.fetch(id).catch(() => null);
  }
  return null;
}

module.exports = { resolveMember, resolveUser };

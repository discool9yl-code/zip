'use strict';

/** GIF reaction system: asset validation, V2 card and mutual reply buttons. */

const fs = require('node:fs');
const path = require('node:path');
const { ActionRowBuilder, AttachmentBuilder, MediaGalleryBuilder, StringSelectMenuBuilder } = require('discord.js');
const { REACTIONS, CATEGORIES, getReaction, reactionsInCategory } = require('../data/reactions');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../ui/components');
const { getEmoji } = require('../brand');
const { COLORS } = require('../ui/theme');

const GIF_DIR = process.env.LOAYX_GIF_DIR || path.join(__dirname, '..', '..', 'assets', 'loayx', 'gifs');
const usedResponses = new Map();
const lastReceived = new Map();
const responseSessions = new Map();
const RESPONSE_TTL_MS = 5 * 60_000;
const receivedKey = (guildId, userId) => `${guildId ?? 'dm'}:${userId}`;

// --- remote GIF library (Tenor/Giphy links gathered by scripts/fetch-gifs.js) ---
const libraryPath = () => process.env.LOAYX_GIF_LIBRARY || path.join(__dirname, '..', '..', 'data', 'gif-library.json');
let libraryCache = null;
const lastGif = new Map();

function loadLibrary(force = false) {
  if (libraryCache && !force) return libraryCache;
  try {
    libraryCache = JSON.parse(fs.readFileSync(libraryPath(), 'utf8'));
  } catch {
    libraryCache = { reactions: {} };
  }
  return libraryCache;
}

/** Picks a random GIF for the member, avoiding their previous one. */
function pickGif(action, userId) {
  const list = (loadLibrary().reactions?.[action] ?? []).filter(
    (entry) => entry && typeof entry.url === 'string' && /^https?:\/\//.test(entry.url)
  );
  if (!list.length) return null;
  const key = `${userId ?? 'global'}:${action}`;
  const last = lastGif.get(key);
  const pool = list.length > 1 ? list.filter((entry) => entry.url !== last) : list;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  lastGif.set(key, chosen.url);
  return chosen;
}

/** Validates a real, animated, square GIF. Returns { ok, reason, width, height, frames }. */
function validateGif(file) {
  let buffer;
  try {
    buffer = fs.readFileSync(file);
  } catch {
    return { ok: false, reason: 'missing' };
  }
  const header = buffer.subarray(0, 6).toString('ascii');
  if (header !== 'GIF87a' && header !== 'GIF89a') return { ok: false, reason: 'not-gif' };
  const width = buffer.readUInt16LE(6);
  const height = buffer.readUInt16LE(8);
  if (width !== height) return { ok: false, reason: 'not-square', width, height };
  let frames = 0;
  for (let i = 13; i < buffer.length; i += 1) if (buffer[i] === 0x2c) frames += 1;
  if (frames < 2) return { ok: false, reason: 'not-animated', width, height, frames };
  return { ok: true, width, height, frames };
}

function gifFor(id) {
  const file = path.join(GIF_DIR, `${id}.gif`);
  return { file, ...validateGif(file) };
}

function registry() {
  return Object.keys(REACTIONS).map((id) => {
    const entry = gifFor(id);
    return { id, file: entry.file, exists: entry.reason !== 'missing', valid: entry.ok, reason: entry.reason ?? null, width: entry.width ?? null, height: entry.height ?? null, frames: entry.frames ?? null };
  });
}

function buildReactionPayload({ action, actorId, targetId, guildId = null, lang = 'ar' }) {
  const reaction = getReaction(action);
  if (!reaction) return v2Payload(baseContainer().addTextDisplayComponents(textDisplay('unknown reaction')));
  const ar = (a, b) => (lang === 'ar' ? a : b);
  const asset = gifFor(action);

  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(
      textDisplay(
        `## ${getEmoji(reaction.emoji)} ${ar(reaction.ar, reaction.en)}\n` +
          (targetId
            ? ar(`<@${actorId}> ${reaction.verbAr} <@${targetId}>`, `<@${actorId}> ${reaction.verbEn} <@${targetId}>`)
            : `<@${actorId}>`)
      )
    )
    .addSeparatorComponents(separator());

  const files = [];
  const remote = pickGif(action, targetId ?? actorId);
  if (remote) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({ media: { url: remote.url } })
    );
    container.addTextDisplayComponents(
      textDisplay(ar('إذا لم تظهر الصورة جرّب التفاعل مرة أخرى.', 'If the GIF does not load, try again.'))
    );
    const provider = remote.source === 'klipy' ? 'KLIPY' : remote.source === 'giphy' ? 'GIPHY' : null;
    if (provider) container.addTextDisplayComponents(textDisplay(`-# GIFs by ${provider}`));
  } else if (asset.ok) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({ media: { url: `attachment://${action}.gif` } })
    );
    files.push(new AttachmentBuilder(fs.readFileSync(asset.file), { name: `${action}.gif` }));
  } else {
    container.addTextDisplayComponents(
      textDisplay(ar(`الأصل غير متوفر: \`${action}.gif\` (GIF متحرك مربع).`, `Asset missing: \`${action}.gif\` (square animated GIF).`))
    );
  }

  let token = null;
  if (targetId) {
    // The target can answer once, with any reaction (not only the original one).
    lastReceived.set(receivedKey(guildId, targetId), {
      action, partnerId: actorId, expires: Date.now() + RESPONSE_TTL_MS,
    });
    token = Math.random().toString(36).slice(2, 9);
    responseSessions.set(token, {
      action, actorId, targetId, guildId, used: false, expires: Date.now() + RESPONSE_TTL_MS,
    });
    const menu = new StringSelectMenuBuilder()
      .setCustomId(`gifcat:${token}`)
      .setPlaceholder(ar('اختر ردك', 'Choose your reply'))
      .addOptions(Object.keys(CATEGORIES).map((id) => ({ label: `${CATEGORIES[id].ar} · ${CATEGORIES[id].en}`, value: id })));
    container.addActionRowComponents(new ActionRowBuilder().addComponents(menu));
  }
  return { ...v2Payload(container, { files }), reaction: action, assetOk: asset.ok };
}

/** The target can answer once, swapping the roles. */
function respond({ customId, userId, lang }) {
  const [, action, actorId, targetId] = String(customId).split(':');
  if (userId !== targetId) return { error: 'owner' };
  if (usedResponses.has(customId)) return { error: 'used' };
  usedResponses.set(customId, Date.now());
  setTimeout(() => usedResponses.delete(customId), RESPONSE_TTL_MS).unref?.();
  return { payload: buildReactionPayload({ action, actorId: targetId, targetId: actorId, lang }) };
}

/** Last interaction a member received, for !replay. */
function lastReceivedBy(guildId, userId) {
  const entry = lastReceived.get(receivedKey(guildId, userId));
  if (!entry) return null;
  if (entry.expires < Date.now()) { lastReceived.delete(receivedKey(guildId, userId)); return null; }
  return entry;
}

/** Replies to a select-menu choice; only the target, only once. */
function chooseResponse({ token, userId, action, lang = 'ar' }) {
  const entry = responseSessions.get(token);
  if (!entry || entry.used || entry.expires < Date.now()) return { error: 'expired' };
  if (entry.targetId !== userId) return { error: 'owner' };
  if (!getReaction(action)) return { error: 'action' };
  entry.used = true;
  return { payload: buildReactionPayload({ action, actorId: entry.targetId, targetId: entry.actorId, guildId: entry.guildId, lang }) };
}

/** Merges result lists from several providers, keeping the first of each URL. */
function mergeGifResults(lists) {
  const seen = new Set();
  const merged = [];
  for (const list of lists) {
    for (const entry of list ?? []) {
      if (!entry || typeof entry.url !== 'string' || !/^https?:\/\//.test(entry.url) || seen.has(entry.url)) continue;
      seen.add(entry.url);
      merged.push(entry);
    }
  }
  return merged;
}

function sessionFor(token, userId) {
  const entry = responseSessions.get(token);
  if (!entry || entry.used || entry.expires < Date.now()) return { error: 'expired' };
  if (entry.targetId !== userId) return { error: 'owner' };
  return entry;
}

function categoriesPayload(token, lang = 'ar') {
  const ar = (a, b) => (lang === 'ar' ? a : b);
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('heart')} ${ar('اختر ردك', 'Choose your reply')}`))
    .addTextDisplayComponents(textDisplay(ar('اختر القسم ثم التفاعل.', 'Pick a section, then a reaction.')))
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(`gifcat:${token}`)
          .setPlaceholder(ar('الأقسام', 'Sections'))
          .addOptions(Object.keys(CATEGORIES).map((id) => ({ label: `${CATEGORIES[id].ar} · ${CATEGORIES[id].en}`, value: id })))
      )
    );
  return v2Payload(container);
}

function categoryPayload({ token, category, lang = 'ar' }) {
  const ar = (a, b) => (lang === 'ar' ? a : b);
  const list = reactionsInCategory(category).slice(0, 25);
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji(CATEGORIES[category].emoji)} ${CATEGORIES[category].ar} · ${CATEGORIES[category].en}`))
    .addTextDisplayComponents(textDisplay(ar('اختر التفاعل الذي تريد الرد به:', 'Pick the reaction you want to reply with:')))
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(`gifmenu:${token}`)
          .setPlaceholder(ar('التفاعلات', 'Reactions'))
          .addOptions(list.map((id) => ({ label: `${REACTIONS[id].ar} · ${REACTIONS[id].en}`, value: id })))
      )
    )
    .addActionRowComponents(
      buttonRow([
        button({ id: `gifback:${token}`, label: ar('رجوع للتصنيفات', 'Back'), style: 2 }),
        button({ id: `gifcancel:${token}`, label: ar('إلغاء', 'Cancel'), style: 4 }),
      ])
    );
  return v2Payload(container);
}

function openCategory({ token, category, userId, lang }) {
  const session = sessionFor(token, userId);
  if (session.error) return session;
  if (!CATEGORIES[category]) return { error: 'action' };
  return { payload: categoryPayload({ token, category, lang }), session };
}

function backToCategories({ token, userId, lang }) {
  const session = sessionFor(token, userId);
  if (session.error) return session;
  return { payload: categoriesPayload(token, lang), session };
}

function cancelSession({ token, userId }) {
  const session = sessionFor(token, userId);
  if (session.error) return session;
  session.used = true;
  return { cancelled: true };
}

module.exports = { mergeGifResults, openCategory, backToCategories, cancelSession, categoriesPayload, categoryPayload, GIF_DIR, validateGif, gifFor, registry, buildReactionPayload, respond, lastReceivedBy, chooseResponse, pickGif, reloadLibrary: () => loadLibrary(true) };

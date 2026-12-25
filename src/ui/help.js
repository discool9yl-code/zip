'use strict';

const { ButtonStyle } = require('discord.js');
const { t } = require('../i18n');
const { attachBrandMedia, getEmoji, getSectionAccent, getSectionEmoji, getSectionEmojiObject, getSectionForCategory } = require('../brand');
const { COMMAND_IDENTITY } = require('../brand/catalog');
const { COLORS, ICONS } = require('./theme');
const { baseContainer, button, buttonRow, separator, textDisplay } = require('./components');
const { renderInfoCard } = require('./image');

  const CATEGORY_ORDER = [
  'general',
  'games',
  'economy',
  'profile',
  'music',
  'social',
  'guild',
  'moderation',
  'protection',
  'utility',
  'administration',
  'settings',
];

/**
 * Builds one page of the interactive help center.
 * Only commands that are actually loaded appear here.
 */
function buildHelpPage({ commands, lang, prefix, category = 'general', ownerId, media = true }) {
  const grouped = new Map();
  for (const command of commands.values()) {
    const key = command.category || 'general';
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(command);
  }

  const categories = CATEGORY_ORDER.filter((key) => grouped.has(key));
  const current = categories.includes(category) ? category : categories[0];
  const list = grouped.get(current) ?? [];

  const lines = list
    .map((command) => {
      // Per-command identity wins over the section identity.
      const identity = COMMAND_IDENTITY[command.name];
      const glyph = identity ? getEmoji(identity.emoji) : getSectionEmoji(getSectionForCategory(command.category));
      const aliases = command.aliases?.length
        ? `\n-# ↳ \`${command.aliases.map((alias) => prefix + alias).join('` `')}\``
        : '';
      return `${glyph} **\`${prefix}${command.name}\`** · ${t(lang, `commands.${command.name}.description`)}${aliases}`;
    })
    .join('\n');

  const section = getSectionForCategory(current);
  const accent = Number.parseInt(getSectionAccent(section).slice(1), 16);
  const container = baseContainer(accent)
    .addTextDisplayComponents(textDisplay(`## ${getSectionEmoji(section)} ${t(lang, 'help.title')}`))
    .addTextDisplayComponents(
      textDisplay(`${ICONS.sparkle} ${t(lang, 'help.subtitle')} · **${t(lang, `categories.${current}`)}**`)
    )
    .addTextDisplayComponents(
      textDisplay(`-# ${(() => { const { voice } = require('../i18n/persona'); return voice(lang, 'helpGreeting', 'Pick a category below.'); })()}`)
    )
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(lines || t(lang, 'help.emptyCategory')));

  // Category navigation: three buttons per row with the section emoji.
  const buttons = categories.map((key) =>
    button({
      id: `help:${ownerId}:${key}`,
      label: t(lang, `categories.${key}`),
      style: key === current ? ButtonStyle.Primary : ButtonStyle.Secondary,
      emoji: getSectionEmojiObject(getSectionForCategory(key)),
    })
  );
  for (let index = 0; index < buttons.length; index += 3) {
    container.addActionRowComponents(buttonRow(buttons.slice(index, index + 3)));
  }

  container
    .addSeparatorComponents(separator({ large: true }))
    .addTextDisplayComponents(textDisplay(`${ICONS.diamond} ${t(lang, 'help.prefix', { prefix })}`))
    .addTextDisplayComponents(textDisplay(`${getEmoji('verified')} ${t(lang, 'help.footer')}`));

  // Section banner as real V2 media (no-op when the brand media flag is off).
  container.brandFiles = media ? attachBrandMedia(container, 'banner', section) : [];

  return container;
}

/**
 * Renders the current help category as a PNG card. Returns null when the
 * renderer is unavailable so callers can fall back to the text page.
 */
async function renderHelpImage({ commands, lang, prefix, category = 'general' }) {
  const grouped = new Map();
  for (const command of commands.values()) {
    const key = command.category || 'general';
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(command);
  }
  const categories = CATEGORY_ORDER.filter((key) => grouped.has(key));
  const current = categories.includes(category) ? category : categories[0];
  const list = grouped.get(current) ?? [];
  const rows = list.slice(0, 18).map((command) => ({
    label: `${prefix}${command.name}`,
    value: t(lang, `commands.${command.name}.description`),
  }));
  const extra = list.length - rows.length;

  return renderInfoCard({
    lang,
    title: t(lang, 'help.title'),
    subtitle: `${t(lang, `categories.${current}`)} · ${prefix}`,
    badge: String(list.length),
    rows,
    text: extra > 0 ? `+${extra}` : '',
    footer: t(lang, 'help.footer'),
    height: 640,
  });
}

module.exports = { buildHelpPage, renderHelpImage, CATEGORY_ORDER };

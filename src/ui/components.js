'use strict';

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} = require('discord.js');
const { COLORS } = require('./theme');

function textDisplay(content) {
  return new TextDisplayBuilder().setContent(content);
}

function separator({ large = false } = {}) {
  return new SeparatorBuilder()
    .setDivider(true)
    .setSpacing(large ? SeparatorSpacingSize.Large : SeparatorSpacingSize.Small);
}

function buttonRow(buttons) {
  return new ActionRowBuilder().addComponents(buttons);
}

function button({ id, label, style = ButtonStyle.Secondary, emoji }) {
  const builder = new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
  if (emoji) builder.setEmoji(emoji);
  return builder;
}

function baseContainer(accentColor = COLORS.neon) {
  const custom = require('../utils/context').context.getStore()?.accent;
  return new ContainerBuilder().setAccentColor(custom != null && accentColor === COLORS.neon ? custom : accentColor);
}

/**
 * Wraps Components V2 components into a reply payload.
 * Components V2 messages cannot contain plain text "content",
 * so everything visible must live inside the container.
 */
function v2Payload(components, { ephemeral = false, files = [] } = {}) {
  let flags = MessageFlags.IsComponentsV2;
  if (ephemeral) flags |= MessageFlags.Ephemeral;
  const payload = {
    components: Array.isArray(components) ? components : [components],
    flags,
  };
  if (files.length) payload.files = files;
  return payload;
}

module.exports = {
  textDisplay,
  separator,
  buttonRow,
  button,
  baseContainer,
  v2Payload,
};

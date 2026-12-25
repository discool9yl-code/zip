'use strict';

/** LOAYX brand palette. */

const COLORS = {
  black: '#09070D',
  surface: '#15101F',
  surfaceAlt: '#1B1226',
  deepPurple: '#2A1240',
  violet: '#803DD1',
  neon: '#B15EFF',
  lavender: '#D9B8FF',
  white: '#FFFFFF',
  muted: '#81778D',
};

/** Radial-glow background used by banners and the gallery cover. */
function glowBackground(accent = COLORS.neon) {
  return [
    `radial-gradient(900px 420px at 12% -10%, ${accent}55, transparent 60%)`,
    `radial-gradient(700px 380px at 100% 0%, ${COLORS.lavender}22, transparent 55%)`,
    `radial-gradient(600px 500px at 50% 130%, ${COLORS.violet}33, transparent 60%)`,
  ].join(', ');
}

module.exports = { COLORS, glowBackground };

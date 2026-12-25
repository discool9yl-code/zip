'use strict';

/**
 * Cosmetic catalog: profile themes, frames and backgrounds.
 *
 * Discord Components V2 does not support arbitrary images or CSS,
 * so a "background" is an honest decorative banner line and a "frame"
 * decorates the display name. Themes change the card accent color.
 */
const THEMES = [
  { id: 'midnight', kind: 'theme', name_en: 'Midnight', name_ar: 'منتصف الليل', color: 0xb15eff, price: 0, rarity: 'common' },
  { id: 'ocean', kind: 'theme', name_en: 'Ocean', name_ar: 'المحيط', color: 0x3b82f6, price: 300, rarity: 'rare' },
  { id: 'ember', kind: 'theme', name_en: 'Ember', name_ar: 'الجمرة', color: 0xf97316, price: 300, rarity: 'rare' },
  { id: 'forest', kind: 'theme', name_en: 'Forest', name_ar: 'الغابة', color: 0x22c55e, price: 300, rarity: 'rare' },
  { id: 'gold', kind: 'theme', name_en: 'Royal Gold', name_ar: 'الذهب الملكي', color: 0xf59e0b, price: 600, rarity: 'epic' },
];

const FRAMES = [
  { id: 'frame_none', kind: 'frame', name_en: 'No frame', name_ar: 'بدون إطار', prefix: '', suffix: '', price: 0, rarity: 'common' },
  { id: 'frame_star', kind: 'frame', name_en: 'Star Frame', name_ar: 'إطار النجمة', prefix: '✦ ', suffix: ' ✦', price: 400, rarity: 'rare' },
  { id: 'frame_crown', kind: 'frame', name_en: 'Crown Frame', name_ar: 'إطار التاج', prefix: '♛ ', suffix: ' ♛', price: 800, rarity: 'epic' },
  { id: 'frame_phoenix', kind: 'frame', name_en: 'Phoenix Frame', name_ar: 'إطار الفينيق', prefix: '❖ ', suffix: ' ❖', price: 1200, rarity: 'legendary' },
];

const BACKGROUNDS = [
  { id: 'bg_none', kind: 'background', name_en: 'Plain', name_ar: 'بسيط', banner: '', price: 0, rarity: 'common' },
  { id: 'bg_neon', kind: 'background', name_en: 'Neon Line', name_ar: 'الخط النيون', banner: '▰▱▰▱▰▱▰▱▰▱▰▱', price: 200, rarity: 'common' },
  { id: 'bg_cosmic', kind: 'background', name_en: 'Cosmic', name_ar: 'الكوني', banner: '✦ · ✧ · ✦ · ✧ · ✦ · ✧', price: 500, rarity: 'rare' },
];

const COSMETICS = [...THEMES, ...FRAMES, ...BACKGROUNDS];

function getCosmetic(id) {
  return COSMETICS.find((entry) => entry.id === id) ?? null;
}

function getCosmeticsByKind(kind) {
  return COSMETICS.filter((entry) => entry.kind === kind);
}

const DEFAULTS = {
  theme_id: 'midnight',
  frame_id: 'frame_none',
  background_id: 'bg_none',
};

module.exports = { THEMES, FRAMES, BACKGROUNDS, COSMETICS, DEFAULTS, getCosmetic, getCosmeticsByKind };

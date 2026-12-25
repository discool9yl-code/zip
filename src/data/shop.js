'use strict';

/**
 * The LOAYX shop catalog.
 * Every item is a real profile title that can be equipped with !use.
 */
const SHOP_ITEMS = [
  { id: 'newcomer', name_en: 'Newcomer', name_ar: 'المبتدئ', price: 100, rarity: 'common', description_en: 'Where every story begins.', description_ar: 'من هنا تبدأ كل قصة.' },
  { id: 'explorer', name_en: 'Explorer', name_ar: 'المستكشف', price: 250, rarity: 'common', description_en: 'Always looking for something new.', description_ar: 'دائمًا يبحث عن الجديد.' },
  { id: 'star', name_en: 'Star', name_ar: 'النجم', price: 500, rarity: 'rare', description_en: 'Shine in every chat.', description_ar: 'تألق في كل محادثة.' },
  { id: 'warrior', name_en: 'Warrior', name_ar: 'المحارب', price: 750, rarity: 'rare', description_en: 'Never backs down.', description_ar: 'لا يتراجع أبدًا.' },
  { id: 'legend', name_en: 'Legend', name_ar: 'الأسطورة', price: 1500, rarity: 'epic', description_en: 'Your name is remembered.', description_ar: 'اسمك محفور في الذاكرة.' },
  { id: 'royal', name_en: 'Royal', name_ar: 'الملكي', price: 2000, rarity: 'epic', description_en: 'Born for the throne.', description_ar: 'وُلد للعرش.' },
  { id: 'phoenix', name_en: 'Phoenix', name_ar: 'الفينيق', price: 4000, rarity: 'legendary', description_en: 'Rise again, every time.', description_ar: 'تنهض من جديد في كل مرة.' },
  { id: 'universe', name_en: 'Universe Master', name_ar: 'سيد الكون', price: 5000, rarity: 'legendary', description_en: 'The whole universe in one title.', description_ar: 'الكون كله في لقب واحد.' },
];

const RARITY_COLORS = {
  common: '⬜',
  rare: '🟦',
  epic: '🟪',
  legendary: '🟨',
};

module.exports = { SHOP_ITEMS, RARITY_COLORS };

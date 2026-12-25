'use strict';

/**
 * Pure music filter definitions - maps a name to an ffmpeg `-af` chain.
 * No Discord / voice dependency, so it can be unit tested directly.
 * The `off` filter must stay an empty chain (bit-for-bit untouched audio).
 */

const FILTERS = {
  off:       { labelAr: 'بدون فلتر', labelEn: 'Off',        af: '', aliases: ['off', 'none', 'إيقاف', 'بدون', 'بدون_فلتر'] },
  bass:      { labelAr: 'باس قوي 🔥', labelEn: 'Bass boost', af: 'bass=g=15,treble=g=3', aliases: ['bass', 'bassboost', 'باس', 'بيس'] },
  nightcore: { labelAr: 'نايت كور ⚡', labelEn: 'Nightcore', af: 'asetrate=48000*1.25,aresample=48000', aliases: ['nightcore', 'night', 'نايت', 'نايت_كور'] },
  vaporwave: { labelAr: 'فابورويف 🌊', labelEn: 'Vaporwave', af: 'asetrate=48000*0.8,aresample=48000,lowpass=f=4200', aliases: ['vaporwave', 'vapor', 'فابور', 'فابورويف'] },
  '8d':      { labelAr: '8D 🔊',      labelEn: '8D',         af: 'apulsator=hz=0.125', aliases: ['8d', 'eightd', 'ثري_دي', '8دي'] },
  karaoke:   { labelAr: 'كاراوكي 🎤', labelEn: 'Karaoke',   af: 'stereotools=mode=lr>rl', aliases: ['karaoke', 'كاراوكي'] },
  loud:      { labelAr: 'صوت أعلى 📢', labelEn: 'Loud',      af: 'loudnorm=I=-12:TP=-1:LRA=11', aliases: ['loud', 'boost', 'عالي', 'قوي'] },
  lofi:      { labelAr: 'لوفاي 🎧',   labelEn: 'Lo-fi',      af: 'lowpass=f=2500,highpass=f=200,volume=0.9', aliases: ['lofi', 'lo-fi', 'لوفاي'] },
  distant:   { labelAr: 'صوت بعيد 📞', labelEn: 'Distant',   af: 'highpass=f=300,lowpass=f=900,volume=0.65', aliases: ['distant', 'far', 'بعيد', 'صوت_بعيد'] },
  robot:     { labelAr: 'روبوت 🤖',   labelEn: 'Robot',      af: 'vibrato=f=8:d=0.6', aliases: ['robot', 'روبوت'] },
};

const ORDER = Object.keys(FILTERS);

function normalize(name) {
  return String(name ?? '').trim().toLowerCase().replace(/[_\s-]+/g, '_');
}

const BY_ALIAS = new Map();
for (const [key, filter] of Object.entries(FILTERS)) {
  BY_ALIAS.set(key, key);
  for (const alias of filter.aliases) BY_ALIAS.set(normalize(alias), key);
}

/** Resolves a user-typed name/alias to a filter key, or null. */
function resolveFilter(name) {
  return BY_ALIAS.get(normalize(name)) ?? null;
}

/** ffmpeg `-af` chain for a key ('' for off / unknown). */
function filterChain(key) {
  return FILTERS[key]?.af ?? '';
}

/** Next filter in cycle order (used by the panel button). */
function nextFilter(key) {
  const index = ORDER.indexOf(key);
  return ORDER[(index + 1) % ORDER.length];
}

function label(key, lang) {
  const filter = FILTERS[key] ?? FILTERS.off;
  return lang === 'ar' ? filter.labelAr : filter.labelEn;
}

/** One-line Arabic/English list for help replies. */
function listText(lang) {
  return ORDER.map((key) => {
    const f = FILTERS[key];
    return lang === 'ar' ? `**${key}** · ${f.labelAr}` : `**${key}** · ${f.labelEn}`;
  }).join('\n');
}

module.exports = { FILTERS, ORDER, normalize, resolveFilter, filterChain, nextFilter, label, listText };

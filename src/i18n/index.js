'use strict';

const en = require('./locales/en.json');
const ar = require('./locales/ar.json');

const LOCALES = { en, ar };
const SUPPORTED_LANGUAGES = Object.keys(LOCALES);
const DEFAULT_LANGUAGE = 'en';

function lookup(dictionary, key) {
  return key
    .split('.')
    .reduce((value, part) => (value && typeof value === 'object' ? value[part] : undefined), dictionary);
}

/**
 * Translates a key like "profile.title" into the chosen language,
 * falling back to English and finally to the key itself.
 * Placeholders look like {name} and are filled from "vars".
 */
function t(lang, key, vars = {}) {
  const dictionary = LOCALES[lang] || LOCALES[DEFAULT_LANGUAGE];
  const template = lookup(dictionary, key) ?? lookup(LOCALES[DEFAULT_LANGUAGE], key) ?? key;
  return String(template).replace(/\{(\w+)\}/g, (match, name) =>
    vars[name] !== undefined ? String(vars[name]) : match
  );
}

module.exports = { t, SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE };

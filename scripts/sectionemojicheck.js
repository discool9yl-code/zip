'use strict';
const assert = require('node:assert');
const { getSectionForCategory, getSectionEmojiObject } = require('../src/brand');
const expected = { administration: 'sysadmin', settings: 'preferences', guild: 'serveradmin', utility: 'toolbox' };
const seen = new Set();
for (const [category, name] of Object.entries(expected)) {
  const section = getSectionForCategory(category);
  const resolved = getSectionEmojiObject(section);
  const emojiName = typeof resolved === 'object' ? resolved.name : resolved;
  assert.strictEqual(emojiName, name, `${category}: expected ${name}, got ${emojiName}`);
  if (typeof resolved === 'object') assert.ok(/^\d{15,25}$/.test(String(resolved.id)), `${name} has no real Discord ID`);
  seen.add(emojiName);
}
assert.strictEqual(seen.size, 4, 'the four sections must use four different emojis');
console.log('✔ four help sections resolve to distinct uploaded emojis:', [...seen].join(', '));

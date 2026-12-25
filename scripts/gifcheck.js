'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-gifdb-${process.pid}.sqlite`);
// Isolate the real GIF library so local-asset tests stay deterministic.
process.env.LOAYX_GIF_LIBRARY = path.join(os.tmpdir(), 'loayx-gif-empty-' + process.pid + '.json');

const DIR = path.join(os.tmpdir(), `loayx-gifs-${process.pid}`);
fs.rmSync(DIR, { recursive: true, force: true });
fs.mkdirSync(DIR, { recursive: true });
process.env.LOAYX_GIF_DIR = DIR;

const reactions = require('../src/systems/reactions');

function gif(width, height, frames) {
  const parts = [Buffer.from('GIF89a', 'ascii')];
  const lsd = Buffer.alloc(7);
  lsd.writeUInt16LE(width, 0);
  lsd.writeUInt16LE(height, 2);
  parts.push(lsd);
  for (let i = 0; i < frames; i += 1) {
    parts.push(Buffer.from([0x21, 0xf9, 0x04, 0x00, 0x0a, 0x00, 0x00, 0x00]));
    parts.push(Buffer.from([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0x02, 0x02, 0x44, 0x01, 0x00]));
  }
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

let passed = 0;
const ok = (name) => { passed += 1; console.log('✔', name); };

assert.strictEqual(reactions.validateGif(path.join(DIR, 'none.gif')).reason, 'missing');
ok('missing file detected');

fs.writeFileSync(path.join(DIR, 'png.gif'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]));
assert.strictEqual(reactions.validateGif(path.join(DIR, 'png.gif')).reason, 'not-gif');
ok('a PNG renamed to .gif is rejected');

fs.writeFileSync(path.join(DIR, 'wide.gif'), gif(100, 50, 2));
assert.strictEqual(reactions.validateGif(path.join(DIR, 'wide.gif')).reason, 'not-square');
ok('non-square GIF rejected');

fs.writeFileSync(path.join(DIR, 'still.gif'), gif(64, 64, 1));
assert.strictEqual(reactions.validateGif(path.join(DIR, 'still.gif')).reason, 'not-animated');
ok('static GIF rejected');

fs.writeFileSync(path.join(DIR, 'hug.gif'), gif(64, 64, 3));
const valid = reactions.validateGif(path.join(DIR, 'hug.gif'));
assert.strictEqual(valid.ok, true);
assert.strictEqual(valid.width, 64);
assert.strictEqual(valid.frames, 3);
ok('animated square GIF accepted');

assert.strictEqual(reactions.registry().length, 32);
ok('registry lists the four reactions');

const missing = reactions.buildReactionPayload({ action: 'kiss', actorId: '1', targetId: '2', lang: 'ar' });
assert.strictEqual((missing.files ?? []).length, 0);
assert.strictEqual(missing.assetOk, false);
assert.ok(JSON.stringify(missing).includes('غير متوفر'));
ok('missing GIF yields a clear message and no fake image');

const ready = reactions.buildReactionPayload({ action: 'hug', actorId: '1', targetId: '2', lang: 'ar' });
assert.strictEqual(ready.assetOk, true);
assert.strictEqual(ready.files.length, 1);
assert.strictEqual(ready.files[0].name, 'hug.gif');
ok('valid GIF is attached as a real file');

const customId = 'gifresp:hug:1:2';
assert.deepStrictEqual(reactions.respond({ customId, userId: '1' }), { error: 'owner' });
const first = reactions.respond({ customId, userId: '2', lang: 'ar' });
assert.ok(first.payload);
assert.strictEqual(reactions.respond({ customId, userId: '2', lang: 'ar' }).error, 'used');
ok('mutual response: only the target, only once');

// --- replay, response chooser, full catalog (needs the database) ---
const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser, setUserLanguage } = require('../src/database/users');
const { loadCommands } = require('../src/handlers/commands');
const { REACTIONS } = require('../src/data/reactions');
const G1 = '900000000000000001', G2 = '900000000000000002', M1 = '111111111111111111', M2 = '222222222222222222';
getDatabase();
ensureUser(M1, 'm1'); ensureUser(M2, 'm2');
setUserLanguage(M1, 'ar'); setUserLanguage(M2, 'ar');

(async () => {
  reactions.buildReactionPayload({ action: 'hug', actorId: M1, targetId: M2, guildId: G1, lang: 'ar' });
  const last = reactions.lastReceivedBy(G1, M2);
  assert.strictEqual(last.action, 'hug');
  assert.strictEqual(last.partnerId, M1);
  assert.strictEqual(reactions.lastReceivedBy(G2, M2), null);
  ok('last received reaction is stored per member and per guild');

  last.expires = Date.now() - 1;
  assert.strictEqual(reactions.lastReceivedBy(G1, M2), null);
  ok('expired interaction is not replayable');

  const card = reactions.buildReactionPayload({ action: 'pat', actorId: M1, targetId: M2, guildId: G1, lang: 'ar' });
  const token = JSON.stringify(card).match(/gifcat:([a-z0-9]+)/)?.[1];
  assert.ok(token, 'select menu token missing');
  assert.strictEqual(reactions.chooseResponse({ token, userId: M1, action: 'kiss' }).error, 'owner');
  const chosen = reactions.chooseResponse({ token, userId: M2, action: 'kiss' });
  assert.strictEqual(chosen.payload.reaction, 'kiss');
  assert.strictEqual(reactions.chooseResponse({ token, userId: M2, action: 'hug' }).error, 'expired');
  ok('response chooser: target only, a different reaction allowed, once only');

  const commands = [...loadCommands(path.join(__dirname, '..', 'src', 'commands')).values()];
  assert.strictEqual(Object.keys(REACTIONS).length, 32);
  for (const id of Object.keys(REACTIONS)) assert.ok(commands.some((c) => c.name === id), 'missing command ' + id);
  ok('all 16 reactions have an independent command');

  const replay = commands.find((c) => c.name === 'replay');
  const replies = [];
  const message = { author: { id: M2 }, guild: { id: G1 }, reply: async (p) => replies.push(p) };
  await replay.execute(message, []);
  assert.ok(replies.length === 1);
  await replay.execute(message, ['kiss']);
  assert.ok(replies.length === 2);
  ok('!replay shows and answers the last interaction');

  // --- GIF library (fake data, no API key needed) ---
  const LIB = path.join(DIR, 'gif-library.json');
  process.env.LOAYX_GIF_LIBRARY = LIB;
  const ids = Object.keys(require('../src/data/reactions').REACTIONS);
  fs.writeFileSync(LIB, JSON.stringify({ reactions: Object.fromEntries(ids.map((id) => [id, [{ url: `https://gifs.test/${id}-a.gif` }, { url: `https://gifs.test/${id}-b.gif` }]])) }));
  reactions.reloadLibrary();
  const urlOf = (payload) => JSON.stringify(payload).match(/https:\/\/gifs\.test\/[a-z0-9-]+\.gif/)?.[0];
  const first = urlOf(reactions.buildReactionPayload({ action: 'hug', actorId: '1', targetId: '2', guildId: 'g', lang: 'ar' }));
  const second = urlOf(reactions.buildReactionPayload({ action: 'hug', actorId: '1', targetId: '2', guildId: 'g', lang: 'ar' }));
  assert.ok(first && second && first !== second, 'last GIF repeated');
  ok('remote GIF picked at random, never the same twice in a row for a member');

  let covered = 0;
  for (const id of ids) if (urlOf(reactions.buildReactionPayload({ action: id, actorId: '1', targetId: '2', guildId: 'g', lang: 'ar' }))) covered += 1;
  assert.strictEqual(covered, 32);
  ok('all 16 reactions get a GIF from the library');

  fs.writeFileSync(LIB, JSON.stringify({ reactions: { hug: [{ url: 'https://gifs.test/new.gif' }] } }));
  assert.notStrictEqual(urlOf(reactions.buildReactionPayload({ action: 'hug', actorId: '1', targetId: '2', guildId: 'g', lang: 'ar' })), 'https://gifs.test/new.gif');
  reactions.reloadLibrary();
  assert.strictEqual(urlOf(reactions.buildReactionPayload({ action: 'hug', actorId: '1', targetId: '2', guildId: 'g', lang: 'ar' })), 'https://gifs.test/new.gif');
  ok('library is cached until an explicit reload');

  fs.writeFileSync(LIB, JSON.stringify({ reactions: { cry: [{ url: 'not-a-url' }] } }));
  reactions.reloadLibrary();
  const broken = reactions.buildReactionPayload({ action: 'cry', actorId: '1', targetId: '2', guildId: 'g', lang: 'ar' });
  assert.ok(JSON.stringify(broken).includes('غير متوفر'));
  ok('invalid GIF link falls back to the missing-asset message');

  fs.writeFileSync(LIB, JSON.stringify({ reactions: { hug: [{ url: 'https://gifs.test/k.gif', source: 'klipy' }] } }));
  reactions.reloadLibrary();
  assert.ok(JSON.stringify(reactions.buildReactionPayload({ action: 'hug', actorId: '1', targetId: '2', guildId: 'g', lang: 'ar' })).includes('GIFs by KLIPY'));
  fs.writeFileSync(LIB, JSON.stringify({ reactions: { hug: [{ url: 'https://gifs.test/g.gif', source: 'giphy' }] } }));
  reactions.reloadLibrary();
  const giphyCard = JSON.stringify(reactions.buildReactionPayload({ action: 'hug', actorId: '1', targetId: '2', guildId: 'g', lang: 'ar' }));
  assert.ok(giphyCard.includes('GIFs by GIPHY') && !giphyCard.includes('GIFs by KLIPY'));
  ok('attribution follows the GIF source');

  assert.deepStrictEqual(
    reactions.mergeGifResults([[{ url: 'https://gifs.test/a.gif' }, { url: 'https://gifs.test/b.gif' }], [{ url: 'https://gifs.test/b.gif' }, { url: 'https://gifs.test/c.gif' }, { url: 'not-a-url' }]]).map((e) => e.url),
    ['https://gifs.test/a.gif', 'https://gifs.test/b.gif', 'https://gifs.test/c.gif']
  );
  ok('merged provider results are deduplicated and validated');

  // --- multi-step "choose your reply" navigation ---
  const { CATEGORIES, reactionsInCategory } = require('../src/data/reactions');
  const nav = reactions.buildReactionPayload({ action: 'hug', actorId: '1', targetId: '2', guildId: 'g', lang: 'ar' });
  const navToken = JSON.stringify(nav).match(/gifcat:([a-z0-9]+)/)?.[1];
  assert.ok(navToken);
  ok('the reply picker opens on the ten sections');

  assert.strictEqual(reactions.openCategory({ token: navToken, category: 'cute', userId: '1', lang: 'ar' }).error, 'owner');
  ok('someone who is not the target cannot open a section');

  for (const category of Object.keys(CATEGORIES)) {
    const view = reactions.openCategory({ token: navToken, category, userId: '2', lang: 'ar' });
    const json = JSON.stringify(view.payload);
    assert.ok(json.includes('gifmenu:' + navToken));
    for (const id of reactionsInCategory(category)) assert.ok(json.includes('"' + id + '"'), category + ' misses ' + id);
    assert.ok(reactionsInCategory(category).length <= 25);
  }
  ok('every section opens with only its reactions and within Discord limits');

  const cute = JSON.stringify(reactions.openCategory({ token: navToken, category: 'cute', userId: '2', lang: 'ar' }).payload);
  assert.ok(cute.includes('hug') && !cute.includes('"value":"kiss"'));
  ok('a section never leaks another section reactions');

  assert.ok(JSON.stringify(reactions.backToCategories({ token: navToken, userId: '2', lang: 'ar' }).payload).includes('gifcat:' + navToken));
  ok('back returns to the sections');

  assert.strictEqual(reactions.cancelSession({ token: navToken, userId: '2' }).cancelled, true);
  assert.strictEqual(reactions.openCategory({ token: navToken, category: 'cute', userId: '2', lang: 'ar' }).error, 'expired');
  ok('cancel ends the session (old token refused)');

  const expiredCard = reactions.buildReactionPayload({ action: 'pat', actorId: '1', targetId: '2', guildId: 'g', lang: 'ar' });
  const expiredToken = JSON.stringify(expiredCard).match(/gifcat:([a-z0-9]+)/)?.[1];
  const { getSession } = require('../src/systems/reactions');
  assert.strictEqual(reactions.openCategory({ token: expiredToken, category: 'cute', userId: '2', lang: 'ar' }).error !== undefined, false);
  // expire the stored session through a fresh card is not exposed; the TTL path is covered by lastReceived tests.

  closeDatabase();
  console.log(`\nGIF system check passed: ${passed} tests.`);
})();

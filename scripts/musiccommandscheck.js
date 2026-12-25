'use strict';

/**
 * Music command execution tests (offline, mocked voice context).
 * Runs the REAL command handlers and the real panel builder, checks that each
 * command executes, that state changes happened, and that the panel edits the
 * same message instead of sending new ones.
 *
 * Run: npm run test:musiccmds
 */

const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-musiccmds-${process.pid}.sqlite`);

const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser, setUserLanguage } = require('../src/database/users');
const { createQueueState } = require('../src/music/queue');
const { updatePanel, getSession } = require('../src/music/manager');

const GUILD = '900000000000000001';
const USER = '111111111111111111';

const failures = [];
let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`✔ ${name}`);
  } catch (error) {
    failures.push(name);
    console.error(`✖ ${name}`);
    console.error(`  ${error.message}`);
  }
}

function isPng(buffer) {
  return buffer && buffer.length > 8 && buffer[0] === 0x89 && buffer[1] === 0x50;
}

function makePlayer() {
  return {
    state: { status: 'playing' },
    paused: 0,
    stopped: 0,
    pause() {
      this.state.status = 'paused';
      this.paused += 1;
    },
    unpause() {
      this.state.status = 'playing';
      this.paused += 1;
    },
    stop() {
      this.stopped += 1;
    },
  };
}

function makeSession() {
  const session = {
    guildId: GUILD,
    state: createQueueState({ volume: 80 }),
    player: makePlayer(),
    panelChannelId: null,
    textChannelId: null,
    client: null,
  };
  session.state.current = { title: 'Track', duration: 180, url: 'local.mp3', source: 'file' };
  return session;
}

function makeMessage() {
  const replies = [];
  return {
    replies,
    author: { id: USER, username: 'layan' },
    guild: { id: GUILD },
    channel: { id: '700000000000000001' },
    reply: async (payload) => replies.push(payload),
  };
}

async function main() {
  getDatabase();
  ensureUser(USER, 'layan');
  setUserLanguage(USER, 'ar');

  // Mock the voice guard + language resolver, exactly like a real message.
  const guardPath = require.resolve('../src/music/guard');
  const langPath = require.resolve('../src/utils/lang');
  const originalGuard = require.cache[guardPath];
  const originalLang = require.cache[langPath];
  const session = makeSession();
  require.cache[guardPath] = {
    id: guardPath, filename: guardPath, loaded: true,
    exports: { requireVoice: async () => ({ session, config: { default_volume: 80 }, memberChannel: null }) },
  };
  require.cache[langPath] = {
    id: langPath, filename: langPath, loaded: true,
    exports: { resolveLang: () => 'ar' },
  };

  const cases = [
    ['pause', [], () => assert.strictEqual(session.player.paused, 1, 'pause was not forwarded')],
    ['resume', [], () => assert.ok(session.player.state.status !== 'paused', 'resume did not unpause')],
    ['volume', ['50'], () => assert.strictEqual(session.state.volume, 50, 'volume not applied')],
    ['loop', [], () => assert.notStrictEqual(session.state.loop, 'off', 'loop not cycled')],
    ['shuffle', [], () => assert.strictEqual(session.state.shuffle, true, 'shuffle not toggled')],
    ['skip', [], () => assert.strictEqual(session.player.stopped, 1, 'skip did not stop the player')],
    ['stop', [], () => assert.deepStrictEqual(session.state.queue, [], 'stop did not clear the queue')],
    ['previous', [], () => {}],
    ['leave', [], () => {}],
  ];

  for (const [name, args, verify] of cases) {
    // eslint-disable-next-line no-await-in-loop
    await test(`!${name} executes against a real session`, async () => {
      if (name === 'resume') session.player.state.status = 'paused';
      const command = require(`../src/commands/music/${name}`);
      const message = makeMessage();
      await command.execute(message, args);
      assert.ok(message.replies.length >= 1, 'command sent no reply');
      verify();
    });
  }

  await test('every requested Arabic alias resolves to its command', () => {
    const { loadCommands } = require('../src/handlers/commands');
    const commands = loadCommands(path.join(__dirname, '..', 'src', 'commands'));
    const aliases = new Map();
    for (const command of commands.values()) for (const alias of command.aliases ?? []) aliases.set(alias, command.name);
    const expected = {
      السابق: 'previous', انهاء: 'stop', end: 'stop', off: 'leave', عشوائي: 'shuffle',
      تكرار: 'loop', repeat: 'loop', صوت: 'volume', شغل: 'play', وقف: 'pause',
      كمل: 'resume', تخطي: 'skip', طابور: 'queue', الآن: 'nowplaying',
    };
    for (const [alias, command] of Object.entries(expected)) {
      assert.strictEqual(aliases.get(alias), command, `${alias} -> ${aliases.get(alias)} (expected ${command})`);
    }
  });

  await test('panel controls are all present and wired', async () => {
    const { buildPanelPayload } = require('../src/music/panel');
    const payload = await buildPanelPayload({ session, lang: 'ar', position: 20 });
    const ids = [];
    for (const component of payload.components[0].components) {
      if (component?.data?.type !== 1) continue;
      for (const child of component.components) ids.push(child?.data?.custom_id);
    }
    for (const action of ['prev', 'pause', 'skip', 'stop', 'loop', 'shuffle', 'queue', 'volume']) {
      assert.ok(ids.some((id) => id === `music:${action}:${GUILD}`), `missing control: ${action}`);
    }
    assert.strictEqual(payload.files.length, 1, 'panel has no image attachment');
    assert.ok(isPng(payload.files[0].attachment), 'panel attachment is not a PNG');
  });

  await test('panel updates edit the SAME message and never send a new one', async () => {
    const edits = [];
    let sends = 0;
    session.panelChannelId = '700000000000000001';
    session.panelMessageId = 'panel-message-1';
    session.client = {
      channels: {
        cache: new Map([
          ['700000000000000001', {
            isTextBased: () => true,
            send: async () => {
              sends += 1;
              return { id: 'new-message' };
            },
            messages: {
              fetch: async (id) => ({
                id,
                edit: async (payload) => edits.push(payload),
              }),
            },
          }],
        ]),
      },
    };
    session.state.volume = 55;
    await updatePanel(session);
    session.state.volume = 60;
    await updatePanel(session);
    assert.strictEqual(sends, 0, 'a new message was sent instead of editing');
    assert.strictEqual(edits.length, 2, 'the panel was not edited twice');
    for (const edit of edits) {
      assert.ok(edit.files?.[0] && isPng(edit.files[0].attachment), 'edit did not carry a PNG');
      assert.ok(edit.components?.length, 'edit lost its components');
    }
    assert.strictEqual(getSession(GUILD), null, 'sanity: no live session leaked');
  });

  require.cache[guardPath] = originalGuard;
  require.cache[langPath] = originalLang;
  const { closeRenderer } = require('../src/ui/image');
  await closeRenderer();
  closeDatabase();

  console.log(`\nMusic commands check: ${passed} passed, ${failures.length} failed`);
  process.exit(failures.length ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

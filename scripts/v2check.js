'use strict';

/**
 * Components V2 test suite.
 *
 * Offline (default): validates every builder against the component types
 * Discord expects. Run: npm run test:v2
 *
 * Live: sends a real Components V2 message to Discord, checks the API
 * response, then deletes it. Run:
 *   V2_TEST_CHANNEL=<channelId> npm run test:v2 -- --live
 */

const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-v2check-${process.pid}.sqlite`);

const { MessageFlags, ButtonStyle, MediaGalleryBuilder } = require('discord.js');
const {
  baseContainer,
  button,
  buttonRow,
  separator,
  textDisplay,
  v2Payload,
} = require('../src/ui/components');
const { buildProfileView } = require('../src/ui/profile');
const { buildErrorNotice } = require('../src/ui/notice');
const { ensureUser } = require('../src/database/users');
const { getDatabase, closeDatabase } = require('../src/database');

const TYPES = { ACTION_ROW: 1, SECTION: 9, TEXT_DISPLAY: 10, THUMBNAIL: 11, SEPARATOR: 14, CONTAINER: 17 };

function offline() {
  getDatabase();
  ensureUser('123456789', 'v2_tester');

  // Basic container with text, separator, buttons.
  const basic = baseContainer()
    .addTextDisplayComponents(textDisplay('## LOAYX V2'))
    .addSeparatorComponents(separator())
    .addActionRowComponents(
      buttonRow([button({ id: 'test:click', label: 'Click', style: ButtonStyle.Primary })])
    )
    .toJSON();

  assert.strictEqual(basic.type, TYPES.CONTAINER);
  const kinds = basic.components.map((component) => component.type);
  assert.ok(kinds.includes(TYPES.TEXT_DISPLAY));
  assert.ok(kinds.includes(TYPES.SEPARATOR));
  assert.ok(kinds.includes(TYPES.ACTION_ROW));

  // Payload flags must include IsComponentsV2 and never content.
  const payload = v2Payload(baseContainer().addTextDisplayComponents(textDisplay('x')));
  assert.ok(payload.flags & MessageFlags.IsComponentsV2);
  assert.strictEqual(payload.content, undefined);

  // Profile interface: section + thumbnail + separator + button.
  const fakeUser = {
    id: '123456789',
    username: 'v2_tester',
    displayAvatarURL: () => 'https://cdn.discordapp.com/embed/avatars/0.png',
  };
  const profile = buildProfileView({
    user: fakeUser,
    record: ensureUser('123456789', 'v2_tester'),
    lang: 'ar',
  }).toJSON();

  assert.strictEqual(profile.type, TYPES.CONTAINER);
  const section = profile.components.find((component) => component.type === TYPES.SECTION);
  assert.ok(section, 'profile has a section');
  assert.strictEqual(section.accessory.type, TYPES.THUMBNAIL);

  const row = profile.components.find((component) => component.type === TYPES.ACTION_ROW);
  const profileButton = row.components[0];
  assert.strictEqual(profileButton.type, 2);
  assert.strictEqual(profileButton.custom_id, 'profile:refresh:123456789');

  // Error notice is also a V2 container.
  const error = buildErrorNotice('en');
  assert.strictEqual(error.components[0].toJSON().type, TYPES.CONTAINER);

  // Media gallery (images) support.
  const gallery = new MediaGalleryBuilder()
    .addItems({ media: { url: 'https://cdn.discordapp.com/embed/avatars/0.png' } })
    .toJSON();
  assert.strictEqual(gallery.type, 12);

  closeDatabase();
  console.log('✔ Components V2 offline suite passed (container, section, text, separator, buttons, gallery, flags).');
}

async function live() {
  const channelId = process.env.V2_TEST_CHANNEL;
  if (!channelId) {
    console.error('Set V2_TEST_CHANNEL=<channelId> to run the live test.');
    process.exit(1);
  }

  require('dotenv').config();
  const { REST, Routes } = require('discord.js');
  const rest = new REST().setToken(process.env.DISCORD_TOKEN);

  const message = await rest.post(Routes.channelMessages(channelId), {
    body: v2Payload(
      baseContainer()
        .addTextDisplayComponents(textDisplay('## ✦ LOAYX · V2 live test'))
        .addSeparatorComponents(separator())
        .addTextDisplayComponents(textDisplay('If this renders as a card, Components V2 works.'))
    ),
  });

  assert.ok(Array.isArray(message.components), 'Discord returned components');
  assert.strictEqual(message.components[0].type, TYPES.CONTAINER);
  assert.ok(message.flags & MessageFlags.IsComponentsV2);

  await rest.delete(Routes.channelMessage(channelId, message.id));
  console.log('✔ Live Components V2 message verified by Discord and deleted.');
}

(process.argv.includes('--live') ? live() : Promise.resolve(offline()))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

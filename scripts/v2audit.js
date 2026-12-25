'use strict';

/**
 * Runtime Components V2 audit: runs every command against a temporary demo
 * database and checks that every payload it sends is Components V2 (or a V2
 * image), never a legacy embed or bare text.
 *
 * Run: npm run test:v2audit
 */

const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-v2audit-${process.pid}.sqlite`);
for (const suffix of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + suffix, { force: true });

const { loadCommands } = require('../src/handlers/commands');
const { seedDemoData, cleanupDemoDatabase, runCommand, demoUser } = require('./previews/harness');

const V2 = 32768;
const ARGS = {
  cases: ['222222222222222222'],
  warnings: ['222222222222222222'],
  mission: ['d_messages'],
};

(async () => {
  const commands = loadCommands(path.join(__dirname, '..', 'src', 'commands'));
  seedDemoData();
  const mentions = { user: demoUser('222222222222222222', 'kareem'), role: { id: '444444444444444444', name: 'Supporter' } };

  const offenders = [];
  let v2Payloads = 0;
  let imagePayloads = 0;
  let textPayloads = 0;
  let embedPayloads = 0;

  for (const command of commands.values()) {
    let payloads = [];
    try {
      payloads = await runCommand(command.name, { lang: 'ar', mentions, args: ARGS[command.name] ?? [], raw: true });
    } catch (error) {
      offenders.push(`${command.name}: crashed - ${error.message.split('\n')[0]}`);
      continue;
    }
    for (const payload of payloads) {
      if (!payload || typeof payload !== 'object') { textPayloads += 1; offenders.push(`${command.name}: raw string reply`); continue; }
      if (payload.embeds?.length) { embedPayloads += 1; offenders.push(`${command.name}: legacy embed`); continue; }
      if (payload.components?.length) {
        const hasFiles = (payload.files ?? []).length > 0;
        if (hasFiles) imagePayloads += 1; else v2Payloads += 1;
        if (!(Number(payload.flags) & V2)) offenders.push(`${command.name}: components without IsComponentsV2 flag`);
      } else if (payload.content) {
        textPayloads += 1;
        offenders.push(`${command.name}: plain text reply "${String(payload.content).slice(0, 40)}"`);
      }
    }
  }

  cleanupDemoDatabase();
  console.log(`V2 payloads: ${v2Payloads} | image payloads: ${imagePayloads} | plain text: ${textPayloads} | legacy embeds: ${embedPayloads}`);
  if (offenders.length) {
    console.log('OFFENDERS:');
    for (const entry of [...new Set(offenders)]) console.log(' -', entry);
    process.exit(1);
  }
  console.log('V2 audit passed: every command reply is Components V2 or a V2 image.');
  process.exit(0);
})();

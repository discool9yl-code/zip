'use strict';

/** Runs one batch of commands in AR and EN and verifies a real PNG is sent. */

process.env.DATABASE_PATH = '/tmp/opencode/loayx-batch.sqlite';
const fs = require('node:fs');
for (const suffix of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + suffix, { force: true });

const { seedDemoData, cleanupDemoDatabase, runCommand, demoUser } = require('./previews/harness');

const BATCH = (process.env.BATCH || '').split(',').filter(Boolean);
const MENTIONS = {
  user: demoUser('222222222222222222', 'kareem'),
  role: { id: '444444444444444444', name: 'Supporter' },
};
const ARGS = {
  cases: ['222222222222222222'],
  warnings: ['222222222222222222'],
  mission: ['d_messages'],
  suggest: ['اقتراح', 'تجريبي'],
};

function isPng(buffer) {
  return buffer && buffer.length > 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
}

(async () => {
  seedDemoData();
  let pass = 0;
  let fail = 0;
  for (const lang of ['ar', 'en']) {
    for (const name of BATCH) {
      try {
        const payloads = await runCommand(name, { lang, mentions: MENTIONS, args: ARGS[name] ?? [] });
        const files = payloads.flatMap((payload) => payload.files ?? []);
        const png = files.find((file) => isPng(file.attachment));
        if (png) {
          pass += 1;
          console.log(`PASS ${name} ${lang} -> ${png.name} (${png.attachment.length} bytes)`);
        } else {
          fail += 1;
          console.log(`FAIL ${name} ${lang} -> no PNG attachment (replies: ${payloads.length})`);
        }
      } catch (error) {
        fail += 1;
        console.log(`FAIL ${name} ${lang} -> ${error.message.split('\n')[0]}`);
      }
    }
  }
  console.log(`\nBatch result: ${pass} passed, ${fail} failed`);
  cleanupDemoDatabase();
  process.exit(fail ? 1 : 0);
})();

'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { registry } = require('../src/systems/reactions');
const entries = registry();
fs.mkdirSync(path.join(__dirname, '..', 'data'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'data', 'gif-registry.json'), JSON.stringify({ generatedAt: new Date().toISOString(), entries }, null, 2) + '\n');
for (const entry of entries) {
  console.log(`${entry.id}.gif | ${entry.valid ? 'READY' : entry.reason}${entry.width ? ` (${entry.width}x${entry.height}, ${entry.frames} frames)` : ''}`);
}
console.log(`\n${entries.filter((e) => e.valid).length}/${entries.length} reaction GIFs ready`);

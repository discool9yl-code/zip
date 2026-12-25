'use strict';

const fs = require('node:fs');
const path = require('node:path');

/**
 * Returns every ".js" file inside a folder, including sub-folders.
 * Missing folders return an empty list instead of crashing.
 */
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(fullPath));
    else if (entry.name.endsWith('.js')) files.push(fullPath);
  }
  return files;
}

module.exports = { walk };

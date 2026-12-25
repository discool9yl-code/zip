'use strict';
const { getDatabase } = require('./index');
// kind: rename (name=command) | custom (name=trigger) | setting (name=key)
const get = (g, kind, name) => getDatabase().prepare('SELECT value FROM guild_custom WHERE guild_id=? AND kind=? AND name=?').get(g, kind, name)?.value ?? null;
const list = (g, kind) => getDatabase().prepare('SELECT name, value FROM guild_custom WHERE guild_id=? AND kind=? ORDER BY name').all(g, kind).map((r) => ({ ...r }));
const set = (g, kind, name, value) => getDatabase().prepare('INSERT INTO guild_custom (guild_id,kind,name,value) VALUES (?,?,?,?) ON CONFLICT (guild_id,kind,name) DO UPDATE SET value=excluded.value').run(g, kind, name, value);
const remove = (g, kind, name) => getDatabase().prepare('DELETE FROM guild_custom WHERE guild_id=? AND kind=? AND name=?').run(g, kind, name);

/** Resolves typed text to a command, honouring this server's renames. */
function findCommand(client, guildId, typed) {
  const renamed = list(guildId, 'rename');
  const hit = renamed.find((r) => r.value === typed);
  if (hit) return client.commands.get(hit.name) ?? null;
  const command = client.commands.get(typed) ?? client.aliases.get(typed);
  return command && !renamed.some((r) => r.name === command.name) ? command : null;
}
module.exports = { get, list, set, remove, findCommand };

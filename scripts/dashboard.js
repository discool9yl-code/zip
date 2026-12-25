'use strict';

/**
 * LOAYX lightweight dashboard (read-only).
 * Serves a black/white stats page + JSON from the SQLite database.
 * Run separately from the bot:  node scripts/dashboard.js
 * Port: DASHBOARD_PORT (default 8090). It never writes to the database.
 */

const http = require('node:http');
const path = require('node:path');

const PORT = Number(process.env.DASHBOARD_PORT || 8090);
const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'loayx.sqlite');

function readStats() {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  const one = (sql) => {
    try { return Number(db.prepare(sql).get()?.n ?? 0); } catch { return 0; }
  };
  const stats = {
    schema: Number(db.prepare('PRAGMA user_version').get()?.user_version ?? 0),
    users: one('SELECT COUNT(*) n FROM users'),
    guilds: one('SELECT COUNT(DISTINCT guild_id) n FROM member_guilds'),
    transactions: one('SELECT COUNT(*) n FROM transactions'),
    ticketsOpen: one("SELECT COUNT(*) n FROM tickets WHERE status = 'open'"),
    ticketsTotal: one('SELECT COUNT(*) n FROM tickets'),
    staffMembers: one('SELECT COUNT(*) n FROM staff_members'),
    staffApplicationsPending: one("SELECT COUNT(*) n FROM staff_applications WHERE status = 'pending'"),
    tempRoomsTracked: one('SELECT COUNT(*) n FROM temp_voice_channels'),
    suggestions: one('SELECT COUNT(*) n FROM suggestions'),
  };
  db.close();
  return stats;
}

function page(stats) {
  const card = (label, value) => `
    <div class="card"><div class="k">${label}</div><div class="v">${value}</div></div>`;
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LOAYX</title><style>
  *{box-sizing:border-box} body{background:#050505;color:#fff;font-family:system-ui,sans-serif;padding:28px;margin:0}
  .rail{position:fixed;left:10px;top:0;bottom:0;writing-mode:vertical-rl;font-family:monospace;font-size:11px;letter-spacing:5px;color:rgba(255,255,255,.25)}
  h1{font-size:26px;margin:0 0 4px} .sub{color:#8a8a8a;font-size:13px;margin-bottom:22px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;max-width:900px}
  .card{border:1px solid rgba(255,255,255,.18);border-top:3px solid #fff;border-radius:14px;padding:16px;background:linear-gradient(160deg,#141414,#080808)}
  .k{color:#9a9a9a;font-size:13px} .v{font-size:30px;font-weight:700;margin-top:6px}
  a{color:#fff}
</style></head><body>
<div class="rail">01010100 11100101 01101100 01101111 01100001 01111001 01111000</div>
<h1>✦ LOAYX</h1><div class="sub">لوحة المعلومات · تحدّثت الآن · <a href="/api/stats">JSON</a></div>
<div class="grid">
  ${card('الأعضاء', stats.users)}
  ${card('السيرفرات', stats.guilds)}
  ${card('العمليات المالية', stats.transactions)}
  ${card('تذاكر مفتوحة', stats.ticketsOpen)}
  ${card('كل التذاكر', stats.ticketsTotal)}
  ${card('الطاقم', stats.staffMembers)}
  ${card('طلبات طاقم معلقة', stats.staffApplicationsPending)}
  ${card('رومات مؤقتة متعقبة', stats.tempRoomsTracked)}
  ${card('الاقتراحات', stats.suggestions)}
  ${card('نسخة قاعدة البيانات', stats.schema)}
</div>
</body></html>`;
}

const server = http.createServer((req, res) => {
  try {
    if (req.url === '/api/stats') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(readStats()));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(page(readStats()));
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Error: ${error.message}`);
  }
});

server.listen(PORT, () => console.log(`LOAYX dashboard on http://localhost:${PORT}`));
process.once('SIGINT', () => server.close(() => process.exit(0)));
process.once('SIGTERM', () => server.close(() => process.exit(0)));

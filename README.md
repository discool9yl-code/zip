# LOAYX

> **Your Social Universe** ✦
> A Social RPG Discord bot built with Node.js, discord.js and SQLite.

Prefix commands only (default `!`). Every interface is rendered with Discord **Components V2**.

---

## Status

### ✅ Working
- Prefix command system: per-server prefix (`!setprefix`), aliases, categories, cooldowns,
  unknown-command handling, centralized error handling.
- Components V2 UI framework: containers, sections, text displays, separators, buttons,
  thumbnails, media galleries.
- Profile system: `!profile`, `!bio`, `!title`, `!stats`, `!rank`, `!leaderboard`, `!achievements`.
- XP & levels from message activity (45s anti-farm cooldown), level-up cards, rank progress bar.
- Economy: wallet + bank, daily/weekly rewards, deposits, withdrawals, transfers,
  transaction history, coinflip, dice, slots, richest leaderboard.
- Reputation (`!rep`, 24h cooldown, no self-rep) and `!reputation`.
- Friends: requests, accept/decline, remove, list.
- Achievements: 8 real, data-driven achievements with unlock notifications.
- Moderation: `ban`, `kick`, `timeout`, `warn`, `warnings`, `purge`, `slowmode`.
- Server management: welcome cards, auto replies, antilink, `!settings`.
- Utility: `!avatar` (real image via Media Gallery), `!serverinfo`, `!ping`.
- English + Arabic everywhere, per-user language and per-server default language.
- Missions (daily / weekly / seasonal), Season Pass with a 20-level reward track, season archive.
- Profile customization: themes, frames, background banners, preview-then-apply, collection log.
- Music: queue, loops, shuffle, seek, volume, V2 control panel with working buttons.

### 🟡 Partially implemented
- Help: grouped V2 interface with every loaded command and working category buttons, but no text search yet.
- Admin configuration: prefix, language, welcome, antilink, per-command rules, logs, protection. XP/economy settings not yet exposed.
- Customization: themes, frames and background banners. Discord V2 has no image/CSS backgrounds, so backgrounds are honest decorative banners.

### ⬜ Not implemented yet
- Badges catalog beyond achievements, level reward roles, giveaways/polls/tickets/starboard are implemented but need live Discord testing.
- Music (removed by directive; preserved in `backups/`).

---

## Requirements

- **Node.js 22.5 or newer** (built-in SQLite - nothing to compile)
- **npm**
- A terminal that can run Node.js on your phone (for example **Termux** on Android)

No native database module and no desktop-only tools.

---

## Setup

### 1. Discord application

1. Open <https://discord.com/developers/applications> → **New Application** → `LOAYX`.
2. **Bot** → **Reset Token** → copy the token.
3. **Bot** → **Privileged Gateway Intents** → enable **Message Content Intent**
   and **Server Members Intent** → save.
4. **General Information** → copy the **Application ID**.

### 2. Configure

```bash
cp .env.example .env
```

```env
DISCORD_TOKEN=your_bot_token
PREFIX=!
DEFAULT_LANGUAGE=ar
```

`DISCORD_CLIENT_ID` is only needed for the invite link. `DATABASE_PATH` is optional.

### 3. Install and run

```bash
npm install
npm start
```

Development: `npm run dev` (auto restart on file changes).

### 4. Invite

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot&permissions=3072
```

---

## Commands

Prefix is `!` unless a server changed it.

### General
| Command | Aliases | Description |
| --- | --- | --- |
| `!ping` | `!p` | Latency + process pause diagnostics |
| `!help` | `!h` | Full command center |
| `!profile [@user]` | `!me` | Profile card (Refresh button) |
| `!language en\|ar` | `!lang` | Your language |

### Profile & Social RPG
| Command | Aliases | Description |
| --- | --- | --- |
| `!bio <text>` / `!bio clear` | | Profile biography |
| `!title <text>` / `!title clear` | | Profile title |
| `!stats [@user]` | | Activity statistics |
| `!rank [@user]` | `!level`, `!xp` | Level and XP progress |
| `!leaderboard` | `!top`, `!lb` | XP leaderboard |
| `!achievements [@user]` | `!ach` | Achievement list |
| `!rep @user` | `!vouch` | Give reputation (24h) |
| `!reputation [@user]` | `!repinfo` | Reputation info |
| `!friends` | | Friends list |
| `!friend add\|accept\|decline\|remove @user` | | Manage friends |
| `!friend requests` | | Incoming requests |

### Economy
| Command | Aliases | Description |
| --- | --- | --- |
| `!balance` | `!bal` | Wallet, bank and total |
| `!daily` | | 100 coins per day |
| `!weekly` | | 500 coins per week |
| `!deposit <amount\|all>` | `!dep` | Wallet → bank |
| `!withdraw <amount\|all>` | `!with` | Bank → wallet |
| `!pay @user <amount>` | `!transfer` | Send coins |
| `!transactions` | `!tx` | Latest transactions |
| `!richest` | `!rich` | Richest users |
| `!coinflip heads\|tails <bet>` | `!cf` | Bet coins |
| `!dice` | `!roll` | Roll a dice |
| `!slots <bet>` | | Slot machine |

### Shop & inventory
| Command | Description |
| --- | --- |
| `!shop` | Title shop with rarities |
| `!buy <id>` / `!sell <id>` | Buy / sell items |
| `!inventory` | Your items |
| `!use <id>` | Equip an item title |
| `!gift @user <id>` | Gift an item |
| `!trade @user <id>` / `!trade list` / `!trade accept\|decline <id>` | Player trading |

### Arabic games
| Command | Game |
| --- | --- |
| `!flags` (`!اعلام`) | Guess the country from its flag (V2 buttons) |
| `!capitals` (`!عواصم`) | Name the capital |
| `!trivia` (`!اسئلة`) | General knowledge |
| `!riddle` (`!الغاز`) | Riddles |
| `!emoji` (`!ايموجي`) | Emoji quiz |
| `!scramble` (`!فكك`) | Scrambled word |
| `!reverse` (`!اعكس`) | Reversed word |
| `!math [easy\|hard]` (`!رياضيات`) | Math questions |
| `!speed` (`!اسرع`) | Type the sentence in time |
| `!xo @user` (`!تحدي`) | Multiplayer XO with a working button board |
| `!games` (`!العاب`) | Stats + weekly / all-time leaderboards |

### Missions, seasons & collection
| Command | Description |
| --- | --- |
| `!missions` (`!مهام`) | Daily/weekly/seasonal missions with progress bars and tab buttons |
| `!mission <id>` (`!مهمة`) | One mission in detail |
| `!claim` (`!استلام`) | Claim every completed mission atomicly (once per period) |
| `!season` (`!موسم`) | Season Pass: level, XP, buttons for rewards/leaderboard/archive |
| `!seasonrank` (`!ترتيب_الموسم`) | Season leaderboard and your position |
| `!collection` (`!مقتنيات`) | Everything you own by kind |
| `!customize` (`!تخصيص`) | Live preview of your profile cosmetics |
| `!theme [id]` (`!ثيم`) | Preview a theme, then Apply with the button |
| `!badges` (`!شارات`) | Badges and equipped title |
| `!use <id>` | Equips titles, themes, frames or backgrounds |

Season XP is earned from real activity (messages, games, commands, reputation, friends, daily).
Season rewards are claimed once per level inside an atomic SQLite transaction. Season expiry
creates the next season automatically and never deletes permanent user data.

Games have a real AR/EN question bank, timers, anti-repeat rotation, Arabic-aware answer
normalization, persistent scores, weekly/all-time rankings, per-channel locks and anti-farming.

### Moderation
| Command | Permission |
| --- | --- |
| `!ban <member> [reason]` | Ban Members |
| `!unban <userId> [reason]` | Ban Members |
| `!softban <member> [reason]` | Ban Members |
| `!kick <member> [reason]` | Kick Members |
| `!timeout <member> <minutes> [reason]` | Moderate Members |
| `!unmute <member>` | Moderate Members |
| `!warn <member> [reason]` | Moderate Members |
| `!warnings <member>` | Moderate Members |
| `!clearwarns <member>` | Moderate Members |
| `!cases <member>` | Moderate Members |
| `!nick <member> [name]` | Manage Nicknames |
| `!role add\|remove @member @role` / `!role list @member` | Manage Roles |
| `!purge <1-100>` / `!purge user @x 50` / `!purge bots\|links\|images 50` | Manage Messages |
| `!slowmode <seconds>` | Manage Channels |
| `!lock` / `!unlock` | Manage Channels |
| `!move @member #voice` / `!disconnect @member` | Move Members |
| `!deafen @member` / `!undeafen @member` | Deafen Members |

### Server management
| Command | Description |
| --- | --- |
| `!giveaway <prize> \| <1h> \| <winners>` | Giveaway with Join/Leave buttons and automatic ending |
| `!poll <question> \| <opt1> \| <opt2> [\| 1h]` | Button poll with live results and early end |
| `!ticket category add\|remove <name>` / `!ticket panel #ch` / `!ticket log #ch` / `!ticket role @role` | Ticket system with panels, categories and transcripts |
| `!suggestconfig #channel` / `!suggest <text>` | Suggestions channel and submissions |
| `!starboard channel #ch` / `threshold <n>` / `exclude #ch @role` | Starboard |
| `!autorole add\|remove @role` / `self @role` / `unself @role` / `panel` | Auto roles and button self-roles |
| `!analytics` | Member activity, weekly messages, top members, 7-day graph |

Tickets, giveaways and polls are backed by a 60-second scheduler: expired giveaways pick real winners and
expired polls close automatically. Suggestions are voted with 👍/👎 and accepted/rejected by staff.

### Server management
| Command | Permission |
| --- | --- |
| `!welcome #channel [message]` / `!welcome off` | Manage Server |
| `!autoreply add <trigger> \| <response>` / `remove` / `list` | Manage Server |
| `!antilink on\|off` | Manage Server |
| `!setprefix <prefix>` | Manage Server |
| `!setlanguage en\|ar` | Manage Server |
| `!settings` | Manage Server |
| `!cmdconfig <command> enable\|disable\|channel add\|remove #ch\|role add\|remove @role\|reset` | Manage Server |
| `!logs channel #ch` / `!logs enable\|disable <event>` / `!logs test` | Manage Server |

### Protection
| Command | Permission |
| --- | --- |
| `!protection` | Manage Server |
| `!protection antispam\|antiraid\|antibot on\|off` | Manage Server |
| `!protection threshold <2-50>` | Manage Server |
| `!protection verify #channel @role` | Manage Server |

The verification panel button grants the configured role. Anti-spam deletes floods and mutes the spammer for 60s.
Anti-raid kicks members above the join threshold. Anti-bot alerts on unknown bot joins. Security events are stored and
shown on the dashboard.

### Arabic support
Every command has Arabic aliases, for example `!مساعدة`, `!رصيد`, `!حظر`, `!تحذير`, `!حماية`, `!ترحيب`.
Server default language: `!setlanguage ar`. User language: `!language ar`.

### Music
| Command | Aliases (AR) | Description |
| --- | --- | --- |
| `!play <url\|file\|search>` | `!شغل` | Join and play |
| `!pause` / `!resume` | `!ايقاف_مؤقت` / `!كمل` | Pause / resume |
| `!skip` / `!stop` | `!تخطي` / `!ايقاف` | Skip / stop and clear |
| `!queue [page]` | `!قائمة` | Paginated queue |
| `!nowplaying` | `!الحين` | Re-post the control panel |
| `!volume <1-100>` | `!الصوت` | Volume |
| `!seek <seconds\|m:ss>` | `!تقدم` | Jump inside the track |
| `!loop` | `!تكرار` | Cycle off / track / queue |
| `!shuffle` | `!عشوائي` | Shuffle queue |
| `!remove <n>` / `!clear` | `!شيل` / `!مسح_القائمة` | Remove one / clear |
| `!leave` / `!join` | `!اطلع` / `!ادخل` | Leave / join voice |
| `!musicset dj\|volume\|channel\|panel` | `!اعدادات_الموسيقى` | Server music settings |

The V2 control panel has Previous / Pause-Resume / Skip / Stop / Loop / Shuffle / Queue / Volume buttons,
updates automatically on track change, and only members inside the same voice channel can use it.
Sources: direct audio URLs and local files work out of the box; search and YouTube links work when
**yt-dlp** is installed (`pip install yt-dlp` or your package manager). yt-dlp handles the download and
pipes the audio into ffmpeg, so expiring stream URLs are never stored. Tested with a real YouTube track.

### Utility
| Command | Description |
| --- | --- |
| `!avatar [@user]` | Full-size avatar image |
| `!serverinfo` | Server details |

---

## Database

SQLite via Node's built-in `node:sqlite` at `data/loayx.sqlite`.

- Migrations are versioned (`src/database/migrations.js`) and applied automatically.
- **A backup is written to `data/backups/` automatically before any migration.**
- Tables: users, guild_settings, warnings, auto_replies, daily_claims, weekly_claims,
  transactions, reputation_log, friends, friend_requests, user_achievements,
  command_settings, moderation_cases, protection_config, security_events, logs_config,
  game_scores, game_history, shop_items, inventory, trade_offers,
  giveaways, giveaway_entries, polls, poll_votes, ticket_config, ticket_categories,
  tickets, suggestion_config, suggestions, suggestion_votes, starboard_config,
  starboard_entries, autoroles, selfroles, analytics_daily, activity_users,
  mission_progress, seasons, season_progress, season_claims, profile_customization, item_history.

---

## Testing

```bash
npm run check     # i18n, database, commands, buttons, V2 builders, economy, social systems, music queue
npm run test:v2   # offline Components V2 suite
npm run test:music # real ffmpeg → PCM → opus pipeline test
V2_TEST_CHANNEL=<channelId> npm run test:v2 -- --live   # real Discord message, verified + deleted
```

---

## Project structure

```
src/
├── index.js / bot.js / config.js
├── commands/
│   ├── administration/   settings, setprefix, setlanguage
│   ├── economy/          balance, daily, weekly, deposit, withdraw, pay, ...
│   ├── general/          help, ping
│   ├── guild/            welcome, autoreply, antilink
│   ├── moderation/       ban, kick, timeout, warn, ...
│   ├── profile/          profile, bio, title, stats, rank, leaderboard, achievements
│   ├── settings/         language
│   ├── social/           rep, friends, friend
│   └── utility/          avatar, serverinfo
├── database/             connection, migrations, users, guilds, economy, levels,
│                         profile, reputation, friends, warnings, autoreplies
├── events/               ready, messageCreate, interactionCreate, guildMemberAdd
├── handlers/             commands, buttons, events auto-loaders
├── i18n/locales/         en.json, ar.json
├── systems/              achievements
├── ui/                   theme, components, notice, profile
└── utils/                lang, permissions, targets, cooldowns, files, logger
scripts/
├── selfcheck.js
└── v2check.js
backups/                  pre-overhaul backups (music module preserved here)
```

---

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DISCORD_TOKEN` | ✅ | Bot token (never share) |
| `DISCORD_CLIENT_ID` | Invite link | Application ID |
| `DISCORD_GUILD_ID` | ❌ | Optional server ID |
| `PREFIX` | ❌ | Default prefix (`!`) |
| `DEFAULT_LANGUAGE` | ❌ | `en` or `ar` |
| `DATABASE_PATH` | ❌ | SQLite file path |

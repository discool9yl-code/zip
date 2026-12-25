# LOAYX Brand Asset Manager

**LOAYX · Your Social Universe**

Central access to the LOAYX visual identity: 40 emojis, 40 icons, 10 banners
stored in `assets/loayx/`. One catalog
(`src/brand/catalog.js`) defines every name, file, Unicode fallback and
bilingual section title, so no command ever hardcodes an asset path.

## Quick start

```js
const { getEmoji, getIcon, getBanner, getBrandAsset, attachBrandMedia } = require('./brand');

getEmoji('loayxcoin');      // "<:loayxcoin:123...>" if configured, else "◈"
getIcon('shield');          // "<:shield:123...>" if configured, else "🛡️"
getBanner('music');         // banner metadata + { ar, en } title, or null
getBrandAsset('emoji', 'xp'); // { file, relative, exists, unicode, ... } or null
attachBrandMedia(container, 'banner', 'profile'); // opt-in, returns files[]
```

All helpers are safe: an unknown or missing asset returns a Unicode fallback
(or `null` for media) and never throws.

## Emojis (76)

PNG 128×128, transparent, plus 512×512 masters in `emojis/hd/`.
A PNG is **not** a Discord emoji until it is uploaded and its ID configured.

| Name | Unicode fallback | File |
| --- | --- | --- |
| xp | ✦ | emojis/xp.png |
| level | 📈 | emojis/level.png |
| coins | ◉ | emojis/coins.png |
| loayxcoin | ◈ | emojis/loayxcoin.png |
| wallet | 👛 | emojis/wallet.png |
| shop | 🛍️ | emojis/shop.png |
| inventory | 🎒 | emojis/inventory.png |
| profile | 👤 | emojis/profile.png |
| rank | 🎖️ | emojis/rank.png |
| badge | 🏅 | emojis/badge.png |
| achievement | 🏆 | emojis/achievement.png |
| mission | 📜 | emojis/mission.png |
| season | 🗓️ | emojis/season.png |
| gift | 🎁 | emojis/gift.png |
| ticket | 🎫 | emojis/ticket.png |
| suggestion | 💡 | emojis/suggestion.png |
| poll | 📊 | emojis/poll.png |
| shield | 🛡️ | emojis/shield.png |
| security | 🔒 | emojis/security.png |
| moderator | 🔨 | emojis/moderator.png |
| admin | ⚙️ | emojis/admin.png |
| music | 🎵 | emojis/music.png |
| play | ▶️ | emojis/play.png |
| pause | ⏸️ | emojis/pause.png |
| skip | ⏭️ | emojis/skip.png |
| queue | 📋 | emojis/queue.png |
| crown | 👑 | emojis/crown.png |
| star | ⭐ | emojis/star.png |
| heart | 💜 | emojis/heart.png |
| trophy | 🥇 | emojis/trophy.png |
| loading | ⏳ | emojis/loading.png |
| success | ✅ | emojis/success.png |
| error | ❌ | emojis/error.png |
| warning | ⚠️ | emojis/warning.png |
| search | 🔍 | emojis/search.png |
| clock | ⏱️ | emojis/clock.png |
| globe | 🌐 | emojis/globe.png |
| refresh | 🔄 | emojis/refresh.png |
| book | 📖 | emojis/book.png |
| sparkle | ✨ | emojis/sparkle.png |
| gem | 💎 | emojis/gem.png |
| info | ℹ️ | emojis/info.png |
| online | 🟢 | emojis/online.png |
| offline | ⚫ | emojis/offline.png |
| verified | ☑️ | emojis/verified.png |
| bank | 🏦 | emojis/bank.png |
| deposit | 📥 | emojis/deposit.png |
| withdraw | 📤 | emojis/withdraw.png |
| transfer | ➡️ | emojis/transfer.png |
| investment | 💹 | emojis/investment.png |
| profit | 💰 | emojis/profit.png |
| loss | 📉 | emojis/loss.png |
| property | 🏠 | emojis/property.png |
| business | 🏢 | emojis/business.png |
| stop | ⏹️ | emojis/stop.png |
| previous | ⏮️ | emojis/previous.png |
| volume | 🔊 | emojis/volume.png |
| shuffle | 🔀 | emojis/shuffle.png |
| repeat | 🔁 | emojis/repeat.png |
| nowplaying | 🎧 | emojis/nowplaying.png |
| flags | 🏳️ | emojis/flags.png |
| xo | ⭕ | emojis/xo.png |
| winner | 🏵️ | emojis/winner.png |
| timer | ⏲️ | emojis/timer.png |
| correct | ✔️ | emojis/correct.png |
| wrong | ✖️ | emojis/wrong.png |
| score | 🎯 | emojis/score.png |
| friends | 👥 | emojis/friends.png |
| reputation | 👍 | emojis/reputation.png |
| participants | 🙋 | emojis/participants.png |
| ban | ⛔ | emojis/ban.png |
| kick | 👢 | emojis/kick.png |
| mute | 🔇 | emojis/mute.png |
| warn | 🚨 | emojis/warn.png |
| protection | 🔰 | emojis/protection.png |
| logs | 🧾 | emojis/logs.png |
| settings | 🛠️ | emojis/settings.png |
| sysadmin | 🖥️ | emojis/sysadmin.png |
| preferences | 🎛️ | emojis/preferences.png |
| serveradmin | 🗄️ | emojis/serveradmin.png |
| toolbox | 🧰 | emojis/toolbox.png |

## Icons (40)

SVG source in `icons/svg/`, 96×96 PNG in `icons/png/`. Discord cannot display a
local SVG/PNG path inside a component; icons are used as text glyphs (with a
custom emoji ID when configured) or sent as attachments where media is enabled.

| Name | Unicode fallback |
| --- | --- |
| home | 🏠 |
| profile | 👤 |
| rank | 🎖️ |
| xp | ✦ |
| level | 📈 |
| coins | ◉ |
| loayxcoin | ◈ |
| wallet | 👛 |
| bank | 🏦 |
| shop | 🛍️ |
| inventory | 🎒 |
| gift | 🎁 |
| trade | 🔁 |
| badge | 🏅 |
| achievement | 🏆 |
| mission | 📜 |
| season | 🗓️ |
| leaderboard | 📊 |
| moderation | ⚖️ |
| warn | ⚠️ |
| timeout | ⏱️ |
| ban | ⛔ |
| kick | 🚪 |
| shield | 🛡️ |
| security | 🔒 |
| verification | ✅ |
| raid | 🚨 |
| logs | 📋 |
| ticket | 🎫 |
| suggestion | 💡 |
| poll | 📊 |
| giveaway | 🎉 |
| starboard | ⭐ |
| analytics | 📈 |
| settings | ⚙️ |
| music | 🎵 |
| play | ▶️ |
| queue | 📋 |
| games | 🎲 |
| navigation | 🧭 |
| crown | 👑 |

## Banners (20)

3000×1000 PNG. A section only shows its own banner - never an unrelated one.

| Section | العربية | English | File |
| --- | --- | --- | --- |
| profile | الملف الشخصي | Profile | banners/profile.png |
| economy | الاقتصاد | Economy | banners/economy.png |
| shop | المتجر | Shop | banners/shop.png |
| achievements | الإنجازات | Achievements | banners/achievements.png |
| missions | المهام | Missions | banners/missions.png |
| moderation | الإدارة | Moderation | banners/moderation.png |
| protection | الحماية | Protection | banners/protection.png |
| music | الموسيقى | Music | banners/music.png |
| games | الألعاب | Games | banners/games.png |
| server | إدارة السيرفر | Server Management | banners/server.png |
| bank | البنك | Bank | banners/bank.png |
| investments | الاستثمارات | Investments | banners/investments.png |
| social | التواصل | Social | banners/social.png |
| levels | المستويات | Levels | banners/levels.png |
| leaderboard | المتصدرون | Leaderboard | banners/leaderboard.png |
| tickets | التذاكر | Tickets | banners/tickets.png |
| suggestions | الاقتراحات | Suggestions | banners/suggestions.png |
| statistics | الإحصائيات | Statistics | banners/statistics.png |
| help | المساعدة | Help Center | banners/help.png |
| giveaway | السحوبات | Giveaways | banners/giveaway.png |

## Sections and command categories

| Command category | Brand section | Banner |
| --- | --- | --- |
| general | help | - |
| profile | profile | profile |
| economy | economy | economy |
| games | games | games |
| music | music | music |
| social | social | - |
| moderation | moderation | moderation |
| guild | server | server |
| protection | protection | protection |
| administration | server | server |
| utility | server | server |
| settings | server | server |

The Help Center uses the section icon and accent color of the current
category. Notices use the section-independent brand glyphs.

## Discord custom emoji IDs

The PNG files are **not** Discord emojis by themselves. Upload
`assets/loayx/emojis/*.png` as application emojis in the Discord Developer
Portal, then configure the IDs:

```env
LOAYX_EMOJI_IDS={"xp":"123456789012345678","coins":"123456789012345679"}
# or one by one:
LOAYX_EMOJI_XP=123456789012345678
```

A ready-to-fill template with all 30 names lives in
`src/brand/emoji-ids.example.json`: fill the digits, then paste the JSON into
`LOAYX_EMOJI_IDS`. Empty values keep the Unicode fallback.

- IDs must be numeric Discord snowflakes (15-25 digits). Invalid values are
  ignored and the Unicode fallback is used.
- No ID is ever invented by the code.
- Uploading emojis requires Discord permissions and is not done by the bot.

## Brand media (attachments)

`LOAYX_BRAND_MEDIA=false` (default) keeps all messages text-only.
When set to `true`, `attachBrandMedia()` sends the PNG as a real attachment and
references it with `attachment://<filename>` - never a local path.

- Only raster assets are attached (SVG icons use their PNG version).
- Files are read once and cached in memory; failures are ignored silently.
- Currently wired to the profile card (`!profile`).
- Discord-side rendering must be verified in a real server before enabling.

## Missing assets and performance

- `validateBrandAssets()` runs once at startup: file existence only
  (`existsSync`), no image is loaded. Missing files are logged, never fatal.
- Asset metadata, glyph strings and validation results are cached.
- Media buffers are cached lazily, only for assets actually sent.

## Tests

```bash
npm run test:brand
```

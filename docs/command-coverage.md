# LOAYX command coverage

Generated: 2026-12-24 · 154 commands (aliases are listed under their command and are not counted separately).

| Status | Commands |
|---|---|
| Dynamic PNG image (verified at runtime) | 0 |
| Static brand banner only (text card, not a dynamic image) | 0 |
| Image renderer in code, not verified at runtime | 33 |
| Not converted yet (informational text) | 55 |
| Intentionally text (short confirmation/control) | 66 |

## Image renderer in code, not verified at runtime

| Command | Aliases | Category | Evidence |
|---|---|---|---|
| `settings` | — | administration | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `balance` | `bal`, `wallet`, `رصيدي`, `فلوسي`, `محفظتي`, `رصيد` | economy | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `bank` | `بنك`, `البنك` | economy | renders renderBankOverview/renderAssetMarket/renderAssetDetail/renderTradingPanel/renderBusinessPanel/renderMarketPage/renderPortfolio/renderWealth/renderChallengePanel in code but no PNG was observed at runtime |
| `collection` | `مقتنيات`, `مجموعة` | economy | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `inventory` | `حقيبة`, `مخزون`, `اغراضي`, `أغراضي` | economy | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `rank` | `level`, `xp` | economy | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `richest` | `rich`, `اغنى`, `أغنى` | economy | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `shop` | `متجر`, `السوق` | economy | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `transactions` | `tx`, `معاملاتي`, `سجل` | economy | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `flags` | `اعلام`, `أعلام` | games | renders renderFlagQuestion/renderFlagResult in code but no PNG was observed at runtime |
| `games` | `العاب`, `ألعاب` | games | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `help` | `h`, `commands` | general | renders imagePayload in code but no PNG was observed at runtime |
| `analytics` | `stats_server`, `احصائيات` | guild | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `logs` | `log` | guild | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `protection` | — | protection | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `suggest` | `اقترح`, `اقتراح` | guild | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `cases` | `history`, `modhistory` | moderation | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `warnings` | `warns` | moderation | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `queue` | `قائمة`, `الطابور`, `طابور`, `القائمة` | music | queue PNG implemented and tested with a mocked player; a live voice session is still needed |
| `achievements` | `ach` | profile | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `badges` | `شارات`, `أوسمة`, `اوسمة` | profile | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `customize` | `تخصيص` | profile | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `leaderboard` | `top`, `lb` | profile | renders renderInfoBanner/imagePayload in code but no PNG was observed at runtime |
| `mission` | `مهمة` | profile | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `missions` | `مهام`, `مهمات` | profile | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `profile` | `p2`, `me` | profile | renders renderInfoBanner in code but no PNG was observed at runtime |
| `reputation` | `repinfo` | profile | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `season` | `موسم`, `الموسم` | profile | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `seasonrank` | `ترتيب_الموسم`, `الموسم_ترتيب` | profile | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `stats` | — | profile | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `theme` | `ثيم`, `ثيمي` | profile | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `friends` | — | social | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |
| `serverinfo` | `si` | utility | renders renderInfoCard/imagePayload in code but no PNG was observed at runtime |

## Not converted yet (informational text)

| Command | Aliases | Category | Evidence |
|---|---|---|---|
| `buystock` | `شراء_سهم, \اشتري_سهم` | economy | not converted yet |
| `invest` | `استثمر, \استثمار` | economy | not converted yet |
| `portfolio` | `محفظة, \محفظتي_الأسهم` | economy | not converted yet |
| `sellstock` | `بيع_سهم, \ابيع_سهم` | economy | not converted yet |
| `steal` | `سرقة`, `اسرق` | economy | not converted yet |
| `stocks` | `الأسهم, \اسهم` | economy | not converted yet |
| `vault` | `خزنة`, `الخزنة` | economy | not converted yet |
| `blackjack` | `بلاك_جاك`, `بلاكجاك`, `بج` | games | not converted yet |
| `capitals` | `عواصم` | games | not converted yet |
| `emoji` | `ايموجي`, `إيموجي` | games | not converted yet |
| `math` | `رياضيات` | games | not converted yet |
| `reverse` | `اعكس`, `أعكس` | games | not converted yet |
| `riddle` | `الغاز`, `ألغاز` | games | not converted yet |
| `roulette` | `روليت`, `روليتة` | games | not converted yet |
| `scramble` | `فكك` | games | not converted yet |
| `speed` | `اسرع`, `أسرع` | games | not converted yet |
| `trivia` | `اسئلة`, `أسئلة`, `سؤال` | games | not converted yet |
| `xo` | `تحدي` | games | not converted yet |
| `filter` | `filters`, `فلتر`, `فلاتر`, `مؤثر` | music | not converted yet |
| `previous` | `السابق`, `prev` | music | not converted yet |
| `xp` | `نقاط`, `ليفل` | profile | not converted yet |
| `bite` | `عضة`, `عض` | social | not converted yet |
| `blush` | `خجل`, `استحياء` | social | not converted yet |
| `bonk` | `بونك`, `دقة` | social | not converted yet |
| `boop` | `بوپ`, `بو` | social | not converted yet |
| `cheer` | `تشجيع`, `هيب` | social | not converted yet |
| `cry` | `بكاء`, `بكي` | social | not converted yet |
| `cuddle` | `ضمة`, `تدلل` | social | not converted yet |
| `dance` | `رقصة`, `ارقص` | social | not converted yet |
| `facepalm` | `كف_على_الوجه` | social | not converted yet |
| `faint` | `اغماء`, `طاح` | social | not converted yet |
| `flirt` | `غزل`, `دلع` | social | not converted yet |
| `gasp` | `شهقة`, `صدمة` | social | not converted yet |
| `handhold` | `مسكة_يد`, `يد` | social | not converted yet |
| `heartbreak` | `انكسار_القلب` | social | not converted yet |
| `highfive` | `كففوق`, `تحية` | social | not converted yet |
| `hug` | `حضن, \عناق` | social | not converted yet |
| `kiss` | `بوسة, \بوس` | social | not converted yet |
| `laugh` | `ضحك`, `اضحك` | social | not converted yet |
| `lick` | `لحس` | social | not converted yet |
| `pat` | `تربيتة, \طبطبة` | social | not converted yet |
| `poke` | `نكزة`, `وخز` | social | not converted yet |
| `punch` | `لكمة`, `ضربة` | social | not converted yet |
| `rage` | `غضب`, `عصبية` | social | not converted yet |
| `replay` | `رد`, `اعادة` | social | not converted yet |
| `shrug` | `لا_ادري`, `اكتاف` | social | not converted yet |
| `slap` | `كف`, `صفعة` | social | not converted yet |
| `squish` | `عصر`, `ضغطة` | social | not converted yet |
| `stare` | `تحديق`, `نظرة_حادة` | social | not converted yet |
| `tease` | `مضايقة`, `نغز` | social | not converted yet |
| `tickle` | `زغزغة`, `دغدغة` | social | not converted yet |
| `wave` | `تلوح, \سلام` | social | not converted yet |
| `wink` | `غمزة`, `غمض` | social | not converted yet |
| `yeet` | `ييت`, `رمية` | social | not converted yet |
| `stream` | `share`, `screen`, `كاميرا`, `شير` | utility | not converted yet |

## Intentionally text (short confirmation/control)

| Command | Aliases | Category | Evidence |
|---|---|---|---|
| `cmdconfig` | `commandconfig` | administration | per-command toggle confirmation |
| `setlanguage` | `setlang` | administration | one-line setting confirmation |
| `setprefix` | — | administration | one-line setting confirmation |
| `buy` | `شراء`, `اشتري` | economy | shop purchase confirmation |
| `claim` | `استلام`, `استلم` | economy | reward claim confirmation |
| `coinflip` | `cf` | economy | game result (short) |
| `daily` | — | economy | daily reward confirmation |
| `deposit` | `dep`, `ايداع`, `أودع` | economy | bank transaction confirmation |
| `dice` | `roll` | economy | game result (short) |
| `gift` | `هدية` | economy | gift confirmation |
| `pay` | `transfer`, `give`, `تحويل`, `حول` | economy | transfer confirmation |
| `sell` | `بيع`, `ابيع` | economy | shop sale confirmation |
| `slots` | — | economy | game result (short) |
| `trade` | `تداول` | economy | trade flow (interactive) |
| `use` | `استخدم` | economy | item use confirmation |
| `weekly` | — | economy | weekly reward confirmation |
| `withdraw` | `with`, `اسحب` | economy | bank transaction confirmation |
| `ping` | `pi` | general | short latency check |
| `antilink` | — | guild | toggle confirmation |
| `autoreply` | `ar` | guild | autoreply settings panel |
| `autorole` | `رتب_تلقائية` | guild | autorole settings panel |
| `giveaway` | `سحب`, `قيفاوي` | guild | giveaway flow (interactive) |
| `poll` | `تصويت` | guild | poll builder (interactive) |
| `starboard` | — | guild | starboard settings panel |
| `suggestconfig` | `suggestsetup` | guild | suggestion settings panel |
| `ticket` | `تذكرة`, `تذاكر` | guild | ticket panel / settings |
| `welcome` | — | guild | welcome settings panel |
| `ban` | — | moderation | moderation action confirmation |
| `clearwarns` | — | moderation | moderation action confirmation |
| `deafen` | — | moderation | voice state confirmation |
| `disconnect` | — | moderation | voice state confirmation |
| `kick` | — | moderation | moderation action confirmation |
| `lock` | — | moderation | channel lock confirmation |
| `move` | — | moderation | voice state confirmation |
| `nick` | `nickname` | moderation | moderation action confirmation |
| `purge` | `prune` | moderation | bulk delete confirmation |
| `role` | — | moderation | role add/remove confirmation |
| `slowmode` | — | moderation | one-line setting confirmation |
| `softban` | — | moderation | moderation action confirmation |
| `timeout` | `mute` | moderation | moderation action confirmation |
| `unban` | — | moderation | moderation action confirmation |
| `undeafen` | — | moderation | voice state confirmation |
| `unlock` | — | moderation | channel unlock confirmation |
| `unmute` | `untimeout` | moderation | moderation action confirmation |
| `warn` | — | moderation | moderation action confirmation |
| `clear` | `مسح_القائمة` | music | music control confirmation |
| `join` | `ادخل` | music | music control confirmation |
| `leave` | `اطلع`, `اخرج`, `dc`, `off` | music | music control confirmation |
| `loop` | `تكرار`, `repeat` | music | music control confirmation |
| `musicset` | `اعدادات_الموسيقى` | music | music settings confirmation |
| `nowplaying` | `np`, `الحين`, `شغال`, `الآن`, `الاغنية`, `الأغنية` | music | now-playing mini panel |
| `pause` | `ايقاف_مؤقت`, `وقف_مؤقت`, `وقف` | music | music control confirmation |
| `play` | `p`, `شغل`, `تشغيل` | music | starts playback (control) |
| `remove` | `شيل`, `احذف` | music | music control confirmation |
| `resume` | `كمل`, `متابعة` | music | music control confirmation |
| `seek` | `تقدم`, `تقديم` | music | music control confirmation |
| `shuffle` | `عشوائي` | music | music control confirmation |
| `skip` | `تخطي`, `التالي` | music | music control confirmation |
| `stop` | `ايقاف`, `إيقاف`, `انهاء`, `إنهاء`, `end` | music | music control confirmation |
| `volume` | `الصوت`, `صوت` | music | music control confirmation |
| `bio` | — | profile | bio update confirmation |
| `title` | — | profile | title selection (interactive) |
| `language` | `lang` | settings | one-line setting confirmation |
| `friend` | — | social | friend request confirmation |
| `rep` | `vouch` | social | reputation confirmation |
| `avatar` | `av` | utility | displays the avatar image directly |

# LOAYX Roadmap — saved state

Updated at the end of a long session. This file is the resume point: read it first,
then continue with the first unchecked task without redoing completed work.

## Verified foundation
- 109 prefix commands, no slash commands, aliases kept (no conflicts).
- Components V2 audit: every command reply is V2 or a V2 image (`npm run test:v2audit`).
- Single-instance lock: one bot process per host (`src/utils/single-instance.js`).
- Brand system: 81 emojis, 41 icons, 20 banners (264 catalog files), central catalog in `src/brand`.
- Tests: check, v2, v2audit, brand, bank, music, musiccmds, images, interactions, flags, router, tickets, ticketint, ticketlog.

## Phase status
| Phase | Status |
|---|---|
| Tickets | Core complete: panel, 4 categories, open/close/rename/add/remove, sync guard, unified logs, permissions in handlers. Remaining: live button verification. |
| Giveaway | Hub V2 (create/list/manage/end/reroll), winner image, dedicated banner + participants emoji. Remaining: full live pass. |
| Economy/Bank | Bank hub with stocks, property, business, portfolio, wealth, challenges; shared wallet; atomic ops; ledger. Remaining: paycheck/tip/loans/shop redesign. |
| Music | Real playback verified live (voice join + YouTube audio). Panel with real artwork, artist, requester, progress. Remaining: full control-button live pass. |
| Games | 11 games, image UIs, flags text guessing, XO image board. Remaining: Roulette. |
| Social/Suggestions | Suggestion card with avatar + PNG, custom vote emojis, DM notification. Remaining: status buttons (accepted/rejected/maybe) audit. |
| Moderation/Protection | Existing systems. Remaining: per-command identity pass. |
| Help/Brand | Help pages carry section banners; command identity emoji covered for the main sections only. Remaining: unique emoji + banner per command (Phase 1). |

## Next task (start here)
Progress: the catalog now exposes the command emoji family
(`commandEmojiFiles()` in `src/brand/catalog.js`, 123 PNGs, check green). The brand
counters are untouched.

Next: teach `scripts/brand-emoji-sync.js` to upload this family:
- read `commandEmojiFiles()`,
- query the application's real emoji capacity through the Discord API first,
- skip names already present in data/brand-emoji-ids.json (never rewrite old IDs),
- store new IDs in the same registry, tolerate partial uploads and retries,
- report uploaded / reused / skipped / failed counts.
Then fill `COMMAND_IDENTITY` for all 109 commands from the registry, wire help and
command headers, and only then start the AR/EN per-command banners.

## Rules for the next session
- Never rebuild Giveaway or Tickets without an explicit request.
- Keep the single-instance lock and the existing SQLite data.
- No feature counts or "done" claims without a test.

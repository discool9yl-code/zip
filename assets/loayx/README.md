# LOAYX · Brand Visual Assets

**LOAYX** · *Your Social Universe*

Premium, modern, futuristic visual assets in the LOAYX identity: black, deep
purple, neon violet, soft lavender and white.

> **How they were made:** no AI image generator was available in the build
> environment. Every asset is original vector artwork (SVG) designed
> programmatically from the LOAYX palette and symbol library, then rasterized
> with headless Chromium. No stock or random images are used.

## Structure

```
assets/loayx/
├── emojis/            81 PNG  128×128, transparent  (Discord-ready)
│   └── hd/            81 PNG  512×512 masters (downscale freely)
├── icons/
│   ├── svg/           41 SVG  24×24 viewBox, scalable
│   └── png/           41 PNG  96×96
├── banners/           20 PNG  3000×1000 (1500×500 @2x)
├── previews/
│   └── index.html     gallery with filters, file names and dimensions
├── manifest.json      every file with type, dimensions and byte size
└── README.md
```

## Emojis (81)

XP · Level · Coins · Wallet · Shop · Inventory · Profile · Rank · Badge ·
Achievement · Mission · Season · Gift · Ticket · Suggestion · Poll · Shield ·
Security · Moderator · Admin · Music · Play · Pause · Skip · Queue · Crown ·
Star · Heart · Trophy · Loading

- **Main files:** 128×128 PNG, transparent background, designed to stay legible
  at small sizes.
- **Masters:** `emojis/hd/` 512×512 PNG for any future resize.
- **Discord:** custom emojis must be ≤ 256 KB. The 128×128 files are ready to
  upload as application emojis (server or app emoji settings).

## Icons (41)

Covering Components V2 layouts, profile, economy, moderation, protection,
games, music, server management, settings and navigation.

- `icons/svg/` – 24×24 viewBox, stroke `#B15EFF`, scalable for web/docs.
- `icons/png/` – 96×96 PNG for places that need a raster image.
- Discord does not accept arbitrary icon uploads for Components V2; these are
  for documentation, web pages, embeds and internal tooling.

## Banners (20)

Profile · Economy · Shop · Achievements · Missions · Moderation · Protection ·
Music · Games · Server Management

1500×500 CSS at 2× = **3000×1000 px** PNG for headers, READMEs, docs and
section covers. Each banner has its own motif and Arabic/English title while
keeping the shared LOAYX identity.

## Regenerate

```bash
npm run brand-assets
```

The script rewrites only `assets/loayx/` (gallery, manifest, README and report
included) and validates every generated file.
